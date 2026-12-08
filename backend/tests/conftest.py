"""Tests run against a real PostgreSQL database named in TEST_DATABASE_URL. It is wiped."""
import io
import os
import pytest
from alembic import command
from alembic.config import Config
from fastapi.testclient import TestClient
from PIL import Image

URL = os.environ.get("TEST_DATABASE_URL")
CSRF = {"x-wk-csrf": "1"}


@pytest.fixture(scope="session")
def app(tmp_path_factory):
    if not URL:
        pytest.skip("TEST_DATABASE_URL is not set")
    from app.core.config import settings
    from app.core.db import session_factory
    from app.main import app
    from app.services.seed import seed
    from app.services.storage import get_storage
    settings.database_url = URL
    settings.storage = "local"
    settings.payment_watch_seconds = 0
    settings.bakong_token = settings.bakong_email = ""
    settings.media_dir = tmp_path_factory.mktemp("media")
    session_factory.cache_clear()
    get_storage.cache_clear()
    cfg = Config("alembic.ini")
    cfg.attributes["url"] = URL
    command.downgrade(cfg, "base")
    command.upgrade(cfg, "head")
    with session_factory()() as db:
        seed(db)
        seed(db)  # idempotent
    return app


@pytest.fixture
def client(app):
    from app.core.security import limiter
    limiter.hits.clear()
    return TestClient(app, headers=CSRF)


@pytest.fixture
def signed_in(app, client):
    count = iter(range(1000))

    def make(name="host"):
        import uuid
        c = TestClient(app, headers=CSRF)
        email = f"{name}-{uuid.uuid4().hex[:8]}@example.com"
        assert c.post("/api/v1/auth/register", json={"name": name, "email": email, "password": "long-password-1"}).status_code == 201
        c.email = email
        return c
    return make


def image_bytes(fmt="JPEG", size=(40, 30)):
    out = io.BytesIO()
    exif = Image.Exif()
    exif[0x010E] = "secret-location"
    Image.new("RGB", size, "#8a3b52").save(out, fmt, exif=exif)
    return out.getvalue()


MP3 = b"ID3\x04\x00\x00\x00\x00\x00\x00" + bytes(range(256)) * 4
