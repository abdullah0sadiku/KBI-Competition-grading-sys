import { useState, useEffect } from 'react';
import { useParams, useNavigate } from 'react-router-dom';
import { motion } from 'framer-motion';
import { judgeApi } from '../../api';
import type { CandidateJudgeView, ScoringConfig } from '../../types';

const API_URL = import.meta.env.VITE_API_URL || 'http://localhost:8000';

const ScoringPage = () => {
  const { id } = useParams<{ id: string }>();
  const navigate = useNavigate();
  const [candidate, setCandidate] = useState<CandidateJudgeView | null>(null);
  const [config, setConfig] = useState<ScoringConfig | null>(null);
  const [loading, setLoading] = useState(true);
  const [submitting, setSubmitting] = useState(false);
  const [error, setError] = useState('');
  const [success, setSuccess] = useState(false);

  const [deductions, setDeductions] = useState({
    tajweed: 0,
    error: 0,
    hesitation: 0,
  });

  useEffect(() => {
    loadData();
  }, [id]);

  const loadData = async () => {
    try {
      const [cand, conf] = await Promise.all([
        judgeApi.getCandidate(parseInt(id!)),
        judgeApi.getScoringConfig(parseInt(id!)),
      ]);
      setCandidate(cand);
      setConfig(conf);

      if (cand.has_scored) {
        setSuccess(true);
      }
    } catch (err: any) {
      setError(err.response?.data?.detail || 'Ngarkimi i të dhënave dështoi');
    } finally {
      setLoading(false);
    }
  };

  const calculateScore = () => {
    if (!config) return 0;
    const total =
      deductions.tajweed * config.tajweed_deduction +
      deductions.error * config.error_deduction +
      deductions.hesitation * config.hesitation_deduction;
    return Math.max(0, config.max_score - total);
  };

  const addDeduction = (type: 'tajweed' | 'error' | 'hesitation') => {
    setDeductions(prev => ({ ...prev, [type]: prev[type] + 1 }));
  };

  const removeDeduction = (type: 'tajweed' | 'error' | 'hesitation') => {
    setDeductions(prev => ({ ...prev, [type]: Math.max(0, prev[type] - 1) }));
  };

  const resetDeductions = () => {
    setDeductions({ tajweed: 0, error: 0, hesitation: 0 });
  };

  const handleSubmit = async () => {
    if (!confirm('A jeni i sigurt që dëshironi ta dorëzoni vlerësimin? Nuk do të mundeni ta ndryshoni më pas.')) {
      return;
    }

    setSubmitting(true);
    setError('');

    try {
      await judgeApi.submitScore(parseInt(id!), {
        tajweed_deductions: deductions.tajweed,
        error_deductions: deductions.error,
        hesitation_deductions: deductions.hesitation,
      });
      setSuccess(true);
    } catch (err: any) {
      setError(err.response?.data?.detail || 'Dorëzimi i vlerësimit dështoi');
    } finally {
      setSubmitting(false);
    }
  };

  if (loading) {
    return (
      <div className="loading-container">
        <div className="spinner"></div>
      </div>
    );
  }

  if (!candidate || !config) {
    return (
      <div className="card">
        <div className="card-body">
          <div className="alert alert-error">{error || 'Garuesi nuk u gjet'}</div>
          <button onClick={() => navigate('/')} className="btn btn-secondary">
            Kthehu
          </button>
        </div>
      </div>
    );
  }

  if (success) {
    return (
      <motion.div
        className="success-page"
        initial={{ opacity: 0, scale: 0.9 }}
        animate={{ opacity: 1, scale: 1 }}
      >
        <div className="success-icon">
          <svg width="40" height="40" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="3">
            <polyline points="20 6 9 17 4 12"/>
          </svg>
        </div>
        <h1>Vlerësimi u Dorëzua me Sukses!</h1>
        <p>Pikët tuaja për garuesin: <strong>{candidate.full_name}</strong></p>
        <div className="submitted-score">
          {candidate.my_score ?? calculateScore()}
        </div>
        <button onClick={() => navigate('/')} className="btn btn-primary">
          Kthehu te Lista
        </button>
      </motion.div>
    );
  }

  const currentScore = calculateScore();

  return (
    <div className="scoring-page">
      <button
        onClick={() => navigate('/')}
        className="btn btn-secondary"
        style={{ marginBottom: 20 }}
      >
        ← Kthehu
      </button>

      <div className="scoring-grid">
        <div className="card candidate-info-card">
          <div className="card-header">
            <h2>Informacionet e Garuesit</h2>
          </div>
          <div className="card-body">
            {/* Candidate Photo */}
            <div className="candidate-photo-container">
              {candidate.photo_path ? (
                <img 
                  src={`${API_URL}/uploads/${candidate.photo_path}`} 
                  alt="Foto e garuesit"
                  className="candidate-photo"
                  onError={(e) => {
                    (e.target as HTMLImageElement).style.display = 'none';
                  }}
                />
              ) : (
                <div className="no-photo">
                  <svg width="40" height="40" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2">
                    <path d="M20 21v-2a4 4 0 0 0-4-4H8a4 4 0 0 0-4 4v2"/>
                    <circle cx="12" cy="7" r="4"/>
                  </svg>
                </div>
              )}
            </div>
            
            <div className="info-row">
              <span>Emri:</span>
              <strong>{candidate.full_name}</strong>
            </div>
            <div className="info-row">
              <span>Mosha:</span>
              <strong>{candidate.age} vjeç</strong>
            </div>
            <div className="info-row">
              <span>Gjinia:</span>
              <strong>{candidate.gender === 'MALE' ? 'Mashkull' : 'Femër'}</strong>
            </div>
            <div className="info-row">
              <span>Kategoria:</span>
              <strong>{candidate.category?.name}</strong>
            </div>
            <div className="info-row">
              <span>Pikët Maksimale:</span>
              <strong>{config.max_score}</strong>
            </div>
          </div>
        </div>

        <div className="card scoring-card">
          <div className="card-header">
            <h2>Vlerësimi</h2>
          </div>
          <div className="card-body">
            {error && <div className="alert alert-error">{error}</div>}

            <div className="current-score">
              <span className="score-label">Pikët Aktuale</span>
              <motion.span
                className="score-value"
                key={currentScore}
                initial={{ scale: 1.2 }}
                animate={{ scale: 1 }}
              >
                {currentScore}
              </motion.span>
              <span className="score-max">/ {config.max_score}</span>
            </div>

            <div className="deduction-buttons">
              <div className="deduction-group">
                <div className="deduction-header">
                  <span className="deduction-label">Texhvid</span>
                  <span className="deduction-value">-{config.tajweed_deduction} për gabim</span>
                </div>
                <div className="deduction-controls">
                  <button
                    className="btn btn-danger deduction-btn"
                    onClick={() => addDeduction('tajweed')}
                  >
                    Texhvid -{config.tajweed_deduction}
                  </button>
                  <span className="deduction-count">{deductions.tajweed}</span>
                  <button
                    className="btn btn-secondary btn-sm"
                    onClick={() => removeDeduction('tajweed')}
                    disabled={deductions.tajweed === 0}
                  >
                    -
                  </button>
                </div>
              </div>

              <div className="deduction-group">
                <div className="deduction-header">
                  <span className="deduction-label">Gabim</span>
                  <span className="deduction-value">-{config.error_deduction} për gabim</span>
                </div>
                <div className="deduction-controls">
                  <button
                    className="btn btn-danger deduction-btn"
                    onClick={() => addDeduction('error')}
                  >
                    Gabim -{config.error_deduction}
                  </button>
                  <span className="deduction-count">{deductions.error}</span>
                  <button
                    className="btn btn-secondary btn-sm"
                    onClick={() => removeDeduction('error')}
                    disabled={deductions.error === 0}
                  >
                    -
                  </button>
                </div>
              </div>

              <div className="deduction-group">
                <div className="deduction-header">
                  <span className="deduction-label">Ngurrim</span>
                  <span className="deduction-value">-{config.hesitation_deduction} për ngurrim</span>
                </div>
                <div className="deduction-controls">
                  <button
                    className="btn btn-warning deduction-btn"
                    onClick={() => addDeduction('hesitation')}
                  >
                    Ngurrim -{config.hesitation_deduction}
                  </button>
                  <span className="deduction-count">{deductions.hesitation}</span>
                  <button
                    className="btn btn-secondary btn-sm"
                    onClick={() => removeDeduction('hesitation')}
                    disabled={deductions.hesitation === 0}
                  >
                    -
                  </button>
                </div>
              </div>
            </div>

            <div className="scoring-actions">
              <button
                className="btn btn-secondary"
                onClick={resetDeductions}
              >
                Rivendos
              </button>
              <button
                className="btn btn-primary btn-lg"
                onClick={handleSubmit}
                disabled={submitting}
              >
                {submitting ? 'Duke u dorëzuar...' : 'Dorëzo Vlerësimin'}
              </button>
            </div>
          </div>
        </div>
      </div>

      <style>{`
        .scoring-page {
          max-width: 1000px;
        }
        
        .scoring-grid {
          display: grid;
          grid-template-columns: 1fr 2fr;
          gap: 24px;
        }
        
        .candidate-photo-container {
          display: flex;
          justify-content: center;
          margin-bottom: 20px;
        }
        
        .candidate-photo {
          width: 120px;
          height: 120px;
          object-fit: cover;
          border-radius: 50%;
          border: 3px solid var(--primary);
        }
        
        .no-photo {
          width: 120px;
          height: 120px;
          border-radius: 50%;
          background: var(--bg);
          display: flex;
          align-items: center;
          justify-content: center;
          color: var(--text-light);
          border: 3px solid var(--bg-dark);
        }
        
        .info-row {
          display: flex;
          justify-content: space-between;
          padding: 12px 0;
          border-bottom: 1px solid var(--bg-dark);
        }
        
        .info-row:last-child {
          border-bottom: none;
        }
        
        .info-row span {
          color: var(--text-light);
        }
        
        .current-score {
          text-align: center;
          padding: 32px;
          background: linear-gradient(135deg, var(--primary) 0%, var(--primary-dark) 100%);
          border-radius: 16px;
          color: white;
          margin-bottom: 32px;
        }
        
        .score-label {
          display: block;
          font-size: 14px;
          opacity: 0.9;
          margin-bottom: 8px;
        }
        
        .score-value {
          display: inline-block;
          font-size: 72px;
          font-weight: 700;
          line-height: 1;
        }
        
        .score-max {
          font-size: 24px;
          opacity: 0.7;
        }
        
        .deduction-buttons {
          display: flex;
          flex-direction: column;
          gap: 20px;
          margin-bottom: 32px;
        }
        
        .deduction-group {
          background: var(--bg);
          border-radius: 12px;
          padding: 16px;
        }
        
        .deduction-header {
          display: flex;
          justify-content: space-between;
          margin-bottom: 12px;
        }
        
        .deduction-label {
          font-weight: 600;
        }
        
        .deduction-value {
          color: var(--text-light);
          font-size: 14px;
        }
        
        .deduction-controls {
          display: flex;
          align-items: center;
          gap: 12px;
        }
        
        .deduction-btn {
          flex: 1;
          padding: 16px;
          font-size: 18px;
        }
        
        .deduction-count {
          font-size: 24px;
          font-weight: 700;
          min-width: 40px;
          text-align: center;
        }
        
        .scoring-actions {
          display: flex;
          gap: 16px;
          justify-content: flex-end;
        }
        
        .btn-lg {
          padding: 16px 48px;
          font-size: 18px;
        }
        
        .success-page {
          text-align: center;
          padding: 60px 20px;
          background: var(--white);
          border-radius: 16px;
          max-width: 500px;
          margin: 40px auto;
        }
        
        .success-icon {
          width: 80px;
          height: 80px;
          background: var(--success);
          color: white;
          border-radius: 50%;
          display: flex;
          align-items: center;
          justify-content: center;
          font-size: 40px;
          margin: 0 auto 24px;
        }
        
        .success-page h1 {
          color: var(--primary);
          margin-bottom: 16px;
        }
        
        .submitted-score {
          font-size: 64px;
          font-weight: 700;
          color: var(--primary);
          margin: 24px 0;
        }
        
        @media (max-width: 768px) {
          .scoring-grid {
            grid-template-columns: 1fr;
          }
        }
      `}</style>
    </div>
  );
};

export default ScoringPage;
