"""Catalogue endpoints."""


def test_health(client):
    assert client.get("/api/v1/health").json() == {"status": "ok", "database": "ok"}


def test_plan_prices_come_from_database(client):
    prices = {p["id"]: p["price_usd"] for p in client.get("/api/v1/plans").json()["items"]}
    assert prices == {"starter": 0, "classic": 5.99, "premium": 12.99, "royal": 24.99}


def test_templates_paginate_and_keep_khmer(client):
    body = client.get("/api/v1/templates?page_size=5").json()
    assert body["total"] >= 10 and len(body["items"]) == 5
    assert client.get("/api/v1/templates/royal-khmer").json()["name"]["km"] == "រាជខ្មែរ"


def test_template_filters(client):
    items = client.get("/api/v1/templates?category=floral&language=km").json()["items"]
    assert items and all(t["category"] == "floral" and "km" in t["languages"] for t in items)


def test_errors_are_consistent(client):
    missing = client.get("/api/v1/templates/nope")
    assert missing.status_code == 404 and missing.json()["error"]["code"] == "not_found"
    bad = client.get("/api/v1/templates?page=0")
    assert bad.status_code == 422 and bad.json()["error"]["code"] == "validation_error"
