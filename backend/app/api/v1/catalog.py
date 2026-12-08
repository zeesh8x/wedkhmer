from typing import Literal
from fastapi import APIRouter, Depends, HTTPException, Query
from sqlalchemy.orm import Session
from app.core.db import get_db
from app.models import Plan, Template
from app.repositories import catalog as repo
from app.schemas.catalog import Page, PlanOut, TemplateOut

router = APIRouter()


def plan_out(p: Plan) -> PlanOut:
    return PlanOut(id=p.code, price_usd=float(p.price_usd), featured=p.featured, **p.content)


def template_out(t: Template) -> TemplateOut:
    return TemplateOut(slug=t.slug, name={"en": t.name_en, "km": t.name_km},
                       description={"en": t.description_en, "km": t.description_km},
                       category=t.category, style=t.style, plan=t.plan.code, languages=t.languages, config=t.config)


@router.get("/plans", response_model=Page[PlanOut], tags=["plans"])
def plans(db: Session = Depends(get_db)):
    items = [plan_out(p) for p in repo.list_plans(db)]
    return Page(items=items, total=len(items), page=1, page_size=len(items))


@router.get("/templates", response_model=Page[TemplateOut], tags=["templates"])
def templates(db: Session = Depends(get_db), category: str | None = None, style: str | None = None,
              plan: str | None = None, language: Literal["en", "km"] | None = None,
              page: int = Query(1, ge=1), page_size: int = Query(24, ge=1, le=100)):
    rows, total = repo.list_templates(db, filters={"category": category, "style": style, "plan": plan, "language": language}, page=page, page_size=page_size)
    return Page(items=[template_out(t) for t in rows], total=total, page=page, page_size=page_size)


@router.get("/templates/{slug}", response_model=TemplateOut, tags=["templates"])
def template(slug: str, db: Session = Depends(get_db)):
    row = repo.get_template(db, slug)
    if not row:
        raise HTTPException(404, "Template not found")
    return template_out(row)
