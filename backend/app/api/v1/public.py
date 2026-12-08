"""Publishing, and everything a guest can do. Guests only ever see their own record."""
import re
import secrets
import unicodedata
import uuid
from datetime import datetime, timezone
from fastapi import APIRouter, Depends, Header, HTTPException
from sqlalchemy import func, select
from sqlalchemy.orm import Session
from app.api.deps import current_user
from app.api.v1.weddings import result, stream
from app.core.db import get_db
from app.core.security import limiter
from app.models import AuditLog, Blessing, Guest, GuestMessage, Media, Rsvp, User, Wedding
from app.schemas.commerce import GiftIn, RsvpIn, WishIn
from app.services import plans, weddings as service

router = APIRouter(tags=["publishing"])


def make_slug(w: Wedding) -> str:
    text = unicodedata.normalize("NFC", f"{w.bride_name} {w.groom_name}").lower()
    base = re.sub(r"[^a-z0-9]+", "-", text).strip("-")[:60] or "wedding"
    return f"{base}-{secrets.token_hex(5)}"  # the random part stops people guessing other couples' addresses


@router.post("/weddings/{wedding_id}/publish")
def publish(wedding_id: uuid.UUID, user: User = Depends(current_user), db: Session = Depends(get_db)):
    limiter.check(f"publish:{user.id}", 60)
    w = service.owned(db, wedding_id, user.id, lock=True)
    need, have = plans.required(db, w), plans.paid(db, w)
    if not have or have.sort_order < need.sort_order:
        raise HTTPException(402, f"Publishing this wedding needs the {need.code} plan")
    if not ((w.bride_name or w.bride_name_km) and (w.groom_name or w.groom_name_km)):
        raise HTTPException(422, "Add both names before publishing")
    if not any(e.event_date and e.venue for e in w.events):
        raise HTTPException(422, "Add at least one event with a date and venue")
    w.public_slug = w.public_slug or make_slug(w)
    snapshot = service.serialize(w, f"/api/v1/public/{w.public_slug}/media", public=True, include_qr=True)
    w.published = {"wedding": snapshot, "media": [str(i) for i in service.referenced(w)]}
    w.published_at, w.published_version = datetime.now(timezone.utc), w.version
    db.add(AuditLog(user_id=user.id, action="wedding.published", detail={"wedding": str(w.id)}))
    db.commit()
    db.refresh(w)
    return result(w)


@router.delete("/weddings/{wedding_id}/publish", status_code=204)
def unpublish(wedding_id: uuid.UUID, user: User = Depends(current_user), db: Session = Depends(get_db)):
    w = service.owned(db, wedding_id, user.id, lock=True)
    w.published, w.published_at, w.published_version = None, None, None
    db.commit()


def live(db: Session, slug: str, lock: bool = False) -> Wedding:
    query = select(Wedding).where(Wedding.public_slug == slug, Wedding.published_at.is_not(None))
    w = db.scalar(query.with_for_update(of=Wedding) if lock else query)
    if not w:
        raise HTTPException(404, "Invitation not found")
    return w


def invitee(db: Session, w: Wedding, token: str, lock: bool = False) -> Guest:
    query = select(Guest).where(Guest.token == token, Guest.wedding_id == w.id)
    g = db.scalar(query.with_for_update() if lock else query)
    if not g:
        raise HTTPException(404, "Invitation not found")
    return g


def wishes(db: Session, w: Wedding) -> list[dict]:
    rows = db.scalars(select(GuestMessage).where(GuestMessage.wedding_id == w.id, GuestMessage.hidden.is_(False)).order_by(GuestMessage.created_at.desc()).limit(100))
    return [{"id": str(m.id), "name": m.name, "text": m.text, "at": m.created_at.isoformat()} for m in rows]


def own_record(g: Guest) -> dict:
    r = g.rsvp
    return {"id": str(g.id), "name": g.name, "household": g.household, "maxAttendees": g.seats, "language": g.language, "askNames": g.ask_names,
            "rsvp": {"attending": r.attending, "count": r.count, "names": r.names, "message": r.message} if r else None}


@router.get("/public/{slug}")
def read(slug: str, db: Session = Depends(get_db)):
    w = live(db, slug)
    replies = bool(plans.limit(db, w, "replies"))
    return {"wedding": w.published["wedding"], "replies": replies, "wishes": wishes(db, w) if replies else []}


@router.get("/public/{slug}/media/{media_id}")
def media(slug: str, media_id: uuid.UUID, range: str | None = Header(None), db: Session = Depends(get_db)):
    w = live(db, slug)
    row = db.get(Media, media_id) if str(media_id) in w.published["media"] else None
    if not row or row.wedding_id != w.id:
        raise HTTPException(404, "File not found")
    return stream(row, range)


@router.get("/public/{slug}/guests/{token}")
def guest(slug: str, token: str, db: Session = Depends(get_db)):
    return own_record(invitee(db, live(db, slug), token))


def replying(db: Session, slug: str, lock: bool = False) -> Wedding:
    w = live(db, slug, lock)
    if not plans.limit(db, w, "replies"):
        raise HTTPException(403, "Replies are not enabled for this invitation")
    return w


@router.put("/public/{slug}/guests/{token}/rsvp")
def rsvp(slug: str, token: str, body: RsvpIn, db: Session = Depends(get_db)):
    limiter.check(f"rsvp:{token[:32]}", 30)
    g = invitee(db, replying(db, slug), token, lock=True)
    if body.attending and body.count < 1:
        raise HTTPException(422, "Choose at least one attendee")
    if body.attending and body.count > g.seats:
        raise HTTPException(422, f"This invitation is for up to {g.seats} people")
    count = body.count if body.attending else 0
    names = [n.strip() for n in body.names if n.strip()][:count] if g.ask_names else []
    row = g.rsvp or Rsvp(guest_id=g.id)
    row.attending, row.count, row.names, row.message = body.attending, count, names, body.message
    g.rsvp = row
    db.commit()
    db.refresh(g)
    return own_record(g)


def room(db: Session, model, w: Wedding):
    limiter.check(f"{model.__tablename__}:{w.id}", 200)
    if db.scalar(select(func.count(model.id)).where(model.wedding_id == w.id)) >= 2000:
        raise HTTPException(409, "This invitation cannot take more messages")


@router.post("/public/{slug}/wishes", status_code=201)
def wish(slug: str, body: WishIn, db: Session = Depends(get_db)):
    w = replying(db, slug, lock=True)
    room(db, GuestMessage, w)
    guest_id = invitee(db, w, body.token).id if body.token else None
    db.add(GuestMessage(wedding_id=w.id, guest_id=guest_id, name=body.name, text=body.text))
    db.commit()
    return {"wishes": wishes(db, w)}


@router.post("/public/{slug}/gifts", status_code=201)
def gift(slug: str, body: GiftIn, db: Session = Depends(get_db)):
    w = replying(db, slug, lock=True)
    room(db, Blessing, w)
    if body.amount is None and not body.message:
        raise HTTPException(422, "Add a message or an amount")
    guest_id = invitee(db, w, body.token).id if body.token else None
    db.add(Blessing(wedding_id=w.id, guest_id=guest_id, name=body.name, amount=body.amount, currency=body.currency, message=body.message))
    db.commit()
    return {"verification_status": "unverified"}
