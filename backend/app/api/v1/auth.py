import logging
from datetime import datetime, timedelta, timezone
from fastapi import APIRouter, Cookie, Depends, HTTPException, Request, Response
from sqlalchemy import delete, select
from sqlalchemy.exc import IntegrityError
from sqlalchemy.orm import Session
from app.api.deps import COOKIE, current_user, optional_user
from app.core.config import settings
from app.core.db import get_db
from app.core.security import digest, hasher, limiter, new_token, verify_password
from app.models import AuditLog, Media, Order, PasswordReset, User, UserSession, Wedding
from app.schemas.account import Credentials, DeleteAccount, Forgot, Register, Reset, UserOut
from app.services.weddings import delete_files

router = APIRouter(prefix="/auth", tags=["auth"])
log = logging.getLogger("uvicorn.error")


def client(request: Request) -> str:
    return request.client.host if request.client else "unknown"


def start_session(db: Session, response: Response, user: User):
    token = new_token()
    age = timedelta(days=settings.session_days)
    db.add(UserSession(user_id=user.id, token_hash=digest(token), expires_at=datetime.now(timezone.utc) + age))
    db.commit()
    response.set_cookie(COOKIE, token, max_age=int(age.total_seconds()), httponly=True, secure=settings.cookie_secure, samesite="lax", path="/")


def out(user: User) -> UserOut:
    return UserOut(id=user.id, name=user.name, email=user.email, role=user.role)


@router.post("/register", response_model=UserOut, status_code=201)
def register(body: Register, request: Request, response: Response, db: Session = Depends(get_db)):
    limiter.check(f"register:{client(request)}", 100)
    user = User(email=body.email.lower(), name=body.name, password_hash=hasher.hash(body.password))
    db.add(user)
    try:
        db.flush()
    except IntegrityError:
        db.rollback()
        raise HTTPException(409, "An account with this email already exists") from None
    db.add(AuditLog(user_id=user.id, action="user.registered"))
    start_session(db, response, user)
    return out(user)


@router.post("/login", response_model=UserOut)
def login(body: Credentials, request: Request, response: Response, db: Session = Depends(get_db)):
    limiter.check(f"login:{body.email.lower()}", 8)
    limiter.check(f"login-ip:{client(request)}", 300)
    user = db.scalar(select(User).where(User.email == body.email.lower()))
    if not verify_password(user.password_hash if user else None, body.password):
        raise HTTPException(401, "Email or password is not correct")
    db.add(AuditLog(user_id=user.id, action="user.login"))
    start_session(db, response, user)
    return out(user)


@router.post("/logout", status_code=204)
def logout(response: Response, wk_session: str | None = Cookie(None), db: Session = Depends(get_db)):
    if wk_session:
        db.execute(delete(UserSession).where(UserSession.token_hash == digest(wk_session)))
        db.commit()
    response.delete_cookie(COOKIE, path="/")


@router.get("/session")
def session(user: User | None = Depends(optional_user)):
    """Like /me, but being signed out is a normal answer rather than an error."""
    return {"user": out(user) if user else None}


@router.get("/me", response_model=UserOut)
def me(user: User = Depends(current_user)):
    return out(user)


@router.delete("/me", status_code=204)
def delete_account(body: DeleteAccount, response: Response, user: User = Depends(current_user), db: Session = Depends(get_db)):
    limiter.check(f"delete:{user.id}", 8)
    if not verify_password(user.password_hash, body.password):
        raise HTTPException(403, "The password is not correct")
    keys = list(db.scalars(select(Media.storage_key).join(Wedding, Media.wedding_id == Wedding.id).where(Wedding.user_id == user.id)))
    # Order records stay for the accounts, stripped of anything personal.
    for order in db.scalars(select(Order).where(Order.user_id == user.id)):
        if order.proof_key:
            keys.append(order.proof_key)
        order.proof_key, order.payer_name, order.user_id = None, "", None
        if order.status in ("pending", "submitted", "rejected"):
            order.status = "cancelled"
    db.add(AuditLog(user_id=None, action="user.deleted"))
    db.delete(user)
    db.commit()
    delete_files(keys)
    response.delete_cookie(COOKIE, path="/")


@router.post("/forgot-password", status_code=202)
def forgot(body: Forgot, request: Request, db: Session = Depends(get_db)):
    limiter.check(f"forgot:{body.email.lower()}", 5)
    limiter.check(f"forgot-ip:{client(request)}", 100)
    user = db.scalar(select(User).where(User.email == body.email.lower()))
    if user:
        token = new_token()
        db.add(PasswordReset(user_id=user.id, token_hash=digest(token), expires_at=datetime.now(timezone.utc) + timedelta(minutes=30)))
        db.commit()
        # No email provider is connected yet. The link is shown only on a developer's own machine.
        if settings.environment == "development":
            log.warning("Password reset link (development only): %s/reset-password#%s", settings.site_url, token)
    # The same answer whether or not the account exists.
    return {"accepted": True, "emailConfigured": False}


@router.post("/reset-password", status_code=204)
def reset(body: Reset, request: Request, db: Session = Depends(get_db)):
    limiter.check(f"reset-ip:{client(request)}", 100)
    row = db.scalar(select(PasswordReset).where(PasswordReset.token_hash == digest(body.token), PasswordReset.expires_at > datetime.now(timezone.utc)).with_for_update())
    if not row:
        raise HTTPException(400, "This reset link is not valid or has expired")
    user = db.get(User, row.user_id)
    user.password_hash = hasher.hash(body.password)
    db.execute(delete(PasswordReset).where(PasswordReset.user_id == user.id))
    db.execute(delete(UserSession).where(UserSession.user_id == user.id))
    db.add(AuditLog(user_id=user.id, action="user.password_reset"))
    db.commit()
