import uuid
from datetime import date, datetime, time
from sqlalchemy import CheckConstraint, Date, DateTime, ForeignKey, String, Time, UniqueConstraint
from sqlalchemy.dialects.postgresql import JSONB
from sqlalchemy.orm import Mapped, mapped_column, relationship
from app.models.account import owner
from app.models.base import Entity


class Wedding(Entity):
    __tablename__ = "weddings"
    __table_args__ = (CheckConstraint("language in ('km','en','both')", name="language"),)
    user_id: Mapped[uuid.UUID] = owner("users")
    slug: Mapped[str] = mapped_column(String(200), index=True, default="")
    bride_name: Mapped[str] = mapped_column(String(80), default="")
    bride_name_km: Mapped[str] = mapped_column(String(80), default="")
    groom_name: Mapped[str] = mapped_column(String(80), default="")
    groom_name_km: Mapped[str] = mapped_column(String(80), default="")
    bride_parents: Mapped[str] = mapped_column(String(200), default="")
    groom_parents: Mapped[str] = mapped_column(String(200), default="")
    type: Mapped[str] = mapped_column(String(16), default="wedding")
    language: Mapped[str] = mapped_column(String(4), default="both")
    template_id: Mapped[uuid.UUID | None] = owner("templates", "SET NULL", nullable=True)
    message_en: Mapped[str] = mapped_column(String(600), default="")
    message_km: Mapped[str] = mapped_column(String(600), default="")
    appearance: Mapped[dict] = mapped_column(JSONB, default=dict)  # design-studio configuration
    music_preset: Mapped[str | None] = mapped_column(String(40))
    music_media_id: Mapped[uuid.UUID | None] = mapped_column(ForeignKey("media.id", ondelete="SET NULL", use_alter=True))
    qr_media_id: Mapped[uuid.UUID | None] = mapped_column(ForeignKey("media.id", ondelete="SET NULL", use_alter=True))
    qr_sample: Mapped[bool] = mapped_column(default=False)
    qr_recipient: Mapped[str] = mapped_column(String(100), default="")
    qr_bank: Mapped[str] = mapped_column(String(80), default="")
    qr_note: Mapped[str] = mapped_column(String(300), default="")
    version: Mapped[int] = mapped_column(default=1)
    plan_code: Mapped[str | None] = mapped_column(String(32))  # set only by a confirmed payment
    public_slug: Mapped[str | None] = mapped_column(String(220), unique=True)
    published: Mapped[dict | None] = mapped_column(JSONB(none_as_null=True))  # what guests see; edits wait until republished
    published_at: Mapped[datetime | None] = mapped_column(DateTime(timezone=True))
    published_version: Mapped[int | None]

    template = relationship("Template", lazy="joined")
    events: Mapped[list["WeddingEvent"]] = relationship(cascade="all, delete-orphan", order_by="WeddingEvent.position")
    photos: Mapped[list["WeddingPhoto"]] = relationship(cascade="all, delete-orphan", order_by="WeddingPhoto.position")
    music_media: Mapped["Media | None"] = relationship(foreign_keys=[music_media_id], post_update=True)


class WeddingEvent(Entity):
    __tablename__ = "wedding_events"
    wedding_id: Mapped[uuid.UUID] = owner("weddings")
    position: Mapped[int]
    name: Mapped[str] = mapped_column(String(160), default="")
    name_km: Mapped[str] = mapped_column(String(160), default="")
    event_date: Mapped[date | None] = mapped_column(Date, index=True)
    start_time: Mapped[time | None] = mapped_column(Time)
    end_time: Mapped[time | None] = mapped_column(Time)
    venue: Mapped[str] = mapped_column(String(160), default="")
    address: Mapped[str] = mapped_column(String(160), default="")
    maps_url: Mapped[str] = mapped_column(String(500), default="")
    description: Mapped[str] = mapped_column(String(500), default="")


class Media(Entity):
    __tablename__ = "media"
    wedding_id: Mapped[uuid.UUID] = owner("weddings")
    kind: Mapped[str] = mapped_column(String(8))
    storage_key: Mapped[str] = mapped_column(String(300), unique=True)
    content_type: Mapped[str] = mapped_column(String(40))
    size: Mapped[int]
    original_name: Mapped[str] = mapped_column(String(80), default="")


class WeddingPhoto(Entity):
    __tablename__ = "wedding_photos"
    __table_args__ = (CheckConstraint("(media_id is null) <> (sample_path is null)", name="one_source"),)
    wedding_id: Mapped[uuid.UUID] = owner("weddings")
    media_id: Mapped[uuid.UUID | None] = owner("media", nullable=True)
    sample_path: Mapped[str | None] = mapped_column(String(100))
    role: Mapped[str] = mapped_column(String(12))
    position: Mapped[int]


class Invitation(Entity):
    """Invitation revisions. Only private previews exist until publishing (Phase 4)."""
    __tablename__ = "invitations"
    __table_args__ = (UniqueConstraint("wedding_id", "revision"),)
    wedding_id: Mapped[uuid.UUID] = owner("weddings")
    revision: Mapped[int]
    status: Mapped[str] = mapped_column(String(16), default="preview")
    token_hash: Mapped[str] = mapped_column(String(64), unique=True)
    expires_at: Mapped[datetime] = mapped_column(DateTime(timezone=True))
    revoked_at: Mapped[datetime | None] = mapped_column(DateTime(timezone=True))


class CoHost(Entity):
    __tablename__ = "co_hosts"
    __table_args__ = (UniqueConstraint("wedding_id", "user_id"),)
    wedding_id: Mapped[uuid.UUID] = owner("weddings")
    user_id: Mapped[uuid.UUID] = owner("users")
    role: Mapped[str] = mapped_column(String(16), default="editor")
