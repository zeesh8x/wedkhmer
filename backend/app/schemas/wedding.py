"""Wire format mirrors the frontend's Wedding type. Drafts may be incomplete, so most fields can be empty."""
from datetime import date, time
from typing import Annotated, Literal
from pydantic import BaseModel, ConfigDict, Field, StringConstraints, field_validator

Short = Annotated[str, StringConstraints(max_length=80)]
Line = Annotated[str, StringConstraints(max_length=160)]
Color = Annotated[str, StringConstraints(pattern=r"^(#[0-9a-fA-F]{6}|color-mix\(in srgb, #[0-9a-fA-F]{6} \d{1,3}%, white\))$")]
SAMPLE = r"^/samples/[a-z0-9-]+\.(jpg|svg)$"


class Strict(BaseModel):
    model_config = ConfigDict(extra="forbid")


class EventIn(Strict):
    id: str = Field("", max_length=64)
    name: Line = ""
    nameKm: Line = ""
    date: str = ""
    start: str = ""
    end: str = ""
    venue: Line = ""
    address: Line = ""
    mapsUrl: str = Field("", max_length=500)
    description: str = Field("", max_length=500)

    @field_validator("date")
    @classmethod
    def real_date(cls, v):
        if v:
            date.fromisoformat(v)
        return v

    @field_validator("start", "end")
    @classmethod
    def real_time(cls, v):
        if v:
            time.fromisoformat(v)
        return v


class PhotoIn(Strict):
    id: str = Field("", max_length=64)
    role: Literal["bride", "groom", "couple", "prewedding", "family"]
    src: str = Field(max_length=120)


class QrIn(Strict):
    src: str = Field(max_length=120)
    recipient: str = Field("", max_length=100)
    bank: str = Field("", max_length=80)
    note: str = Field("", max_length=300)
    isSample: bool = False


class Colors(Strict):
    bg: Color | None = None
    surface: Color | None = None
    ink: Color | None = None
    primary: Color | None = None
    accent: Color | None = None


class Design(Strict):
    layout: Literal["gate", "arch", "column", "split", "fullbleed", "medallion", "bloom", "portraits", "type", "marquee"] | None = None
    events: Literal["timeline", "cards", "ledger", "centered"] | None = None
    ornament: Literal["kbach", "lotus", "floral", "line", "none"] | None = None
    fontLatin: Literal["cormorant", "playfair", "cinzel", "script"] | None = None
    fontKhmer: Literal["moul", "koulen", "bokor", "battambang", "serif"] | None = None


class MusicIn(Strict):
    kind: Literal["preset", "upload"]
    id: Literal["morning-blessing", "lotus-pond", "golden-evening"] | None = None
    src: str | None = Field(None, max_length=120)
    name: str | None = Field(None, max_length=80)


class Message(Strict):
    en: str = Field("", max_length=600)
    km: str = Field("", max_length=600)


class WeddingIn(Strict):
    slug: str = Field("", max_length=200)
    brideName: Short = ""
    brideNameKm: Short = ""
    groomName: Short = ""
    groomNameKm: Short = ""
    brideParents: str = Field("", max_length=200)
    groomParents: str = Field("", max_length=200)
    type: Literal["wedding", "engagement", "reception", "other"] = "wedding"
    language: Literal["km", "en", "both"] = "both"
    templateSlug: str = Field("", max_length=80)
    message: Message = Message()
    events: list[EventIn] = Field(default_factory=list, max_length=10)
    photos: list[PhotoIn] = Field(default_factory=list, max_length=20)
    qr: QrIn | None = None
    colors: Colors | None = None
    animation: Literal["gates", "fade", "petals", "seal", "envelope"] | None = None
    design: Design | None = None
    music: MusicIn | None = None


class WeddingUpdate(WeddingIn):
    version: int
