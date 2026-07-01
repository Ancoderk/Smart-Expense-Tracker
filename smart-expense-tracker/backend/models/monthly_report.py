import uuid
from sqlalchemy import Column, Integer, Float, String, DateTime, ForeignKey
from sqlalchemy.dialects.postgresql import UUID, JSONB
from sqlalchemy.sql import func
from ..database import Base

class MonthlyReport(Base):
    __tablename__ = "monthly_reports"

    id             = Column(UUID(as_uuid=True), primary_key=True, default=uuid.uuid4)
    user_id        = Column(UUID(as_uuid=True), ForeignKey("users.id"), nullable=False)
    month          = Column(Integer, nullable=False)
    year           = Column(Integer, nullable=False)
    total          = Column(Float, nullable=False)
    top_category   = Column(String(50))
    comparison_pct = Column(Float)          # % change from last month
    report_data    = Column(JSONB)          # category breakdown, insights
    pdf_url        = Column(String, nullable=True)
    created_at     = Column(DateTime(timezone=True), server_default=func.now())

    __table_args__ = (
        {"comment": "one row per user per month — the logbook"}
    )