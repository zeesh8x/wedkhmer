from typing import Any, Generic, TypeVar
from pydantic import BaseModel

T = TypeVar("T")


class Localized(BaseModel):
    en: str
    km: str


class Features(BaseModel):
    en: list[str]
    km: list[str]


class PlanOut(BaseModel):
    id: str
    price_usd: float
    featured: bool
    name: Localized
    features: Features


class TemplateOut(BaseModel):
    slug: str
    name: Localized
    description: Localized
    category: str
    style: str
    plan: str
    languages: list[str]
    config: dict[str, Any]


class Page(BaseModel, Generic[T]):
    items: list[T]
    total: int
    page: int
    page_size: int
