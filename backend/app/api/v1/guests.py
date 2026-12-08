"""The couple's side of guests and replies. Every route goes through the ownership check first."""
import secrets
import uuid
from fastapi import APIRouter, Depends, HTTPException
from sqlalchemy import func, select
from sqlalchemy.orm import Session
from app.api.deps import current_user
from app.core.db import get_db
from app.models import Blessing, Guest, GuestMessage, User
from app.schemas.commerce import GuestImport, GuestIn, Hidden, Verification
from app.services import plans, weddings as service

router = APIRouter(prefix="/weddings/{wedding_id}", tags=["guests"])


def guest_view(g: Guest) -> dict:
    r = g.rsvp
    return {"id": str(g.id), "name": g.name, "household": g.household, "phone": g.phone, "email": g.email, "maxAttendees": g.seats,
            "language": g.language, "category": g.category, "askNames": g.ask_names, "token": g.token,
            "rsvp": {"attending": r.attending, "count": r.count, "names": r.names, "message": r.message, "at": r.updated_at.isoformat()} if r else None}


def fields(body: GuestIn) -> dict:
    return {"name": body.name, "household": body.household, "phone": body.phone, "email": body.email, "seats": body.maxAttendees,
            "language": body.language, "category": body.category, "ask_names": body.askNames}


def add(db: Session, wedding_id: uuid.UUID, user: User, items: list[GuestIn]) -> list[Guest]:
    w = service.owned(db, wedding_id, user.id, lock=True)  # the lock keeps two imports from passing the limit together
    allowed = plans.limit(db, w, "guests")
    have = db.scalar(select(func.count(Guest.id)).where(Guest.wedding_id == w.id))
    if have + len(items) > allowed:
        raise HTTPException(402, f"Your plan allows {allowed} guest links" if allowed else "Guest links need the Premium plan")
    rows = [Guest(wedding_id=w.id, token=secrets.token_urlsafe(12), **fields(item)) for item in items]
    db.add_all(rows)
    db.commit()
    return rows


@router.get("/guests")
def listing(wedding_id: uuid.UUID, user: User = Depends(current_user), db: Session = Depends(get_db)):
    w = service.owned(db, wedding_id, user.id)
    rows = db.scalars(select(Guest).where(Guest.wedding_id == w.id).order_by(Guest.created_at, Guest.name))
    return {"items": [guest_view(g) for g in rows], "limit": plans.limit(db, w, "guests"), "publicSlug": w.public_slug if w.published_at else None}


@router.post("/guests", status_code=201)
def create(wedding_id: uuid.UUID, body: GuestIn, user: User = Depends(current_user), db: Session = Depends(get_db)):
    return guest_view(add(db, wedding_id, user, [body])[0])


@router.post("/guests/import", status_code=201)
def bulk(wedding_id: uuid.UUID, body: GuestImport, user: User = Depends(current_user), db: Session = Depends(get_db)):
    return {"added": len(add(db, wedding_id, user, body.guests))}


def one(db: Session, model, wedding_id: uuid.UUID, row_id: uuid.UUID, user: User):
    w = service.owned(db, wedding_id, user.id)
    row = db.scalar(select(model).where(model.id == row_id, model.wedding_id == w.id))
    if not row:
        raise HTTPException(404, "Not found")
    return row


@router.put("/guests/{guest_id}")
def update(wedding_id: uuid.UUID, guest_id: uuid.UUID, body: GuestIn, user: User = Depends(current_user), db: Session = Depends(get_db)):
    g = one(db, Guest, wedding_id, guest_id, user)
    for key, value in fields(body).items():
        setattr(g, key, value)
    if g.rsvp and g.rsvp.count > g.seats:
        g.rsvp.count = g.seats
    db.commit()
    return guest_view(g)


@router.delete("/guests/{guest_id}", status_code=204)
def remove(wedding_id: uuid.UUID, guest_id: uuid.UUID, user: User = Depends(current_user), db: Session = Depends(get_db)):
    db.delete(one(db, Guest, wedding_id, guest_id, user))
    db.commit()


def wish_view(m: GuestMessage) -> dict:
    return {"id": str(m.id), "name": m.name, "text": m.text, "hidden": m.hidden, "at": m.created_at.isoformat()}


def gift_view(b: Blessing) -> dict:
    return {"id": str(b.id), "name": b.name, "amount": float(b.amount) if b.amount is not None else None, "currency": b.currency,
            "message": b.message, "verification_status": b.verification_status, "at": b.created_at.isoformat()}


@router.get("/replies")
def replies(wedding_id: uuid.UUID, user: User = Depends(current_user), db: Session = Depends(get_db)):
    w = service.owned(db, wedding_id, user.id)
    rows = lambda model: db.scalars(select(model).where(model.wedding_id == w.id).order_by(model.created_at.desc()).limit(2000))
    return {"wishes": [wish_view(m) for m in rows(GuestMessage)], "gifts": [gift_view(b) for b in rows(Blessing)]}


@router.patch("/wishes/{row_id}")
def hide(wedding_id: uuid.UUID, row_id: uuid.UUID, body: Hidden, user: User = Depends(current_user), db: Session = Depends(get_db)):
    row = one(db, GuestMessage, wedding_id, row_id, user)
    row.hidden = body.hidden
    db.commit()
    return wish_view(row)


@router.patch("/gifts/{row_id}")
def verify(wedding_id: uuid.UUID, row_id: uuid.UUID, body: Verification, user: User = Depends(current_user), db: Session = Depends(get_db)):
    """Only the couple, who can see their own bank, may mark a gift as checked."""
    row = one(db, Blessing, wedding_id, row_id, user)
    row.verification_status = body.verification_status
    db.commit()
    return gift_view(row)


@router.delete("/gifts/{row_id}", status_code=204)
def drop_gift(wedding_id: uuid.UUID, row_id: uuid.UUID, user: User = Depends(current_user), db: Session = Depends(get_db)):
    db.delete(one(db, Blessing, wedding_id, row_id, user))
    db.commit()
