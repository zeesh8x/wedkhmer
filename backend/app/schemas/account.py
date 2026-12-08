import uuid
from pydantic import BaseModel, EmailStr, Field, field_validator

Password = Field(min_length=8, max_length=128)


class Credentials(BaseModel):
    email: EmailStr
    password: str = Field(min_length=1, max_length=128)


class Register(BaseModel):
    name: str = Field(min_length=1, max_length=100)
    email: EmailStr
    password: str = Password

    @field_validator("name")
    @classmethod
    def trimmed(cls, v: str):
        if not v.strip():
            raise ValueError("Enter your name")
        return v.strip()


class Forgot(BaseModel):
    email: EmailStr


class Reset(BaseModel):
    token: str = Field(min_length=20, max_length=100)
    password: str = Password


class DeleteAccount(BaseModel):
    password: str = Field(min_length=1, max_length=128)


class UserOut(BaseModel):
    id: uuid.UUID
    name: str
    email: str
    role: str
