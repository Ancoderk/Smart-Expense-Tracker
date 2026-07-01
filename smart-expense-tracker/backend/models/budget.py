import uuid
from sqlalchemy import Column, String, Float, Integer
from sqlalchemy.dialects.postgresql import UUID
from database import Base

class BudgetLimit(Base):
    __tablename__ = "budget_limits"

    id       = Column(UUID(as_uuid=True), primary_key=True, default=uuid.uuid4)
    user_id  = Column(UUID(as_uuid=True), nullable=False, index=True)

    category = Column(String(50), nullable=True)
    # NULL = overall monthly limit
    # "food"/"transport" etc = category specific limit
    # only these 8 allowed: food, transport, rent, health,
    #                        shopping, entertainment, utilities, other

    amount   = Column(Float, nullable=False)
    # limit amount in rupees

    month    = Column(Integer, nullable=True)
    year     = Column(Integer, nullable=True)
    # NULL = recurring every month
    # specific values = one month only