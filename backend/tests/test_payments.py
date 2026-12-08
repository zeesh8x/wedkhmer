"""Automatic detection. Bakong is replaced by a stand-in; nothing here talks to a real bank."""
from decimal import Decimal
import pytest
from sqlalchemy import delete, select
from conftest import image_bytes
from test_accounts import make
from test_commerce import order
from app.services import bakong, khqr, payments

TEMPLATE = {"tag": "29", "account": khqr.field("00", "khqr@testbank") + khqr.field("01", "000111222") + khqr.field("02", "TESTBANK"),
            "account_id": "khqr@testbank", "mcc": "5999", "name": "Sample Merchant", "city": "Phnom Penh"}
# produced by the National Bank of Cambodia's bakong-khqr 1.0.20 for the same made-up details
OFFICIAL = "00020101021229420013khqr@testbank01090001112220208TESTBANK520459995303840540512.995802KH5915Sample Merchant6010Phnom Penh62130109WKTEST1239934001317964000001230113479640180012363042592"


def static_code() -> str:
    body = "".join((khqr.field("00", "01"), khqr.field("01", "11"), khqr.field("29", TEMPLATE["account"]), khqr.field("52", "5999"),
                    khqr.field("53", "116"), khqr.field("58", "KH"), khqr.field("59", "Sample Merchant"), khqr.field("60", "Phnom Penh"))) + "6304"
    return body + khqr.crc16(body)


def test_khqr_matches_the_official_library():
    assert khqr.build(TEMPLATE, Decimal("12.99"), "WKTEST123", 1796400000123, 4796401800123) == OFFICIAL
    assert khqr.template_from(static_code()) == TEMPLATE
    with pytest.raises(ValueError):
        khqr.template_from(static_code()[:-1] + "0")


class Bank:
    def __init__(self):
        self.paid, self.down, self.asked = {}, None, 0

    def check(self, md5, token):
        self.asked += 1
        if self.down:
            raise bakong.Unavailable(self.down)
        return self.paid.get(md5)


@pytest.fixture
def shop(signed_in, monkeypatch):
    from app.core.config import settings
    from app.core.db import session_factory
    from app.models import Order, SiteSetting, User
    bank = Bank()
    monkeypatch.setattr(bakong, "check_md5", bank.check)
    monkeypatch.setattr(settings, "bakong_token", "test-token")
    admin = signed_in("admin")
    with session_factory()() as db:
        db.execute(delete(Order))
        db.execute(delete(SiteSetting))
        db.scalar(select(User).where(User.email == admin.email)).role = "admin"
        db.commit()
    r = admin.post("/api/v1/admin/payment-settings", data={"recipient": "Sample", "bank": "Test"},
                   files={"file": ("q.png", payments.qr_png(static_code()))})
    assert r.json() == {"configured": True, "readable": True}, r.text
    return bank, admin, session_factory


def attempt_of(factory, order_id):
    from app.models import PaymentAttempt
    with factory()() as db:
        return db.scalar(select(PaymentAttempt).where(PaymentAttempt.order_id == order_id).order_by(PaymentAttempt.created_at.desc()))


def recheck(factory):
    from app.models import PaymentAttempt
    with factory()() as db:
        for a in db.scalars(select(PaymentAttempt)):
            a.checked_at = None
        db.commit()


def receipt(attempt, **changes):
    return {"hash": "h" * 60 + attempt.md5[:4], "toAccountId": "khqr@testbank", "currency": "USD", "amount": 12.99, **changes}


def buyer(signed_in):
    c = signed_in()
    wid = make(c, templateSlug="kbach-heritage")["id"]
    return c, wid, order(c, wid)


def test_payment_unlocks_the_plan_without_any_person(signed_in, shop):
    bank, admin, factory = shop
    c, wid, o = buyer(signed_in)
    assert o["qrExpiresAt"] and c.get(f"/api/v1/orders/{o['id']}/qr.png").content[:4] == b"\x89PNG"
    a = attempt_of(factory, o["id"])
    assert "540512.99" in a.khqr and "5303840" in a.khqr and o["code"] in a.khqr
    assert c.get(f"/api/v1/orders/{o['id']}/status").json()["status"] == "pending"
    assert c.post(f"/api/v1/weddings/{wid}/publish").status_code == 402
    bank.paid[a.md5] = receipt(a)
    recheck(factory)
    assert c.get(f"/api/v1/orders/{o['id']}/status").json()["status"] == "paid"
    assert c.post(f"/api/v1/weddings/{wid}/publish").status_code == 200
    assert admin.get("/api/v1/admin/summary").json()["paid"] == 1


@pytest.mark.parametrize("wrong", [{"amount": 0.01}, {"currency": "KHR"}, {"toAccountId": "someone@else"}, {"hash": ""}])
def test_wrong_details_never_unlock(signed_in, shop, wrong):
    bank, _, factory = shop
    c, wid, o = buyer(signed_in)
    a = attempt_of(factory, o["id"])
    bank.paid[a.md5] = receipt(a, **wrong)
    assert c.get(f"/api/v1/orders/{o['id']}/status").json()["status"] == "pending"
    assert c.post(f"/api/v1/weddings/{wid}/publish").status_code == 402


def test_one_bank_transaction_pays_once(signed_in, shop):
    bank, _, factory = shop
    first, second = buyer(signed_in), buyer(signed_in)
    for c, _, o in (first, second):
        a = attempt_of(factory, o["id"])
        bank.paid[a.md5] = receipt(a, hash="same-transaction")
    results = [c.get(f"/api/v1/orders/{o['id']}/status").json()["status"] for c, _, o in (first, second)]
    assert results == ["paid", "pending"]


def test_outage_changes_nothing_and_the_watcher_catches_up(signed_in, shop):
    bank, _, factory = shop
    c, wid, o = buyer(signed_in)
    a = attempt_of(factory, o["id"])
    bank.paid[a.md5] = receipt(a)
    bank.down = "blocked"
    r = c.get(f"/api/v1/orders/{o['id']}/status").json()
    assert r["status"] == "pending" and r["bankReachable"] is False
    bank.down = None
    recheck(factory)
    with factory()() as db:
        payments.sweep(db)  # nobody has the page open
    assert c.get(f"/api/v1/weddings/{wid}/checkout").json()["paid"] == "premium"


def test_repeat_requests_reuse_the_code_and_checks_are_throttled(signed_in, shop):
    bank, _, factory = shop
    c, wid, o = buyer(signed_in)
    assert order(c, wid)["id"] == o["id"]
    for _ in range(5):
        c.get(f"/api/v1/orders/{o['id']}/status")
    assert bank.asked == 1
    assert signed_in().get(f"/api/v1/orders/{o['id']}/status").status_code == 404


def test_expired_token_is_renewed(shop, monkeypatch):
    from app.core.config import settings
    _, admin, factory = shop
    monkeypatch.setattr(settings, "bakong_email", "owner@example.com")
    monkeypatch.setattr(bakong, "renew", lambda email: "fresh")

    def check(md5, token):
        if token != "fresh":
            raise bakong.Unavailable("token")
    monkeypatch.setattr(bakong, "check_md5", check)
    assert admin.post("/api/v1/admin/bakong-test").json() == {"result": "ok"}


def test_only_clear_answers_are_trusted(monkeypatch):
    answers = {"responseCode": 1, "errorCode": 1}
    monkeypatch.setattr(bakong, "call", lambda *a, **k: answers)
    assert bakong.check_md5("x", "t") is None
    for bad, kind in (({"errorCode": 6, "responseCode": 1}, "token"), ({}, "response"), ({"responseCode": 0, "data": None}, "response")):
        answers = bad
        with pytest.raises(bakong.Unavailable) as error:
            bakong.check_md5("x", "t")
        assert error.value.kind == kind
