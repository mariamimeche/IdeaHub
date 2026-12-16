from pydantic import BaseModel


class SignupIn(BaseModel):
    username: str
    email: str
    password: str
    confirm: str


class LoginIn(BaseModel):
    email: str
    password: str


class ProfileIn(BaseModel):
    full_name: str = ""
    username: str
    bio: str = ""


class IdeaIn(BaseModel):
    title: str
    description: str
    category: str


class RejectIn(BaseModel):
    reason: str


class PinIn(BaseModel):
    pinned: bool


class TextIn(BaseModel):
    content: str