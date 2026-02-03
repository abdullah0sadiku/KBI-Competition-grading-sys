"""Category schemas for request/response validation."""

from datetime import datetime
from typing import Optional
from pydantic import BaseModel, Field, model_validator


class CategoryBase(BaseModel):
    """Base category schema."""
    name: str = Field(..., min_length=2, max_length=100)
    min_age: int = Field(..., ge=1, le=150)
    max_age: int = Field(..., ge=1, le=150)
    max_score: int = Field(default=100, ge=1, le=1000)
    
    @model_validator(mode="after")
    def validate_age_range(self):
        """Ensure min_age is less than or equal to max_age."""
        if self.min_age > self.max_age:
            raise ValueError("min_age must be less than or equal to max_age")
        return self


class CategoryCreate(CategoryBase):
    """Schema for creating a category."""
    pass


class CategoryUpdate(BaseModel):
    """Schema for updating a category."""
    name: Optional[str] = Field(None, min_length=2, max_length=100)
    min_age: Optional[int] = Field(None, ge=1, le=150)
    max_age: Optional[int] = Field(None, ge=1, le=150)
    max_score: Optional[int] = Field(None, ge=1, le=1000)


class CategoryResponse(BaseModel):
    """Schema for category response."""
    id: int
    name: str
    min_age: int
    max_age: int
    max_score: int
    created_at: datetime
    candidate_count: int = 0

    class Config:
        from_attributes = True
