from hashlib import scrypt, sha256
from hmac import compare_digest
import re
from secrets import token_bytes, token_urlsafe
from threading import BoundedSemaphore
from time import time

from fastapi import APIRouter, Depends, HTTPException, Response
from fastapi.security import HTTPAuthorizationCredentials, HTTPBearer
from pydantic import BaseModel, Field
from sqlalchemy.exc import IntegrityError
from sqlalchemy.orm import Session

from app.database import get_db
from app.models import AccountCredential, AccountSession, User

router = APIRouter(prefix="/api/auth", tags=["auth"])
bearer = HTTPBearer(auto_error=False)
hash_slots = BoundedSemaphore(2)
session_seconds = 12 * 60 * 60


class Credentials(BaseModel):
    email: str = Field(min_length=3, max_length=254)
    password: str = Field(min_length=12, max_length=128)


class Signup(Credentials):
    name: str = Field(min_length=1, max_length=100)


def password_hash(password: str, salt: bytes) -> str:
    if not hash_slots.acquire(blocking=False):
        raise HTTPException(429, "Too many sign-in attempts in progress. Try again shortly.")
    try:
        return scrypt(password.encode(), salt=salt, n=2**17, r=8, p=1, dklen=32, maxmem=160 * 1024**2).hex()
    finally:
        hash_slots.release()


def token_hash(token: str) -> str:
    return sha256(token.encode()).hexdigest()


def account_view(user: User) -> dict:
    return {"id": user.id, "name": user.name, "email": user.email}


def create_session(db: Session, user: User) -> dict:
    now = int(time())
    token = token_urlsafe(32)
    db.query(AccountSession).filter(AccountSession.expires_at <= now).delete()
    db.add(AccountSession(token_hash=token_hash(token), user_id=user.id, expires_at=now + session_seconds))
    db.commit()
    return {"token": token, "account": account_view(user)}


def optional_account(
    credentials: HTTPAuthorizationCredentials | None = Depends(bearer),
    db: Session = Depends(get_db),
) -> User | None:
    if credentials is None:
        return None
    session = db.get(AccountSession, token_hash(credentials.credentials))
    if session is None or session.expires_at <= int(time()):
        raise HTTPException(401, "Your session has expired. Sign in again.")
    user = db.get(User, session.user_id)
    if user is None:
        raise HTTPException(401, "Your session has expired. Sign in again.")
    return user


@router.post("/signup", status_code=201)
def signup(payload: Signup, response: Response, db: Session = Depends(get_db)):
    email, name = payload.email.strip().lower(), payload.name.strip()
    if not name or not re.fullmatch(r"[^@\s]+@[^@\s]+\.[^@\s]+", email):
        raise HTTPException(400, "Enter a name and valid email address.")
    salt = token_bytes(16)
    digest = password_hash(payload.password, salt)
    user = User(name=name, email=email)
    db.add(user)
    try:
        db.flush()
        db.add(AccountCredential(user_id=user.id, salt=salt.hex(), password_hash=digest))
        response.headers["Cache-Control"] = "no-store"
        return create_session(db, user)
    except IntegrityError:
        db.rollback()
        raise HTTPException(409, "An account already uses this email address.")


@router.post("/signin")
def signin(payload: Credentials, response: Response, db: Session = Depends(get_db)):
    user = db.query(User).filter(User.email == payload.email.strip().lower()).first()
    credential = db.get(AccountCredential, user.id) if user else None
    digest = password_hash(payload.password, bytes.fromhex(credential.salt) if credential else bytes(16))
    if not credential or not compare_digest(digest, credential.password_hash):
        raise HTTPException(401, "Email or password is incorrect.")
    response.headers["Cache-Control"] = "no-store"
    return create_session(db, user)


@router.get("/me")
def me(response: Response, user: User | None = Depends(optional_account)):
    if user is None:
        raise HTTPException(401, "Sign in to view your account.")
    response.headers["Cache-Control"] = "no-store"
    return account_view(user)


@router.post("/signout", status_code=204)
def signout(credentials: HTTPAuthorizationCredentials | None = Depends(bearer), db: Session = Depends(get_db)):
    if credentials:
        db.query(AccountSession).filter(AccountSession.token_hash == token_hash(credentials.credentials)).delete()
        db.commit()
    return Response(status_code=204)
