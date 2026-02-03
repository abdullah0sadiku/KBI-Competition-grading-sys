import { useState, useEffect } from 'react';
import { Link } from 'react-router-dom';
import { motion } from 'framer-motion';
import { judgeApi } from '../../api';
import type { CandidateJudgeView, CandidateStatus } from '../../types';

const statusLabels: Record<CandidateStatus, string> = {
  PENDING: 'Në Pritje',
  APPROVED: 'Gati për Vlerësim',
  IN_PROGRESS: 'Në Vlerësim',
  COMPLETED: 'I Përfunduar',
  REOPENED: 'Rihapur',
};

const JudgeDashboard = () => {
  const [candidates, setCandidates] = useState<CandidateJudgeView[]>([]);
  const [loading, setLoading] = useState(true);

  useEffect(() => {
    loadCandidates();
  }, []);

  const loadCandidates = async () => {
    try {
      const data = await judgeApi.getCandidates();
      setCandidates(data);
    } catch (err) {
      console.error('Failed to load candidates:', err);
    } finally {
      setLoading(false);
    }
  };

  const toScore = candidates.filter(c => !c.has_scored && (c.status === 'APPROVED' || c.status === 'IN_PROGRESS' || c.status === 'REOPENED'));
  const scored = candidates.filter(c => c.has_scored);

  if (loading) {
    return (
      <div className="loading-container">
        <div className="spinner"></div>
      </div>
    );
  }

  return (
    <div>
      <h1 style={{ marginBottom: 24 }}>Garuesit e Mi të Caktuar</h1>

      <div className="stats-row">
        <div className="stat-box">
          <span className="stat-number">{candidates.length}</span>
          <span className="stat-label">Totali</span>
        </div>
        <div className="stat-box pending">
          <span className="stat-number">{toScore.length}</span>
          <span className="stat-label">Për Vlerësim</span>
        </div>
        <div className="stat-box completed">
          <span className="stat-number">{scored.length}</span>
          <span className="stat-label">Të Vlerësuar</span>
        </div>
      </div>

      {toScore.length > 0 && (
        <section style={{ marginBottom: 32 }}>
          <h2 style={{ marginBottom: 16 }}>Garues që Presin Vlerësimin</h2>
          <div className="candidates-grid">
            {toScore.map((candidate, idx) => (
              <motion.div
                key={candidate.id}
                className="candidate-card"
                initial={{ opacity: 0, y: 20 }}
                animate={{ opacity: 1, y: 0 }}
                transition={{ delay: idx * 0.1 }}
              >
                <div className="candidate-header">
                  <h3>{candidate.full_name}</h3>
                  <span className={`badge badge-${candidate.status.toLowerCase().replace('_', '-')}`}>
                    {statusLabels[candidate.status]}
                  </span>
                </div>
                <div className="candidate-info">
                  <p>Mosha: {candidate.age} vjeç</p>
                  <p>Gjinia: {candidate.gender === 'MALE' ? 'Mashkull' : 'Femër'}</p>
                  <p>Kategoria: {candidate.category?.name}</p>
                </div>
                <Link
                  to={`/score/${candidate.id}`}
                  className="btn btn-primary"
                  style={{ width: '100%' }}
                >
                  Fillo Vlerësimin
                </Link>
              </motion.div>
            ))}
          </div>
        </section>
      )}

      {scored.length > 0 && (
        <section>
          <h2 style={{ marginBottom: 16 }}>Garuesit e Vlerësuar</h2>
          <div className="card">
            <div className="table-container">
              <table>
                <thead>
                  <tr>
                    <th>Emri</th>
                    <th>Kategoria</th>
                    <th>Statusi</th>
                    <th>Pikët e Mia</th>
                  </tr>
                </thead>
                <tbody>
                  {scored.map((c) => (
                    <tr key={c.id}>
                      <td><strong>{c.full_name}</strong></td>
                      <td>{c.category?.name}</td>
                      <td>
                        <span className={`badge badge-${c.status.toLowerCase().replace('_', '-')}`}>
                          {statusLabels[c.status]}
                        </span>
                      </td>
                      <td>
                        <strong style={{ color: 'var(--primary)', fontSize: 18 }}>
                          {c.my_score}
                        </strong>
                      </td>
                    </tr>
                  ))}
                </tbody>
              </table>
            </div>
          </div>
        </section>
      )}

      {candidates.length === 0 && (
        <div className="empty-state">
          <div className="empty-state-icon">
            <svg width="48" height="48" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2">
              <path d="M11 4H4a2 2 0 0 0-2 2v14a2 2 0 0 0 2 2h14a2 2 0 0 0 2-2v-7"/>
              <path d="M18.5 2.5a2.121 2.121 0 0 1 3 3L12 15l-4 1 1-4 9.5-9.5z"/>
            </svg>
          </div>
          <p>Ende nuk ju janë caktuar garues</p>
        </div>
      )}

      <style>{`
        .stats-row {
          display: flex;
          gap: 16px;
          margin-bottom: 32px;
        }
        
        .stat-box {
          flex: 1;
          background: var(--white);
          padding: 20px;
          border-radius: 12px;
          text-align: center;
          box-shadow: 0 2px 8px rgba(0,0,0,0.06);
        }
        
        .stat-number {
          display: block;
          font-size: 32px;
          font-weight: 700;
          color: var(--primary);
        }
        
        .stat-label {
          color: var(--text-light);
          font-size: 14px;
        }
        
        .stat-box.pending .stat-number { color: #856404; }
        .stat-box.completed .stat-number { color: #155724; }
        
        .candidates-grid {
          display: grid;
          grid-template-columns: repeat(auto-fill, minmax(280px, 1fr));
          gap: 20px;
        }
        
        .candidate-card {
          background: var(--white);
          border-radius: 12px;
          padding: 20px;
          box-shadow: 0 2px 8px rgba(0,0,0,0.06);
        }
        
        .candidate-header {
          display: flex;
          justify-content: space-between;
          align-items: flex-start;
          margin-bottom: 16px;
        }
        
        .candidate-header h3 {
          margin: 0;
          font-size: 18px;
        }
        
        .candidate-info {
          margin-bottom: 16px;
        }
        
        .candidate-info p {
          margin: 6px 0;
          color: var(--text-light);
          font-size: 14px;
        }
        
        .empty-state-icon {
          color: var(--text-light);
          margin-bottom: 16px;
        }
      `}</style>
    </div>
  );
};

export default JudgeDashboard;
