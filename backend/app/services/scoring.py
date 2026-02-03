"""Scoring synchronization service - CRITICAL MIDDLEWARE.

This service handles the atomic scoring process:
1. Save judge's locked score
2. Check if all 3 judges have scored
3. If yes, calculate final average and mark candidate as COMPLETED
4. All operations are atomic to prevent race conditions
"""

from datetime import datetime
from typing import Optional
from sqlalchemy.orm import Session
from sqlalchemy import func
from fastapi import HTTPException, status

from app.config import get_settings
from app.models.candidate import Candidate, CandidateStatus
from app.models.score import Score, JudgeAssignment
from app.models.user import User
from app.services.audit import AuditService

settings = get_settings()


class ScoringService:
    """Service for scoring operations with synchronization."""
    
    REQUIRED_JUDGES = 3
    
    @classmethod
    def calculate_final_score(
        cls,
        max_score: int,
        tajweed_deductions: int,
        error_deductions: int,
        hesitation_deductions: int,
    ) -> int:
        """Calculate final score with deductions, never below zero."""
        tajweed_total = tajweed_deductions * settings.TAJWEED_DEDUCTION
        error_total = error_deductions * settings.ERROR_DEDUCTION
        hesitation_total = hesitation_deductions * settings.HESITATION_DEDUCTION
        
        total_deductions = tajweed_total + error_total + hesitation_total
        final_score = max_score - total_deductions
        
        # Score can never go below zero, round to nearest integer
        return max(0, round(final_score))
    
    @classmethod
    def validate_judge_can_score(
        cls,
        db: Session,
        judge_id: str,
        candidate_id: int,
    ) -> Candidate:
        """
        Validate that a judge can score a candidate.
        
        Raises HTTPException if:
        - Candidate doesn't exist
        - Candidate is not IN_PROGRESS or APPROVED (allow first judge to change status)
        - Candidate is COMPLETED
        - Judge is not assigned to this candidate
        - Judge has already scored this candidate
        """
        # Get candidate
        candidate = db.query(Candidate).filter(Candidate.id == candidate_id).first()
        if not candidate:
            raise HTTPException(
                status_code=status.HTTP_404_NOT_FOUND,
                detail="Candidate not found"
            )
        
        # Check candidate status
        if candidate.status == CandidateStatus.COMPLETED:
            raise HTTPException(
                status_code=status.HTTP_400_BAD_REQUEST,
                detail="Candidate scoring is already completed"
            )
        
        if candidate.status == CandidateStatus.PENDING:
            raise HTTPException(
                status_code=status.HTTP_400_BAD_REQUEST,
                detail="Candidate is not approved yet"
            )
        
        # REOPENED status is allowed - judges can submit new scores
        
        # Check judge is assigned
        assignment = (
            db.query(JudgeAssignment)
            .filter(
                JudgeAssignment.judge_id == judge_id,
                JudgeAssignment.candidate_id == candidate_id
            )
            .first()
        )
        if not assignment:
            raise HTTPException(
                status_code=status.HTTP_403_FORBIDDEN,
                detail="You are not assigned to score this candidate"
            )
        
        # Check if already scored (only check non-archived scores)
        existing_score = (
            db.query(Score)
            .filter(
                Score.judge_id == judge_id,
                Score.candidate_id == candidate_id,
                Score.locked == True,
                Score.is_archived == False
            )
            .first()
        )
        if existing_score:
            raise HTTPException(
                status_code=status.HTTP_400_BAD_REQUEST,
                detail="You have already scored this candidate"
            )
        
        return candidate
    
    @classmethod
    def submit_score(
        cls,
        db: Session,
        judge_id: str,
        candidate_id: int,
        tajweed_deductions: int,
        error_deductions: int,
        hesitation_deductions: int,
    ) -> Score:
        """
        Submit and lock a score - ATOMIC OPERATION.
        
        This is the critical synchronization middleware that:
        1. Validates the judge can score
        2. Saves the locked score
        3. Counts all locked scores for the candidate
        4. If 3 scores exist, calculates final average and marks COMPLETED
        5. All operations are atomic (within a transaction)
        """
        # Validate
        candidate = cls.validate_judge_can_score(db, judge_id, candidate_id)
        
        # Calculate final score
        final_score = cls.calculate_final_score(
            max_score=candidate.category.max_score,
            tajweed_deductions=tajweed_deductions,
            error_deductions=error_deductions,
            hesitation_deductions=hesitation_deductions,
        )
        
        try:
            # BEGIN ATOMIC TRANSACTION
            
            # 1. Create and save the locked score
            score = Score(
                candidate_id=candidate_id,
                judge_id=judge_id,
                tajweed_deductions=tajweed_deductions,
                error_deductions=error_deductions,
                hesitation_deductions=hesitation_deductions,
                final_score=final_score,
                locked=True,
            )
            db.add(score)
            db.flush()  # Ensure score is persisted before counting
            
            # 2. Update candidate status to IN_PROGRESS if APPROVED or REOPENED
            if candidate.status in [CandidateStatus.APPROVED, CandidateStatus.REOPENED]:
                candidate.status = CandidateStatus.IN_PROGRESS
                db.flush()
            
            # 3. Count locked, non-archived scores for this candidate
            locked_count = (
                db.query(func.count(Score.id))
                .filter(
                    Score.candidate_id == candidate_id,
                    Score.locked == True,
                    Score.is_archived == False
                )
                .scalar()
            )
            
            # 4. If all 3 judges have scored, finalize
            if locked_count == cls.REQUIRED_JUDGES:
                # Get all locked, non-archived scores
                all_scores = (
                    db.query(Score)
                    .filter(
                        Score.candidate_id == candidate_id,
                        Score.locked == True,
                        Score.is_archived == False
                    )
                    .all()
                )
                
                # Calculate final average
                total = sum(s.final_score for s in all_scores)
                final_average = round(total / cls.REQUIRED_JUDGES, 2)
                
                # Update candidate
                candidate.final_average_score = final_average
                candidate.scoring_completed_at = datetime.utcnow()
                candidate.status = CandidateStatus.COMPLETED
                
                # Create audit log for completion
                AuditService.log(
                    db=db,
                    action="SCORING_COMPLETED",
                    entity="Candidate",
                    entity_id=str(candidate_id),
                    user_id=judge_id,
                    details=f"Final average: {final_average}. Scores: {[s.final_score for s in all_scores]}",
                )
            
            # Commit all changes atomically
            db.commit()
            db.refresh(score)
            
            # Log individual score submission
            AuditService.log(
                db=db,
                action="SCORE_SUBMITTED",
                entity="Score",
                entity_id=str(score.id),
                user_id=judge_id,
                details=f"Score: {final_score} for candidate {candidate_id}",
            )
            
            return score
            
        except Exception as e:
            db.rollback()
            raise HTTPException(
                status_code=status.HTTP_500_INTERNAL_SERVER_ERROR,
                detail=f"Failed to submit score: {str(e)}"
            )
    
    @classmethod
    def get_judge_scores(
        cls,
        db: Session,
        judge_id: str,
    ) -> list[Score]:
        """Get all scores submitted by a judge."""
        return (
            db.query(Score)
            .filter(Score.judge_id == judge_id)
            .order_by(Score.created_at.desc())
            .all()
        )
    
    @classmethod
    def get_candidate_scores(
        cls,
        db: Session,
        candidate_id: int,
    ) -> list[Score]:
        """Get all scores for a candidate."""
        return (
            db.query(Score)
            .filter(Score.candidate_id == candidate_id)
            .order_by(Score.created_at.desc())
            .all()
        )
    
    @classmethod
    def get_scoring_config(cls, max_score: int) -> dict:
        """Get scoring configuration."""
        return {
            "tajweed_deduction": settings.TAJWEED_DEDUCTION,
            "error_deduction": settings.ERROR_DEDUCTION,
            "hesitation_deduction": settings.HESITATION_DEDUCTION,
            "max_score": max_score,
        }
