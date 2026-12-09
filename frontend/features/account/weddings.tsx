import logging
import re
import uuid
from datetime import datetime, timedelta, timezone
from fastapi import APIRouter, Depends, File, Form, Header, HTTPException, Query, Response, UploadFile
from sqlalchemy import func, select, update
from sqlalchemy.orm import Session
from app.api.deps import current_user
from app.core.config import settings
from app.core.db import get_db
from app.core.security import digest, limiter, new_token
from app.models import AuditLog, Invitation, Media, User, Wedding
from app.schemas.wedding import WeddingIn, WeddingUpdate
from app.services import weddings as service
from app.services.storage import get_storage
from app.services.uploads import MAX_BYTES, process

router = APIRouter()
LIMITS = {"image": 40, "qr": 5, "audio": 4}


def result(w: Wedding) -> dict:
    return {"id": str(w.id), "version": w.version, "updatedAt": w.updated_at.isoformat(), "wedding": service.serialize(w),
            "plan": w.plan_code, "publicSlug": w.public_slug if w.published_at else None, "publishedAt": w.published_at.isoformat() if w.published_at else None,
            "unpublishedChanges": bool(w.published_at and w.published_version != w.version)}


@router.get("/weddings", tags=["weddings"])
def list_weddings(page: int = Query(1, ge=1), page_size: int = Query(20, ge=1, le=100), user: User = Depends(current_user), db: Session = Depends(get_db)):
    query = select(Wedding).where(Wedding.user_id == user.id)
    total = db.scalar(select(func.count()).select_from(query.subquery()))
    rows = db.scalars(query.order_by(Wedding.updated_at.desc()).offset((page - 1) * page_size).limit(page_size)).unique()
    return {"items": [result(w) for w in rows], "total": total, "page": page, "page_size": page_size}


@router.post("/weddings", status_code=201, tags=["weddings"])
def create(body: WeddingIn, user: User = Depends(current_user), db: Session = Depends(get_db)):
    db.execute(select(User.id).where(User.id == user.id).with_for_update())
    if db.scalar(select(func.count(Wedding.id)).where(Wedding.user_id == user.id)) >= 20:
        raise HTTPException(409, "You have reached the limit of 20 weddings")
    w = Wedding(user_id=user.id)
    db.add(w)
    db.flush()
    service.apply(db, w, body)
    db.add(AuditLog(user_id=user.id, action="wedding.created", detail={"wedding": str(w.id)}))
    db.commit()
    db.refresh(w)
    return result(w)


@router.get("/weddings/{wedding_id}", tags=["weddings"])
def read(wedding_id: uuid.UUID, user: User = Depends(current_user), db: Session = Depends(get_db)):
    return result(service.owned(db, wedding_id, user.id))


@router.put("/weddings/{wedding_id}", tags=["weddings"])
def save(wedding_id: uuid.UUID, body: WeddingUpdate, user: User = Depends(current_user), db: Session = Depends(get_db)):
    w = service.owned(db, wedding_id, user.id, lock=True)
    if w.version != body.version:
        raise HTTPException(409, "This wedding was changed somewhere else. Reload to continue.")
    service.apply(db, w, body)
    w.version += 1
    w.updated_at = datetime.now(timezone.utc)
    db.flush()
    keys = service.remove_orphans(db, w)
    db.commit()
    service.delete_files(keys)
    db.refresh(w)
    return result(w)


@router.delete("/weddings/{wedding_id}", status_code=204, tags=["weddings"])
def remove(wedding_id: uuid.UUID, user: User = Depends(current_user), db: Session = Depends(get_db)):
    w = service.owned(db, wedding_id, user.id, lock=True)
    keys = list(db.scalars(select(Media.storage_key).where(Media.wedding_id == w.id)))
    db.add(AuditLog(user_id=user.id, action="wedding.deleted", detail={"wedding": str(w.id)}))
    db.delete(w)
    db.commit()
    service.delete_files(keys)


@router.post("/weddings/{wedding_id}/media", status_code=201, tags=["media"])
def upload(wedding_id: uuid.UUID, kind: str = Form(pattern="^(image|qr|audio)$"), file: UploadFile = File(), user: User = Depends(current_user), db: Session = Depends(get_db)):
    limiter.check(f"upload:{user.id}", 150)
    w = service.owned(db, wedding_id, user.id, lock=True)
    stale = service.remove_orphans(db, w)
    db.flush()
    if db.scalar(select(func.count(Media.id)).where(Media.wedding_id == w.id, Media.kind == kind)) >= LIMITS[kind]:
        raise HTTPException(409, "Too many files for this wedding. Remove some and try again later.")
    data, content_type, extension = process(kind, file.file.read(MAX_BYTES + 1))
    key = f"{w.id}/{uuid.uuid4().hex}.{extension}"
    get_storage().put(key, data, content_type)
    name = re.sub(r"[\x00-\x1f]", "", file.filename or "")[:80]
    row = Media(wedding_id=w.id, kind=kind, storage_key=key, content_type=content_type, size=len(data), original_name=name)
    db.add(row)
    try:
        db.commit()
    except Exception:
        get_storage().delete(key)
        raise
    service.delete_files(stale)
    return {"id": str(row.id), "url": f"/api/v1/media/{row.id}"}


def stream(media: Media, range_header: str | None) -> Response:
    """Private file response with byte-range support, which iPhones require for audio."""
    try:
        data = get_storage().get(media.storage_key)
    except Exception:
        logging.exception("storage.get failed for media %s", media.storage_key)
        raise HTTPException(404, "File not found") from None
    headers = {"Cache-Control": "private, max-age=3600", "Accept-Ranges": "bytes", "X-Content-Type-Options": "nosniff"}
    match = re.fullmatch(r"bytes=(\d*)-(\d*)", range_header or "")
    if match and any(match.groups()):
        first, last = match.groups()
        start = int(first) if first else max(len(data) - int(last), 0)
        end = min(int(last), len(data) - 1) if first and last else len(data) - 1
        if start > end or start >= len(data):
            return Response(status_code=416, headers={"Content-Range": f"bytes */{len(data)}"})
        headers["Content-Range"] = f"bytes {start}-{end}/{len(data)}"
        return Response(data[start:end + 1], 206, headers=headers, media_type=media.content_type)
    return Response(data, headers=headers, media_type=media.content_type)


@router.get("/media/{media_id}", tags=["media"])
def read_media(media_id: uuid.UUID, range: str | None = Header(None), user: User = Depends(current_user), db: Session = Depends(get_db)):
    row = db.scalar(select(Media).join(Wedding, Media.wedding_id == Wedding.id).where(Media.id == media_id, Wedding.user_id == user.id))
    if not row:
        owner = db.scalar(select(Wedding.user_id).join(Media, Media.wedding_id == Wedding.id).where(Media.id == media_id))
        logging.warning("media %s: requesting user=%s, actual wedding owner=%s", media_id, user.id, owner)
        raise HTTPException(404, "File not found")
    return stream(row, range)


def revoke(db: Session, wedding_id: uuid.UUID):
    db.execute(update(Invitation).where(Invitation.wedding_id == wedding_id, Invitation.revoked_at.is_(None)).values(revoked_at=datetime.now(timezone.utc)))


@router.post("/weddings/{wedding_id}/preview-link", status_code=201, tags=["invitations"])
def create_preview(wedding_id: uuid.UUID, user: User = Depends(current_user), db: Session = Depends(get_db)):
    limiter.check(f"preview:{user.id}", 30)
    w = service.owned(db, wedding_id, user.id, lock=True)
    if not w.template:
        raise HTTPException(422, "Choose a template first")
    revoke(db, w.id)  # one working link at a time
    token = new_token()
    revision = (db.scalar(select(func.max(Invitation.revision)).where(Invitation.wedding_id == w.id)) or 0) + 1
    expires = datetime.now(timezone.utc) + timedelta(days=settings.preview_days)
    db.add(Invitation(wedding_id=w.id, revision=revision, token_hash=digest(token), expires_at=expires))
    db.commit()
    return {"token": token, "expiresAt": expires.isoformat()}


@router.delete("/weddings/{wedding_id}/preview-link", status_code=204, tags=["invitations"])
def delete_preview(wedding_id: uuid.UUID, user: User = Depends(current_user), db: Session = Depends(get_db)):
    revoke(db, service.owned(db, wedding_id, user.id).id)
    db.commit()


def previewed(db: Session, token: str) -> Wedding:
    w = db.scalar(select(Wedding).join(Invitation, Invitation.wedding_id == Wedding.id).where(
        Invitation.token_hash == digest(token), Invitation.revoked_at.is_(None), Invitation.expires_at > datetime.now(timezone.utc)))
    if not w:
        raise HTTPException(404, "This preview link is not available")
    return w


@router.get("/preview/{token}", tags=["invitations"])
def preview(token: str, db: Session = Depends(get_db)):
    return {"wedding": service.serialize(previewed(db, token), f"/api/v1/preview/{token}/media", public=True)}


@router.get("/preview/{token}/media/{media_id}", tags=["invitations"])
def preview_media(token: str, media_id: uuid.UUID, range: str | None = Header(None), db: Session = Depends(get_db)):
    w = previewed(db, token)
    allowed = service.referenced(w) - {w.qr_media_id}
    row = db.get(Media, media_id) if media_id in allowed else None
    if not row or row.wedding_id != w.id:
        raise HTTPException(404, "File not found")
    return stream(row, range)
