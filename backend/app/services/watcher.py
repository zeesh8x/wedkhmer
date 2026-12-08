import asyncio
import logging
from app.core.config import settings
from app.core.db import session_factory
from app.services import payments


def once() -> None:
    with session_factory()() as db:
        payments.sweep(db)


async def watch() -> None:
    while True:
        await asyncio.sleep(settings.payment_watch_seconds)
        try:
            await asyncio.to_thread(once)
        except Exception as error:  # keep watching; never log tokens or payloads
            logging.getLogger("uvicorn.error").warning("Payment watch failed: %s", type(error).__name__)
