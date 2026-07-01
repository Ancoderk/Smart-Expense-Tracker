from pydantic import BaseModel, field_validator
from datetime import datetime
from uuid import UUID
from typing import Optional

class ExpenseCreate(BaseModel):
    amount: float
    category: str
    note: Optional[str] = None

    @field_validator("amount")
    def amount_must_be_positive(cls, v):
        if v <= 0:
            raise ValueError("Amount must be greater than zero")
        return v

    @field_validator("category")
    def category_must_be_valid(cls, v):
        allowed = ["food", "transport", "rent", "health",
                   "shopping", "entertainment", "utilities", "other"]
        if v.lower() not in allowed:
            raise ValueError(f"Category must be one of {allowed}")
        return v.lower()

class ExpenseRead(BaseModel):
    id: UUID
    amount: float
    category: str
    note: Optional[str]
    created_at: datetime

    model_config = {"from_attributes": True}  # lets Pydantic read SQLAlchemy objects