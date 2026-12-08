"""Automatic payment detection. A plan is unlocked only when Bakong reports a successful transfer of the exact
amount, in US dollars, to our account, for a KHQR that this server generated for that order."""
import io
import logging
import secrets
import time
import uuid
from datetime import datetime, timedelta, timezone
from decimal import Decimal, InvalidOperation
import segno
import zxingcpp
from PIL import Image
from sqlalchemy import select
from sqlalchemy.exc import IntegrityError
from sqlalchemy.orm import Session
from app.core.config import settings
from app.models import AuditLog, Order, PaymentAttempt, PaymentTransaction, Plan, SiteSetting, Wedding
from app.services import bakong, khqr
from app.services.notify import tell_operator

QR_MINUTES = 30
log = logging.getLogger("uvicorn.error")


def now() -> datetime:
    return datetime.now(timezone.utc)


def setting(db: Session, key: str) -> dict:
    row = db.scalar(select(SiteSetting).where(SiteSetting.key == key))
    return row.value if row else {}


def has_credentials() -> bool:
    return bool(settings.bakong_token or settings.bakong_email)


def automatic(db: Session) -> bool:
    return has_credentials() and bool(setting(db, "payment").get("khqr"))


def read_khqr_image(data: bytes) -> dict | None:
    try:
        with Image.open(io.BytesIO(data)) as image:
            base = image.convert("RGB")
        for scale in (1, 2):
            found = zxingcpp.read_barcodes(base.resize((base.width * scale, base.height * scale)) if scale > 1 else base)
            for code in found:
                try:
                    return khqr.template_from(code.text)
                except ValueError:
                    continue
    except Exception:
        log.warning("Could not read the uploaded KHQR")
    return None


def qr_png(text: str) -> bytes:
    out = io.BytesIO()
    segno.make(text, error="m").save(out, kind="png", scale=8, border=4)
    return out.getvalue()


def ensure_qr(db: Session, order: Order) -> bool:
    """Gives the order a KHQR with a useful amount of time left. Older codes stay watched."""
    template = setting(db, "payment").get("khqr")
    if not (has_credentials() and template):
        return False
    if order.attempts and order.attempts[-1].expires_at > now() + timedelta(minutes=3):
        return True
    created = int(time.time() * 1000) + secrets.randbelow(1000)
    expires = created + QR_MINUTES * 60_000
    text = khqr.build(template, order.amount_usd, order.code, created, expires)
    order.attempts.append(PaymentAttempt(khqr=text, md5=khqr.md5(text), account_id=template["account_id"],
                                         expires_at=datetime.fromtimestamp(expires / 1000, timezone.utc)))
    db.flush()
    return True


def ask(db: Session, md5: str) -> dict | None:
    """One question to Bakong, renewing an expired token once if an email is configured."""
    token = setting(db, "bakong").get("token") or settings.bakong_token
    try:
        if not token:
            raise bakong.Unavailable("token")
        return bakong.check_md5(md5, token)
    except bakong.Unavailable as error:
        if error.kind != "token" or not settings.bakong_email:
            raise
    token = bakong.renew(settings.bakong_email)
    row = db.scalar(select(SiteSetting).where(SiteSetting.key == "bakong"))
    if row:
        row.value = {"token": token}
    else:
        db.add(SiteSetting(key="bakong", value={"token": token}))
    db.commit()
    return bakong.check_md5(md5, token)


def matches(order: Order, attempt: PaymentAttempt, data: dict) -> bool:
    try:
        amount = Decimal(str(data.get("amount")))
    except InvalidOperation:
        return False
    return (str(data.get("currency", "")).upper() == "USD" and amount == order.amount_usd
            and str(data.get("toAccountId", "")).lower() == attempt.account_id.lower() and bool(data.get("hash")))


def settle(db: Session, order_id: uuid.UUID, attempt_id: uuid.UUID, data: dict) -> bool:
    order = db.scalar(select(Order).where(Order.id == order_id).with_for_update().execution_options(populate_existing=True))
    attempt = db.get(PaymentAttempt, attempt_id)
    if not order or order.status == "paid":
        db.rollback()
        return False
    if not matches(order, attempt, data):
        note = "A payment was found but its details do not match this order. We will check it by hand."
        if order.review_note != note:
            order.review_note = note
            db.add(AuditLog(user_id=None, action="payment.mismatch", detail={"order": order.code}))
            db.commit()
            tell_operator(f"WedKhmer: a payment for order {order.code} does not match. Check the bank.")
        else:
            db.rollback()
        return False
    try:
        order.status, order.reviewed_at, order.review_note = "paid", now(), ""
        order.transactions.append(PaymentTransaction(provider="bakong", reference=str(data["hash"])[:100], amount_usd=order.amount_usd))
        db.flush()
        wedding = db.get(Wedding, order.wedding_id) if order.wedding_id else None
        if wedding:
            rank = {p.code: p.sort_order for p in db.scalars(select(Plan))}
            if rank.get(wedding.plan_code, -1) < rank[order.plan_code]:  # never downgrade
                wedding.plan_code = order.plan_code
        db.add(AuditLog(user_id=order.user_id, action="order.paid_automatically", detail={"order": order.code}))
        db.commit()
    except IntegrityError:  # this bank transaction already paid for something
        db.rollback()
        return False
    tell_operator(f"WedKhmer: order {order.code} (${order.amount_usd}) was paid and unlocked automatically."
                  + ("" if wedding else " Its wedding was deleted: refund it."))
    return True


def check_attempt(db: Session, attempt_id: uuid.UUID, min_gap: int = 3) -> None:
    attempt = db.scalar(select(PaymentAttempt).where(PaymentAttempt.id == attempt_id).with_for_update(skip_locked=True))
    if not attempt or (attempt.checked_at and attempt.checked_at > now() - timedelta(seconds=min_gap)):
        db.rollback()
        return
    attempt.checked_at = now()
    order_id, digest = attempt.order_id, attempt.md5
    db.commit()  # no lock is held while waiting for the bank
    data = ask(db, digest)
    if data is not None:
        settle(db, order_id, attempt_id, data)


def check_order(db: Session, order_id: uuid.UUID) -> bool:
    """False when Bakong could not be asked. Never changes anything in that case."""
    if not automatic(db):
        return False
    attempts = list(db.scalars(select(PaymentAttempt.id).join(Order, Order.id == PaymentAttempt.order_id).where(
        Order.id == order_id, Order.status != "paid", PaymentAttempt.created_at > now() - timedelta(hours=24))
        .order_by(PaymentAttempt.created_at.desc()).limit(3)))
    try:
        for attempt_id in attempts:
            check_attempt(db, attempt_id)
    except bakong.Unavailable as error:
        db.rollback()
        log.warning("Bakong check failed: %s", error.kind)
        return False
    return True


def sweep(db: Session) -> None:
    """Catches payments from people who closed the page. Recent codes every pass, older ones every five minutes, for a day."""
    if not automatic(db):
        return
    rows = db.execute(select(PaymentAttempt.id, PaymentAttempt.created_at, PaymentAttempt.checked_at).join(Order, Order.id == PaymentAttempt.order_id)
                      .where(Order.status != "paid", PaymentAttempt.created_at > now() - timedelta(hours=24))
                      .order_by(PaymentAttempt.checked_at.asc().nulls_first()).limit(200)).all()
    due = [i for i, made, seen in rows if made > now() - timedelta(minutes=40) or not seen or seen < now() - timedelta(minutes=5)]
    try:
        for attempt_id in due[:40]:
            check_attempt(db, attempt_id, 10)
    except bakong.Unavailable as error:
        db.rollback()
        log.warning("Bakong check failed: %s", error.kind)


def diagnose(db: Session) -> str:
    """ok, no_token, no_khqr, token, blocked, network or response."""
    if not has_credentials():
        return "no_token"
    try:
        ask(db, "0" * 32)  # a payment that cannot exist: "not found" proves the connection and token work
    except bakong.Unavailable as error:
        return error.kind
    return "ok" if setting(db, "payment").get("khqr") else "no_khqr"
