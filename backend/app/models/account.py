import uuid
from datetime import datetime
from sqlalchemy import CheckConstraint, DateTime, ForeignKey, String
from sqlalchemy.dialects.postgresql import JSONB
from sqlalchemy.orm import Mapped, mapped_column
from app.models.base import Entity


def owner(table: str, ondelete: str = "CASCADE", **kw):
    return mapped_column(ForeignKey(f"{table}.id", ondelete=ondelete), index=True, **kw)


class User(Entity):
    __tablename__ = "users"
    __table_args__ = (CheckConstraint("role in ('user','admin')", name="role"),)
    email: Mapped[str] = mapped_column(String(254), unique=True)
    name: Mapped[str] = mapped_column(String(100))
    password_hash: Mapped[str] = mapped_column(String(255))
    role: Mapped[str] = mapped_column(String(16), default="user")


class UserSession(Entity):
    __tablename__ = "user_sessions"
    user_id: Mapped[uuid.UUID] = owner("users")
    token_hash: Mapped[str] = mapped_column(String(64), unique=True)
    expires_at: Mapped[datetime] = mapped_column(DateTime(timezone=True))


class PasswordReset(Entity):
    __tablename__ = "password_resets"
    user_id: Mapped[uuid.UUID] = owner("users")
    token_hash: Mapped[str] = mapped_column(String(64), unique=True)
    expires_at: Mapped[datetime] = mapped_column(DateTime(timezone=True))


class AuditLog(Entity):
    __tablename__ = "audit_logs"
    user_id: Mapped[uuid.UUID | None] = owner("users", "SET NULL", nullable=True)
    action: Mapped[str] = mapped_column(String(64), index=True)
    detail: Mapped[dict] = mapped_column(JSONB, default=dict)  # identifiers only, never personal data
