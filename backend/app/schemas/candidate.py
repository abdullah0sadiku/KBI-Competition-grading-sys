"""Candidate schemas for request/response validation."""

from datetime import datetime
from typing import Optional, List
from pydantic import BaseModel, EmailStr, Field
from app.models.candidate import CandidateStatus, CandidateSource, Gender
from app.schemas.category import CategoryResponse


class CandidateBase(BaseModel):
    """Base candidate schema."""
    full_name: str = Field(..., min_length=2, max_length=200)
    age: int = Field(..., ge=1, le=150)
    gender: Gender
    email: EmailStr
    category_id: int


class CandidateCreate(CandidateBase):
    """Schema for creating a candidate (public registration)."""
    pass


class CandidateUpdate(BaseModel):
    """Schema for updating a candidate (admin only)."""
    full_name: Optional[str] = Field(None, min_length=2, max_length=200)
    age: Optional[int] = Field(None, ge=1, le=150)
    gender: Optional[Gender] = None
    email: Optional[EmailStr] = None
    category_id: Optional[int] = None
    status: Optional[CandidateStatus] = None


class ScoreSummary(BaseModel):
    """Brief score info for candidate listing."""
    judge_id: str
    judge_name: str
    final_score: int
    locked: bool

    class Config:
        from_attributes = True


class JudgeInfo(BaseModel):
    """Brief judge info for assignments."""
    id: str
    name: str
    email: str

    class Config:
        from_attributes = True


class CandidateResponse(BaseModel):
    """Full candidate response (for admin)."""
    id: int
    full_name: str
    age: int
    gender: Gender
    email: str
    category_id: int
    category: Optional[CategoryResponse] = None
    photo_path: Optional[str] = None
    valid_id_path: Optional[str] = None
    status: CandidateStatus
    source: Optional[CandidateSource] = None
    final_average_score: Optional[float] = None
    scoring_completed_at: Optional[datetime] = None
    created_at: datetime
    assigned_judges: List[JudgeInfo] = []
    scores: List[ScoreSummary] = []

    class Config:
        from_attributes = True


class CandidatePublicResponse(BaseModel):
    """Public candidate response (limited info)."""
    id: int
    full_name: str
    status: CandidateStatus
    created_at: datetime

    class Config:
        from_attributes = True


class CandidateJudgeView(BaseModel):
    """Candidate view for judges (limited info)."""
    id: int
    full_name: str
    age: int
    gender: Gender
    category: CategoryResponse
    photo_path: Optional[str] = None
    status: CandidateStatus
    has_scored: bool = False
    my_score: Optional[int] = None

    class Config:
        from_attributes = True


class CandidateReopenRequest(BaseModel):
    """Schema for reopening a candidate contest."""
    reason: Optional[str] = Field(None, max_length=500, description="Optional reason for reopening")
