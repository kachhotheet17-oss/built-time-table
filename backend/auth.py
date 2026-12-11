"""Authentication utilities: bcrypt password hashing and signed bearer tokens."""

from functools import wraps
import bcrypt
from flask import request, jsonify, g
from itsdangerous import URLSafeTimedSerializer, BadSignature, SignatureExpired
from config import Config


def hash_password(plain_password: str) -> str:
    """Hash a plaintext password with bcrypt."""
    salt = bcrypt.gensalt(rounds=12)
    return bcrypt.hashpw(plain_password.encode("utf-8"), salt).decode("utf-8")


def verify_password(plain_password: str, hashed_password: str) -> bool:
    """Verify a plaintext password against its stored bcrypt hash."""
    if not plain_password or not hashed_password:
        return False
    return bcrypt.checkpw(plain_password.encode("utf-8"), hashed_password.encode("utf-8"))


def _get_serializer() -> URLSafeTimedSerializer:
    return URLSafeTimedSerializer(Config.SECRET_KEY, salt="timetable-auth-v1")


def create_access_token(user_id: int, email: str) -> str:
    """Create a signed, timed access token for the authenticated user."""
    serializer = _get_serializer()
    return serializer.dumps({"user_id": user_id, "email": email})


def decode_access_token(token: str) -> dict | None:
    """Validate and decode an access token, returning payload or None."""
    if not token:
        return None
    try:
        return _get_serializer().loads(token, max_age=Config.TOKEN_EXPIRY_SECONDS)
    except (BadSignature, SignatureExpired):
        return None


def require_auth(fn):
    """Route decorator enforcing Bearer token authentication."""

    @wraps(fn)
    def wrapper(*args, **kwargs):
        auth_header = request.headers.get("Authorization", "")
        token = ""
        if auth_header.startswith("Bearer "):
            token = auth_header[7:].strip()

        payload = decode_access_token(token)
        if not payload or "user_id" not in payload:
            return jsonify({"error": "Authentication required. Please sign in."}), 401

        g.current_user_id = int(payload["user_id"])
        g.current_user_email = payload.get("email", "")
        return fn(*args, **kwargs)

    return wrapper
