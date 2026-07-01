import re
from pydantic import BaseModel, EmailStr, field_validator
from uuid import UUID
from datetime import datetime

# ── password rules in one place ──────────────────────────
def validate_password(v: str) -> str:
    if len(v) < 8:
        raise ValueError("Password must be at least 8 characters")
    if not re.search(r"[A-Z]", v):
        raise ValueError("Password must contain at least one uppercase letter")
    if not re.search(r"[0-9]", v):
        raise ValueError("Password must contain at least one number")
    if not re.search(r"[!@#$%^&*]", v):
        raise ValueError("Password must contain at least one special character (!@#$%^&*)")
    return v

# ── what frontend sends on signup ────────────────────────
class UserCreate(BaseModel):
    username: str
    email: EmailStr      # pydantic validates email format automatically
    password: str

    @field_validator("password")
    def password_rules(cls, v):
        return validate_password(v)

    @field_validator("username")
    def username_rules(cls, v):
        if len(v) < 3:
            raise ValueError("Username must be at least 3 characters")
        if not re.match(r"^[a-zA-Z0-9_]+$", v):
            raise ValueError("Username can only contain letters, numbers, underscore")
        return v.lower()

# ── what frontend sends on login ─────────────────────────
class UserLogin(BaseModel):
    email: EmailStr
    password: str

# ── what frontend gets back after login/register ─────────
class Token(BaseModel):
    access_token: str
    refresh_token: str
    token_type: str = "bearer"

# ── safe user data to return (never expose password) ─────
class UserRead(BaseModel):
    id: UUID
    username: str
    email: str
    created_at: datetime

    model_config = {"from_attributes": True}

# ── forgot password request ───────────────────────────────
class ForgotPasswordRequest(BaseModel):
    email: EmailStr

# ── reset password with token ────────────────────────────
class ResetPasswordRequest(BaseModel):
    token: str
    new_password: str

    @field_validator("new_password")
    def password_rules(cls, v):
        return validate_password(v)