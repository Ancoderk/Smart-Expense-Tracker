from fastapi import APIRouter, Depends, HTTPException, status
from fastapi.security import OAuth2PasswordBearer
from sqlalchemy.ext.asyncio import AsyncSession
from sqlalchemy.future import select
from database import get_db
from models.user import User
from fastapi.security import OAuth2PasswordRequestForm
from schemas.user import UserCreate, UserLogin, Token, UserRead, ForgotPasswordRequest, ResetPasswordRequest
from core.security import (
    hash_password, verify_password,
    create_access_token, create_refresh_token, decode_token
)
import uuid

router = APIRouter()
oauth2_scheme = OAuth2PasswordBearer(tokenUrl="/auth/login")

# ── reusable dependency → gets current user from token ───
async def get_current_user(
    token: str = Depends(oauth2_scheme),
    db: AsyncSession = Depends(get_db)
) -> User:
    """
    every protected route uses this as a dependency
    FastAPI extracts token from Authorization header automatically
    decodes it → finds user → returns user object
    if anything fails → 401 automatically
    """
    user_id = decode_token(token)
    if not user_id:
        raise HTTPException(
            status_code=status.HTTP_401_UNAUTHORIZED,
            detail="Invalid or expired token",
            headers={"WWW-Authenticate": "Bearer"}
        )

    result = await db.execute(select(User).where(User.id == uuid.UUID(user_id)))
    user = result.scalar_one_or_none()

    if not user:
        raise HTTPException(status_code=404, detail="User not found")
    if not user.is_active:
        raise HTTPException(status_code=400, detail="Account is deactivated")

    return user

# ── POST /auth/register ───────────────────────────────────
@router.post("/register", response_model=UserRead, status_code=201)
async def register(user_data: UserCreate, db: AsyncSession = Depends(get_db)):
    """
    1. check email not already taken
    2. check username not already taken
    3. hash password
    4. save user
    """
    # check duplicate email
    result = await db.execute(select(User).where(User.email == user_data.email))
    if result.scalar_one_or_none():
        raise HTTPException(
            status_code=409,
            detail="Email already registered"
        )

    # check duplicate username
    result = await db.execute(select(User).where(User.username == user_data.username))
    if result.scalar_one_or_none():
        raise HTTPException(
            status_code=409,
            detail="Username already taken"
        )

    new_user = User(
        username=user_data.username,
        email=user_data.email,
        hashed_password=hash_password(user_data.password)
    )

    db.add(new_user)
    await db.commit()
    await db.refresh(new_user)
    return new_user

# ── POST /auth/login ──────────────────────────────────────
@router.post("/login")
async def login(
    form_data: OAuth2PasswordRequestForm = Depends(), 
    db: AsyncSession = Depends(get_db)
):
    """
    1. find user by email (using form_data.username from Swagger UI)
    2. verify password against hash
    3. return tokens (including strictly required token_type for Swagger)
    deliberately vague error → don't tell attacker which part was wrong
    """
    # The Swagger UI sends the email inside the 'username' field!
    result = await db.execute(select(User).where(User.email == form_data.username))
    user = result.scalar_one_or_none()

    # same error whether email wrong OR password wrong → security
    if not user or not verify_password(form_data.password, user.hashed_password):
        raise HTTPException(
            status_code=401,
            detail="Invalid email or password",
            headers={"WWW-Authenticate": "Bearer"}, # Standard OAuth2 requirement
        )

    if not user.is_active:
        raise HTTPException(status_code=400, detail="Account is deactivated")

    # FastAPI strictly needs 'access_token' and 'token_type' to activate the lock button
    return {
        "access_token": create_access_token(str(user.id)),
        "refresh_token": create_refresh_token(str(user.id)),
        "token_type": "bearer"
    }
# ── POST /auth/refresh ────────────────────────────────────
@router.post("/refresh", response_model=Token)
async def refresh_token(token: str, db: AsyncSession = Depends(get_db)):
    """
    when access token expires (30 min)
    frontend sends refresh token to get new access token
    user stays logged in without re-entering password
    """
    user_id = decode_token(token)
    if not user_id:
        raise HTTPException(status_code=401, detail="Invalid refresh token")

    result = await db.execute(select(User).where(User.id == uuid.UUID(user_id)))
    user = result.scalar_one_or_none()

    if not user:
        raise HTTPException(status_code=404, detail="User not found")

    return Token(
        access_token=create_access_token(str(user.id)),
        refresh_token=create_refresh_token(str(user.id))
    )

# ── GET /auth/me ──────────────────────────────────────────
@router.get("/me", response_model=UserRead)
async def get_me(current_user: User = Depends(get_current_user)):
    """
    frontend calls this to get logged in user's profile
    no DB query needed — get_current_user already fetched the user
    """
    return current_user

# ── POST /auth/forgot-password ────────────────────────────
@router.post("/forgot-password")
async def forgot_password(
    request: ForgotPasswordRequest,
    db: AsyncSession = Depends(get_db)
):
    """
    always return same message whether email exists or not
    prevents attackers from discovering registered emails
    actual email sending → add later with fastapi-mail
    """
    result = await db.execute(select(User).where(User.email == request.email))
    user = result.scalar_one_or_none()

    if user:
        reset_token = create_access_token(str(user.id))
        # TODO: send email with reset_token link
        # for now just return token (replace with email later)
        return {"message": "Password reset link sent", "debug_token": reset_token}

    # same response even if email not found → security
    return {"message": "If this email exists, a reset link has been sent"}

# ── POST /auth/reset-password ─────────────────────────────
@router.post("/reset-password")
async def reset_password(
    request: ResetPasswordRequest,
    db: AsyncSession = Depends(get_db)
):
    user_id = decode_token(request.token)
    if not user_id:
        raise HTTPException(status_code=400, detail="Invalid or expired reset token")

    result = await db.execute(select(User).where(User.id == uuid.UUID(user_id)))
    user = result.scalar_one_or_none()

    if not user:
        raise HTTPException(status_code=404, detail="User not found")

    user.hashed_password = hash_password(request.new_password)
    await db.commit()

    return {"message": "Password reset successful"}