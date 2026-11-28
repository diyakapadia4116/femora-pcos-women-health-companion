import datetime
import hashlib
import hmac
import os
import secrets
from jose import jwt, JWTError
from typing import Optional, Dict, Any

# JWT Secret & Algorithm configuration
_FALLBACK_SECRET = "pcos_companion_secret_jwt_key_super_secure_key_for_sgp_review"
_env_secret = os.getenv("JWT_SECRET_KEY", "").strip()
if not _env_secret:
    print("[!] Security warning: JWT_SECRET_KEY environment variable is not set; using development fallback secret.")
SECRET_KEY = _env_secret or _FALLBACK_SECRET
ALGORITHM = "HS256"
ACCESS_TOKEN_EXPIRE_MINUTES = 60 * 24 * 7  # 7 days

_PBKDF2_PREFIX = "pbkdf2_sha256"
_PBKDF2_ITERATIONS = 310_000
_LEGACY_SALT = "pcos_secure_salt_2026"


def get_password_hash(password: str) -> str:
    """Hash password with a unique per-user random salt using PBKDF2-HMAC-SHA256."""
    salt = secrets.token_bytes(16)
    dk = hashlib.pbkdf2_hmac("sha256", password.encode("utf-8"), salt, _PBKDF2_ITERATIONS)
    return f"{_PBKDF2_PREFIX}${_PBKDF2_ITERATIONS}${salt.hex()}${dk.hex()}"


def verify_password(plain_password: str, hashed_password: str) -> bool:
    """Verify password against PBKDF2-SHA256 or legacy salted SHA-256 hash in constant time."""
    if not plain_password or not hashed_password:
        return False

    if hashed_password.startswith(f"{_PBKDF2_PREFIX}$"):
        try:
            _, iter_str, salt_hex, expected_hex = hashed_password.split("$", 3)
            iterations = int(iter_str)
            salt = bytes.fromhex(salt_hex)
            expected = bytes.fromhex(expected_hex)
            actual = hashlib.pbkdf2_hmac("sha256", plain_password.encode("utf-8"), salt, iterations)
            return hmac.compare_digest(actual, expected)
        except (ValueError, TypeError):
            return False

    # Legacy SHA-256 support for pre-existing database accounts
    legacy_hash = hashlib.sha256((plain_password + _LEGACY_SALT).encode("utf-8")).hexdigest()
    return hmac.compare_digest(legacy_hash, hashed_password)


def needs_rehash(hashed_password: str) -> bool:
    """Return True if stored password uses the legacy SHA-256 format and should be upgraded."""
    return not (hashed_password or "").startswith(f"{_PBKDF2_PREFIX}$")


def create_access_token(data: dict, expires_delta: Optional[datetime.timedelta] = None) -> str:
    to_encode = data.copy()
    now = datetime.datetime.now(datetime.timezone.utc)
    if expires_delta:
        expire = now + expires_delta
    else:
        expire = now + datetime.timedelta(minutes=ACCESS_TOKEN_EXPIRE_MINUTES)
    to_encode.update({"exp": expire})
    return jwt.encode(to_encode, SECRET_KEY, algorithm=ALGORITHM)


def decode_access_token(token: str) -> Optional[Dict[str, Any]]:
    try:
        payload = jwt.decode(token, SECRET_KEY, algorithms=[ALGORITHM])
        return payload
    except JWTError:
        return None

