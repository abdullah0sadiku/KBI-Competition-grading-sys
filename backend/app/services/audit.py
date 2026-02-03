"""Audit logging service."""

from typing import Optional
from sqlalchemy.orm import Session
from app.models.audit_log import AuditLog


class AuditService:
    """Service for audit logging operations."""
    
    @staticmethod
    def log(
        db: Session,
        action: str,
        entity: str,
        entity_id: Optional[str] = None,
        user_id: Optional[str] = None,
        details: Optional[str] = None,
    ) -> AuditLog:
        """Create an audit log entry."""
        log_entry = AuditLog(
            user_id=user_id,
            action=action,
            entity=entity,
            entity_id=str(entity_id) if entity_id else None,
            details=details,
        )
        db.add(log_entry)
        db.commit()
        db.refresh(log_entry)
        return log_entry
    
    @staticmethod
    def get_all(
        db: Session,
        skip: int = 0,
        limit: int = 100,
    ) -> list[AuditLog]:
        """Get all audit logs with pagination."""
        return (
            db.query(AuditLog)
            .order_by(AuditLog.timestamp.desc())
            .offset(skip)
            .limit(limit)
            .all()
        )
    
    @staticmethod
    def get_by_entity(
        db: Session,
        entity: str,
        entity_id: str,
    ) -> list[AuditLog]:
        """Get audit logs for a specific entity."""
        return (
            db.query(AuditLog)
            .filter(AuditLog.entity == entity, AuditLog.entity_id == entity_id)
            .order_by(AuditLog.timestamp.desc())
            .all()
        )
