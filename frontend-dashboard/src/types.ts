// User types
export type UserRole = 'ADMIN' | 'JUDGE';

export interface User {
  id: string;
  name: string;
  email: string;
  role: UserRole;
  is_active: boolean;
  created_at: string;
}

export interface LoginCredentials {
  email: string;
  password: string;
}

export interface AuthResponse {
  access_token: string;
  token_type: string;
  user: User;
}

// Category types
export interface Category {
  id: number;
  name: string;
  min_age: number;
  max_age: number;
  max_score: number;
  created_at: string;
  candidate_count: number;
}

export interface CategoryCreate {
  name: string;
  min_age: number;
  max_age: number;
  max_score: number;
}

// Candidate types
export type CandidateStatus = 'PENDING' | 'APPROVED' | 'IN_PROGRESS' | 'COMPLETED' | 'REOPENED';
export type CandidateSource = 'PUBLIC' | 'ADMIN';
export type Gender = 'MALE' | 'FEMALE';

export interface JudgeInfo {
  id: string;
  name: string;
  email: string;
}

export interface ScoreSummary {
  judge_id: string;
  judge_name: string;
  final_score: number;
  locked: boolean;
}

export interface Candidate {
  id: number;
  full_name: string;
  age: number;
  gender: Gender;
  email: string;
  category_id: number;
  category: Category | null;
  photo_path: string | null;
  valid_id_path: string | null;
  status: CandidateStatus;
  source?: CandidateSource;
  final_average_score: number | null;
  scoring_completed_at: string | null;
  created_at: string;
  assigned_judges: JudgeInfo[];
  scores: ScoreSummary[];
}

// Judge view of candidate
export interface CandidateJudgeView {
  id: number;
  full_name: string;
  age: number;
  gender: Gender;
  category: Category;
  photo_path: string | null;
  status: CandidateStatus;
  has_scored: boolean;
  my_score: number | null;
}

// Score types
export interface Score {
  id: number;
  candidate_id: number;
  judge_id: string;
  judge_name: string;
  tajweed_deductions: number;
  error_deductions: number;
  hesitation_deductions: number;
  final_score: number;
  locked: boolean;
  created_at: string;
}

export interface ScoreCreate {
  tajweed_deductions: number;
  error_deductions: number;
  hesitation_deductions: number;
}

export interface ScoringConfig {
  tajweed_deduction: number;
  error_deduction: number;
  hesitation_deduction: number;
  max_score: number;
}

// Assignment types
export interface JudgeAssignment {
  candidate_id: number;
  judge_ids: string[];
}

// Audit log types
export interface AuditLog {
  id: number;
  user_id: string | null;
  user_name: string | null;
  action: string;
  entity: string;
  entity_id: string | null;
  details: string | null;
  timestamp: string;
}

// Result types
export interface ResultEntry {
  rank: number;
  candidate: Candidate;
}
