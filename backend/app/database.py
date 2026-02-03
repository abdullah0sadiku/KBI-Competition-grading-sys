"""Database configuration and session management."""

from sqlalchemy import create_engine, text
from sqlalchemy.orm import sessionmaker, DeclarativeBase
from app.config import get_settings
import os

settings = get_settings()

# Ensure data directory exists
os.makedirs(os.path.dirname(settings.DATABASE_URL.replace("sqlite:///", "")), exist_ok=True)

# Create engine with SQLite optimizations
engine = create_engine(
    settings.DATABASE_URL,
    connect_args={"check_same_thread": False},  # Required for SQLite
    echo=settings.DEBUG,
)

# Session factory
SessionLocal = sessionmaker(autocommit=False, autoflush=False, bind=engine)


class Base(DeclarativeBase):
    """Base class for all models."""
    pass


def get_db():
    """Dependency to get database session."""
    db = SessionLocal()
    try:
        yield db
    finally:
        db.close()


def init_db():
    """Initialize database tables."""
    from app.models import user, category, candidate, score, audit_log  # noqa: F401
    Base.metadata.create_all(bind=engine)
    # Migration: add candidate_source column if missing (existing DBs)
    with engine.connect() as conn:
        try:
            conn.execute(text(
                "ALTER TABLE candidates ADD COLUMN source VARCHAR(20) DEFAULT 'PUBLIC' NOT NULL"
            ))
            conn.commit()
        except Exception:
            conn.rollback()
            # Column likely already exists
            pass
