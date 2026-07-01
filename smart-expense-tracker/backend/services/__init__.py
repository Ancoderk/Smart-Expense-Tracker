# WHY this file exists:
# The budget status checking logic needs to be called from TWO places:
# 1. budget router → when user checks status via API
# 2. Penny AI agent → when agent needs budget data to answer questions
# So we extract it here — one function, called from anywhere

from sqlalchemy.ext.asyncio import AsyncSession
from sqlalchemy.future import select
from sqlalchemy import func, extract
from models.budget import BudgetLimit
from models.expense import Expense
import uuid

async def get_budget_status_for_user(
    user_id: uuid.UUID,
    month  : int,
    year   : int,
    db     : AsyncSession
) -> dict:
    """
    Core budget status logic.
    Called by:
    → budget router (GET /budget/status)
    → Penny agent (when user asks about budget)
    
    Returns spending vs limits with alert flags.
    """

    # get all limits for this user
    limits_result = await db.execute(
        select(BudgetLimit).where(
            BudgetLimit.user_id == user_id
        )
    )
    all_limits = limits_result.scalars().all()

    # get spending per category this month
    spending_result = await db.execute(
        select(
            Expense.category,
            func.sum(Expense.amount).label("total")
        )
        .where(
            Expense.user_id == user_id,
            extract('month', Expense.created_at) == month,
            extract('year',  Expense.created_at) == year
        )
        .group_by(Expense.category)
    )
    spending_rows = spending_result.all()

    # build spending dict
    spending    = {row.category: row.total for row in spending_rows}
    grand_total = sum(spending.values())

    # compare each limit vs spending
    status = []
    for limit in all_limits:
        if limit.category is None:
            spent = grand_total
            name  = "Overall Monthly"
        else:
            spent = spending.get(limit.category, 0)
            name  = limit.category.capitalize()

        percentage = (spent / limit.amount * 100) if limit.amount > 0 else 0

        status.append({
            "id"        : str(limit.id),
            "name"      : name,
            "category"  : limit.category,
            "limit"     : limit.amount,
            "spent"     : round(spent, 2),
            "remaining" : round(max(0, limit.amount - spent), 2),
            "exceeded_by": round(max(0, spent - limit.amount), 2),
            "percentage": round(percentage, 1),
            "is_alert"  : percentage >= 85,
            "is_exceeded": percentage >= 100
        })

    return {
        "month"      : month,
        "year"       : year,
        "grand_total": round(grand_total, 2),
        "status"     : status
    }