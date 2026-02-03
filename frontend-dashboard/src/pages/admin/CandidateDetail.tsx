import { useState, useEffect } from 'react';
import { useParams, useNavigate } from 'react-router-dom';
import { motion, AnimatePresence } from 'framer-motion';
import { adminApi } from '../../api';
import type { Candidate, User, CandidateStatus } from '../../types';

const API_URL = import.meta.env.VITE_API_URL || 'http://localhost:8000';

const statusLabels: Record<CandidateStatus, string> = {
  PENDING: 'Në Pritje',
  APPROVED: 'I Aprovuar',
  IN_PROGRESS: 'Në Vlerësim',
  COMPLETED: 'I Përfunduar',
  REOPENED: 'Rihapur',
};

const CandidateDetail = () => {
  const { id } = useParams<{ id: string }>();
  const navigate = useNavigate();
  const [candidate, setCandidate] = useState<Candidate | null>(null);
  const [judges, setJudges] = useState<User[]>([]);
  const [loading, setLoading] = useState(true);
  const [showAssignModal, setShowAssignModal] = useState(false);
  const [selectedJudges, setSelectedJudges] = useState<string[]>([]);
  const [error, setError] = useState('');
  const [showReopenModal, setShowReopenModal] = useState(false);
  const [reopenReason, setReopenReason] = useState('');
  const [reopening, setReopening] = useState(false);

  useEffect(() => {
    loadData();
  }, [id]);

  const loadData = async () => {
    try {
      const [cand, judgeList] = await Promise.all([
        adminApi.getCandidate(parseInt(id!)),
        adminApi.getJudges(),
      ]);
      setCandidate(cand);
      setJudges(judgeList);
      setSelectedJudges(cand.assigned_judges.map(j => j.id));
    } catch (err) {
      console.error('Failed to load data:', err);
    } finally {
      setLoading(false);
    }
  };

  const handleApprove = async () => {
    try {
      await adminApi.approveCandidate(parseInt(id!));
      await loadData();
    } catch (err: any) {
      alert(err.response?.data?.detail || 'Aprovimi dështoi');
    }
  };

  const handleJudgeToggle = (judgeId: string) => {
    setSelectedJudges(prev => {
      if (prev.includes(judgeId)) {
        return prev.filter(id => id !== judgeId);
      } else if (prev.length < 3) {
        return [...prev, judgeId];
      }
      return prev;
    });
  };

  const handleAssignJudges = async () => {
    if (selectedJudges.length !== 3) {
      setError('Duhet të zgjidhni saktësisht 3 gjyqtarë');
      return;
    }

    try {
      await adminApi.assignJudges({
        candidate_id: parseInt(id!),
        judge_ids: selectedJudges,
      });
      await loadData();
      setShowAssignModal(false);
    } catch (err: any) {
      setError(err.response?.data?.detail || 'Caktimi dështoi');
    }
  };

  const handleReopen = async () => {
    setReopening(true);
    setError('');
    try {
      await adminApi.reopenCandidate(parseInt(id!), reopenReason || undefined);
      await loadData();
      setShowReopenModal(false);
      setReopenReason('');
      alert('Garuesi u rihap me sukses. Gjyqtarët mund të dorëzojnë pikët e reja.');
    } catch (err: any) {
      setError(err.response?.data?.detail || 'Rihapja dështoi');
    } finally {
      setReopening(false);
    }
  };

  if (loading) {
    return (
      <div className="loading-container">
        <div className="spinner"></div>
      </div>
    );
  }

  if (!candidate) {
    return <div>Garuesi nuk u gjet</div>;
  }

  return (
    <div>
      <button
        onClick={() => navigate('/candidates')}
        className="btn btn-secondary"
        style={{ marginBottom: 20 }}
      >
        ← Kthehu te Lista
      </button>

      <div className="detail-grid">
        <div className="card">
          <div className="card-header">
            <h2>Të Dhënat e Garuesit</h2>
            <span className={`badge badge-${candidate.status.toLowerCase().replace('_', '-')}`}>
              {statusLabels[candidate.status]}
            </span>
          </div>
          <div className="card-body">
            <div className="detail-row">
              <span className="detail-label">Emri:</span>
              <span className="detail-value">{candidate.full_name}</span>
            </div>
            <div className="detail-row">
              <span className="detail-label">Mosha:</span>
              <span className="detail-value">{candidate.age} vjeç</span>
            </div>
            <div className="detail-row">
              <span className="detail-label">Gjinia:</span>
              <span className="detail-value">
                {candidate.gender === 'MALE' ? 'Mashkull' : 'Femër'}
              </span>
            </div>
            <div className="detail-row">
              <span className="detail-label">Email:</span>
              <span className="detail-value">{candidate.email}</span>
            </div>
            <div className="detail-row">
              <span className="detail-label">Kategoria:</span>
              <span className="detail-value">{candidate.category?.name || '-'}</span>
            </div>
            <div className="detail-row">
              <span className="detail-label">Data e Regjistrimit:</span>
              <span className="detail-value">
                {new Date(candidate.created_at).toLocaleDateString('sq-AL')}
              </span>
            </div>

            {candidate.status === 'PENDING' && (
              <button
                className="btn btn-success"
                onClick={handleApprove}
                style={{ marginTop: 20 }}
              >
                Aprovo Regjistrimin
              </button>
            )}
            
            {candidate.status === 'COMPLETED' && (
              <button
                className="btn btn-warning"
                onClick={() => setShowReopenModal(true)}
                style={{ marginTop: 20 }}
              >
                Rihap Garën
              </button>
            )}
          </div>
        </div>

        {/* Candidate Images Card */}
        <div className="card">
          <div className="card-header">
            <h2>Dokumentet e Garuesit</h2>
          </div>
          <div className="card-body">
            <div className="images-grid">
              <div className="image-container">
                <label>Fotografia Personale</label>
                {candidate.photo_path ? (
                  <img 
                    src={`${API_URL}/uploads/${candidate.photo_path}`} 
                    alt="Foto e garuesit"
                    className="candidate-image"
                    onError={(e) => {
                      (e.target as HTMLImageElement).src = 'data:image/svg+xml,<svg xmlns="http://www.w3.org/2000/svg" width="100" height="100" viewBox="0 0 24 24" fill="none" stroke="%236c757d" stroke-width="2"><path d="M20 21v-2a4 4 0 0 0-4-4H8a4 4 0 0 0-4 4v2"/><circle cx="12" cy="7" r="4"/></svg>';
                    }}
                  />
                ) : (
                  <div className="no-image">
                    <svg width="48" height="48" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2">
                      <path d="M20 21v-2a4 4 0 0 0-4-4H8a4 4 0 0 0-4 4v2"/>
                      <circle cx="12" cy="7" r="4"/>
                    </svg>
                    <span>Nuk ka foto</span>
                  </div>
                )}
              </div>
              <div className="image-container">
                <label>Kopja e Letërnjoftimit</label>
                {candidate.valid_id_path ? (
                  <img 
                    src={`${API_URL}/uploads/${candidate.valid_id_path}`} 
                    alt="Letërnjoftimi"
                    className="candidate-image"
                    onError={(e) => {
                      (e.target as HTMLImageElement).src = 'data:image/svg+xml,<svg xmlns="http://www.w3.org/2000/svg" width="100" height="100" viewBox="0 0 24 24" fill="none" stroke="%236c757d" stroke-width="2"><rect x="3" y="4" width="18" height="16" rx="2"/><line x1="7" y1="8" x2="7" y2="8"/><line x1="7" y1="12" x2="17" y2="12"/><line x1="7" y1="16" x2="13" y2="16"/></svg>';
                    }}
                  />
                ) : (
                  <div className="no-image">
                    <svg width="48" height="48" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2">
                      <rect x="3" y="4" width="18" height="16" rx="2"/>
                      <line x1="7" y1="8" x2="7" y2="8"/>
                      <line x1="7" y1="12" x2="17" y2="12"/>
                      <line x1="7" y1="16" x2="13" y2="16"/>
                    </svg>
                    <span>Nuk ka dokument</span>
                  </div>
                )}
              </div>
            </div>
          </div>
        </div>

        <div className="card">
          <div className="card-header">
            <h2>Gjyqtarët e Caktuar</h2>
            {(candidate.status === 'APPROVED' || candidate.status === 'IN_PROGRESS') && (
              <button
                className="btn btn-sm btn-primary"
                onClick={() => setShowAssignModal(true)}
              >
                {candidate.assigned_judges.length > 0 ? 'Ndrysho' : 'Cakto Gjyqtarët'}
              </button>
            )}
          </div>
          <div className="card-body">
            {candidate.assigned_judges.length === 0 ? (
              <div className="empty-state">
                <p>Ende nuk janë caktuar gjyqtarë</p>
              </div>
            ) : (
              <div className="judges-list">
                {candidate.assigned_judges.map((judge, idx) => {
                  const score = candidate.scores.find(s => s.judge_id === judge.id);
                  return (
                    <div key={judge.id} className="judge-item">
                      <div className="judge-info">
                        <span className="judge-number">{idx + 1}</span>
                        <div>
                          <strong>{judge.name}</strong>
                          <span className="judge-email">{judge.email}</span>
                        </div>
                      </div>
                      {score ? (
                        <span className="judge-score">
                          {score.final_score}
                        </span>
                      ) : (
                        <span className="judge-pending">Pa vlerësuar</span>
                      )}
                    </div>
                  );
                })}
              </div>
            )}
          </div>
        </div>

        {candidate.final_average_score !== null && (
          <div className="card result-card">
            <div className="card-body">
              <h2>Rezultati Përfundimtar</h2>
              <div className="final-score">
                {candidate.final_average_score.toFixed(1)}
              </div>
              <p>
                Vlerësimi u përfundua më{' '}
                {new Date(candidate.scoring_completed_at!).toLocaleDateString('sq-AL')}
              </p>
            </div>
          </div>
        )}
      </div>

      <AnimatePresence>
        {showAssignModal && (
          <motion.div
            className="modal-overlay"
            initial={{ opacity: 0 }}
            animate={{ opacity: 1 }}
            exit={{ opacity: 0 }}
            onClick={() => setShowAssignModal(false)}
          >
            <motion.div
              className="modal"
              initial={{ scale: 0.9, opacity: 0 }}
              animate={{ scale: 1, opacity: 1 }}
              exit={{ scale: 0.9, opacity: 0 }}
              onClick={(e) => e.stopPropagation()}
            >
              <div className="modal-header">
                <h3>Cakto Gjyqtarët (zgjidhni 3)</h3>
                <button className="modal-close" onClick={() => setShowAssignModal(false)}>×</button>
              </div>
              <div className="modal-body">
                {error && <div className="alert alert-error">{error}</div>}
                
                <div className="judges-selection">
                  {judges.map((judge) => (
                    <label key={judge.id} className="judge-checkbox">
                      <input
                        type="checkbox"
                        checked={selectedJudges.includes(judge.id)}
                        onChange={() => handleJudgeToggle(judge.id)}
                        disabled={
                          !selectedJudges.includes(judge.id) && selectedJudges.length >= 3
                        }
                      />
                      <span className="judge-checkbox-info">
                        <strong>{judge.name}</strong>
                        <span>{judge.email}</span>
                      </span>
                    </label>
                  ))}
                </div>

                <p style={{ marginTop: 16, color: 'var(--text-light)' }}>
                  Të zgjedhur: {selectedJudges.length}/3
                </p>
              </div>
              <div className="modal-footer">
                <button
                  className="btn btn-secondary"
                  onClick={() => setShowAssignModal(false)}
                >
                  Anulo
                </button>
                <button
                  className="btn btn-primary"
                  onClick={handleAssignJudges}
                  disabled={selectedJudges.length !== 3}
                >
                  Cakto
                </button>
              </div>
            </motion.div>
          </motion.div>
        )}
        
        {showReopenModal && (
          <motion.div
            className="modal-overlay"
            initial={{ opacity: 0 }}
            animate={{ opacity: 1 }}
            exit={{ opacity: 0 }}
            onClick={() => !reopening && setShowReopenModal(false)}
          >
            <motion.div
              className="modal"
              initial={{ scale: 0.9, opacity: 0 }}
              animate={{ scale: 1, opacity: 1 }}
              exit={{ scale: 0.9, opacity: 0 }}
              onClick={(e) => e.stopPropagation()}
            >
              <div className="modal-header">
                <h3>Rihap Garën</h3>
                <button 
                  className="modal-close" 
                  onClick={() => !reopening && setShowReopenModal(false)}
                  disabled={reopening}
                >
                  ×
                </button>
              </div>
              <div className="modal-body">
                {error && <div className="alert alert-error">{error}</div>}
                
                <div className="alert alert-warning" style={{ marginBottom: 20 }}>
                  <strong>Kujdes!</strong>
                  <p style={{ marginTop: 8, marginBottom: 0 }}>
                    Rihapja e këtij garuesi do të anulojë rezultatet ekzistuese dhe do të kërkojë që të gjithë 3 gjyqtarët të dorëzojnë pikët e reja.
                  </p>
                </div>
                
                <div style={{ marginTop: 16 }}>
                  <label style={{ display: 'block', marginBottom: 8, fontWeight: 500 }}>
                    Arsyeja (opsionale):
                  </label>
                  <textarea
                    value={reopenReason}
                    onChange={(e) => setReopenReason(e.target.value)}
                    placeholder="Shkruani arsyen për rihapjen..."
                    rows={4}
                    style={{
                      width: '100%',
                      padding: '12px',
                      border: '1px solid var(--bg-dark)',
                      borderRadius: '6px',
                      fontFamily: 'inherit',
                      fontSize: '14px',
                      resize: 'vertical'
                    }}
                    maxLength={500}
                    disabled={reopening}
                  />
                  <p style={{ fontSize: 12, color: 'var(--text-light)', marginTop: 4 }}>
                    {reopenReason.length}/500 karaktere
                  </p>
                </div>
              </div>
              <div className="modal-footer">
                <button
                  className="btn btn-secondary"
                  onClick={() => {
                    setShowReopenModal(false);
                    setReopenReason('');
                    setError('');
                  }}
                  disabled={reopening}
                >
                  Anulo
                </button>
                <button
                  className="btn btn-warning"
                  onClick={handleReopen}
                  disabled={reopening}
                >
                  {reopening ? 'Duke rihapur...' : 'Rihap Garën'}
                </button>
              </div>
            </motion.div>
          </motion.div>
        )}
      </AnimatePresence>

      <style>{`
        .detail-grid {
          display: grid;
          grid-template-columns: repeat(auto-fit, minmax(350px, 1fr));
          gap: 24px;
        }
        
        .detail-row {
          display: flex;
          padding: 12px 0;
          border-bottom: 1px solid var(--bg-dark);
        }
        
        .detail-row:last-child {
          border-bottom: none;
        }
        
        .detail-label {
          width: 140px;
          color: var(--text-light);
        }
        
        .detail-value {
          flex: 1;
          font-weight: 500;
        }
        
        .judges-list {
          display: flex;
          flex-direction: column;
          gap: 12px;
        }
        
        .judge-item {
          display: flex;
          justify-content: space-between;
          align-items: center;
          padding: 12px;
          background: var(--bg);
          border-radius: 8px;
        }
        
        .judge-info {
          display: flex;
          align-items: center;
          gap: 12px;
        }
        
        .judge-number {
          width: 28px;
          height: 28px;
          background: var(--primary);
          color: white;
          border-radius: 50%;
          display: flex;
          align-items: center;
          justify-content: center;
          font-weight: 600;
          font-size: 14px;
        }
        
        .judge-email {
          display: block;
          font-size: 13px;
          color: var(--text-light);
        }
        
        .judge-score {
          font-size: 24px;
          font-weight: 700;
          color: var(--primary);
        }
        
        .judge-pending {
          color: var(--text-light);
          font-size: 14px;
        }
        
        .result-card {
          background: linear-gradient(135deg, var(--primary) 0%, var(--primary-dark) 100%);
          color: white;
          text-align: center;
        }
        
        .result-card h2 {
          margin-bottom: 16px;
        }
        
        .final-score {
          font-size: 64px;
          font-weight: 700;
          margin-bottom: 8px;
        }
        
        .judges-selection {
          display: flex;
          flex-direction: column;
          gap: 12px;
          max-height: 400px;
          overflow-y: auto;
        }
        
        .judge-checkbox {
          display: flex;
          align-items: center;
          gap: 12px;
          padding: 12px;
          background: var(--bg);
          border-radius: 8px;
          cursor: pointer;
          transition: background 0.2s;
        }
        
        .judge-checkbox:hover {
          background: var(--bg-dark);
        }
        
        .judge-checkbox input {
          width: 20px;
          height: 20px;
        }
        
        .judge-checkbox-info {
          display: flex;
          flex-direction: column;
        }
        
        .judge-checkbox-info span {
          font-size: 13px;
          color: var(--text-light);
        }
        
        .images-grid {
          display: grid;
          grid-template-columns: repeat(auto-fit, minmax(200px, 1fr));
          gap: 24px;
        }
        
        .image-container {
          display: flex;
          flex-direction: column;
          gap: 8px;
        }
        
        .image-container label {
          font-weight: 500;
          color: var(--text-light);
          font-size: 14px;
        }
        
        .candidate-image {
          width: 100%;
          max-width: 250px;
          height: auto;
          max-height: 300px;
          object-fit: cover;
          border-radius: 8px;
          border: 2px solid var(--bg-dark);
        }
        
        .no-image {
          width: 100%;
          max-width: 250px;
          height: 200px;
          display: flex;
          flex-direction: column;
          align-items: center;
          justify-content: center;
          gap: 12px;
          background: var(--bg);
          border-radius: 8px;
          color: var(--text-light);
        }
        
        .no-image span {
          font-size: 14px;
        }
        
        .alert {
          padding: 12px 16px;
          border-radius: 6px;
          margin-bottom: 16px;
        }
        
        .alert-warning {
          background: #fff3cd;
          border: 1px solid #ffc107;
          color: #856404;
        }
        
        .alert-error {
          background: #f8d7da;
          border: 1px solid #dc3545;
          color: #721c24;
        }
        
        .btn-warning {
          background: #ffc107;
          color: #000;
          border: none;
        }
        
        .btn-warning:hover:not(:disabled) {
          background: #e0a800;
        }
        
        .btn-warning:disabled {
          opacity: 0.6;
          cursor: not-allowed;
        }
      `}</style>
    </div>
  );
};

export default CandidateDetail;
