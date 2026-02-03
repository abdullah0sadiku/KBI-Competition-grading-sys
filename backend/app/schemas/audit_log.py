"""Audit log schemas."""

from datetime import datetime
from typing import Optional
from pydantic import BaseModel


class AuditLogResponse(BaseModel):
    """Schema for audit log response."""
    id: int
    user_id: Optional[str]
    user_name: Optional[str] = None
    action: str
    entity: str
    entity_id: Optional[str]
    details: Optional[str]
    timestamp: datetime

    class Config:
        from_attributes = True
