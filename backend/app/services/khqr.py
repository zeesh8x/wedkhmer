"""KHQR (EMVCo tag-length-value) reading and building, matching the National Bank of Cambodia's bakong-khqr library."""
import hashlib
from decimal import Decimal


def parse(text: str) -> dict[str, str]:
    out, i = {}, 0
    while i < len(text):
        tag, size = text[i:i + 2], text[i + 2:i + 4]
        if len(tag) != 2 or not size.isdigit() or i + 4 + int(size) > len(text):
            raise ValueError("not a KHQR")
        out[tag] = text[i + 4:i + 4 + int(size)]
        i += 4 + int(size)
    return out


def crc16(text: str) -> str:
    crc = 0xFFFF
    for byte in text.encode():
        crc ^= byte << 8
        for _ in range(8):
            crc = ((crc << 1) ^ 0x1021 if crc & 0x8000 else crc << 1) & 0xFFFF
    return f"{crc:04X}"


def field(tag: str, value: str) -> str:
    if len(value) > 99:
        raise ValueError("KHQR field too long")
    return f"{tag}{len(value):02d}{value}"


def template_from(text: str) -> dict:
    """Takes the receiving account out of a bank app's own KHQR."""
    if len(text) < 20 or crc16(text[:-4]) != text[-4:].upper():
        raise ValueError("checksum does not match")
    data = parse(text)
    tag = "29" if "29" in data else "30" if "30" in data else None
    if not tag or data.get("58") != "KH":
        raise ValueError("not a KHQR")
    account_id = parse(data[tag]).get("00", "")
    if "@" not in account_id:
        raise ValueError("no Bakong account id")
    return {"tag": tag, "account": data[tag], "account_id": account_id, "mcc": data.get("52", "5999"),
            "name": data.get("59", ""), "city": data.get("60", "Phnom Penh")}


def amount_text(amount: Decimal) -> str:
    return str(int(amount)) if amount == int(amount) else f"{amount:.2f}"


def build(template: dict, amount: Decimal, bill: str, created_ms: int, expires_ms: int) -> str:
    """A one-time US dollar KHQR with a fixed amount."""
    body = "".join((field("00", "01"), field("01", "12"), field(template["tag"], template["account"]), field("52", template["mcc"]),
                    field("53", "840"), field("54", amount_text(amount)), field("58", "KH"), field("59", template["name"]),
                    field("60", template["city"]), field("62", field("01", bill)),
                    field("99", field("00", str(created_ms)) + field("01", str(expires_ms))))) + "6304"
    return body + crc16(body)


def md5(text: str) -> str:
    return hashlib.md5(text.encode()).hexdigest()  # required by the Bakong API; not used for security
