"""What each plan allows. The numbers live in the plans table (seeded from shared/plans.json)."""
from fastapi import HTTPException
from sqlalchemy import select
from sqlalchemy.orm import Session
from app.models import Plan, Wedding


def all_plans(db: Session) -> list[Plan]:
    return list(db.scalars(select(Plan).order_by(Plan.sort_order)))


def required(db: Session, w: Wedding) -> Plan:
    """The cheapest plan under which this wedding may be published."""
    if not w.template:
        raise HTTPException(422, "Choose a template first")
    customised = "design" in w.appearance or w.music_preset or w.music_media
    for plan in all_plans(db):
        limits = plan.content["limits"]
        if (limits["publish"] and plan.sort_order >= w.template.plan.sort_order and len(w.events) <= limits["events"]
                and (limits["studio"] or not customised)):
            return plan
    raise HTTPException(422, "No plan covers this wedding")


def paid(db: Session, w: Wedding) -> Plan | None:
    return db.scalar(select(Plan).where(Plan.code == w.plan_code)) if w.plan_code else None


def limit(db: Session, w: Wedding, key: str):
    plan = paid(db, w)
    return plan.content["limits"][key] if plan else (0 if key in ("guests", "events") else False)
