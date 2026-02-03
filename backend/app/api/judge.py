"""Judge routes for scoring candidates."""

from typing import List
from fastapi import APIRouter, HTTPException

from app.api.deps import JudgeUser, DbSession
from app.models.candidate import Candidate, CandidateStatus
from app.models.category import Category
from app.models.score import Score, JudgeAssignment
from app.schemas.candidate import CandidateJudgeView
from app.schemas.category import CategoryResponse
from app.schemas.score import ScoreCreate, ScoreResponse, ScoringConfig
from app.services.scoring import ScoringService

router = APIRouter(prefix="/judge", tags=["Judge"])


@router.get("/candidates", response_model=List[CandidateJudgeView])
def get_assigned_candidates(judge: JudgeUser, db: DbSession):
    """Get all candidates assigned to this judge."""
    # Get assignments
    assignments = db.query(JudgeAssignment).filter(
        JudgeAssignment.judge_id == judge.id
    ).all()
    
    if not assignments:
        return []
    
    candidate_ids = [a.candidate_id for a in assignments]
    candidates = db.query(Candidate).filter(
        Candidate.id.in_(candidate_ids),
        Candidate.status.in_([CandidateStatus.APPROVED, CandidateStatus.IN_PROGRESS, CandidateStatus.COMPLETED, CandidateStatus.REOPENED])
    ).order_by(Candidate.full_name).all()
    
    result = []
    for candidate in candidates:
        # Check if judge has scored (only non-archived scores)
        score = db.query(Score).filter(
            Score.judge_id == judge.id,
            Score.candidate_id == candidate.id,
            Score.locked == True,
            Score.is_archived == False
        ).first()
        
        category = db.query(Category).filter(Category.id == candidate.category_id).first()
        category_response = CategoryResponse(**category.__dict__, candidate_count=0) if category else None
        
        result.append(CandidateJudgeView(
            id=candidate.id,
            full_name=candidate.full_name,
            age=candidate.age,
            gender=candidate.gender,
            category=category_response,
            photo_path=candidate.photo_path,
            status=candidate.status,
            has_scored=score is not None,
            my_score=score.final_score if score else None,
        ))
    
    return result


@router.get("/candidates/{candidate_id}", response_model=CandidateJudgeView)
def get_assigned_candidate(candidate_id: int, judge: JudgeUser, db: DbSession):
    """Get a specific assigned candidate."""
    # Verify assignment
    assignment = db.query(JudgeAssignment).filter(
        JudgeAssignment.judge_id == judge.id,
        JudgeAssignment.candidate_id == candidate_id
    ).first()
    
    if not assignment:
        raise HTTPException(status_code=403, detail="You are not assigned to this candidate")
    
    candidate = db.query(Candidate).filter(Candidate.id == candidate_id).first()
    if not candidate:
        raise HTTPException(status_code=404, detail="Candidate not found")
    
    # Check if judge has scored (only non-archived scores)
    score = db.query(Score).filter(
        Score.judge_id == judge.id,
        Score.candidate_id == candidate.id,
        Score.locked == True,
        Score.is_archived == False
    ).first()
    
    category = db.query(Category).filter(Category.id == candidate.category_id).first()
    category_response = CategoryResponse(**category.__dict__, candidate_count=0) if category else None
    
    return CandidateJudgeView(
        id=candidate.id,
        full_name=candidate.full_name,
        age=candidate.age,
        gender=candidate.gender,
        category=category_response,
        photo_path=candidate.photo_path,
        status=candidate.status,
        has_scored=score is not None,
        my_score=score.final_score if score else None,
    )


@router.get("/candidates/{candidate_id}/scoring-config", response_model=ScoringConfig)
def get_scoring_config(candidate_id: int, judge: JudgeUser, db: DbSession):
    """Get scoring configuration for a candidate."""
    # Verify assignment
    assignment = db.query(JudgeAssignment).filter(
        JudgeAssignment.judge_id == judge.id,
        JudgeAssignment.candidate_id == candidate_id
    ).first()
    
    if not assignment:
        raise HTTPException(status_code=403, detail="You are not assigned to this candidate")
    
    candidate = db.query(Candidate).filter(Candidate.id == candidate_id).first()
    if not candidate:
        raise HTTPException(status_code=404, detail="Candidate not found")
    
    category = db.query(Category).filter(Category.id == candidate.category_id).first()
    max_score = category.max_score if category else 100
    
    return ScoringConfig(**ScoringService.get_scoring_config(max_score))


@router.post("/score/{candidate_id}", response_model=ScoreResponse)
def submit_score(
    candidate_id: int,
    score_data: ScoreCreate,
    judge: JudgeUser,
    db: DbSession,
):
    """
    Submit a score for a candidate.
    
    This is the main scoring endpoint that uses the synchronization middleware.
    Once submitted, the score is LOCKED and cannot be changed.
    When all 3 judges have scored, the candidate's final average is calculated
    and the candidate is marked as COMPLETED.
    """
    score = ScoringService.submit_score(
        db=db,
        judge_id=judge.id,
        candidate_id=candidate_id,
        tajweed_deductions=score_data.tajweed_deductions,
        error_deductions=score_data.error_deductions,
        hesitation_deductions=score_data.hesitation_deductions,
    )
    
    return ScoreResponse(
        id=score.id,
        candidate_id=score.candidate_id,
        judge_id=score.judge_id,
        judge_name=judge.name,
        tajweed_deductions=score.tajweed_deductions,
        error_deductions=score.error_deductions,
        hesitation_deductions=score.hesitation_deductions,
        final_score=score.final_score,
        locked=score.locked,
        created_at=score.created_at,
    )


@router.get("/scores", response_model=List[ScoreResponse])
def get_my_scores(judge: JudgeUser, db: DbSession):
    """Get all scores submitted by this judge."""
    scores = ScoringService.get_judge_scores(db, judge.id)
    
    return [
        ScoreResponse(
            id=s.id,
            candidate_id=s.candidate_id,
            judge_id=s.judge_id,
            judge_name=judge.name,
            tajweed_deductions=s.tajweed_deductions,
            error_deductions=s.error_deductions,
            hesitation_deductions=s.hesitation_deductions,
            final_score=s.final_score,
            locked=s.locked,
            created_at=s.created_at,
        )
        for s in scores
    ]
