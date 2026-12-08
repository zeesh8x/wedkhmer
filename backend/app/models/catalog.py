import uuid
from decimal import Decimal
from sqlalchemy import CheckConstraint, ForeignKey, Numeric, String
from sqlalchemy.dialects.postgresql import ARRAY, JSONB
from sqlalchemy.orm import Mapped, mapped_column, relationship
from app.models.base import Entity


class Plan(Entity):
    __tablename__ = "plans"
    __table_args__ = (CheckConstraint("price_usd >= 0", name="price_non_negative"),)
    code: Mapped[str] = mapped_column(String(32), unique=True)
    price_usd: Mapped[Decimal] = mapped_column(Numeric(8, 2))
    featured: Mapped[bool] = mapped_column(default=False)
    sort_order: Mapped[int] = mapped_column(default=0)
    content: Mapped[dict] = mapped_column(JSONB)  # localised name and feature list


class Template(Entity):
    __tablename__ = "templates"
    slug: Mapped[str] = mapped_column(String(80), unique=True)
    name_en: Mapped[str] = mapped_column(String(120))
    name_km: Mapped[str] = mapped_column(String(120))
    description_en: Mapped[str] = mapped_column(String(500))
    description_km: Mapped[str] = mapped_column(String(500))
    category: Mapped[str] = mapped_column(String(32), index=True)
    style: Mapped[str] = mapped_column(String(32), index=True)
    plan_id: Mapped[uuid.UUID] = mapped_column(ForeignKey("plans.id", ondelete="RESTRICT"), index=True)
    languages: Mapped[list[str]] = mapped_column(ARRAY(String(2)))
    config: Mapped[dict] = mapped_column(JSONB)  # visual configuration, interpreted by the frontend only
    is_active: Mapped[bool] = mapped_column(default=True, index=True)
    sort_order: Mapped[int] = mapped_column(default=0)
    plan: Mapped[Plan] = relationship(lazy="joined")
    assets: Mapped[list["TemplateAsset"]] = relationship(cascade="all, delete-orphan")


class TemplateAsset(Entity):
    __tablename__ = "template_assets"
    template_id: Mapped[uuid.UUID] = mapped_column(ForeignKey("templates.id", ondelete="CASCADE"), index=True)
    kind: Mapped[str] = mapped_column(String(32))
    storage_key: Mapped[str] = mapped_column(String(500))
