from decimal import Decimal
from typing import Annotated, Literal
from pydantic import BaseModel, ConfigDict, Field, StringConstraints

Reference = Annotated[str, StringConstraints(strip_whitespace=True, to_upper=True, pattern=r"^[A-Za-z0-9-]{4,60}$")]
Name = Annotated[str, StringConstraints(strip_whitespace=True, min_length=1, max_length=80)]


class OrderIn(BaseModel):
    plan: str = Field(max_length=32)


class Approve(BaseModel):
    reference: Reference  # the transaction number the reviewer sees in the bank app
    received: Literal[True]


class Rejection(BaseModel):
    note: Annotated[str, StringConstraints(strip_whitespace=True, min_length=1, max_length=300)]


class Price(BaseModel):
    price_usd: Decimal = Field(gt=0, le=1000, decimal_places=2)


class GuestIn(BaseModel):
    model_config = ConfigDict(str_strip_whitespace=True)
    name: str = Field(min_length=1, max_length=100)
    household: str = Field("", max_length=100)
    phone: str = Field("", max_length=30)
    email: str = Field("", max_length=254)
    maxAttendees: int = Field(1, ge=1, le=50)
    language: Literal["km", "en"] = "km"
    category: str = Field("", max_length=60)
    askNames: bool = False


class GuestImport(BaseModel):
    guests: list[GuestIn] = Field(min_length=1, max_length=500)


class RsvpIn(BaseModel):
    model_config = ConfigDict(str_strip_whitespace=True)
    attending: bool
    count: int = Field(0, ge=0, le=50)
    names: list[Annotated[str, StringConstraints(max_length=80)]] = Field(default_factory=list, max_length=50)
    message: str = Field("", max_length=500)


class WishIn(BaseModel):
    token: str = Field("", max_length=32)
    name: Name
    text: Annotated[str, StringConstraints(strip_whitespace=True, min_length=1, max_length=500)]


class GiftIn(BaseModel):
    model_config = ConfigDict(str_strip_whitespace=True, extra="forbid")  # nobody can send a verification status
    token: str = Field("", max_length=32)
    name: str = Field(min_length=1, max_length=80)
    amount: Decimal | None = Field(None, gt=0, le=Decimal("1000000000"), decimal_places=2)
    currency: Literal["USD", "KHR"] = "USD"
    message: str = Field("", max_length=500)


class Hidden(BaseModel):
    hidden: bool


class Verification(BaseModel):
    verification_status: Literal["unverified", "verified"]
