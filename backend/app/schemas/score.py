"""Score schemas for request/response validation."""

from datetime import datetime
from typing import Optional, List
from pydantic import BaseModel, Field


class ScoreCreate(BaseModel):
    """Schema for submitting a score."""
    tajweed_deductions: int = Field(default=0, ge=0)
    error_deductions: int = Field(default=0, ge=0)
    hesitation_deductions: int = Field(default=0, ge=0)


class ScoreResponse(BaseModel):
    """Schema for score response."""
    id: int
    candidate_id: int
    judge_id: str
    judge_name: Optional[str] = None
    tajweed_deductions: int
    error_deductions: int
    hesitation_deductions: int
    final_score: int
    locked: bool
    created_at: datetime

    class Config:
        from_attributes = True


class JudgeAssignmentCreate(BaseModel):
    """Schema for assigning judges to a candidate."""
    candidate_id: int
    judge_ids: List[str] = Field(..., min_length=3, max_length=3)


class JudgeAssignmentResponse(BaseModel):
    """Schema for judge assignment response."""
    id: int
    judge_id: str
    judge_name: str
    candidate_id: int
    candidate_name: str
    created_at: datetime

    class Config:
        from_attributes = True


class ScoringConfig(BaseModel):
    """Scoring configuration response."""
    tajweed_deduction: float
    error_deduction: float
    hesitation_deduction: float
    max_score: int
