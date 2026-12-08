from sqlalchemy import any_, func, literal, select
from sqlalchemy.orm import Session
from app.models import Plan, Template


def list_plans(db: Session) -> list[Plan]:
    return list(db.scalars(select(Plan).order_by(Plan.sort_order)))


def list_templates(db: Session, *, filters: dict, page: int, page_size: int) -> tuple[list[Template], int]:
    query = select(Template).join(Template.plan).where(Template.is_active)
    if filters.get("category"):
        query = query.where(Template.category == filters["category"])
    if filters.get("style"):
        query = query.where(Template.style == filters["style"])
    if filters.get("plan"):
        query = query.where(Plan.code == filters["plan"])
    if filters.get("language"):
        query = query.where(literal(filters["language"]) == any_(Template.languages))
    total = db.scalar(select(func.count()).select_from(query.subquery())) or 0
    rows = db.scalars(query.order_by(Template.sort_order).offset((page - 1) * page_size).limit(page_size))
    return list(rows), total


def get_template(db: Session, slug: str) -> Template | None:
    return db.scalar(select(Template).where(Template.slug == slug, Template.is_active))
