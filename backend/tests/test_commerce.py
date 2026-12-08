import pytest
from sqlalchemy import select
from conftest import image_bytes
from test_accounts import WEDDING, make, upload


@pytest.fixture
def admin(signed_in):
    from app.core.db import session_factory
    from app.models import User
    c = signed_in("admin")
    with session_factory()() as db:
        db.scalar(select(User).where(User.email == c.email)).role = "admin"
        db.commit()
    r = c.post("/api/v1/admin/payment-settings", data={"recipient": "Sample Partner", "bank": "Sample Bank"}, files={"file": ("q.png", image_bytes("PNG"))})
    assert r.status_code == 200, r.text
    return c


def order(c, wid, plan="premium"):
    r = c.post(f"/api/v1/weddings/{wid}/orders", json={"plan": plan})
    assert r.status_code == 201, r.text
    return r.json()


def submit(c, order_id):
    return c.post(f"/api/v1/orders/{order_id}/proof", data={"payer_name": "Payer"}, files={"file": ("p.jpg", image_bytes())})


def pay(c, admin, wid, plan="premium", ref=None):
    o = order(c, wid, plan)
    assert submit(c, o["id"]).json()["status"] == "submitted"
    r = admin.post(f"/api/v1/admin/orders/{o['id']}/approve", json={"reference": ref or o["code"], "received": True})
    assert r.status_code == 200, r.text
    return o


def test_ordinary_users_are_not_admins(signed_in):
    c = signed_in()
    for r in (c.get("/api/v1/admin/orders"), c.get("/api/v1/admin/summary"), c.put("/api/v1/admin/plans/premium", json={"price_usd": 1}),
              c.post("/api/v1/admin/payment-settings", data={"recipient": "me", "bank": "me"}, files={"file": ("q.png", image_bytes("PNG"))})):
        assert r.status_code == 403


def test_server_sets_price_and_only_a_reviewer_can_confirm(signed_in, admin):
    c, other = signed_in(), signed_in()
    wid = make(c)["id"]  # has studio design and music, so Premium is the minimum
    info = c.get(f"/api/v1/weddings/{wid}/checkout").json()
    assert info["required"] == "royal"  # a royal template
    assert c.post(f"/api/v1/weddings/{wid}/publish").status_code == 402
    assert c.post(f"/api/v1/weddings/{wid}/orders", json={"plan": "classic"}).status_code == 422
    o = order(c, wid, "royal")
    assert o["amountUsd"] == 24.99 and o["status"] == "pending"
    assert other.post(f"/api/v1/orders/{o['id']}/proof", data={"payer_name": "x"}, files={"file": ("p.jpg", image_bytes())}).status_code == 404
    assert submit(c, o["id"]).json()["status"] == "submitted"
    assert c.post(f"/api/v1/weddings/{wid}/publish").status_code == 402  # a screenshot alone unlocks nothing
    assert c.post(f"/api/v1/admin/orders/{o['id']}/approve", json={"reference": "ABCD1234", "received": True}).status_code == 403
    assert admin.post(f"/api/v1/admin/orders/{o['id']}/approve", json={"reference": "ABCD1234", "received": False}).status_code == 422
    assert admin.get(f"/api/v1/admin/orders/{o['id']}/proof").status_code == 200
    assert admin.post(f"/api/v1/admin/orders/{o['id']}/approve", json={"reference": "ABCD1234", "received": True}).json()["status"] == "paid"
    assert admin.post(f"/api/v1/admin/orders/{o['id']}/approve", json={"reference": "ZZZZ9999", "received": True}).status_code == 409
    assert c.post(f"/api/v1/weddings/{wid}/publish").status_code == 200
    # the same bank transaction cannot pay for a second order
    second = make(c, templateSlug="kbach-heritage")["id"]
    o2 = order(c, second)
    submit(c, o2["id"])
    assert admin.post(f"/api/v1/admin/orders/{o2['id']}/approve", json={"reference": "abcd1234", "received": True}).status_code == 409
    assert admin.post(f"/api/v1/admin/orders/{o2['id']}/reject", json={"note": "Not found in the bank"}).json()["status"] == "rejected"
    assert c.get(f"/api/v1/weddings/{second}/checkout").json()["order"]["note"] == "Not found in the bank"


def test_upgrade_pays_only_the_difference(signed_in, admin):
    c = signed_in()
    plain = {"design": None, "music": None, "colors": None, "templateSlug": "angkor-dawn"}
    wid = make(c, **plain)["id"]
    assert c.get(f"/api/v1/weddings/{wid}/checkout").json()["required"] == "classic"
    pay(c, admin, wid, "classic")
    assert c.post(f"/api/v1/weddings/{wid}/guests", json={"name": "A"}).status_code == 402  # Classic has no guest links
    options = c.get(f"/api/v1/weddings/{wid}/checkout").json()["options"]
    assert {o["plan"]: o["amountUsd"] for o in options} == {"premium": 7.0, "royal": 19.0}


def test_published_invitation_is_a_snapshot_and_guests_are_isolated(signed_in, admin, client):
    c = signed_in()
    wid = make(c)["id"]
    photo = upload(c, wid, "image", image_bytes()).json()["url"]
    qr = upload(c, wid, "qr", image_bytes("PNG")).json()["url"]
    body = {**WEDDING, "version": 1, "photos": [{"role": "couple", "src": photo}], "qr": {"src": qr, "recipient": "Couple Account"}}
    assert c.put(f"/api/v1/weddings/{wid}", json=body).status_code == 200
    pay(c, admin, wid, "royal")
    slug = c.post(f"/api/v1/weddings/{wid}/publish").json()["publicSlug"]
    page = client.get(f"/api/v1/public/{slug}").json()
    assert page["replies"] and page["wedding"]["qr"]["recipient"] == "Couple Account"
    assert client.get(page["wedding"]["photos"][0]["src"]).status_code == 200
    assert client.get(page["wedding"]["qr"]["src"]).status_code == 200
    # edits stay private until published again, and replaced files stay available meanwhile
    changed = c.put(f"/api/v1/weddings/{wid}", json={**WEDDING, "brideName": "Draft Only", "version": 2})
    assert changed.json()["unpublishedChanges"]
    from app.core.db import session_factory
    from app.models import Media, Wedding
    from app.services import weddings as service
    from datetime import timedelta
    with session_factory()() as db:
        assert service.remove_orphans(db, db.get(Wedding, __import__("uuid").UUID(wid)), timedelta(0)) == []
    assert "Draft Only" not in client.get(f"/api/v1/public/{slug}").text

    a = c.post(f"/api/v1/weddings/{wid}/guests", json={"name": "Family A", "maxAttendees": 3, "phone": "012000111"}).json()
    b = c.post(f"/api/v1/weddings/{wid}/guests", json={"name": "Family B", "maxAttendees": 2}).json()
    mine = client.get(f"/api/v1/public/{slug}/guests/{a['token']}")
    assert mine.json()["name"] == "Family A" and "012000111" not in mine.text and "Family B" not in mine.text
    url = f"/api/v1/public/{slug}/guests/{a['token']}/rsvp"
    assert client.put(url, json={"attending": True, "count": 4}).status_code == 422  # household limit, on the server
    assert client.put(url, json={"attending": True, "count": 0}).status_code == 422
    assert client.put(url, json={"attending": True, "count": 3}).status_code == 200
    assert client.put(url, json={"attending": True, "count": 2}).status_code == 200  # change of mind
    listed = c.get(f"/api/v1/weddings/{wid}/guests").json()["items"]
    assert {g["name"]: g["rsvp"] and g["rsvp"]["count"] for g in listed} == {"Family A": 2, "Family B": None}
    assert client.get(f"/api/v1/public/{slug}/guests/not-a-token").status_code == 404
    assert client.get(f"/api/v1/weddings/{wid}/guests").status_code == 401
    assert signed_in().get(f"/api/v1/weddings/{wid}/guests").status_code == 404
    assert signed_in().delete(f"/api/v1/weddings/{wid}/guests/{b['id']}").status_code == 404

    gift = {"name": "Friend", "amount": 50, "verification_status": "verified"}
    assert client.post(f"/api/v1/public/{slug}/gifts", json=gift).status_code == 422
    gift.pop("verification_status")
    assert client.post(f"/api/v1/public/{slug}/gifts", json=gift).json()["verification_status"] == "unverified"
    wishes = client.post(f"/api/v1/public/{slug}/wishes", json={"name": "Friend", "text": "Congratulations"}).json()["wishes"]
    assert c.patch(f"/api/v1/weddings/{wid}/wishes/{wishes[0]['id']}", json={"hidden": True}).status_code == 200
    assert client.get(f"/api/v1/public/{slug}").json()["wishes"] == []

    assert c.delete(f"/api/v1/weddings/{wid}/publish").status_code == 204
    assert client.get(f"/api/v1/public/{slug}").status_code == 404


def test_guest_import_respects_the_limit(signed_in, admin):
    c = signed_in()
    wid = make(c, templateSlug="kbach-heritage")["id"]
    assert c.post(f"/api/v1/weddings/{wid}/guests", json={"name": "Early"}).status_code == 402
    pay(c, admin, wid, "premium")
    batch = [{"name": f"Guest {i}"} for i in range(301)]
    assert c.post(f"/api/v1/weddings/{wid}/guests/import", json={"guests": batch}).status_code == 402
    assert c.post(f"/api/v1/weddings/{wid}/guests/import", json={"guests": batch[:300]}).json() == {"added": 300}


def test_payments_must_be_set_up_and_accounts_can_still_be_deleted(signed_in, admin):
    from app.core.config import settings
    from app.core.db import session_factory
    from app.models import Order, SiteSetting
    c = signed_in()
    wid = make(c, templateSlug="kbach-heritage")["id"]
    o = pay(c, admin, wid)
    assert c.request("DELETE", "/api/v1/auth/me", json={"password": "long-password-1"}).status_code == 204
    assert not list(settings.media_dir.glob(f"proofs/{o['id']}/*"))
    with session_factory()() as db:
        kept = db.scalar(select(Order).where(Order.code == o["code"]))
        assert kept.status == "paid" and kept.payer_name == "" and kept.user_id is None
        db.delete(db.scalar(select(SiteSetting)))
        db.commit()
    other = signed_in()
    assert other.post(f"/api/v1/weddings/{make(other)['id']}/orders", json={"plan": "royal"}).status_code == 503
