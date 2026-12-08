import uuid
from datetime import datetime
from decimal import Decimal
from sqlalchemy import CheckConstraint, DateTime, Numeric, String, UniqueConstraint
from sqlalchemy.dialects.postgresql import JSONB
from sqlalchemy.orm import Mapped, mapped_column, relationship
from app.models.account import owner
from app.models.base import Entity


class Order(Entity):
    __tablename__ = "orders"
    __table_args__ = (CheckConstraint("status in ('pending','submitted','paid','rejected','cancelled')", name="status"),
                      CheckConstraint("amount_usd > 0", name="amount_positive"))
    user_id: Mapped[uuid.UUID | None] = owner("users", "SET NULL", nullable=True)
    wedding_id: Mapped[uuid.UUID | None] = owner("weddings", "SET NULL", nullable=True)
    code: Mapped[str] = mapped_column(String(16), unique=True)
    plan_code: Mapped[str] = mapped_column(String(32))
    amount_usd: Mapped[Decimal] = mapped_column(Numeric(8, 2))  # copied at order time
    status: Mapped[str] = mapped_column(String(12), default="pending", index=True)
    payer_name: Mapped[str] = mapped_column(String(100), default="")
    bank_reference: Mapped[str] = mapped_column(String(60), default="")  # as reported by the payer
    proof_key: Mapped[str | None] = mapped_column(String(300))
    review_note: Mapped[str] = mapped_column(String(300), default="")
    submitted_at: Mapped[datetime | None] = mapped_column(DateTime(timezone=True))
    reviewed_at: Mapped[datetime | None] = mapped_column(DateTime(timezone=True))
    attempts: Mapped[list["PaymentAttempt"]] = relationship(cascade="all, delete-orphan", order_by="PaymentAttempt.created_at")
    transactions: Mapped[list["PaymentTransaction"]] = relationship(cascade="all, delete-orphan")


class PaymentTransaction(Entity):
    """Money that a person has confirmed arriving. Never created from the payer's claim alone."""
    __tablename__ = "payment_transactions"
    __table_args__ = (UniqueConstraint("provider", "reference"),)
    order_id: Mapped[uuid.UUID] = owner("orders")
    provider: Mapped[str] = mapped_column(String(24), default="manual_khqr")
    reference: Mapped[str] = mapped_column(String(100))
    amount_usd: Mapped[Decimal] = mapped_column(Numeric(8, 2))
    confirmed_by: Mapped[uuid.UUID | None] = owner("users", "SET NULL", nullable=True)


class PaymentAttempt(Entity):
    """One dynamic KHQR shown to a payer. Bakong identifies the payment by the MD5 of its text."""
    __tablename__ = "payment_attempts"
    order_id: Mapped[uuid.UUID] = owner("orders")
    khqr: Mapped[str] = mapped_column(String(512))
    md5: Mapped[str] = mapped_column(String(32), unique=True)
    account_id: Mapped[str] = mapped_column(String(64))
    expires_at: Mapped[datetime] = mapped_column(DateTime(timezone=True))
    checked_at: Mapped[datetime | None] = mapped_column(DateTime(timezone=True))


class SiteSetting(Entity):
    __tablename__ = "site_settings"
    key: Mapped[str] = mapped_column(String(40), unique=True)
    value: Mapped[dict] = mapped_column(JSONB)
