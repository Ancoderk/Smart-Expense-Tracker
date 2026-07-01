from pydantic import BaseModel, field_validator
from typing import Optional
from uuid import UUID

VALID_CATEGORIES = [
    "food", "transport", "rent", "health",
    "shopping", "entertainment", "utilities", "other"
]

class BudgetLimitCreate(BaseModel):
    category: Optional[str] = None
    # None = overall monthly limit
    # one of 8 categories = category specific

    amount: float
    month: Optional[int] = None
    year: Optional[int] = None
    # None = recurring every month

    @field_validator("category")
    def validate_category(cls, v):
        if v is not None and v.lower() not in VALID_CATEGORIES:
            raise ValueError(f"Category must be one of {VALID_CATEGORIES}")
        return v.lower() if v else v

    @field_validator("amount")
    def validate_amount(cls, v):
        if v <= 0:
            raise ValueError("Amount must be greater than zero")
        return v

    @field_validator("month")
    def validate_month(cls, v):
        if v is not None and not (1 <= v <= 12):
            raise ValueError("Month must be between 1 and 12")
        return v

class BudgetLimitRead(BaseModel):
    id      : UUID
    category: Optional[str]
    amount  : float
    month   : Optional[int]
    year    : Optional[int]

    model_config = {"from_attributes": True}

class BudgetLimitUpdate(BaseModel):
    amount: float
    # only amount can be updated
    # category/month/year are fixed after creation

    @field_validator("amount")
    def validate_amount(cls, v):
        if v <= 0:
            raise ValueError("Amount must be greater than zero")
        return v