from datetime import datetime, timezone
from fastapi import Cookie, Depends, HTTPException
from sqlalchemy import select
from sqlalchemy.orm import Session
from app.core.db import get_db
from app.core.security import digest
from app.models import User, UserSession

COOKIE = "wk_session"


def optional_user(wk_session: str | None = Cookie(None), db: Session = Depends(get_db)) -> User | None:
    if wk_session:
        user = db.scalar(select(User).join(UserSession, UserSession.user_id == User.id).where(
            UserSession.token_hash == digest(wk_session), UserSession.expires_at > datetime.now(timezone.utc)))
        if user:
            return user
    return None


def current_user(user: User | None = Depends(optional_user)) -> User:
    if user:
        return user
    raise HTTPException(401, "Sign in to continue")


def require_admin(user: User = Depends(current_user)) -> User:
    if user.role != "admin":
        raise HTTPException(403, "Administrator access is required")
    return user
