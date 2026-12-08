import json
import logging
import urllib.request
from app.core.config import settings


def tell_operator(text: str) -> None:
    """Best effort. A failed notification never affects the order."""
    if not (settings.telegram_bot_token and settings.telegram_chat_id):
        return
    try:
        request = urllib.request.Request(f"https://api.telegram.org/bot{settings.telegram_bot_token}/sendMessage",
                                         json.dumps({"chat_id": settings.telegram_chat_id, "text": text}).encode(), {"content-type": "application/json"})
        urllib.request.urlopen(request, timeout=8).close()
    except Exception:
        logging.getLogger("uvicorn.error").warning("Telegram notification failed")  # the error text would contain the token
