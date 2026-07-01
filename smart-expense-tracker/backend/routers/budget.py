from fastapi import APIRouter, Depends, HTTPException
from sqlalchemy.ext.asyncio import AsyncSession
from sqlalchemy.future import select
import uuid
import random

from database import get_db
from models.budget import BudgetLimit
from models.user import User
from schemas.budget import BudgetLimitCreate, BudgetLimitRead, BudgetLimitUpdate
from routers.auth import get_current_user
from services.budget_service import get_budget_status_for_user

router = APIRouter()

# ---- FUNNY MESSAGES ----
SET_MESSAGES = [
    "💪 Budget set! Your wallet is now under surveillance.",
    "🎯 Limit locked in! Time to channel your inner miser.",
    "🔒 Budget activated! No more impulse purchases... we hope.",
    "✨ Smart move! Your future self thanks you.",
]

EDIT_MESSAGES = [
    "✏️ Adjusted! Budgets are like jeans — sometimes you need more room.",
    "🔄 Updated! We won't judge the increase... much.",
    "💡 Changed! Flexibility is key. So is discipline though.",
    "📝 Modified! The spreadsheet gods approve.",
]

DELETE_MESSAGES = [
    "🗑️ Limit deleted! Freedom feels great until the bill arrives.",
    "💸 Gone! Your money is now officially feral.",
    "🎉 Deleted! Living dangerously, are we?",
    "🔓 Unlocked! May your bank account survive this decision.",
]

# ---- SET BUDGET LIMIT ----
@router.post("/", response_model=dict, status_code=201)
async def set_budget_limit(
    limit: BudgetLimitCreate,
    db: AsyncSession = Depends(get_db),
    current_user: User = Depends(get_current_user)
):
    query    = select(BudgetLimit).where(
        BudgetLimit.user_id  == current_user.id,
        BudgetLimit.category == limit.category,
        BudgetLimit.month    == limit.month,
        BudgetLimit.year     == limit.year
    )
    result   = await db.execute(query)
    existing = result.scalar_one_or_none()

    if existing:
        raise HTTPException(
            status_code=409,
            detail="Budget limit already exists. Edit it instead."
        )

    new_limit = BudgetLimit(
        user_id  = current_user.id,
        category = limit.category,
        amount   = limit.amount,
        month    = limit.month,
        year     = limit.year
    )
    db.add(new_limit)
    await db.commit()
    await db.refresh(new_limit)

    return {
        "limit"  : BudgetLimitRead.model_validate(new_limit),
        "message": random.choice(SET_MESSAGES)
    }


# ---- GET ALL LIMITS ----
@router.get("/", response_model=list[BudgetLimitRead])
async def get_budget_limits(
    db: AsyncSession = Depends(get_db),
    current_user: User = Depends(get_current_user)
):
    result = await db.execute(
        select(BudgetLimit).where(
            BudgetLimit.user_id == current_user.id
        ).order_by(BudgetLimit.category)
    )
    return result.scalars().all()


# ---- EDIT BUDGET LIMIT ----
@router.put("/{limit_id}", response_model=dict)
async def update_budget_limit(
    limit_id    : uuid.UUID,
    limit       : BudgetLimitUpdate,
    db          : AsyncSession = Depends(get_db),
    current_user: User = Depends(get_current_user)
):
    result = await db.execute(
        select(BudgetLimit).where(
            BudgetLimit.id      == limit_id,
            BudgetLimit.user_id == current_user.id
        )
    )
    db_limit = result.scalar_one_or_none()

    if not db_limit:
        raise HTTPException(status_code=404, detail="Budget limit not found")

    db_limit.amount = limit.amount
    await db.commit()
    await db.refresh(db_limit)

    return {
        "limit"  : BudgetLimitRead.model_validate(db_limit),
        "message": random.choice(EDIT_MESSAGES)
    }


# ---- DELETE BUDGET LIMIT ----
@router.delete("/{limit_id}", response_model=dict)
async def delete_budget_limit(
    limit_id    : uuid.UUID,
    db          : AsyncSession = Depends(get_db),
    current_user: User = Depends(get_current_user)
):
    result = await db.execute(
        select(BudgetLimit).where(
            BudgetLimit.id      == limit_id,
            BudgetLimit.user_id == current_user.id
        )
    )
    db_limit = result.scalar_one_or_none()

    if not db_limit:
        raise HTTPException(status_code=404, detail="Budget limit not found")

    await db.delete(db_limit)
    await db.commit()

    return {
        "message": random.choice(DELETE_MESSAGES)
    }


# ---- BUDGET STATUS ----
@router.get("/status")
async def get_budget_status(
    month       : int,
    year        : int,
    db          : AsyncSession = Depends(get_db),
    current_user: User = Depends(get_current_user)
):
    # calls service — no logic here
    # agent can also call get_budget_status_for_user directly
    return await get_budget_status_for_user(
        user_id=current_user.id,
        month=month,
        year=year,
        db=db
    )