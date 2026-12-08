"""Buy, approve, publish, invite, reply. Needs the app on BASE with the API, and DATABASE_URL to grant the admin role."""
import io, os, subprocess, sys, re, time
from pathlib import Path
from PIL import Image
from playwright.sync_api import sync_playwright, expect

BASE = os.environ.get("BASE", "http://localhost:3000")
SHOTS = Path(sys.argv[1] if len(sys.argv) > 1 else "e2e/shots"); SHOTS.mkdir(parents=True, exist_ok=True)
ROOT = Path(__file__).resolve().parent.parent
STAMP, PASSWORD = int(time.time()), "long-password-1"
problems = []


def watch(page, label):
    page.on("pageerror", lambda e: problems.append(f"{label} pageerror {e}"))
    page.on("console", lambda m: m.type == "error" and problems.append(f"{label} console {page.url} {m.text[:300]}"))
    page.on("dialog", lambda d: d.accept())


def png():
    out = io.BytesIO(); Image.new("RGB", (400, 400), "#222222").save(out, "PNG"); return out.getvalue()


def register(page, email):
    page.goto(BASE + "/register", wait_until="networkidle")
    page.get_by_label("Your name").fill("Test"); page.get_by_label("Email").fill(email); page.get_by_label("Password").fill(PASSWORD)
    page.get_by_role("button", name="Create account").click(); page.wait_for_url("**/dashboard", timeout=30000)


def overflow(page, label):
    extra = page.evaluate("document.documentElement.scrollWidth - window.innerWidth")
    if extra > 1: problems.append(f"{label} overflows by {extra}px")


with sync_playwright() as p:
    browser = p.chromium.launch()
    boss = browser.new_context(viewport={"width": 1366, "height": 900}); admin = boss.new_page(); watch(admin, "admin")
    register(admin, f"admin-{STAMP}@example.com")
    subprocess.run([str(ROOT / "backend/.venv/bin/python"), "-m", "app.services.make_admin", f"admin-{STAMP}@example.com"], cwd=ROOT / "backend", check=True)
    admin.goto(BASE + "/admin", wait_until="networkidle")
    admin.get_by_label("Recipient").fill("Sample Partner"); admin.get_by_label("Bank").fill("Sample Bank")
    admin.get_by_label("KHQR image").set_input_files({"name": "q.png", "mimeType": "image/png", "buffer": png()})
    admin.get_by_role("button", name="Save", exact=True).first.click(); expect(admin.get_by_role("status").first).to_contain_text("Saved")
    print("ok admin sets the receiving KHQR")

    couple = browser.new_context(**p.devices["iPhone 13"]); page = couple.new_page(); watch(page, "couple")
    register(page, f"couple-{STAMP}@example.com")
    page.goto(BASE + "/create", wait_until="networkidle"); page.get_by_role("button", name="Fill with sample couple").click()
    expect(page.get_by_test_id("cloud-status")).to_contain_text("Saved to your account", timeout=20000)
    page.goto(BASE + "/checkout", wait_until="networkidle")
    page.get_by_role("button", name="Select").first.click()
    panel = page.get_by_test_id("pay-panel"); expect(panel).to_contain_text("$12.99")
    code = page.get_by_test_id("order-code").inner_text()
    expect(panel.locator("img[alt=KHQR]")).to_have_js_property("complete", True)
    overflow(page, "checkout"); page.screenshot(path=SHOTS / "pay.png", full_page=True)
    page.get_by_label("Name on the paying account").fill("Sample Payer")
    page.get_by_label("Payment screenshot").set_input_files({"name": "p.png", "mimeType": "image/png", "buffer": png()})
    page.get_by_role("button", name="Send for checking").click()
    expect(page.get_by_test_id("waiting")).to_contain_text(code)
    expect(page.get_by_test_id("publish-panel")).to_have_count(0)
    print("ok couple pays and waits; nothing unlocks yet")

    admin.reload(wait_until="networkidle")
    review = admin.get_by_test_id("review").filter(has_text=code)
    expect(review.get_by_role("button", name="Confirm payment")).to_be_disabled()
    admin.screenshot(path=SHOTS / "admin.png", full_page=True)
    review.get_by_label("Transaction number").fill(f"TX{STAMP}"); review.get_by_label("I opened the bank app").check()
    review.get_by_role("button", name="Confirm payment").click(); expect(review).to_have_count(0)
    page.get_by_role("button", name="Check now").click()
    page.get_by_role("button", name="Publish", exact=True).click()
    link = page.get_by_test_id("live-link").get_attribute("href")
    print("ok admin confirms, couple publishes", link)

    page.goto(BASE + "/dashboard/guests", wait_until="networkidle")
    page.get_by_role("button", name="Add guest").click()
    box = page.get_by_role("dialog"); box.get_by_label("Guest name").fill("Sample Family"); box.get_by_label("Maximum attendees").fill("3"); box.get_by_role("button", name="Save guest").click()
    expect(page.get_by_test_id("guest-row")).to_have_count(1)
    page.get_by_label("Import CSV").set_input_files({"name": "g.csv", "mimeType": "text/csv", "buffer": "name,household,phone,seats,language\nសុខ,,,2,km\n".encode()})
    expect(page.get_by_test_id("guest-row")).to_have_count(2)
    overflow(page, "guests"); page.screenshot(path=SHOTS / "guests.png", full_page=True)
    guests = page.request.get(BASE + "/api/v1/weddings").json()["items"][0]["id"]
    token = next(g["token"] for g in page.request.get(f"{BASE}/api/v1/weddings/{guests}/guests").json()["items"] if g["name"] == "Sample Family")

    phone = browser.new_context(**p.devices["iPhone 13"]); g = phone.new_page(); watch(g, "guest")
    g.goto(f"{BASE}{link}/{token}", wait_until="networkidle")
    g.get_by_role("button", name=re.compile("Open invitation|បើកធៀប")).click(); expect(g.get_by_role("dialog")).to_have_count(0, timeout=8000)
    if g.get_by_role("button", name="English").count(): g.get_by_role("button", name="English").click()
    expect(g.get_by_test_id("greeting")).to_contain_text("Sample Family")
    g.get_by_role("radio", name="Joyfully accept").click(); g.get_by_label("How many will attend?").select_option("3")
    g.get_by_role("button", name="Send reply").click(); expect(g.get_by_text("Your reply is saved")).to_be_visible()
    g.get_by_label("Your wish").fill("Much happiness"); g.get_by_role("button", name="Post wish").click(); expect(g.get_by_text("Much happiness")).to_be_visible()
    g.get_by_text("Tell the couple about your gift").click(); g.get_by_label("Amount").fill("40"); g.get_by_role("button", name="Record my note").click()
    expect(g.get_by_text("Recorded as unverified")).to_be_visible()
    g.reload(wait_until="networkidle")
    g.get_by_role("button", name=re.compile("Open invitation|បើកធៀប")).click(); expect(g.get_by_role("dialog")).to_have_count(0, timeout=8000)
    if g.get_by_role("button", name="English").count(): g.get_by_role("button", name="English").click()
    expect(g.get_by_text("Your reply is saved")).to_be_visible()  # kept on the server, not in this phone
    overflow(g, "invitation"); g.screenshot(path=SHOTS / "live-guest.png", full_page=True)

    page.reload(wait_until="networkidle")
    expect(page.get_by_test_id("guest-row").filter(has_text="Sample Family")).to_contain_text("Attending (3)")
    page.goto(BASE + "/dashboard/blessings", wait_until="networkidle")
    gift = page.get_by_test_id("gift"); expect(gift).to_contain_text("$40"); expect(gift).to_contain_text(re.compile("nverified"))
    gift.get_by_role("button", name="I checked my bank").click(); expect(gift.get_by_role("button", name="Mark unverified")).to_be_visible()
    print("ok guests invited, reply, wish and gift note reach the couple")

    anon = browser.new_context(); s = anon.new_page(); watch(s, "search")
    assert "Disallow: /i/" in s.request.get(BASE + "/robots.txt").text()
    sitemap = s.request.get(BASE + "/sitemap.xml").text(); assert "/pricing?lang=km" in sitemap and "/i/" not in sitemap
    s.goto(BASE + "/?lang=km", wait_until="networkidle"); assert s.locator("html").get_attribute("lang") == "km"
    s.get_by_role("button", name="EN").first.click(); expect(s.locator("html")).to_have_attribute("lang", "en")
    for path in ("/terms", "/privacy", "/refunds", "/contact", "/pricing"):
        for lang in ("en", "km"):
            s.set_viewport_size({"width": 375, "height": 800}); s.goto(f"{BASE}{path}?lang={lang}", wait_until="networkidle"); overflow(s, path)
    assert admin.request.get(BASE + "/admin").status == 200 and page.request.get(BASE + "/admin").status == 404
    print("ok search files, Khmer addresses, legal pages, admin is private")
    browser.close()

if problems:
    print("\n".join(problems[:30])); sys.exit(1)
print("ALL SALES FLOWS PASSED")
