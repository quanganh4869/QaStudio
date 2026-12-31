import base64

import pytest
from cryptography.exceptions import InvalidTag

from app.core.security.crypto import (
    compute_email_blind_index,
    decrypt_email,
    encrypt_email,
    hash_password,
    is_admin_email,
    mask_email,
    verify_password,
)


def test_argon2id_password_hashing_and_verification():
    h1 = hash_password("StrongPass123")
    h2 = hash_password("StrongPass123")

    assert h1.startswith("$argon2id$")
    assert h1 != h2  # unique random salt per hash
    assert verify_password("StrongPass123", h1) is True
    assert verify_password("WrongPass123", h1) is False


def test_aes_256_gcm_email_encryption_and_tamper_detection():
    email = "QuaAngAnhQB04@Gmail.com "
    ct1 = encrypt_email(email)
    ct2 = encrypt_email(email)

    assert ct1 != ct2  # random 96-bit nonce produces unique ciphertext
    assert "gmail.com" not in ct1
    assert decrypt_email(ct1) == "quaanganhqb04@gmail.com"

    # Tamper with ciphertext byte -> AES-GCM auth tag must reject
    raw = bytearray(base64.urlsafe_b64decode(ct1.encode("ascii")))
    raw[-1] ^= 0xFF
    tampered = base64.urlsafe_b64encode(bytes(raw)).decode("ascii")
    with pytest.raises(InvalidTag):
        decrypt_email(tampered)


def test_email_blind_index_and_admin_allowlist():
    idx1 = compute_email_blind_index("quaanganhqb04@gmail.com")
    idx2 = compute_email_blind_index("  QUAANGANHQB04@GMAIL.COM  ")

    assert len(idx1) == 64
    assert idx1 == idx2
    assert is_admin_email("quaanganhqb04@gmail.com") is True
    assert is_admin_email("random.player@gmail.com") is False
    assert mask_email("quaanganhqb04@gmail.com") == "qu***@gmail.com"
