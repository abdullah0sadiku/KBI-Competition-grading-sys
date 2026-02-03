"""User model for authentication and authorization."""

import uuid
from enum import Enum
from datetime import datetime
from sqlalchemy import String, Boolean, DateTime, Enum as SQLEnum
from sqlalchemy.orm import Mapped, mapped_column, relationship
from app.database import Base


class UserRole(str, Enum):
    """User roles for authorization."""
    ADMIN = "ADMIN"
    JUDGE = "JUDGE"


class User(Base):
    """User model for admins and judges."""
    
    __tablename__ = "users"
    
    id: Mapped[str] = mapped_column(
        String(36),
        primary_key=True,
        default=lambda: str(uuid.uuid4())
    )
    name: Mapped[str] = mapped_column(String(100), nullable=False)
    email: Mapped[str] = mapped_column(String(255), unique=True, nullable=False, index=True)
    password_hash: Mapped[str] = mapped_column(String(255), nullable=False)
    role: Mapped[UserRole] = mapped_column(
        SQLEnum(UserRole),
        default=UserRole.JUDGE,
        nullable=False
    )
    is_active: Mapped[bool] = mapped_column(Boolean, default=True, nullable=False)
    created_at: Mapped[datetime] = mapped_column(
        DateTime,
        default=datetime.utcnow,
        nullable=False
    )
    
    # Relationships
    scores = relationship("Score", back_populates="judge", lazy="selectin")
    assignments = relationship("JudgeAssignment", back_populates="judge", lazy="selectin")
    audit_logs = relationship("AuditLog", back_populates="user", lazy="selectin")
    
    def __repr__(self) -> str:
        return f"<User {self.email} ({self.role.value})>"
