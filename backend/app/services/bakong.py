"""The only code that talks to Bakong. It never decides that money arrived unless Bakong says so."""
import json
import urllib.error
import urllib.request
from app.core.config import settings


class Unavailable(Exception):
    """No trustworthy answer. kind: token, blocked, network or response."""
    def __init__(self, kind: str):
        super().__init__(kind)
        self.kind = kind


def call(path: str, body: dict, token: str = "") -> dict:
    headers = {"content-type": "application/json", "user-agent": "wedkhmer/1.0"}
    if token:
        headers["authorization"] = f"Bearer {token}"
    if settings.bakong_relay_key:
        headers["x-relay-key"] = settings.bakong_relay_key
    request = urllib.request.Request(settings.bakong_base_url.rstrip("/") + path, json.dumps(body).encode(), headers)
    try:
        with urllib.request.urlopen(request, timeout=8) as response:
            return json.load(response)
    except urllib.error.HTTPError as error:
        raise Unavailable({401: "token", 403: "blocked"}.get(error.code, "response")) from None
    except (urllib.error.URLError, TimeoutError, OSError):
        raise Unavailable("network") from None
    except ValueError:
        raise Unavailable("response") from None


def check_md5(md5: str, token: str) -> dict | None:
    """The transaction if Bakong reports it as successful, None if there is no successful payment."""
    answer = call("/v1/check_transaction_by_md5", {"md5": md5}, token)
    if not isinstance(answer, dict):
        raise Unavailable("response")
    if answer.get("responseCode") == 0 and isinstance(answer.get("data"), dict):
        return answer["data"]
    if answer.get("errorCode") == 6:
        raise Unavailable("token")
    if answer.get("responseCode") == 1 and answer.get("errorCode") in (1, 3):  # not found, or the transfer failed
        return None
    raise Unavailable("response")


def renew(email: str) -> str:
    answer = call("/v1/renew_token", {"email": email})
    token = (answer.get("data") or {}).get("token") if isinstance(answer, dict) else None
    if not token:
        raise Unavailable("token")
    return token
