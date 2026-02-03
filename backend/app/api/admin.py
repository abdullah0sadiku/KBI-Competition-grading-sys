"""Admin routes for managing the competition."""

import csv
import io
from datetime import datetime
from typing import List, Optional
from fastapi import APIRouter, HTTPException, status, UploadFile, File, Form
from fastapi.responses import StreamingResponse
from sqlalchemy import func
from reportlab.lib import colors
from reportlab.lib.pagesizes import A4, landscape
from reportlab.lib.units import mm
from reportlab.platypus import SimpleDocTemplate, Table, TableStyle, Paragraph, Spacer
from reportlab.lib.styles import getSampleStyleSheet, ParagraphStyle
from reportlab.lib.enums import TA_CENTER, TA_LEFT

from app.api.deps import AdminUser, DbSession
from app.models.user import User, UserRole
from app.models.category import Category
from app.models.candidate import Candidate, CandidateStatus, CandidateSource, Gender
from app.models.score import Score, JudgeAssignment
from app.models.audit_log import AuditLog
from app.schemas.user import UserCreate, UserUpdate, UserResponse
from app.schemas.category import CategoryCreate, CategoryUpdate, CategoryResponse
from app.schemas.candidate import (
    CandidateResponse,
    CandidateUpdate,
    ScoreSummary,
    JudgeInfo,
    CandidateReopenRequest,
)
from app.schemas.score import JudgeAssignmentCreate, JudgeAssignmentResponse
from app.schemas.audit_log import AuditLogResponse
from app.services.auth import AuthService
from app.services.audit import AuditService
from app.services.email import EmailService
from app.api.public import save_upload_file, validate_age_for_category

router = APIRouter(prefix="/admin", tags=["Admin"])


# ==================== USER MANAGEMENT ====================

@router.get("/users", response_model=List[UserResponse])
def get_users(admin: AdminUser, db: DbSession):
    """Get all users."""
    users = db.query(User).order_by(User.created_at.desc()).all()
    return users


@router.get("/users/{user_id}", response_model=UserResponse)
def get_user(user_id: str, admin: AdminUser, db: DbSession):
    """Get a specific user."""
    user = db.query(User).filter(User.id == user_id).first()
    if not user:
        raise HTTPException(status_code=404, detail="User not found")
    return user


@router.post("/users", response_model=UserResponse, status_code=status.HTTP_201_CREATED)
def create_user(user_data: UserCreate, admin: AdminUser, db: DbSession):
    """Create a new user (judge or admin)."""
    user = AuthService.create_user(db, user_data)
    AuditService.log(
        db, "CREATE", "User", user.id, admin.id,
        f"Created user: {user.email} with role {user.role.value}"
    )
    return user


@router.put("/users/{user_id}", response_model=UserResponse)
def update_user(user_id: str, user_data: UserUpdate, admin: AdminUser, db: DbSession):
    """Update a user."""
    user = db.query(User).filter(User.id == user_id).first()
    if not user:
        raise HTTPException(status_code=404, detail="User not found")
    
    update_data = user_data.model_dump(exclude_unset=True)
    if "password" in update_data:
        update_data["password_hash"] = AuthService.hash_password(update_data.pop("password"))
    
    for field, value in update_data.items():
        setattr(user, field, value)
    
    db.commit()
    db.refresh(user)
    
    AuditService.log(db, "UPDATE", "User", user.id, admin.id, f"Updated user: {user.email}")
    return user


@router.delete("/users/{user_id}", status_code=status.HTTP_204_NO_CONTENT)
def delete_user(user_id: str, admin: AdminUser, db: DbSession):
    """Delete a user."""
    user = db.query(User).filter(User.id == user_id).first()
    if not user:
        raise HTTPException(status_code=404, detail="User not found")
    
    # Don't allow deleting yourself
    if user.id == admin.id:
        raise HTTPException(status_code=400, detail="Cannot delete yourself")
    
    email = user.email
    db.delete(user)
    db.commit()
    
    AuditService.log(db, "DELETE", "User", user_id, admin.id, f"Deleted user: {email}")


@router.get("/judges", response_model=List[UserResponse])
def get_judges(admin: AdminUser, db: DbSession):
    """Get all judges."""
    judges = db.query(User).filter(User.role == UserRole.JUDGE, User.is_active == True).all()
    return judges


# ==================== CATEGORY MANAGEMENT ====================

@router.get("/categories", response_model=List[CategoryResponse])
def get_categories(admin: AdminUser, db: DbSession):
    """Get all categories with candidate counts."""
    categories = db.query(Category).order_by(Category.min_age).all()
    result = []
    for cat in categories:
        count = db.query(func.count(Candidate.id)).filter(Candidate.category_id == cat.id).scalar()
        cat_dict = CategoryResponse.model_validate(cat).model_dump()
        cat_dict["candidate_count"] = count
        result.append(CategoryResponse(**cat_dict))
    return result


@router.post("/categories", response_model=CategoryResponse, status_code=status.HTTP_201_CREATED)
def create_category(category_data: CategoryCreate, admin: AdminUser, db: DbSession):
    """Create a new category."""
    # Validate name is not empty
    if not category_data.name or not category_data.name.strip():
        raise HTTPException(status_code=400, detail="Emri i kategorisë nuk mund të jetë bosh")
    
    # Check for duplicate name
    existing = db.query(Category).filter(Category.name == category_data.name.strip()).first()
    if existing:
        raise HTTPException(status_code=400, detail="Një kategori me këtë emër ekziston tashmë")
    
    category = Category(**category_data.model_dump())
    db.add(category)
    db.commit()
    db.refresh(category)
    
    AuditService.log(db, "CREATE", "Category", str(category.id), admin.id, f"Created category: {category.name}")
    return CategoryResponse(**category.__dict__, candidate_count=0)


@router.put("/categories/{category_id}", response_model=CategoryResponse)
def update_category(category_id: int, category_data: CategoryUpdate, admin: AdminUser, db: DbSession):
    """Update a category."""
    category = db.query(Category).filter(Category.id == category_id).first()
    if not category:
        raise HTTPException(status_code=404, detail="Kategoria nuk u gjet")
    
    update_data = category_data.model_dump(exclude_unset=True)
    
    # Check for duplicate name only if name is being updated and is different
    if "name" in update_data and update_data["name"]:
        new_name = update_data["name"].strip()
        if not new_name:
            raise HTTPException(status_code=400, detail="Emri i kategorisë nuk mund të jetë bosh")
        
        # Only check for duplicates if the name is actually changing
        if new_name != category.name:
            existing = db.query(Category).filter(
                Category.name == new_name,
                Category.id != category_id
            ).first()
            if existing:
                raise HTTPException(status_code=400, detail="Një kategori me këtë emër ekziston tashmë")
        
        update_data["name"] = new_name
    
    for field, value in update_data.items():
        setattr(category, field, value)
    
    db.commit()
    db.refresh(category)
    
    count = db.query(func.count(Candidate.id)).filter(Candidate.category_id == category.id).scalar()
    AuditService.log(db, "UPDATE", "Category", str(category.id), admin.id, f"Updated category: {category.name}")
    return CategoryResponse(**category.__dict__, candidate_count=count)


@router.delete("/categories/{category_id}", status_code=status.HTTP_204_NO_CONTENT)
def delete_category(category_id: int, admin: AdminUser, db: DbSession):
    """Delete a category (only if no candidates)."""
    category = db.query(Category).filter(Category.id == category_id).first()
    if not category:
        raise HTTPException(status_code=404, detail="Category not found")
    
    # Check for candidates
    count = db.query(func.count(Candidate.id)).filter(Candidate.category_id == category.id).scalar()
    if count > 0:
        raise HTTPException(status_code=400, detail=f"Cannot delete category with {count} candidates")
    
    name = category.name
    db.delete(category)
    db.commit()
    
    AuditService.log(db, "DELETE", "Category", str(category_id), admin.id, f"Deleted category: {name}")


# ==================== CANDIDATE MANAGEMENT ====================

def _build_candidate_response(db: DbSession, candidate: Candidate) -> CandidateResponse:
    """Build full candidate response with relationships."""
    # Get assigned judges
    assignments = db.query(JudgeAssignment).filter(JudgeAssignment.candidate_id == candidate.id).all()
    assigned_judges = []
    for a in assignments:
        judge = db.query(User).filter(User.id == a.judge_id).first()
        if judge:
            assigned_judges.append(JudgeInfo(id=judge.id, name=judge.name, email=judge.email))
    
    # Get scores (only non-archived scores for active scoring)
    scores = db.query(Score).filter(
        Score.candidate_id == candidate.id,
        Score.is_archived == False
    ).all()
    score_summaries = []
    for s in scores:
        judge = db.query(User).filter(User.id == s.judge_id).first()
        score_summaries.append(ScoreSummary(
            judge_id=s.judge_id,
            judge_name=judge.name if judge else "Unknown",
            final_score=s.final_score,
            locked=s.locked,
        ))
    
    # Get category
    category = db.query(Category).filter(Category.id == candidate.category_id).first()
    category_response = CategoryResponse(**category.__dict__, candidate_count=0) if category else None
    
    return CandidateResponse(
        id=candidate.id,
        full_name=candidate.full_name,
        age=candidate.age,
        gender=candidate.gender,
        email=candidate.email,
        category_id=candidate.category_id,
        category=category_response,
        photo_path=candidate.photo_path,
        valid_id_path=candidate.valid_id_path,
        status=candidate.status,
        source=getattr(candidate, "source", CandidateSource.PUBLIC),
        final_average_score=candidate.final_average_score,
        scoring_completed_at=candidate.scoring_completed_at,
        created_at=candidate.created_at,
        assigned_judges=assigned_judges,
        scores=score_summaries,
    )


@router.get("/candidates", response_model=List[CandidateResponse])
def get_candidates(
    admin: AdminUser,
    db: DbSession,
    status_filter: Optional[CandidateStatus] = None,
    category_id: Optional[int] = None,
):
    """Get all candidates with optional filters."""
    query = db.query(Candidate)
    
    if status_filter:
        query = query.filter(Candidate.status == status_filter)
    if category_id:
        query = query.filter(Candidate.category_id == category_id)
    
    candidates = query.order_by(Candidate.created_at.desc()).all()
    return [_build_candidate_response(db, c) for c in candidates]


@router.post("/candidates", response_model=CandidateResponse, status_code=status.HTTP_201_CREATED)
async def create_candidate_admin(
    admin: AdminUser,
    db: DbSession,
    full_name: str = Form(..., min_length=2, max_length=200),
    age: int = Form(..., ge=1, le=150),
    gender: Gender = Form(...),
    email: str = Form(...),
    category_id: int = Form(...),
    photo: UploadFile = File(...),
    valid_id: UploadFile = File(...),
):
    """
    Admin-only: create a candidate directly (source=ADMIN, status=APPROVED).
    No approval step; candidate is immediately eligible for competition.
    """
    # Basic email format validation
    email = email.strip()
    if "@" not in email or "." not in email.split("@")[-1]:
        AuditService.log(
            db,
            "CREATE_CANDIDATE",
            "Candidate",
            None,
            admin.id,
            f"FAILURE: Source=ADMIN. Invalid email format. full_name={full_name!r}.",
        )
        raise HTTPException(status_code=400, detail="Invalid email format")

    try:
        # Validate category and age
        validate_age_for_category(db, age, category_id)
    except HTTPException:
        AuditService.log(
            db,
            "CREATE_CANDIDATE",
            "Candidate",
            None,
            admin.id,
            f"FAILURE: Source=ADMIN. Validation error (category/age). Candidate full_name={full_name!r}.",
        )
        raise

    photo_path = None
    valid_id_path = None
    try:
        if photo:
            if photo.content_type not in ["image/jpeg", "image/png", "image/webp"]:
                raise HTTPException(
                    status_code=400,
                    detail="Photo must be JPEG, PNG, or WebP",
                )
            photo_path = save_upload_file(photo, "photos")
        if valid_id:
            if valid_id.content_type not in [
                "image/jpeg",
                "image/png",
                "image/webp",
                "application/pdf",
            ]:
                raise HTTPException(
                    status_code=400,
                    detail="Valid ID must be JPEG, PNG, WebP, or PDF",
                )
            valid_id_path = save_upload_file(valid_id, "ids")
    except HTTPException:
        AuditService.log(
            db,
            "CREATE_CANDIDATE",
            "Candidate",
            None,
            admin.id,
            f"FAILURE: Source=ADMIN. Invalid file type. Candidate full_name={full_name!r}.",
        )
        raise

    candidate = Candidate(
        full_name=full_name.strip(),
        age=age,
        gender=gender,
        email=email,
        category_id=category_id,
        photo_path=photo_path,
        valid_id_path=valid_id_path,
        status=CandidateStatus.APPROVED,
        source=CandidateSource.ADMIN,
    )
    db.add(candidate)
    try:
        db.commit()
        db.refresh(candidate)
    except Exception as e:
        db.rollback()
        AuditService.log(
            db,
            "CREATE_CANDIDATE",
            "Candidate",
            None,
            admin.id,
            f"FAILURE: Source=ADMIN. DB error. Candidate full_name={full_name!r}. Error={str(e)!r}.",
        )
        raise HTTPException(
            status_code=500,
            detail=f"Failed to create candidate: {str(e)}",
        )

    AuditService.log(
        db,
        "CREATE_CANDIDATE",
        "Candidate",
        str(candidate.id),
        admin.id,
        f"SUCCESS: Source=ADMIN. Candidate ID={candidate.id}, full_name={candidate.full_name!r}.",
    )
    return _build_candidate_response(db, candidate)


@router.get("/candidates/{candidate_id}", response_model=CandidateResponse)
def get_candidate(candidate_id: int, admin: AdminUser, db: DbSession):
    """Get a specific candidate."""
    candidate = db.query(Candidate).filter(Candidate.id == candidate_id).first()
    if not candidate:
        raise HTTPException(status_code=404, detail="Candidate not found")
    return _build_candidate_response(db, candidate)


@router.put("/candidates/{candidate_id}", response_model=CandidateResponse)
def update_candidate(candidate_id: int, candidate_data: CandidateUpdate, admin: AdminUser, db: DbSession):
    """Update a candidate."""
    candidate = db.query(Candidate).filter(Candidate.id == candidate_id).first()
    if not candidate:
        raise HTTPException(status_code=404, detail="Candidate not found")
    
    update_data = candidate_data.model_dump(exclude_unset=True)
    for field, value in update_data.items():
        setattr(candidate, field, value)
    
    db.commit()
    db.refresh(candidate)
    
    AuditService.log(db, "UPDATE", "Candidate", str(candidate.id), admin.id, f"Updated candidate: {candidate.full_name}")
    return _build_candidate_response(db, candidate)


@router.delete("/candidates/{candidate_id}", status_code=status.HTTP_204_NO_CONTENT)
def delete_candidate(candidate_id: int, admin: AdminUser, db: DbSession):
    """Delete a candidate (only if PENDING or APPROVED)."""
    candidate = db.query(Candidate).filter(Candidate.id == candidate_id).first()
    if not candidate:
        raise HTTPException(status_code=404, detail="Candidate not found")
    
    if candidate.status in [CandidateStatus.IN_PROGRESS, CandidateStatus.COMPLETED]:
        raise HTTPException(status_code=400, detail="Cannot delete candidate with scores")
    
    name = candidate.full_name
    
    # Delete assignments first
    db.query(JudgeAssignment).filter(JudgeAssignment.candidate_id == candidate_id).delete()
    db.delete(candidate)
    db.commit()
    
    AuditService.log(db, "DELETE", "Candidate", str(candidate_id), admin.id, f"Deleted candidate: {name}")


@router.post("/candidates/{candidate_id}/approve", response_model=CandidateResponse)
async def approve_candidate(candidate_id: int, admin: AdminUser, db: DbSession):
    """Approve a pending candidate."""
    candidate = db.query(Candidate).filter(Candidate.id == candidate_id).first()
    if not candidate:
        raise HTTPException(status_code=404, detail="Candidate not found")
    
    if candidate.status != CandidateStatus.PENDING:
        raise HTTPException(status_code=400, detail="Candidate is not pending")
    
    candidate.status = CandidateStatus.APPROVED
    db.commit()
    db.refresh(candidate)
    
    AuditService.log(db, "APPROVE", "Candidate", str(candidate.id), admin.id, f"Approved candidate: {candidate.full_name}")
    
    # Send approval email (async, non-blocking)
    try:
        await EmailService.send_approval_email(candidate.email, candidate.full_name)
    except Exception:
        pass  # Email failure should not fail the approval
    
    return _build_candidate_response(db, candidate)


@router.post("/candidates/{candidate_id}/reopen", response_model=CandidateResponse)
def reopen_candidate(
    candidate_id: int,
    reopen_data: CandidateReopenRequest,
    admin: AdminUser,
    db: DbSession,
):
    """
    Reopen a finalized candidate contest.
    
    This action:
    - Archives all existing scores (preserves history)
    - Invalidates final scores
    - Sets status to REOPENED
    - Allows judges to submit new scores
    """
    try:
        # 1. Validate candidate exists
        candidate = db.query(Candidate).filter(Candidate.id == candidate_id).first()
        if not candidate:
            AuditService.log(
                db,
                "REOPEN_CANDIDATE",
                "Candidate",
                str(candidate_id),
                admin.id,
                f"FAILURE: Candidate not found"
            )
            raise HTTPException(status_code=404, detail="Candidate not found")
        
        # 2. Validate candidate status is COMPLETED (finalized)
        if candidate.status != CandidateStatus.COMPLETED:
            error_msg = f"Candidate status is {candidate.status.value}, must be COMPLETED to reopen"
            AuditService.log(
                db,
                "REOPEN_CANDIDATE",
                "Candidate",
                str(candidate.id),
                admin.id,
                f"FAILURE: {error_msg}. Reason: {reopen_data.reason or 'N/A'}"
            )
            raise HTTPException(
                status_code=400,
                detail=error_msg
            )
        
        # 3. Perform atomic operations
        # Archive all existing scores (preserve history, mark as archived)
        existing_scores = db.query(Score).filter(
            Score.candidate_id == candidate_id,
            Score.is_archived == False
        ).all()
        
        for score in existing_scores:
            score.is_archived = True
        
        # Invalidate final scores
        previous_final_score = candidate.final_average_score
        previous_completed_at = candidate.scoring_completed_at
        
        candidate.final_average_score = None
        candidate.scoring_completed_at = None
        candidate.status = CandidateStatus.REOPENED
        
        # Commit all changes atomically
        db.commit()
        db.refresh(candidate)
        
        # 4. Log successful reopen
        reason_text = f" Reason: {reopen_data.reason}" if reopen_data.reason else ""
        details = (
            f"Reopened candidate {candidate.full_name}. "
            f"Previous final score: {previous_final_score}, "
            f"Previous completion: {previous_completed_at}, "
            f"Archived {len(existing_scores)} scores.{reason_text}"
        )
        AuditService.log(
            db,
            "REOPEN_CANDIDATE",
            "Candidate",
            str(candidate.id),
            admin.id,
            f"SUCCESS: {details}"
        )
        
        return _build_candidate_response(db, candidate)
        
    except HTTPException:
        # Re-raise HTTP exceptions (already logged)
        raise
    except Exception as e:
        # Log any unexpected errors
        db.rollback()
        error_msg = f"Unexpected error: {str(e)}"
        AuditService.log(
            db,
            "REOPEN_CANDIDATE",
            "Candidate",
            str(candidate_id),
            admin.id,
            f"FAILURE: {error_msg}"
        )
        raise HTTPException(
            status_code=500,
            detail=f"Failed to reopen candidate: {str(e)}"
        )


# ==================== JUDGE ASSIGNMENT ====================

@router.post("/assign-judges", response_model=List[JudgeAssignmentResponse])
def assign_judges(assignment_data: JudgeAssignmentCreate, admin: AdminUser, db: DbSession):
    """Assign exactly 3 judges to a candidate."""
    # Validate candidate
    candidate = db.query(Candidate).filter(Candidate.id == assignment_data.candidate_id).first()
    if not candidate:
        raise HTTPException(status_code=404, detail="Candidate not found")
    
    if candidate.status not in [CandidateStatus.APPROVED, CandidateStatus.IN_PROGRESS]:
        raise HTTPException(status_code=400, detail="Candidate must be approved first")
    
    # Validate exactly 3 judges
    if len(assignment_data.judge_ids) != 3:
        raise HTTPException(status_code=400, detail="Exactly 3 judges must be assigned")
    
    # Validate all judges exist and are judges
    judges = db.query(User).filter(
        User.id.in_(assignment_data.judge_ids),
        User.role == UserRole.JUDGE,
        User.is_active == True
    ).all()
    
    if len(judges) != 3:
        raise HTTPException(status_code=400, detail="One or more judges not found or inactive")
    
    # Check for unique judges
    if len(set(assignment_data.judge_ids)) != 3:
        raise HTTPException(status_code=400, detail="All 3 judges must be different")
    
    # Remove existing assignments
    db.query(JudgeAssignment).filter(JudgeAssignment.candidate_id == assignment_data.candidate_id).delete()
    
    # Create new assignments
    assignments = []
    for judge_id in assignment_data.judge_ids:
        assignment = JudgeAssignment(
            judge_id=judge_id,
            candidate_id=assignment_data.candidate_id,
        )
        db.add(assignment)
        assignments.append(assignment)
    
    db.commit()
    
    # Build response
    result = []
    for a in assignments:
        db.refresh(a)
        judge = db.query(User).filter(User.id == a.judge_id).first()
        result.append(JudgeAssignmentResponse(
            id=a.id,
            judge_id=a.judge_id,
            judge_name=judge.name if judge else "Unknown",
            candidate_id=a.candidate_id,
            candidate_name=candidate.full_name,
            created_at=a.created_at,
        ))
    
    AuditService.log(
        db, "ASSIGN_JUDGES", "Candidate", str(candidate.id), admin.id,
        f"Assigned judges to {candidate.full_name}: {assignment_data.judge_ids}"
    )
    
    return result


# ==================== RESULTS ====================

@router.get("/results")
def get_results(
    admin: AdminUser,
    db: DbSession,
    category_id: Optional[int] = None,
    sort: str = "score_desc",
):
    """Get competition results sorted by score."""
    query = db.query(Candidate).filter(Candidate.status == CandidateStatus.COMPLETED)
    
    if category_id:
        query = query.filter(Candidate.category_id == category_id)
    
    if sort == "score_desc":
        query = query.order_by(Candidate.final_average_score.desc())
    elif sort == "score_asc":
        query = query.order_by(Candidate.final_average_score.asc())
    else:
        query = query.order_by(Candidate.scoring_completed_at.desc())
    
    candidates = query.all()
    
    results = []
    for rank, candidate in enumerate(candidates, 1):
        results.append({
            "rank": rank,
            "candidate": _build_candidate_response(db, candidate),
        })
    
    return results


@router.get("/results/export/csv")
def export_results_csv(
    admin: AdminUser,
    db: DbSession,
    category_id: Optional[int] = None,
):
    """Export competition results as CSV."""
    query = db.query(Candidate).filter(Candidate.status == CandidateStatus.COMPLETED)
    
    # Get category name for filename
    category_name = None
    if category_id:
        query = query.filter(Candidate.category_id == category_id)
        category = db.query(Category).filter(Category.id == category_id).first()
        category_name = category.name if category else None
    
    query = query.order_by(Candidate.final_average_score.desc())
    candidates = query.all()
    
    # Create CSV in memory
    output = io.StringIO()
    writer = csv.writer(output)
    
    # Write header
    writer.writerow([
        'Renditja',
        'Emri i Plotë',
        'Mosha',
        'Gjinia',
        'Kategoria',
        'Gjyqtari 1',
        'Pikët 1',
        'Gjyqtari 2',
        'Pikët 2',
        'Gjyqtari 3',
        'Pikët 3',
        'Mesatarja Finale',
        'Data e Përfundimit'
    ])
    
    # Write data
    for rank, candidate in enumerate(candidates, 1):
        category = db.query(Category).filter(Category.id == candidate.category_id).first()
        scores = db.query(Score).filter(
            Score.candidate_id == candidate.id,
            Score.is_archived == False
        ).all()
        
        # Get judge names and scores
        score_data = []
        for s in scores:
            judge = db.query(User).filter(User.id == s.judge_id).first()
            score_data.append((judge.name if judge else 'N/A', s.final_score))
        
        # Pad to 3 judges
        while len(score_data) < 3:
            score_data.append(('N/A', ''))
        
        writer.writerow([
            rank,
            candidate.full_name,
            candidate.age,
            'Mashkull' if candidate.gender == 'MALE' else 'Femër',
            category.name if category else 'N/A',
            score_data[0][0],
            score_data[0][1],
            score_data[1][0],
            score_data[1][1],
            score_data[2][0],
            score_data[2][1],
            f"{candidate.final_average_score:.2f}" if candidate.final_average_score else '',
            candidate.scoring_completed_at.strftime('%Y-%m-%d %H:%M') if candidate.scoring_completed_at else ''
        ])
    
    output.seek(0)
    
    # Generate filename with category name
    timestamp = datetime.now().strftime('%Y%m%d_%H%M%S')
    if category_name:
        # Clean category name for filename (remove special chars, replace spaces with underscores)
        clean_category = category_name.replace(' ', '_').replace('/', '_').replace('\\', '_')
        clean_category = ''.join(c for c in clean_category if c.isalnum() or c in ('_', '-'))
        filename = f"rezultatet_{clean_category}_{timestamp}.csv"
    else:
        filename = f"rezultatet_te_gjitha_{timestamp}.csv"
    
    return StreamingResponse(
        iter([output.getvalue()]),
        media_type="text/csv",
        headers={"Content-Disposition": f"attachment; filename={filename}"}
    )


@router.get("/results/export/pdf")
def export_results_pdf(
    admin: AdminUser,
    db: DbSession,
    category_id: Optional[int] = None,
):
    """Export competition results as PDF."""
    query = db.query(Candidate).filter(Candidate.status == CandidateStatus.COMPLETED)
    
    if category_id:
        query = query.filter(Candidate.category_id == category_id)
    
    query = query.order_by(Candidate.final_average_score.desc())
    candidates = query.all()
    
    # Create PDF in memory
    buffer = io.BytesIO()
    doc = SimpleDocTemplate(buffer, pagesize=landscape(A4), topMargin=20*mm, bottomMargin=20*mm)
    
    # Container for the 'Flowable' objects
    elements = []
    
    # Define styles
    styles = getSampleStyleSheet()
    title_style = ParagraphStyle(
        'CustomTitle',
        parent=styles['Heading1'],
        fontSize=18,
        textColor=colors.HexColor('#1a3a32'),
        spaceAfter=10,
        alignment=TA_CENTER
    )
    
    # Title
    category_name = None
    if category_id:
        category = db.query(Category).filter(Category.id == category_id).first()
        category_name = category.name if category else None
    
    title_text = 'Rezultatet e Garës'
    if category_name:
        title_text += f' - {category_name}'
    
    elements.append(Paragraph(title_text, title_style))
    elements.append(Spacer(1, 5*mm))
    
    # Date
    date_style = ParagraphStyle(
        'DateStyle',
        parent=styles['Normal'],
        fontSize=10,
        alignment=TA_LEFT
    )
    date_str = datetime.now().strftime('%d/%m/%Y')
    elements.append(Paragraph(f'Data: {date_str}', date_style))
    elements.append(Spacer(1, 5*mm))
    
    # Prepare table data
    table_data = [['Renditja', 'Emri', 'Kategoria', 'Pikët', 'Mesatarja']]
    
    for rank, candidate in enumerate(candidates, 1):
        category = db.query(Category).filter(Category.id == candidate.category_id).first()
        scores = db.query(Score).filter(
            Score.candidate_id == candidate.id,
            Score.is_archived == False
        ).all()
        
        # Get scores as string
        score_strs = []
        for s in scores:
            judge = db.query(User).filter(User.id == s.judge_id).first()
            score_strs.append(f"{s.final_score}")
        
        scores_text = ', '.join(score_strs) if score_strs else '-'
        avg_score = f"{candidate.final_average_score:.1f}" if candidate.final_average_score else '-'
        
        table_data.append([
            str(rank),
            candidate.full_name,
            category.name if category else '-',
            scores_text,
            avg_score
        ])
    
    # Create table
    table = Table(table_data, colWidths=[20*mm, 60*mm, 40*mm, 50*mm, 30*mm])
    table.setStyle(TableStyle([
        # Header row
        ('BACKGROUND', (0, 0), (-1, 0), colors.HexColor('#1a3a32')),
        ('TEXTCOLOR', (0, 0), (-1, 0), colors.whitesmoke),
        ('ALIGN', (0, 0), (-1, -1), 'CENTER'),
        ('FONTNAME', (0, 0), (-1, 0), 'Helvetica-Bold'),
        ('FONTSIZE', (0, 0), (-1, 0), 9),
        ('BOTTOMPADDING', (0, 0), (-1, 0), 12),
        # Data rows
        ('BACKGROUND', (0, 1), (-1, -1), colors.white),
        ('TEXTCOLOR', (0, 1), (-1, -1), colors.black),
        ('FONTNAME', (0, 1), (-1, -1), 'Helvetica'),
        ('FONTSIZE', (0, 1), (-1, -1), 8),
        ('GRID', (0, 0), (-1, -1), 1, colors.grey),
        ('ROWBACKGROUNDS', (0, 1), (-1, -1), [colors.white, colors.HexColor('#fafaf9')]),
    ]))
    
    elements.append(table)
    
    # Build PDF
    doc.build(elements)
    buffer.seek(0)
    
    # Generate filename with category name
    timestamp = datetime.now().strftime('%Y%m%d_%H%M%S')
    if category_name:
        # Clean category name for filename (remove special chars, replace spaces with underscores)
        clean_category = category_name.replace(' ', '_').replace('/', '_').replace('\\', '_')
        clean_category = ''.join(c for c in clean_category if c.isalnum() or c in ('_', '-'))
        filename = f"rezultatet_{clean_category}_{timestamp}.pdf"
    else:
        filename = f"rezultatet_te_gjitha_{timestamp}.pdf"
    
    return StreamingResponse(
        iter([buffer.getvalue()]),
        media_type="application/pdf",
        headers={"Content-Disposition": f"attachment; filename={filename}"}
    )


# ==================== AUDIT LOGS ====================

@router.get("/audit-logs", response_model=List[AuditLogResponse])
def get_audit_logs(
    admin: AdminUser,
    db: DbSession,
    skip: int = 0,
    limit: int = 100,
):
    """Get audit logs."""
    logs = AuditService.get_all(db, skip=skip, limit=limit)
    result = []
    for log in logs:
        user = db.query(User).filter(User.id == log.user_id).first() if log.user_id else None
        result.append(AuditLogResponse(
            id=log.id,
            user_id=log.user_id,
            user_name=user.name if user else None,
            action=log.action,
            entity=log.entity,
            entity_id=log.entity_id,
            details=log.details,
            timestamp=log.timestamp,
        ))
    return result


@router.get("/audit-logs/export/csv")
def export_audit_logs_csv(
    admin: AdminUser,
    db: DbSession,
    skip: int = 0,
    limit: int = 1000,
):
    """Export audit logs as CSV."""
    logs = AuditService.get_all(db, skip=skip, limit=limit)
    
    # Create CSV in memory
    output = io.StringIO()
    writer = csv.writer(output)
    
    # Write header
    writer.writerow([
        'Koha',
        'Përdoruesi',
        'Veprimi',
        'Entiteti',
        'ID Entiteti',
        'Detajet'
    ])
    
    # Write data
    for log in logs:
        user = db.query(User).filter(User.id == log.user_id).first() if log.user_id else None
        writer.writerow([
            log.timestamp.strftime('%Y-%m-%d %H:%M:%S'),
            user.name if user else 'Sistemi',
            log.action,
            log.entity,
            log.entity_id or '-',
            log.details or '-'
        ])
    
    output.seek(0)
    
    # Generate filename
    timestamp = datetime.now().strftime('%Y%m%d_%H%M%S')
    filename = f"audit_logs_{timestamp}.csv"
    
    return StreamingResponse(
        iter([output.getvalue()]),
        media_type="text/csv",
        headers={"Content-Disposition": f"attachment; filename={filename}"}
    )


@router.get("/audit-logs/export/pdf")
def export_audit_logs_pdf(
    admin: AdminUser,
    db: DbSession,
    skip: int = 0,
    limit: int = 1000,
):
    """Export audit logs as PDF."""
    logs = AuditService.get_all(db, skip=skip, limit=limit)
    
    # Create PDF in memory
    buffer = io.BytesIO()
    doc = SimpleDocTemplate(buffer, pagesize=landscape(A4), topMargin=20*mm, bottomMargin=20*mm)
    
    # Container for the 'Flowable' objects
    elements = []
    
    # Define styles
    styles = getSampleStyleSheet()
    title_style = ParagraphStyle(
        'CustomTitle',
        parent=styles['Heading1'],
        fontSize=18,
        textColor=colors.HexColor('#1a3a32'),
        spaceAfter=10,
        alignment=TA_CENTER
    )
    
    # Title
    elements.append(Paragraph('Regjistri i Veprimeve (Audit Logs)', title_style))
    elements.append(Spacer(1, 5*mm))
    
    # Date and count
    date_style = ParagraphStyle(
        'DateStyle',
        parent=styles['Normal'],
        fontSize=10,
        alignment=TA_LEFT
    )
    date_str = datetime.now().strftime('%d/%m/%Y')
    elements.append(Paragraph(f'Data: {date_str}', date_style))
    elements.append(Paragraph(f'Total regjistrime: {len(logs)}', date_style))
    elements.append(Spacer(1, 5*mm))
    
    # Prepare table data
    table_data = [['Koha', 'Përdoruesi', 'Veprimi', 'Entiteti', 'Detajet']]
    
    for log in logs:
        user = db.query(User).filter(User.id == log.user_id).first() if log.user_id else None
        time_str = log.timestamp.strftime('%d/%m/%Y\n%H:%M:%S')
        details = log.details[:50] + '...' if log.details and len(log.details) > 50 else (log.details or '-')
        entity_text = log.entity
        if log.entity_id:
            entity_text += f' #{log.entity_id}'
        
        table_data.append([
            time_str,
            user.name if user else 'Sistemi',
            log.action,
            entity_text,
            details
        ])
    
    # Create table
    table = Table(table_data, colWidths=[40*mm, 40*mm, 40*mm, 40*mm, 80*mm])
    table.setStyle(TableStyle([
        # Header row
        ('BACKGROUND', (0, 0), (-1, 0), colors.HexColor('#1a3a32')),
        ('TEXTCOLOR', (0, 0), (-1, 0), colors.whitesmoke),
        ('ALIGN', (0, 0), (-1, -1), 'CENTER'),
        ('FONTNAME', (0, 0), (-1, 0), 'Helvetica-Bold'),
        ('FONTSIZE', (0, 0), (-1, 0), 8),
        ('BOTTOMPADDING', (0, 0), (-1, 0), 12),
        # Data rows
        ('BACKGROUND', (0, 1), (-1, -1), colors.white),
        ('TEXTCOLOR', (0, 1), (-1, -1), colors.black),
        ('FONTNAME', (0, 1), (-1, -1), 'Helvetica'),
        ('FONTSIZE', (0, 1), (-1, -1), 7),
        ('GRID', (0, 0), (-1, -1), 1, colors.grey),
        ('ROWBACKGROUNDS', (0, 1), (-1, -1), [colors.white, colors.HexColor('#fafaf9')]),
    ]))
    
    elements.append(table)
    
    # Build PDF
    doc.build(elements)
    buffer.seek(0)
    
    # Generate filename
    timestamp = datetime.now().strftime('%Y%m%d_%H%M%S')
    filename = f"audit_logs_{timestamp}.pdf"
    
    return StreamingResponse(
        iter([buffer.getvalue()]),
        media_type="application/pdf",
        headers={"Content-Disposition": f"attachment; filename={filename}"}
    )
