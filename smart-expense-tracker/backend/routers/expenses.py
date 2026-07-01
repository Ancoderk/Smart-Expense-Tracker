from fastapi import APIRouter, Depends, HTTPException, Query
from sqlalchemy.ext.asyncio import AsyncSession
from sqlalchemy.future import select
from sqlalchemy import func, extract
from sqlalchemy import cast, Date
from typing import List
from datetime import date, datetime, timedelta, timezone
import uuid


from database import get_db
from models.expense import Expense
from models.user import User
from schemas.expense import ExpenseCreate, ExpenseRead
from routers.auth import get_current_user  # ← only new import

router = APIRouter()

# ← HARDCODED_USER_ID removed, replaced by get_current_user

@router.post("/", response_model=ExpenseRead, status_code=201)
async def create_expense(
    expense: ExpenseCreate,
    db: AsyncSession = Depends(get_db),
    current_user: User = Depends(get_current_user)  # ← added
):
    new_expense = Expense(
        user_id=current_user.id,   # ← was HARDCODED_USER_ID
        amount=expense.amount,
        category=expense.category,
        note=expense.note
    )

    db.add(new_expense)
    await db.commit()
    await db.refresh(new_expense)
    return new_expense

@router.get("/", response_model=List[ExpenseRead])
async def get_expenses(
    selected_date: date = Query(...),
    db: AsyncSession = Depends(get_db),
    current_user: User = Depends(get_current_user)  # ← added
):
    query = select(Expense).where(
        Expense.user_id == current_user.id,  # ← was HARDCODED_USER_ID
        cast(Expense.created_at, Date) == selected_date
    ).order_by(Expense.created_at.desc())

    result = await db.execute(query)
    expenses = result.scalars().all()
    return expenses

# ---- EDIT EXPENSE ----
@router.put("/{expense_id}", response_model=ExpenseRead)
async def update_expense(
    expense_id: uuid.UUID,          # expense ID from URL
    expense: ExpenseCreate,         # new data from request body
    db: AsyncSession = Depends(get_db),
    current_user: User = Depends(get_current_user)
):
    # find expense in DB
    result = await db.execute(
        select(Expense).where(
            Expense.id == expense_id,
            Expense.user_id == current_user.id
            # WHY check user_id? security — user can only
            # edit THEIR OWN expenses, not others'
        )
    )
    db_expense = result.scalar_one_or_none()
    # scalar_one_or_none → returns one result or None
    # never throws error if not found

    if not db_expense:
        raise HTTPException(
            status_code=404,
            detail="Expense not found"
        )

    # update fields
    db_expense.amount   = expense.amount
    db_expense.category = expense.category
    db_expense.note     = expense.note

    await db.commit()
    await db.refresh(db_expense)
    return db_expense


# ---- DELETE EXPENSE ----
@router.delete("/{expense_id}", status_code=204)
async def delete_expense(
    expense_id: uuid.UUID,
    db: AsyncSession = Depends(get_db),
    current_user: User = Depends(get_current_user)
):
    result = await db.execute(
        select(Expense).where(
            Expense.id == expense_id,
            Expense.user_id == current_user.id
        )
    )
    db_expense = result.scalar_one_or_none()

    if not db_expense:
        raise HTTPException(
            status_code=404,
            detail="Expense not found"
        )

    await db.delete(db_expense)
    await db.commit()
    # 204 = success, no content returned
    # WHY no return? DELETE has nothing to return

    # ---- MONTHLY SUMMARY ----
@router.get("/summary/monthly")
async def get_monthly_summary(
    month: int = Query(..., ge=1, le=12),
    year: int  = Query(..., ge=2000),
    db: AsyncSession = Depends(get_db),
    current_user: User = Depends(get_current_user)
):
    result = await db.execute(
        select(
            Expense.category,
            func.sum(Expense.amount).label("total")
        )
        .where(
            Expense.user_id == current_user.id,
            extract('month', Expense.created_at) == month,
            extract('year',  Expense.created_at) == year
        )
        .group_by(Expense.category)
    )
    rows            = result.all()
    category_totals = {row.category: round(row.total, 2) for row in rows}
    grand_total     = sum(category_totals.values())

    return {
        "month"           : month,
        "year"            : year,
        "category_totals" : category_totals,
        "grand_total"     : round(grand_total, 2),
        "expense_count"   : len(rows)
    }

# ---- MONTHLY EXPENSES LIST ----
@router.get("/summary/monthly/expenses",
            response_model=List[ExpenseRead])
async def get_monthly_expenses(
    month: int = Query(..., ge=1, le=12),
    year: int  = Query(..., ge=2000),
    db: AsyncSession = Depends(get_db),
    current_user: User = Depends(get_current_user)
):
    result = await db.execute(
        select(Expense)
        .where(
            Expense.user_id == current_user.id,
            extract('month', Expense.created_at) == month,
            extract('year',  Expense.created_at) == year
        )
        .order_by(Expense.created_at.desc())
    )
    return result.scalars().all()