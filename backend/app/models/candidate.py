"""Candidate model for competition participants."""

from enum import Enum
from datetime import datetime
from typing import Optional
from sqlalchemy import String, Integer, Float, DateTime, ForeignKey, Enum as SQLEnum
from sqlalchemy.orm import Mapped, mapped_column, relationship
from app.database import Base


class CandidateStatus(str, Enum):
    """Status of candidate in the competition."""
    PENDING = "PENDING"
    APPROVED = "APPROVED"
    IN_PROGRESS = "IN_PROGRESS"
    COMPLETED = "COMPLETED"
    REOPENED = "REOPENED"


class CandidateSource(str, Enum):
    """How the candidate was added to the system."""
    PUBLIC = "PUBLIC"
    ADMIN = "ADMIN"


class Gender(str, Enum):
    """Gender enumeration."""
    MALE = "MALE"
    FEMALE = "FEMALE"


class Candidate(Base):
    """Competition candidate/participant."""
    
    __tablename__ = "candidates"
    
    id: Mapped[int] = mapped_column(Integer, primary_key=True, autoincrement=True)
    full_name: Mapped[str] = mapped_column(String(200), nullable=False)
    age: Mapped[int] = mapped_column(Integer, nullable=False)
    gender: Mapped[Gender] = mapped_column(SQLEnum(Gender), nullable=False)
    email: Mapped[str] = mapped_column(String(255), nullable=False, index=True)
    category_id: Mapped[int] = mapped_column(
        Integer,
        ForeignKey("categories.id"),
        nullable=False
    )
    photo_path: Mapped[Optional[str]] = mapped_column(String(500), nullable=True)
    valid_id_path: Mapped[Optional[str]] = mapped_column(String(500), nullable=True)
    status: Mapped[CandidateStatus] = mapped_column(
        SQLEnum(CandidateStatus),
        default=CandidateStatus.PENDING,
        nullable=False
    )
    source: Mapped[CandidateSource] = mapped_column(
        SQLEnum(CandidateSource),
        default=CandidateSource.PUBLIC,
        nullable=False
    )
    final_average_score: Mapped[Optional[float]] = mapped_column(Float, nullable=True)
    scoring_completed_at: Mapped[Optional[datetime]] = mapped_column(DateTime, nullable=True)
    created_at: Mapped[datetime] = mapped_column(
        DateTime,
        default=datetime.utcnow,
        nullable=False
    )
    
    # Relationships
    category = relationship("Category", back_populates="candidates", lazy="selectin")
    scores = relationship("Score", back_populates="candidate", lazy="selectin")
    assignments = relationship("JudgeAssignment", back_populates="candidate", lazy="selectin")
    
    def __repr__(self) -> str:
        return f"<Candidate {self.full_name} ({self.status.value})>"
