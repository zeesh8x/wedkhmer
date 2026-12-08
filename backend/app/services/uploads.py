import io
from fastapi import HTTPException
from PIL import Image, ImageOps

MAX_BYTES = 8 * 1024 * 1024
Image.MAX_IMAGE_PIXELS = 40_000_000


def process(kind: str, data: bytes) -> tuple[bytes, str, str]:
    """Returns (clean bytes, content type, extension). The client's file name and type are never trusted."""
    if len(data) > MAX_BYTES:
        raise HTTPException(413, "The file is larger than 8 MB")
    if kind == "audio":
        if data[:3] == b"ID3" or (len(data) > 2 and data[0] == 0xFF and data[1] & 0xE0 == 0xE0 and data[1] != 0xD8):
            return data, "audio/mpeg", "mp3"
        if data[4:8] == b"ftyp":
            return data, "audio/mp4", "m4a"
        raise HTTPException(415, "Use an MP3 or M4A file")
    try:
        with Image.open(io.BytesIO(data), formats=["JPEG", "PNG", "WEBP"]) as source:
            image = ImageOps.exif_transpose(source)
            image.thumbnail((1400, 1400) if kind == "qr" else (1600, 1600))
            image = image.convert("RGBA" if "A" in image.getbands() else "RGB")
            out = io.BytesIO()
            # Re-encoding drops metadata such as GPS position. QR codes stay lossless.
            if kind == "qr":
                image.save(out, "PNG")
                return out.getvalue(), "image/png", "png"
            image.save(out, "WEBP", quality=84)
            return out.getvalue(), "image/webp", "webp"
    except Exception as exc:
        raise HTTPException(415, "Use a readable JPG, PNG or WebP image") from exc
