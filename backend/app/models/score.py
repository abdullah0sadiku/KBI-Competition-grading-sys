"""Score and JudgeAssignment models."""

from datetime import datetime
from sqlalchemy import String, Integer, Boolean, DateTime, ForeignKey, UniqueConstraint
from sqlalchemy.orm import Mapped, mapped_column, relationship
from app.database import Base


class JudgeAssignment(Base):
    """Assignment of judges to candidates (exactly 3 per candidate)."""
    
    __tablename__ = "judge_assignments"
    
    id: Mapped[int] = mapped_column(Integer, primary_key=True, autoincrement=True)
    judge_id: Mapped[str] = mapped_column(
        String(36),
        ForeignKey("users.id"),
        nullable=False
    )
    candidate_id: Mapped[int] = mapped_column(
        Integer,
        ForeignKey("candidates.id"),
        nullable=False
    )
    created_at: Mapped[datetime] = mapped_column(
        DateTime,
        default=datetime.utcnow,
        nullable=False
    )
    
    # Unique constraint: one judge can only be assigned once to a candidate
    __table_args__ = (
        UniqueConstraint("judge_id", "candidate_id", name="unique_judge_candidate"),
    )
    
    # Relationships
    judge = relationship("User", back_populates="assignments", lazy="selectin")
    candidate = relationship("Candidate", back_populates="assignments", lazy="selectin")
    
    def __repr__(self) -> str:
        return f"<JudgeAssignment judge={self.judge_id} candidate={self.candidate_id}>"


class Score(Base):
    """Score given by a judge to a candidate."""
    
    __tablename__ = "scores"
    
    id: Mapped[int] = mapped_column(Integer, primary_key=True, autoincrement=True)
    candidate_id: Mapped[int] = mapped_column(
        Integer,
        ForeignKey("candidates.id"),
        nullable=False
    )
    judge_id: Mapped[str] = mapped_column(
        String(36),
        ForeignKey("users.id"),
        nullable=False
    )
    tajweed_deductions: Mapped[int] = mapped_column(Integer, default=0, nullable=False)
    error_deductions: Mapped[int] = mapped_column(Integer, default=0, nullable=False)
    hesitation_deductions: Mapped[int] = mapped_column(Integer, default=0, nullable=False)
    final_score: Mapped[int] = mapped_column(Integer, nullable=False)
    locked: Mapped[bool] = mapped_column(Boolean, default=False, nullable=False)
    is_archived: Mapped[bool] = mapped_column(Boolean, default=False, nullable=False)
    created_at: Mapped[datetime] = mapped_column(
        DateTime,
        default=datetime.utcnow,
        nullable=False
    )
    
    # Unique constraint: one judge can only score once per candidate
    __table_args__ = (
        UniqueConstraint("judge_id", "candidate_id", name="unique_judge_candidate_score"),
    )
    
    # Relationships
    candidate = relationship("Candidate", back_populates="scores", lazy="selectin")
    judge = relationship("User", back_populates="scores", lazy="selectin")
    
    def __repr__(self) -> str:
        return f"<Score judge={self.judge_id} candidate={self.candidate_id} score={self.final_score}>"
