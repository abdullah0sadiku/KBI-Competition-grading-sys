"""Public routes for candidate registration."""

import os
import uuid
import shutil
from typing import List
from fastapi import APIRouter, HTTPException, UploadFile, File, Form
from sqlalchemy import func

from app.api.deps import DbSession
from app.config import get_settings
from app.models.category import Category
from app.models.candidate import Candidate, CandidateStatus, CandidateSource, Gender
from app.schemas.category import CategoryResponse
from app.schemas.candidate import CandidateCreate, CandidatePublicResponse

settings = get_settings()
router = APIRouter(prefix="/public", tags=["Public"])


def validate_age_for_category(db: DbSession, age: int, category_id: int) -> Category:
    """Validate candidate age matches category requirements."""
    category = db.query(Category).filter(Category.id == category_id).first()
    if not category:
        raise HTTPException(status_code=404, detail="Category not found")
    
    if age < category.min_age or age > category.max_age:
        raise HTTPException(
            status_code=400,
            detail=f"Age {age} is not valid for category '{category.name}' (ages {category.min_age}-{category.max_age})"
        )
    
    return category


def save_upload_file(file: UploadFile, subfolder: str) -> str:
    """Save an uploaded file and return the path."""
    # Ensure upload directory exists
    upload_dir = os.path.join(settings.UPLOAD_DIR, subfolder)
    os.makedirs(upload_dir, exist_ok=True)
    
    # Generate unique filename
    ext = os.path.splitext(file.filename)[1] if file.filename else ".jpg"
    filename = f"{uuid.uuid4()}{ext}"
    filepath = os.path.join(upload_dir, filename)
    
    # Save file
    with open(filepath, "wb") as buffer:
        shutil.copyfileobj(file.file, buffer)
    
    return f"{subfolder}/{filename}"


@router.get("/categories", response_model=List[CategoryResponse])
def get_public_categories(db: DbSession):
    """Get all categories for registration."""
    categories = db.query(Category).order_by(Category.min_age).all()
    return [CategoryResponse(**c.__dict__, candidate_count=0) for c in categories]


@router.get("/categories/by-age/{age}", response_model=List[CategoryResponse])
def get_categories_by_age(age: int, db: DbSession):
    """Get categories that match a specific age."""
    categories = db.query(Category).filter(
        Category.min_age <= age,
        Category.max_age >= age
    ).order_by(Category.min_age).all()
    return [CategoryResponse(**c.__dict__, candidate_count=0) for c in categories]


@router.post("/register", response_model=CandidatePublicResponse, status_code=201)
async def register_candidate(
    db: DbSession,
    full_name: str = Form(..., min_length=2, max_length=200),
    age: int = Form(..., ge=1, le=150),
    gender: Gender = Form(...),
    email: str = Form(...),
    category_id: int = Form(...),
    photo: UploadFile = File(None),
    valid_id: UploadFile = File(None),
):
    """
    Register a new candidate for the competition.
    
    The candidate will be created with PENDING status.
    Admin must approve the candidate before they can be scored.
    """
    # Validate age for category
    category = validate_age_for_category(db, age, category_id)
    
    # Save uploads if provided
    photo_path = None
    valid_id_path = None
    
    if photo:
        # Validate file type
        if photo.content_type not in ["image/jpeg", "image/png", "image/webp"]:
            raise HTTPException(status_code=400, detail="Photo must be JPEG, PNG, or WebP")
        photo_path = save_upload_file(photo, "photos")
    
    if valid_id:
        if valid_id.content_type not in ["image/jpeg", "image/png", "image/webp", "application/pdf"]:
            raise HTTPException(status_code=400, detail="Valid ID must be JPEG, PNG, WebP, or PDF")
        valid_id_path = save_upload_file(valid_id, "ids")
    
    # Create candidate (public application flow: source=PUBLIC, status=PENDING)
    candidate = Candidate(
        full_name=full_name,
        age=age,
        gender=gender,
        email=email,
        category_id=category_id,
        photo_path=photo_path,
        valid_id_path=valid_id_path,
        status=CandidateStatus.PENDING,
        source=CandidateSource.PUBLIC,
    )
    
    db.add(candidate)
    db.commit()
    db.refresh(candidate)
    
    return CandidatePublicResponse(
        id=candidate.id,
        full_name=candidate.full_name,
        status=candidate.status,
        created_at=candidate.created_at,
    )


@router.get("/registration-status/{candidate_id}", response_model=CandidatePublicResponse)
def check_registration_status(candidate_id: int, db: DbSession):
    """Check the status of a registration."""
    candidate = db.query(Candidate).filter(Candidate.id == candidate_id).first()
    if not candidate:
        raise HTTPException(status_code=404, detail="Registration not found")
    
    return CandidatePublicResponse(
        id=candidate.id,
        full_name=candidate.full_name,
        status=candidate.status,
        created_at=candidate.created_at,
    )
