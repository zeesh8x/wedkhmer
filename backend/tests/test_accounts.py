from sqlalchemy import select
from conftest import MP3, image_bytes

WEDDING = {
    "brideName": "Sample Bride", "groomName": "Sample Groom", "brideNameKm": "កូនក្រមុំ", "templateSlug": "royal-khmer",
    "events": [
        {"name": "Hai Goan Komloh", "date": "2027-02-14", "start": "07:00", "venue": "Family home", "mapsUrl": "https://maps.app.goo.gl/abc"},
        {"name": "Reception", "date": "2027-02-14", "start": "17:00", "end": "22:00", "venue": "Hall"},
    ],
    "design": {"fontLatin": "playfair"}, "animation": "envelope", "music": {"kind": "preset", "id": "lotus-pond"},
    "colors": {"primary": "#4a1f2d", "surface": "color-mix(in srgb, #ffffff 88%, white)"},
}


def make(c, **changes):
    r = c.post("/api/v1/weddings", json={**WEDDING, **changes})
    assert r.status_code == 201, r.text
    return r.json()


def upload(c, wedding_id, kind, data, name="x"):
    return c.post(f"/api/v1/weddings/{wedding_id}/media", data={"kind": kind}, files={"file": (name, data)})


def test_registration_login_logout_and_hashing(client):
    from app.core.db import session_factory
    from app.models import User, UserSession
    body = {"name": "Dara", "email": "Dara@Example.com", "password": "long-password-1"}
    r = client.post("/api/v1/auth/register", json=body)
    assert r.status_code == 201 and r.json()["role"] == "user"
    assert "HttpOnly" in r.headers["set-cookie"] and "SameSite=lax" in r.headers["set-cookie"]
    with session_factory()() as db:
        assert db.scalar(select(User.password_hash).where(User.email == "dara@example.com")).startswith("$argon2")
        assert client.cookies["wk_session"] not in db.scalars(select(UserSession.token_hash))
    assert client.post("/api/v1/auth/register", json=body).status_code == 409
    assert client.get("/api/v1/auth/me").json()["email"] == "dara@example.com"
    token = client.cookies["wk_session"]
    assert client.post("/api/v1/auth/logout").status_code == 204
    client.cookies.set("wk_session", token)
    assert client.get("/api/v1/auth/session").json() == {"user": None}
    assert client.get("/api/v1/auth/me").status_code == 401  # revoked on the server, not just in the browser
    client.cookies.clear()
    assert client.post("/api/v1/auth/login", json={"email": body["email"], "password": "wrong"}).status_code == 401
    assert client.post("/api/v1/auth/login", json={"email": body["email"], "password": body["password"]}).status_code == 200


def test_csrf_header_and_rate_limit(client):
    creds = {"email": "nobody@example.com", "password": "guess"}
    r = client.post("/api/v1/auth/login", json=creds, headers={"x-wk-csrf": ""})
    assert r.status_code == 403 and r.json()["error"]["code"] == "csrf"
    codes = [client.post("/api/v1/auth/login", json=creds).status_code for _ in range(9)]
    assert codes[:8] == [401] * 8 and codes[8] == 429


def test_password_reset_is_single_use_and_ends_sessions(signed_in, client, monkeypatch):
    from app.api.v1 import auth
    c = signed_in()
    links = []
    monkeypatch.setattr(auth.log, "warning", lambda msg, *a: links.append(msg % a))
    assert client.post("/api/v1/auth/forgot-password", json={"email": "missing@example.com"}).status_code == 202
    assert client.post("/api/v1/auth/forgot-password", json={"email": c.email}).status_code == 202
    assert len(links) == 1
    token = links[0].split("#")[1]
    body = {"token": token, "password": "another-password-2"}
    assert client.post("/api/v1/auth/reset-password", json=body).status_code == 204
    assert client.post("/api/v1/auth/reset-password", json=body).status_code == 400
    assert c.get("/api/v1/auth/me").status_code == 401


def test_wedding_saves_events_template_design_and_versions(signed_in):
    c = signed_in()
    made = make(c)
    w = c.get(f"/api/v1/weddings/{made['id']}").json()["wedding"]
    assert [e["name"] for e in w["events"]] == ["Hai Goan Komloh", "Reception"]
    assert w["templateSlug"] == "royal-khmer" and w["brideNameKm"] == "កូនក្រមុំ"
    assert w["design"] == {"fontLatin": "playfair"} and w["music"]["id"] == "lotus-pond" and w["colors"] == WEDDING["colors"]
    changed = c.put(f"/api/v1/weddings/{made['id']}", json={**WEDDING, "brideName": "Changed", "version": 1})
    assert changed.status_code == 200 and changed.json()["version"] == 2
    assert c.put(f"/api/v1/weddings/{made['id']}", json={**WEDDING, "version": 1}).status_code == 409
    assert c.get("/api/v1/weddings").json()["total"] == 1


def test_invalid_wedding_data_is_rejected(signed_in):
    c = signed_in()
    for bad in ({"templateSlug": "nope"}, {"colors": {"primary": "red;background:url(x)"}}, {"user_id": "x"},
                {"events": [{"date": "2027-02-30"}]}, {"events": [{}] * 11},
                {"photos": [{"role": "bride", "src": "https://tracker.example/x.png"}]}):
        assert c.post("/api/v1/weddings", json={**WEDDING, **bad}).status_code == 422, bad
    assert c.get("/api/v1/weddings").json()["total"] == 0


def test_uploads_are_checked_and_cleaned(signed_in):
    c = signed_in()
    wid = make(c)["id"]
    ok = upload(c, wid, "image", image_bytes(), "../../evil.php")
    assert ok.status_code == 201
    got = c.get(ok.json()["url"])
    assert got.headers["content-type"] == "image/webp" and b"secret-location" not in got.content
    assert upload(c, wid, "image", b"<script>alert(1)</script>", "a.jpg").status_code == 415
    assert upload(c, wid, "image", image_bytes("GIF"), "a.png").status_code == 415
    assert upload(c, wid, "audio", image_bytes()).status_code == 415
    assert upload(c, wid, "audio", b"ID3" + bytes(8 * 1024 * 1024)).status_code == 413
    song = upload(c, wid, "audio", MP3, "song.mp3").json()["url"]
    part = c.get(song, headers={"range": "bytes=0-9"})
    assert part.status_code == 206 and len(part.content) == 10 and part.headers["content-range"] == f"bytes 0-9/{len(MP3)}"


def test_hosts_cannot_touch_each_others_weddings(signed_in, client):
    a, b = signed_in("a"), signed_in("b")
    mine, theirs = make(a)["id"], make(b)["id"]
    photo = upload(a, mine, "image", image_bytes()).json()["url"]
    for r in (b.get(f"/api/v1/weddings/{mine}"), b.put(f"/api/v1/weddings/{mine}", json={**WEDDING, "version": 1}),
              b.delete(f"/api/v1/weddings/{mine}"), upload(b, mine, "image", image_bytes()), b.get(photo),
              b.post(f"/api/v1/weddings/{mine}/preview-link"), b.delete(f"/api/v1/weddings/{mine}/preview-link")):
        assert r.status_code == 404
    # nor borrow a file by pointing at it from their own wedding
    steal = {**WEDDING, "version": 1, "photos": [{"role": "couple", "src": photo}]}
    assert b.put(f"/api/v1/weddings/{theirs}", json=steal).status_code == 422
    assert client.get(photo).status_code == 401 and client.get("/api/v1/weddings").status_code == 401


def test_preview_link_shows_design_but_never_the_payment_code(signed_in, client):
    c = signed_in()
    wid = make(c)["id"]
    photo = upload(c, wid, "image", image_bytes()).json()["url"]
    qr = upload(c, wid, "qr", image_bytes("PNG")).json()["url"]
    song = upload(c, wid, "audio", MP3).json()["url"]
    body = {**WEDDING, "version": 1, "photos": [{"role": "couple", "src": photo}], "qr": {"src": qr, "recipient": "Private Name"},
            "music": {"kind": "upload", "src": song, "name": "song.mp3"}}
    assert c.put(f"/api/v1/weddings/{wid}", json=body).status_code == 200
    assert c.get(f"/api/v1/weddings/{wid}").json()["wedding"]["qr"]["recipient"] == "Private Name"
    token = c.post(f"/api/v1/weddings/{wid}/preview-link").json()["token"]
    shared = client.get(f"/api/v1/preview/{token}")
    w = shared.json()["wedding"]
    assert w["qr"] is None and "Private Name" not in shared.text
    assert client.get(w["photos"][0]["src"]).status_code == 200 and client.get(w["music"]["src"]).status_code == 200
    assert client.get(f"/api/v1/preview/{token}/media/{qr.split('/')[-1]}").status_code == 404
    newer = c.post(f"/api/v1/weddings/{wid}/preview-link").json()["token"]
    assert client.get(f"/api/v1/preview/{token}").status_code == 404
    assert c.delete(f"/api/v1/weddings/{wid}/preview-link").status_code == 204
    assert client.get(f"/api/v1/preview/{newer}").status_code == 404


def test_deleting_wedding_and_account_removes_files(signed_in):
    from app.core.config import settings
    c = signed_in()
    first, second = make(c)["id"], make(c)["id"]
    for wid in (first, second):
        assert upload(c, wid, "image", image_bytes()).status_code == 201
    assert c.delete(f"/api/v1/weddings/{first}").status_code == 204
    assert not list(settings.media_dir.glob(f"{first}/*"))
    assert c.request("DELETE", "/api/v1/auth/me", json={"password": "nope"}).status_code == 403
    assert c.request("DELETE", "/api/v1/auth/me", json={"password": "long-password-1"}).status_code == 204
    assert not list(settings.media_dir.glob(f"{second}/*"))
    assert c.post("/api/v1/auth/login", json={"email": c.email, "password": "long-password-1"}).status_code == 401


def test_s3_storage_adapter(monkeypatch):
    from moto import mock_aws
    from app.core.config import settings
    from app.services.storage import S3Storage
    monkeypatch.setattr(settings, "s3_bucket", "wk-test")
    monkeypatch.setattr(settings, "s3_region", "us-east-1")
    monkeypatch.setattr(settings, "s3_access_key", "test")
    monkeypatch.setattr(settings, "s3_secret_key", "test")
    with mock_aws():
        store = S3Storage()
        store.client.create_bucket(Bucket="wk-test")
        store.put("a/b.webp", b"data", "image/webp")
        assert store.get("a/b.webp") == b"data"
        store.delete("a/b.webp")
