from datetime import datetime, timedelta, timezone

import bcrypt
import jwt
from fastapi import Depends, HTTPException
from fastapi.security import HTTPAuthorizationCredentials, HTTPBearer

from config import ALGORITHM, SECRET_KEY, TOKEN_HOURS
from database import db, one

bearer = HTTPBearer(auto_error=False)


def check_password(password: str, hashed: str) -> bool:
    return bcrypt.checkpw(password.encode(), hashed.encode())


def create_token(user_id: int) -> str:
    payload = {
        "sub": str(user_id),
        "exp": datetime.now(timezone.utc) + timedelta(hours=TOKEN_HOURS),
    }
    return jwt.encode(payload, SECRET_KEY, algorithm=ALGORITHM)


def public_user(u: dict) -> dict:
    return {k: v for k, v in u.items() if k != "password_hash"}


def decode_user(creds: HTTPAuthorizationCredentials | None) -> dict | None:
    if creds is None:
        return None
    try:
        data = jwt.decode(creds.credentials, SECRET_KEY, algorithms=[ALGORITHM])
        user_id = int(data["sub"])
    except Exception:
        return None
    with db() as conn:
        return one(conn.execute("SELECT * FROM users WHERE id = ?", (user_id,)))


def get_current_user(creds: HTTPAuthorizationCredentials | None = Depends(bearer)) -> dict:
    user = decode_user(creds)
    if user is None:
        raise HTTPException(401, "You must be logged in.")
    return user


def get_optional_user(creds: HTTPAuthorizationCredentials | None = Depends(bearer)) -> dict | None:
    return decode_user(creds)


def get_admin(user: dict = Depends(get_current_user)) -> dict:
    if user["role"] != "admin":
        raise HTTPException(403, "Access denied.")
    return user