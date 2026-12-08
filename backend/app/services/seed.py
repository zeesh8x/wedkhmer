"""Loads the catalogue from /shared. Safe to run repeatedly; existing prices are kept unless --reset-prices."""
import json
import sys
from decimal import Decimal
from sqlalchemy import select
from sqlalchemy.orm import Session
from app.core.config import settings
from app.core.db import session_factory
from app.models import Plan, Template


def seed(db: Session, reset_prices: bool = False) -> None:
    plans = json.loads((settings.shared_dir / "plans.json").read_text("utf-8"))
    templates = json.loads((settings.shared_dir / "templates.json").read_text("utf-8"))
    by_code: dict[str, Plan] = {}
    for order, item in enumerate(plans):
        row = db.scalar(select(Plan).where(Plan.code == item["id"]))
        if not row:
            row = Plan(code=item["id"], price_usd=Decimal(str(item["price_usd"])))
            db.add(row)
        elif reset_prices:
            row.price_usd = Decimal(str(item["price_usd"]))
        row.sort_order, row.featured = order, item.get("featured", False)
        row.content = {"name": item["name"], "features": item["features"], "limits": item["limits"]}
        by_code[row.code] = row
    for order, item in enumerate(templates):
        row = db.scalar(select(Template).where(Template.slug == item["slug"]))
        if not row:
            row = Template(slug=item["slug"], is_active=True)
            db.add(row)
        row.name_en, row.name_km = item["name"]["en"], item["name"]["km"]
        row.description_en, row.description_km = item["description"]["en"], item["description"]["km"]
        row.category, row.style, row.languages, row.config = item["category"], item["style"], item["languages"], item["config"]
        row.plan, row.sort_order = by_code[item["plan"]], order
    db.commit()


if __name__ == "__main__":
    with session_factory()() as session:
        seed(session, "--reset-prices" in sys.argv)
    print("Catalogue seeded.")
