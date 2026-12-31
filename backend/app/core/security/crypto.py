from __future__ import annotations

import base64
import hashlib
import hmac
import os
import secrets

from argon2 import PasswordHasher as _Argon2Hasher
from argon2.exceptions import InvalidHashError, VerificationError, VerifyMismatchError
from cryptography.hazmat.primitives.ciphers.aead import AESGCM

from app.configuration.settings import get_settings

# OWASP-aligned Argon2id parameters
_argon2 = _Argon2Hasher(
    time_cost=2,
    memory_cost=65536,  # 64 MiB
    parallelism=2,
    hash_len=32,
    salt_len=16,
)


def hash_password(plain_password: str) -> str:
    """Hash a plaintext password using Argon2id with a random salt."""
    return _argon2.hash(plain_password)


def verify_password(plain_password: str, password_hash: str) -> bool:
    """Constant-time Argon2id password verification."""
    try:
        return _argon2.verify(password_hash, plain_password)
    except (VerifyMismatchError, VerificationError, InvalidHashError):
        return False


def needs_password_rehash(password_hash: str) -> bool:
    return _argon2.check_needs_rehash(password_hash)


def normalize_email(email: str) -> str:
    return email.strip().lower()


def mask_email(email: str) -> str:
    """Produce a safe redacted representation (e.g. qu***@gmail.com)."""
    norm = normalize_email(email)
    if "@" not in norm:
        return "***"
    local, domain = norm.split("@", 1)
    prefix = local[:2] if len(local) >= 2 else local[:1]
    return f"{prefix}***@{domain}"


def _derive_aes_key() -> bytes:
    """Decode 32-byte AES-256 key from DATA_ENCRYPTION_KEY (with SHA-256 fallback if raw)."""
    raw = get_settings().DATA_ENCRYPTION_KEY.encode("utf-8")
    try:
        decoded = base64.urlsafe_b64decode(raw)
        if len(decoded) == 32:
            return decoded
    except Exception:
        pass
    return hashlib.sha256(raw).digest()


def encrypt_email(email: str) -> str:
    """Encrypt normalized email with AES-256-GCM (random 96-bit nonce + auth tag)."""
    norm = normalize_email(email)
    aesgcm = AESGCM(_derive_aes_key())
    nonce = os.urandom(12)
    ciphertext = aesgcm.encrypt(nonce, norm.encode("utf-8"), None)
    return base64.urlsafe_b64encode(nonce + ciphertext).decode("ascii")


def decrypt_email(token: str) -> str:
    """Decrypt AES-256-GCM encrypted email. Raises InvalidTag on tampering."""
    raw = base64.urlsafe_b64decode(token.encode("ascii"))
    if len(raw) < 13:
        raise ValueError("Invalid ciphertext payload")
    nonce, ciphertext = raw[:12], raw[12:]
    aesgcm = AESGCM(_derive_aes_key())
    plaintext = aesgcm.decrypt(nonce, ciphertext, None)
    return plaintext.decode("utf-8")


def compute_email_blind_index(email: str) -> str:
    """Deterministic HMAC-SHA256 blind index for O(1) DB lookup without storing plaintext email."""
    norm = normalize_email(email)
    pepper = get_settings().EMAIL_INDEX_PEPPER.encode("utf-8")
    return hmac.new(pepper, norm.encode("utf-8"), hashlib.sha256).hexdigest()


def is_admin_email(email: str) -> bool:
    """Check if normalized email is in ADMIN_ALLOWLIST_EMAILS using constant-time comparison."""
    target_idx = compute_email_blind_index(email)
    for allowed in get_settings().admin_email_set:
        allowed_idx = compute_email_blind_index(allowed)
        if hmac.compare_digest(target_idx, allowed_idx):
            return True
    return False


def generate_opaque_token(nbytes: int = 32) -> str:
    """Generate a cryptographically secure URL-safe opaque token (256-bit default)."""
    return secrets.token_urlsafe(nbytes)


def hash_token(token: str) -> str:
    """SHA-256 hex digest for storing refresh tokens safely at rest."""
    return hashlib.sha256(token.encode("utf-8")).hexdigest()


def mask_ip(ip: str) -> str:
    if ":" in ip:
        parts = ip.split(":")
        return ":".join(parts[:3]) + ":****"
    parts = ip.split(".")
    if len(parts) == 4:
        return f"{parts[0]}.{parts[1]}.***.{parts[3]}"
    return "***.***.***.***"
