from alembic import context
from sqlalchemy import create_engine
from app.core.config import settings
from app.models import Base

url = context.config.attributes.get("url") or settings.database_url
if not url:
    raise SystemExit("Set DATABASE_URL before running migrations.")
with create_engine(url).connect() as connection:
    context.configure(connection=connection, target_metadata=Base.metadata, compare_type=True)
    with context.begin_transaction():
        context.run_migrations()
