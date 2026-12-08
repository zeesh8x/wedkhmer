from functools import lru_cache
from fastapi import HTTPException
from sqlalchemy import create_engine
from sqlalchemy.orm import Session, sessionmaker
from app.core.config import settings


@lru_cache
def session_factory() -> sessionmaker[Session]:
    if not settings.database_url:
        raise HTTPException(503, "DATABASE_URL is not configured")
    return sessionmaker(create_engine(settings.database_url, pool_pre_ping=True), expire_on_commit=False)


def get_db():
    with session_factory()() as session:
        yield session
