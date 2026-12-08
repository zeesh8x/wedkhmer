"""Automatic unlocking in a real browser. Bakong is a STAND-IN on port 8999; no real bank is involved.
Start the API with BAKONG_TOKEN=stub BAKONG_BASE_URL=http://127.0.0.1:8999, the website with API_URL, and set DATABASE_URL."""
import json, os, subprocess, sys, threading, time
from http.server import BaseHTTPRequestHandler, ThreadingHTTPServer
from pathlib import Path
from playwright.sync_api import sync_playwright, expect

BASE = os.environ.get("BASE", "http://localhost:3000")
SHOTS = Path(sys.argv[1] if len(sys.argv) > 1 else "e2e/shots"); SHOTS.mkdir(parents=True, exist_ok=True)
ROOT = Path(__file__).resolve().parent.parent
PY, STAMP, PASSWORD = str(ROOT / "backend/.venv/bin/python"), int(time.time()), "long-password-1"
PAID, problems = {}, []
MAKE_QR = """
import sys
from app.services import khqr, payments
f = khqr.field
account = f('00','khqr@testbank') + f('01','000111222') + f('02','TESTBANK')
body = ''.join((f('00','01'), f('01','11'), f('29',account), f('52','5999'), f('53','116'), f('58','KH'), f('59','Sample Merchant'), f('60','Phnom Penh'))) + '6304'
sys.stdout.buffer.write(payments.qr_png(body + khqr.crc16(body)))
"""


class Bank(BaseHTTPRequestHandler):
    def do_POST(self):
        body = json.loads(self.rfile.read(int(self.headers["content-length"])))
        data = PAID.get(body.get("md5"))
        out = json.dumps({"responseCode": 0, "data": data} if data else {"responseCode": 1, "errorCode": 1, "data": None}).encode()
        self.send_response(200); self.send_header("content-type", "application/json"); self.end_headers(); self.wfile.write(out)

    def log_message(self, *a):
        pass


def sql(query):
    url = os.environ["DATABASE_URL"].replace("+psycopg", "")
    return subprocess.run(["psql", url, "-tAc", query], check=True, capture_output=True, text=True).stdout.strip()


def register(page, email):
    page.goto(BASE + "/register", wait_until="networkidle")
    page.get_by_label("Your name").fill("Test"); page.get_by_label("Email").fill(email); page.get_by_label("Password").fill(PASSWORD)
    page.get_by_role("button", name="Create account").click(); page.wait_for_url("**/dashboard", timeout=30000)


def watch(page, label):
    page.on("dialog", lambda d: d.accept())
    page.on("pageerror", lambda e: problems.append(f"{label} pageerror {e}"))
    page.on("console", lambda m: m.type == "error" and problems.append(f"{label} console {page.url} {m.text[:300]}"))


server = ThreadingHTTPServer(("127.0.0.1", 8999), Bank); threading.Thread(target=server.serve_forever, daemon=True).start()
with sync_playwright() as p:
    browser = p.chromium.launch()
    admin = browser.new_context(viewport={"width": 1366, "height": 900}).new_page(); watch(admin, "admin")
    register(admin, f"admin-auto-{STAMP}@example.com")
    subprocess.run([PY, "-m", "app.services.make_admin", f"admin-auto-{STAMP}@example.com"], cwd=ROOT / "backend", check=True)
    qr = subprocess.run([PY, "-c", MAKE_QR], cwd=ROOT / "backend", check=True, capture_output=True).stdout
    admin.goto(BASE + "/admin", wait_until="networkidle")
    admin.get_by_label("Recipient").fill("Sample Merchant"); admin.get_by_label("Bank").fill("Test Bank")
    admin.get_by_label("KHQR image").set_input_files({"name": "q.png", "mimeType": "image/png", "buffer": qr})
    admin.get_by_role("button", name="Save", exact=True).first.click()
    status = admin.get_by_test_id("auto-status"); expect(status).to_contain_text("unlock automatically"); expect(status).to_contain_text("khqr@testbank")
    status.get_by_role("button", name="Test the bank connection").click(); expect(status).to_contain_text("Connected. The token works.")
    admin.screenshot(path=SHOTS / "auto-admin.png", full_page=True)
    print("ok admin: code read from the image, connection test passes")

    couple = browser.new_context(**p.devices["iPhone 13"], accept_downloads=True); page = couple.new_page(); watch(page, "couple")
    register(page, f"couple-auto-{STAMP}@example.com")
    page.goto(BASE + "/create", wait_until="networkidle"); page.get_by_role("button", name="Fill with sample couple").click()
    expect(page.get_by_test_id("cloud-status")).to_contain_text("Saved to your account", timeout=20000)
    page.goto(BASE + "/checkout", wait_until="networkidle")
    page.get_by_role("button", name="Select").first.click()
    image = page.get_by_test_id("auto-qr"); expect(image).to_be_visible()
    page.wait_for_function("() => document.querySelector('[data-testid=auto-qr]').naturalWidth > 0")
    code = page.get_by_test_id("order-code").inner_text()
    with page.expect_download() as saved:
        page.get_by_role("link", name="Save code image").click()
    assert saved.value.suggested_filename == f"khqr-{code}.png" and Path(saved.value.path()).read_bytes()[:4] == b"\x89PNG"
    page.wait_for_timeout(6000)
    expect(page.get_by_test_id("watching")).to_contain_text("Waiting for your payment")
    expect(page.get_by_test_id("publish-panel")).to_have_count(0)
    assert page.evaluate("document.documentElement.scrollWidth - window.innerWidth") <= 1
    page.screenshot(path=SHOTS / "auto-pay.png", full_page=True)
    print("ok couple sees a one-time code; nothing unlocks before payment")

    md5, account, amount = sql("select a.md5, a.account_id, o.amount_usd from payment_attempts a join orders o on o.id = a.order_id "
                               f"where o.code = '{code}' order by a.created_at desc limit 1").split("|")
    PAID[md5] = {"hash": f"{STAMP:064d}", "toAccountId": account, "currency": "USD", "amount": float(amount)}
    started = time.time()
    expect(page.get_by_test_id("publish-panel")).to_be_visible(timeout=40000)
    print(f"ok unlocked by itself {time.time() - started:.0f}s after the stand-in bank reported the payment")
    page.get_by_role("button", name="Publish", exact=True).click()
    expect(page.get_by_test_id("live-link")).to_be_visible(); page.screenshot(path=SHOTS / "auto-live.png", full_page=True)
    print("ok couple publishes with nobody approving")
    browser.close()
server.shutdown()
if problems:
    print("\n".join(problems[:30])); sys.exit(1)
print("AUTOMATIC PAYMENT FLOW PASSED (stand-in bank)")
