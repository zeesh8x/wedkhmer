"""python -m app.services.make_admin you@example.com   (add --remove to take the role away)"""
import sys
from sqlalchemy import select
from app.core.db import session_factory
from app.models import AuditLog, User

if __name__ == "__main__":
    if len(sys.argv) < 2:
        raise SystemExit(__doc__)
    with session_factory()() as db:
        user = db.scalar(select(User).where(User.email == sys.argv[1].strip().lower()))
        if not user:
            raise SystemExit("No account with that email. Register on the website first.")
        user.role = "user" if "--remove" in sys.argv else "admin"
        db.add(AuditLog(user_id=user.id, action="user.role_changed", detail={"role": user.role}))
        db.commit()
        print(f"{user.email} is now: {user.role}")
