"""Renders the link-preview images from the running site (localhost:3000), so Khmer is shaped by a real browser."""
from pathlib import Path
from playwright.sync_api import sync_playwright

OUT = Path(__file__).resolve().parent.parent / "frontend" / "public" / "og"
with sync_playwright() as p:
    b = p.chromium.launch()
    for name, path in (("sokha-dara", "/i/sokha-dara"), ("wedkhmer", "/")):
        page = b.new_page(viewport={"width": 1200, "height": 900})
        page.goto(f"http://localhost:3000{path}?lang=km", wait_until="networkidle")
        page.set_viewport_size({"width": 1200, "height": 630})
        page.wait_for_timeout(500)
        OUT.mkdir(parents=True, exist_ok=True)
        page.screenshot(path=OUT / f"{name}.jpg", type="jpeg", quality=88)
        page.close()
    b.close()
