import uuid
from datetime import datetime, timezone
from fastapi import APIRouter, Depends, File, Form, HTTPException, Query, Response, UploadFile
from sqlalchemy import func, select
from sqlalchemy.exc import IntegrityError
from sqlalchemy.orm import Session
from app.api.deps import require_admin
from app.api.v1.orders import payment_settings, view
from app.core.db import get_db
from app.models import AuditLog, Order, PaymentTransaction, Plan, SiteSetting, User, Wedding
from app.schemas.commerce import Approve, Price, Rejection
from app.services import payments
from app.services.storage import get_storage
from app.services.uploads import MAX_BYTES, process

router = APIRouter(prefix="/admin", tags=["admin"], dependencies=[Depends(require_admin)])


@router.get("/summary")
def summary(db: Session = Depends(get_db)):
    counts = dict(db.execute(select(Order.status, func.count()).group_by(Order.status)).all())
    return {"users": db.scalar(select(func.count(User.id))), "weddings": db.scalar(select(func.count(Wedding.id))),
            "published": db.scalar(select(func.count(Wedding.id)).where(Wedding.published_at.is_not(None))),
            "waiting": counts.get("submitted", 0), "paid": counts.get("paid", 0),
            "revenueUsd": float(db.scalar(select(func.coalesce(func.sum(PaymentTransaction.amount_usd), 0))))}


@router.get("/orders")
def orders(status: str = Query("submitted", pattern="^(pending|submitted|paid|rejected|cancelled)$"), page: int = Query(1, ge=1),
           page_size: int = Query(50, ge=1, le=100), db: Session = Depends(get_db)):
    query = select(Order).where(Order.status == status)
    total = db.scalar(select(func.count()).select_from(query.subquery()))
    rows = db.scalars(query.order_by(Order.created_at.desc()).offset((page - 1) * page_size).limit(page_size))
    items = [{**view(o), "email": db.scalar(select(User.email).where(User.id == o.user_id)), "hasProof": bool(o.proof_key)} for o in rows]
    return {"items": items, "total": total, "page": page, "page_size": page_size}


def waiting(db: Session, order_id: uuid.UUID) -> Order:
    order = db.scalar(select(Order).where(Order.id == order_id).with_for_update())
    if not order:
        raise HTTPException(404, "Order not found")
    if order.status != "submitted":
        raise HTTPException(409, "This order is not waiting for review")
    return order


@router.get("/orders/{order_id}/proof")
def proof(order_id: uuid.UUID, db: Session = Depends(get_db)):
    order = db.get(Order, order_id)
    if not order or not order.proof_key:
        raise HTTPException(404, "No screenshot")
    return Response(get_storage().get(order.proof_key), media_type="image/webp", headers={"X-Content-Type-Options": "nosniff"})


@router.post("/orders/{order_id}/approve")
def approve(order_id: uuid.UUID, body: Approve, admin: User = Depends(require_admin), db: Session = Depends(get_db)):
    order = waiting(db, order_id)
    wedding = db.get(Wedding, order.wedding_id) if order.wedding_id else None
    if not wedding:
        raise HTTPException(409, "The wedding for this order was deleted. Reject it and refund the payer.")
    order.status, order.reviewed_at = "paid", datetime.now(timezone.utc)
    order.transactions.append(PaymentTransaction(reference=body.reference, amount_usd=order.amount_usd, confirmed_by=admin.id))
    wedding.plan_code = order.plan_code
    db.add(AuditLog(user_id=admin.id, action="order.approved", detail={"order": order.code}))
    try:
        db.commit()
    except IntegrityError:
        db.rollback()
        raise HTTPException(409, "That bank transaction number was already used for another order") from None
    return view(order)


@router.post("/orders/{order_id}/reject")
def reject(order_id: uuid.UUID, body: Rejection, admin: User = Depends(require_admin), db: Session = Depends(get_db)):
    order = waiting(db, order_id)
    order.status, order.review_note, order.reviewed_at = "rejected", body.note, datetime.now(timezone.utc)
    db.add(AuditLog(user_id=admin.id, action="order.rejected", detail={"order": order.code}))
    db.commit()
    return view(order)


@router.get("/payment-settings")
def read_settings(db: Session = Depends(get_db)):
    value = payment_settings(db) or {}
    khqr = value.get("khqr") or {}
    return {"configured": bool(value), **{k: value.get(k, "") for k in ("recipient", "bank", "note")},
            "accountId": khqr.get("account_id", ""), "qrName": khqr.get("name", ""), "hasToken": payments.has_credentials(), "automatic": payments.automatic(db)}


@router.post("/bakong-test")
def bakong_test(db: Session = Depends(get_db)):
    result = payments.diagnose(db)
    db.commit()
    return {"result": result}


@router.post("/payment-settings")
def save_settings(recipient: str = Form(min_length=1, max_length=100), bank: str = Form(min_length=1, max_length=80), note: str = Form("", max_length=300),
                  file: UploadFile | None = File(None), admin: User = Depends(require_admin), db: Session = Depends(get_db)):
    row = db.scalar(select(SiteSetting).where(SiteSetting.key == "payment").with_for_update())
    old = row.value.get("qr_key") if row else None
    key = old
    khqr = row.value.get("khqr") if row else None
    if file:
        raw = file.file.read(MAX_BYTES + 1)
        data, content_type, extension = process("qr", raw)
        khqr = payments.read_khqr_image(data)  # None if unreadable: payments then stay manual
        key = f"site/khqr-{uuid.uuid4().hex}.{extension}"
        get_storage().put(key, data, content_type)
    if not key:
        raise HTTPException(422, "Upload the KHQR image")
    value = {"recipient": recipient.strip(), "bank": bank.strip(), "note": note.strip(), "qr_key": key, "khqr": khqr}
    if row:
        row.value = value
    else:
        db.add(SiteSetting(key="payment", value=value))
    # Changing where money goes is the most sensitive action in the product; keep a trace.
    db.add(AuditLog(user_id=admin.id, action="payment.settings_changed", detail={"new_image": key != old}))
    db.commit()
    if old and old != key:
        get_storage().delete(old)
    return {"configured": True, "readable": bool(khqr)}


@router.put("/plans/{code}")
def price(code: str, body: Price, admin: User = Depends(require_admin), db: Session = Depends(get_db)):
    plan = db.scalar(select(Plan).where(Plan.code == code))
    if not plan or not plan.content["limits"]["publish"]:
        raise HTTPException(404, "Plan not found")
    plan.price_usd = body.price_usd
    db.add(AuditLog(user_id=admin.id, action="plan.price_changed", detail={"plan": code, "price": str(body.price_usd)}))
    db.commit()
    return {"id": code, "price_usd": float(plan.price_usd)}
