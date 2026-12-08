import uuid
from decimal import Decimal
from sqlalchemy import CheckConstraint, Numeric, String
from sqlalchemy.dialects.postgresql import JSONB
from sqlalchemy.orm import Mapped, mapped_column, relationship
from app.models.account import owner
from app.models.base import Entity


class Guest(Entity):
    __tablename__ = "guests"
    __table_args__ = (CheckConstraint("seats between 1 and 50", name="seats"),)
    wedding_id: Mapped[uuid.UUID] = owner("weddings")
    name: Mapped[str] = mapped_column(String(100))
    household: Mapped[str] = mapped_column(String(100), default="")
    phone: Mapped[str] = mapped_column(String(30), default="")
    email: Mapped[str] = mapped_column(String(254), default="")
    seats: Mapped[int] = mapped_column(default=1)
    language: Mapped[str] = mapped_column(String(2), default="km")
    category: Mapped[str] = mapped_column(String(60), default="")
    ask_names: Mapped[bool] = mapped_column(default=False)
    # Random capability for the personal link. Stored readable because the couple must be able to copy it again.
    token: Mapped[str] = mapped_column(String(32), unique=True)
    rsvp: Mapped["Rsvp | None"] = relationship(cascade="all, delete-orphan", lazy="selectin")


class Rsvp(Entity):
    __tablename__ = "rsvps"
    guest_id: Mapped[uuid.UUID] = owner("guests", unique=True)
    attending: Mapped[bool]
    count: Mapped[int] = mapped_column(default=0)
    names: Mapped[list] = mapped_column(JSONB, default=list)
    message: Mapped[str] = mapped_column(String(500), default="")


class GuestMessage(Entity):
    __tablename__ = "guest_messages"
    wedding_id: Mapped[uuid.UUID] = owner("weddings")
    guest_id: Mapped[uuid.UUID | None] = owner("guests", "SET NULL", nullable=True)
    name: Mapped[str] = mapped_column(String(80))
    text: Mapped[str] = mapped_column(String(500))
    hidden: Mapped[bool] = mapped_column(default=False)


class Blessing(Entity):
    """A guest's own report of a gift. It is not evidence of payment."""
    __tablename__ = "blessings"
    __table_args__ = (CheckConstraint("verification_status in ('unverified','verified')", name="verification"),
                      CheckConstraint("currency in ('USD','KHR')", name="currency"))
    wedding_id: Mapped[uuid.UUID] = owner("weddings")
    guest_id: Mapped[uuid.UUID | None] = owner("guests", "SET NULL", nullable=True)
    name: Mapped[str] = mapped_column(String(80))
    amount: Mapped[Decimal | None] = mapped_column(Numeric(14, 2))
    currency: Mapped[str] = mapped_column(String(3), default="USD")
    message: Mapped[str] = mapped_column(String(500), default="")
    verification_status: Mapped[str] = mapped_column(String(12), default="unverified")
