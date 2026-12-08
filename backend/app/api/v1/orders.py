import secrets
import uuid
from datetime import datetime, timezone
from fastapi import APIRouter, BackgroundTasks, Depends, File, Form, HTTPException, Response, UploadFile
from sqlalchemy import select
from sqlalchemy.orm import Session
from app.api.deps import current_user
from app.core.db import get_db
from app.core.security import limiter
from app.models import AuditLog, Order, Plan, SiteSetting, User
from app.schemas.commerce import OrderIn
from app.services import payments, plans, weddings as service
from app.services.notify import tell_operator
from app.services.storage import get_storage
from app.services.uploads import MAX_BYTES, process

router = APIRouter(tags=["orders"])


def payment_settings(db: Session) -> dict | None:
    row = db.scalar(select(SiteSetting).where(SiteSetting.key == "payment"))
    return row.value if row and row.value.get("qr_key") else None


def view(order: Order) -> dict:
    return {"id": str(order.id), "code": order.code, "plan": order.plan_code, "amountUsd": float(order.amount_usd), "status": order.status,
            "payerName": order.payer_name, "bankReference": order.bank_reference, "note": order.review_note,
            "weddingId": str(order.wedding_id) if order.wedding_id else None, "createdAt": order.created_at.isoformat(),
            "submittedAt": order.submitted_at.isoformat() if order.submitted_at else None,
            "qrExpiresAt": order.attempts[-1].expires_at.isoformat() if order.attempts else None}


def mine(db: Session, order_id: uuid.UUID, user: User) -> Order:
    order = db.scalar(select(Order).where(Order.id == order_id, Order.user_id == user.id).with_for_update())
    if not order:
        raise HTTPException(404, "Order not found")
    return order


@router.get("/payment-info")
def info(user: User = Depends(current_user), db: Session = Depends(get_db)):
    value = payment_settings(db)
    if not value:
        return {"configured": False}
    return {"configured": True, "automatic": payments.automatic(db), **{k: value.get(k, "") for k in ("recipient", "bank", "note")}, "version": value["qr_key"][-12:]}


@router.get("/payment-info/qr")
def qr(user: User = Depends(current_user), db: Session = Depends(get_db)):
    value = payment_settings(db)
    if not value:
        raise HTTPException(404, "Payments are not set up yet")
    return Response(get_storage().get(value["qr_key"]), media_type="image/png", headers={"X-Content-Type-Options": "nosniff"})


@router.get("/weddings/{wedding_id}/checkout")
def checkout(wedding_id: uuid.UUID, user: User = Depends(current_user), db: Session = Depends(get_db)):
    """Everything the checkout page needs, priced by the server."""
    w = service.owned(db, wedding_id, user.id)
    need, have = plans.required(db, w), plans.paid(db, w)
    options = [{"plan": p.code, "amountUsd": float(p.price_usd - (have.price_usd if have else 0))}
               for p in plans.all_plans(db) if p.sort_order >= need.sort_order and p.content["limits"]["publish"] and (not have or p.sort_order > have.sort_order)]
    latest = db.scalar(select(Order).where(Order.wedding_id == w.id, Order.status != "cancelled").order_by(Order.created_at.desc()).limit(1))
    return {"required": need.code, "paid": have.code if have else None, "covered": bool(have and have.sort_order >= need.sort_order),
            "options": [o for o in options if o["amountUsd"] > 0], "order": view(latest) if latest else None}


@router.post("/weddings/{wedding_id}/orders", status_code=201)
def create(wedding_id: uuid.UUID, body: OrderIn, user: User = Depends(current_user), db: Session = Depends(get_db)):
    limiter.check(f"order:{user.id}", 20)
    w = service.owned(db, wedding_id, user.id, lock=True)
    if not payment_settings(db):
        raise HTTPException(503, "Payments are not set up yet")
    need, have = plans.required(db, w), plans.paid(db, w)
    plan = db.scalar(select(Plan).where(Plan.code == body.plan))
    if not plan or not plan.content["limits"]["publish"] or plan.sort_order < need.sort_order or (have and plan.sort_order <= have.sort_order):
        raise HTTPException(422, "That plan does not fit this wedding")
    amount = plan.price_usd - (have.price_usd if have else 0)  # upgrades pay the difference
    if amount <= 0:
        raise HTTPException(422, "Nothing to pay for that plan")
    same = db.scalar(select(Order).where(Order.wedding_id == w.id, Order.status == "pending", Order.plan_code == plan.code, Order.amount_usd == amount))
    if same:
        payments.ensure_qr(db, same)
        db.commit()
        return view(same)
    for old in db.scalars(select(Order).where(Order.wedding_id == w.id, Order.status.in_(("pending", "submitted", "rejected")))):
        if old.status == "submitted":
            raise HTTPException(409, "A payment is already waiting for review")
        old.status = "cancelled"
    code = "WK" + "".join(secrets.choice("23456789ABCDEFGHJKMNPQRSTUVWXYZ") for _ in range(7))
    order = Order(user_id=user.id, wedding_id=w.id, code=code, plan_code=plan.code, amount_usd=amount)
    db.add(order)
    db.flush()
    payments.ensure_qr(db, order)
    db.commit()
    return view(order)


@router.post("/orders/{order_id}/qr")
def new_qr(order_id: uuid.UUID, user: User = Depends(current_user), db: Session = Depends(get_db)):
    limiter.check(f"qr:{user.id}", 30)
    order = mine(db, order_id, user)
    if order.status not in ("pending", "rejected"):
        raise HTTPException(409, "This order can no longer be changed")
    if not payments.ensure_qr(db, order):
        raise HTTPException(503, "Automatic payment is not available")
    db.commit()
    return view(order)


@router.get("/orders/{order_id}/qr.png")
def qr_image(order_id: uuid.UUID, user: User = Depends(current_user), db: Session = Depends(get_db)):
    order = mine(db, order_id, user)
    if not order.attempts:
        raise HTTPException(404, "No payment code")
    return Response(payments.qr_png(order.attempts[-1].khqr), media_type="image/png",
                    headers={"X-Content-Type-Options": "nosniff", "Content-Disposition": f'inline; filename="khqr-{order.code}.png"'})


@router.get("/orders/{order_id}/status")
def status(order_id: uuid.UUID, user: User = Depends(current_user), db: Session = Depends(get_db)):
    """Polled by the checkout page. Asks Bakong (throttled) and returns the order as it now stands."""
    order = db.scalar(select(Order).where(Order.id == order_id, Order.user_id == user.id))
    if not order:
        raise HTTPException(404, "Order not found")
    reachable = payments.check_order(db, order.id)
    db.refresh(order)
    return {**view(order), "bankReachable": reachable}


@router.post("/orders/{order_id}/proof")
def proof(order_id: uuid.UUID, background: BackgroundTasks, payer_name: str = Form(min_length=1, max_length=100),
          bank_reference: str = Form("", max_length=60), file: UploadFile = File(), user: User = Depends(current_user), db: Session = Depends(get_db)):
    """The payer's evidence. It only queues the order for a person to check; it never marks anything as paid."""
    limiter.check(f"proof:{user.id}", 10)
    order = mine(db, order_id, user)
    if order.status not in ("pending", "rejected"):
        raise HTTPException(409, "This order can no longer be changed")
    data, content_type, extension = process("image", file.file.read(MAX_BYTES + 1))
    old, order.proof_key = order.proof_key, f"proofs/{order.id}/{uuid.uuid4().hex}.{extension}"
    get_storage().put(order.proof_key, data, content_type)
    order.payer_name, order.bank_reference = payer_name.strip(), bank_reference.strip()
    order.status, order.submitted_at, order.review_note = "submitted", datetime.now(timezone.utc), ""
    db.add(AuditLog(user_id=user.id, action="order.submitted", detail={"order": order.code}))
    db.commit()
    if old:
        get_storage().delete(old)
    background.add_task(tell_operator, f"WedKhmer: order {order.code} (${order.amount_usd}) is waiting for review.")
    return view(order)
