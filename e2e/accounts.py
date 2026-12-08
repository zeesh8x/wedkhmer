"""Account journey against the real API. Requires the web app on BASE started with API_URL set. Usage: python e2e/accounts.py [screenshot_dir]"""
import io, os, sys, re, time
from pathlib import Path
from PIL import Image
from playwright.sync_api import sync_playwright, expect

BASE = os.environ.get("BASE", "http://localhost:3000")
SHOTS = Path(sys.argv[1] if len(sys.argv) > 1 else "e2e/shots"); SHOTS.mkdir(parents=True, exist_ok=True)
ROOT = Path(__file__).resolve().parent.parent
EMAIL, PASSWORD = f"host-{int(time.time())}@example.com", "long-password-1"
problems = []


def watch(page, label):
    page.on("pageerror", lambda e: problems.append(f"{label} pageerror {e}"))
    # 409 is provoked deliberately below
    page.on("console", lambda m: m.type == "error" and "409" not in m.text and problems.append(f"{label} console {page.url} {m.text[:300]}"))
    page.on("dialog", lambda d: d.accept())


def picture(color, fmt):
    out = io.BytesIO(); Image.new("RGB", (600, 800), color).save(out, fmt); return out.getvalue()


def synced(page):
    expect(page.get_by_test_id("cloud-status")).to_contain_text("Saved to your account", timeout=20000)


def login(page):
    page.goto(BASE + "/login", wait_until="networkidle")
    page.get_by_label("Email").fill(EMAIL); page.get_by_label("Password").fill(PASSWORD)
    page.get_by_role("button", name="Log in", exact=True).click(); page.wait_for_url("**/dashboard")


with sync_playwright() as p:
    browser = p.chromium.launch()
    a = browser.new_context(viewport={"width": 1366, "height": 900}); page = a.new_page(); watch(page, "host")
    page.goto(BASE + "/dashboard"); page.wait_for_url("**/login?next=/dashboard")

    # a signed-out draft, with a photo, a payment code and a song
    page.goto(BASE + "/create", wait_until="networkidle")
    page.get_by_role("button", name="Fill with sample couple").click()
    expect(page.get_by_test_id("cloud-status")).to_contain_text("Not saved to an account")
    page.get_by_role("button", name="Photos", exact=True).click()
    page.locator("input[type=file]").first.set_input_files({"name": "us.jpg", "mimeType": "image/jpeg", "buffer": picture("#8a3b52", "JPEG")})
    page.wait_for_timeout(1200)
    page.goto(BASE + "/create/design", wait_until="networkidle")
    page.get_by_text("Background music", exact=True).click(); page.get_by_label("I have the right").check()
    page.get_by_label("Upload your own song").set_input_files({"name": "our-song.mp3", "mimeType": "audio/mpeg", "buffer": (ROOT / "frontend/public/music/lotus-pond.mp3").read_bytes()})
    expect(page.get_by_role("button", name="Your song: our-song.mp3", exact=True)).to_be_visible()
    page.wait_for_timeout(800)

    # registering adopts that draft
    page.goto(BASE + "/register", wait_until="networkidle")
    page.get_by_label("Your name").fill("Test Host"); page.get_by_label("Email").fill(EMAIL); page.get_by_label("Password").fill(PASSWORD)
    page.get_by_role("button", name="Create account").click(); page.wait_for_url("**/dashboard", timeout=30000)
    expect(page.get_by_test_id("saved-wedding")).to_have_count(1); synced(page)
    saved = page.request.get(BASE + "/api/v1/weddings").json()["items"][0]["wedding"]
    assert saved["music"]["src"].startswith("/api/v1/media/"), saved["music"]
    assert any(x["src"].startswith("/api/v1/media/") for x in saved["photos"])
    assert "data:" not in str(saved)
    page.screenshot(path=SHOTS / "my-weddings.png")
    print("ok signed-out draft adopted into the new account with photo and song")

    # preview link on a stranger's phone
    page.get_by_role("button", name="Create preview link").click()
    link = page.get_by_test_id("preview-link").get_by_role("link", name="Open").get_attribute("href")
    guest = browser.new_context(**p.devices["iPhone 13"]); g = guest.new_page(); watch(g, "guest")
    g.goto(BASE + link, wait_until="networkidle")
    expect(g.get_by_test_id("preview-banner")).to_be_visible()
    g.screenshot(path=SHOTS / "preview-closed.png")
    g.get_by_role("button", name=re.compile("Open invitation|បើកធៀប")).click()
    expect(g.get_by_role("dialog")).to_have_count(0, timeout=8000)
    expect(g.get_by_role("button", name=re.compile("Pause music|ផ្អាកតន្ត្រី|Play music|ចាក់តន្ត្រី"))).to_be_visible()
    assert "KHQR" not in g.content()
    for img in g.locator("img[src*='/api/v1/preview/']").all():
        img.scroll_into_view_if_needed(); expect(img).to_have_js_property("complete", True); assert img.evaluate("i => i.naturalWidth") > 0
    assert g.locator("img[src*='/api/v1/preview/']").count() >= 1
    assert guest.request.get(BASE + saved["music"]["src"]).status == 401  # the owner's address stays private
    g.screenshot(path=SHOTS / "preview-open.png", full_page=True)
    print("ok preview link shows photos and music, hides the payment code")

    # editing from a second device, then a clash
    page.get_by_role("button", name="Edit", exact=True).click(); page.wait_for_url("**/create")
    other = browser.new_context(viewport={"width": 820, "height": 1100}); o = other.new_page(); watch(o, "second")
    login(o); o.get_by_role("button", name="Edit", exact=True).click(); o.wait_for_url("**/create")
    o.get_by_role("button", name="Couple", exact=True).click()
    o.get_by_label("Bride's full name (Latin)").fill("Changed Elsewhere"); synced(o)
    o.wait_for_timeout(1500); synced(o)
    page.get_by_role("button", name="Couple", exact=True).click()
    page.get_by_label("Groom's full name (Latin)").fill("Edited Here")
    expect(page.get_by_test_id("cloud-status")).to_contain_text("changed on another device", timeout=20000)
    page.get_by_role("button", name="Load the other version").click()
    page.wait_for_load_state("networkidle"); synced(page)
    page.get_by_role("button", name="Couple", exact=True).click()
    expect(page.get_by_label("Bride's full name (Latin)")).to_have_value("Changed Elsewhere")
    print("ok second device and conflict handling")

    # log out clears the device; deleting the account removes everything
    page.goto(BASE + "/dashboard/settings", wait_until="networkidle")
    page.get_by_role("button", name="Log out").click(); page.wait_for_url("**/login")
    page.goto(BASE + "/create", wait_until="networkidle"); expect(page.get_by_label("Bride's full name (Latin)")).to_have_value("")
    login(page); page.goto(BASE + "/dashboard/settings", wait_until="networkidle")
    page.get_by_role("button", name="Delete my account").click()
    dialog = page.get_by_role("dialog"); dialog.get_by_label("Password").fill(PASSWORD); dialog.get_by_role("button", name="Delete everything").click()
    page.wait_for_url(BASE + "/")
    assert guest.request.get(BASE + link.replace("/p/", "/api/v1/preview/")).status == 404
    assert page.request.get(BASE + "/api/v1/weddings").status == 401
    print("ok logout and account deletion")
    browser.close()

# the provoked failures above are expected
problems = [x for x in problems if not ("401" in x and "second" not in x)]
if problems:
    print("\n".join(problems[:30])); sys.exit(1)
print("ALL ACCOUNT FLOWS PASSED")
