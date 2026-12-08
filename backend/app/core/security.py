import hashlib
import secrets
import time
from collections import defaultdict, deque
from argon2 import PasswordHasher
from argon2.exceptions import Argon2Error
from fastapi import HTTPException

hasher = PasswordHasher()
_DUMMY = hasher.hash("timing-equaliser")


def verify_password(stored: str | None, password: str) -> bool:
    try:
        hasher.verify(stored or _DUMMY, password)
        return stored is not None
    except Argon2Error:
        return False


def new_token() -> str:
    return secrets.token_urlsafe(32)


def digest(token: str) -> str:
    """Tokens are random and long, so a fast hash is enough; the database never holds a usable token."""
    return hashlib.sha256(token.encode()).hexdigest()


class RateLimiter:
    """In-memory sliding window. Use a shared store (e.g. Redis) when running more than one API process."""

    def __init__(self):
        self.hits: dict[str, deque] = defaultdict(deque)

    def check(self, key: str, limit: int, window: int = 900):
        now, q = time.monotonic(), self.hits[key]
        while q and q[0] <= now - window:
            q.popleft()
        if len(q) >= limit:
            raise HTTPException(429, "Too many attempts. Try again in a few minutes.")
        q.append(now)


limiter = RateLimiter()
