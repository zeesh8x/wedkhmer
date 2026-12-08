import re
import uuid
from datetime import date, datetime, time, timedelta, timezone
from urllib.parse import urlsplit
from fastapi import HTTPException
from sqlalchemy import select
from sqlalchemy.orm import Session
from app.models import Media, Template, Wedding, WeddingEvent, WeddingPhoto
from app.schemas.wedding import SAMPLE, WeddingIn
from app.services.storage import get_storage

MEDIA_URL = re.compile(r"^/api/v1/media/([0-9a-f-]{36})$")


def owned(db: Session, wedding_id: uuid.UUID, user_id: uuid.UUID, lock: bool = False) -> Wedding:
    """The single ownership check. Another person's wedding looks exactly like a missing one."""
    query = select(Wedding).where(Wedding.id == wedding_id, Wedding.user_id == user_id)
    if lock:
        query = query.with_for_update(of=Wedding)
    row = db.scalar(query)
    if not row:
        raise HTTPException(404, "Wedding not found")
    return row


def apply(db: Session, w: Wedding, data: WeddingIn) -> None:
    files = {m.id: m for m in db.scalars(select(Media).where(Media.wedding_id == w.id))}

    def media(src: str, kind: str) -> uuid.UUID:
        match = MEDIA_URL.match(src)
        try:
            row = files.get(uuid.UUID(match.group(1))) if match else None
        except ValueError:
            row = None
        if not row or row.kind != kind:
            raise HTTPException(422, "A file does not belong to this wedding")
        return row.id

    template = None
    if data.templateSlug:
        template = db.scalar(select(Template).where(Template.slug == data.templateSlug, Template.is_active))
        if not template:
            raise HTTPException(422, "Unknown template")
    w.template = template
    w.slug = data.slug
    w.bride_name, w.bride_name_km = data.brideName, data.brideNameKm
    w.groom_name, w.groom_name_km = data.groomName, data.groomNameKm
    w.bride_parents, w.groom_parents = data.brideParents, data.groomParents
    w.type, w.language = data.type, data.language
    w.message_en, w.message_km = data.message.en, data.message.km
    appearance = {}
    if data.colors:
        appearance["colors"] = data.colors.model_dump(exclude_none=True)
    if data.design is not None:
        appearance["design"] = data.design.model_dump(exclude_none=True)
    if data.animation:
        appearance["animation"] = data.animation
    w.appearance = appearance

    w.events = [WeddingEvent(position=i, name=e.name, name_km=e.nameKm, venue=e.venue, address=e.address,
                             maps_url=e.mapsUrl, description=e.description,
                             event_date=date.fromisoformat(e.date) if e.date else None,
                             start_time=time.fromisoformat(e.start) if e.start else None,
                             end_time=time.fromisoformat(e.end) if e.end else None)
                for i, e in enumerate(data.events)]
    photos = []
    for i, p in enumerate(data.photos):
        sample = p.src if re.match(SAMPLE, p.src) else None
        photos.append(WeddingPhoto(position=i, role=p.role, sample_path=sample, media_id=None if sample else media(p.src, "image")))
    w.photos = photos

    qr = data.qr
    w.qr_sample = bool(qr and qr.src == "/samples/sample-qr.svg")
    w.qr_media_id = media(qr.src, "qr") if qr and not w.qr_sample else None
    w.qr_recipient, w.qr_bank, w.qr_note = (qr.recipient, qr.bank, qr.note) if qr else ("", "", "")

    w.music_preset, w.music_media = None, None
    if data.music and data.music.kind == "preset":
        w.music_preset = data.music.id
    elif data.music:
        w.music_media = files[media(data.music.src or "", "audio")]


def clock(value: time | None) -> str:
    return value.strftime("%H:%M") if value else ""


def maps_link(value: str) -> str:
    u = urlsplit(value)
    host = u.hostname or ""
    google = re.search(r"(^|\.)google\.(com|[a-z]{2}|(com|co)\.[a-z]{2})$", host) and (host.startswith("maps.") or u.path.startswith("/maps"))
    return value if u.scheme == "https" and (google or host == "maps.app.goo.gl") else ""


def serialize(w: Wedding, media_base: str = "/api/v1/media", public: bool = False, include_qr: bool | None = None) -> dict:
    include_qr = (not public) if include_qr is None else include_qr
    url = lambda media_id: f"{media_base}/{media_id}"
    out = {
        "slug": w.slug, "brideName": w.bride_name, "brideNameKm": w.bride_name_km, "groomName": w.groom_name,
        "groomNameKm": w.groom_name_km, "brideParents": w.bride_parents, "groomParents": w.groom_parents,
        "type": w.type, "language": w.language, "templateSlug": w.template.slug if w.template else "",
        "message": {"en": w.message_en, "km": w.message_km},
        "events": [{"id": str(e.id), "name": e.name, "nameKm": e.name_km,
                    "date": e.event_date.isoformat() if e.event_date else "", "start": clock(e.start_time), "end": clock(e.end_time),
                    "venue": e.venue, "address": e.address, "mapsUrl": maps_link(e.maps_url) if public else e.maps_url,
                    "description": e.description} for e in w.events],
        "photos": [{"id": str(p.id), "role": p.role, "src": p.sample_path or url(p.media_id)} for p in w.photos],
        "qr": None,
        **w.appearance,
    }
    # A shared preview never carries the couple's payment code.
    if include_qr and (w.qr_media_id or w.qr_sample):
        out["qr"] = {"src": "/samples/sample-qr.svg" if w.qr_sample else url(w.qr_media_id), "recipient": w.qr_recipient,
                     "bank": w.qr_bank, "note": w.qr_note, "isSample": w.qr_sample}
    if w.music_preset:
        out["music"] = {"kind": "preset", "id": w.music_preset}
    elif w.music_media:
        out["music"] = {"kind": "upload", "src": url(w.music_media.id), "name": w.music_media.original_name}
    return out


def referenced(w: Wedding) -> set[uuid.UUID]:
    ids = {p.media_id for p in w.photos} | {w.qr_media_id, w.music_media.id if w.music_media else w.music_media_id}
    return {i for i in ids if i}


def remove_orphans(db: Session, w: Wedding, older_than: timedelta = timedelta(hours=1)) -> list[str]:
    """Deletes rows for replaced files; the grace period protects uploads that are about to be saved."""
    live = {uuid.UUID(i) for i in (w.published or {}).get("media", [])}  # still shown to guests
    keep, cutoff = referenced(w) | live, datetime.now(timezone.utc) - older_than
    keys = []
    for m in db.scalars(select(Media).where(Media.wedding_id == w.id, Media.created_at < cutoff)):
        if m.id not in keep:
            keys.append(m.storage_key)
            db.delete(m)
    return keys


def delete_files(keys: list[str]) -> None:
    for key in keys:
        get_storage().delete(key)
