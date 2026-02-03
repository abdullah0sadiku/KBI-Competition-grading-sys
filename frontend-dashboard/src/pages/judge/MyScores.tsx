import { useState, useEffect } from 'react';
import { judgeApi } from '../../api';
import type { Score } from '../../types';

const MyScores = () => {
  const [scores, setScores] = useState<Score[]>([]);
  const [loading, setLoading] = useState(true);

  useEffect(() => {
    loadScores();
  }, []);

  const loadScores = async () => {
    try {
      const data = await judgeApi.getMyScores();
      setScores(data);
    } catch (err) {
      console.error('Failed to load scores:', err);
    } finally {
      setLoading(false);
    }
  };

  if (loading) {
    return (
      <div className="loading-container">
        <div className="spinner"></div>
      </div>
    );
  }

  return (
    <div>
      <h1 style={{ marginBottom: 24 }}>Pikët e Mia</h1>

      <div className="card">
        <div className="table-container">
          <table>
            <thead>
              <tr>
                <th>#</th>
                <th>ID e Garuesit</th>
                <th>Texhvid</th>
                <th>Gabim</th>
                <th>Ngurrim</th>
                <th>Pikët Finale</th>
                <th>Data</th>
              </tr>
            </thead>
            <tbody>
              {scores.length === 0 ? (
                <tr>
                  <td colSpan={7} className="empty-state">
                    Ende nuk keni vlerësuar asnjë garues
                  </td>
                </tr>
              ) : (
                scores.map((score, idx) => (
                  <tr key={score.id}>
                    <td>{idx + 1}</td>
                    <td>#{score.candidate_id}</td>
                    <td>
                      <span className="deduction-badge tajweed">
                        -{score.tajweed_deductions}
                      </span>
                    </td>
                    <td>
                      <span className="deduction-badge error">
                        -{score.error_deductions}
                      </span>
                    </td>
                    <td>
                      <span className="deduction-badge hesitation">
                        -{score.hesitation_deductions}
                      </span>
                    </td>
                    <td>
                      <strong style={{ fontSize: 18, color: 'var(--primary)' }}>
                        {score.final_score}
                      </strong>
                    </td>
                    <td>
                      {new Date(score.created_at).toLocaleDateString('sq-AL')}
                    </td>
                  </tr>
                ))
              )}
            </tbody>
          </table>
        </div>
      </div>

      {scores.length > 0 && (
        <div className="stats-summary">
          <div className="stat-item">
            <span className="stat-label">Numri i Vlerësimeve:</span>
            <span className="stat-value">{scores.length}</span>
          </div>
          <div className="stat-item">
            <span className="stat-label">Mesatarja e Pikëve:</span>
            <span className="stat-value">
              {(scores.reduce((sum, s) => sum + s.final_score, 0) / scores.length).toFixed(1)}
            </span>
          </div>
        </div>
      )}

      <style>{`
        .deduction-badge {
          display: inline-block;
          padding: 4px 8px;
          border-radius: 4px;
          font-size: 13px;
          font-weight: 500;
        }
        
        .deduction-badge.tajweed {
          background: #f8d7da;
          color: #721c24;
        }
        
        .deduction-badge.error {
          background: #f5c6cb;
          color: #721c24;
        }
        
        .deduction-badge.hesitation {
          background: #fff3cd;
          color: #856404;
        }
        
        .stats-summary {
          display: flex;
          gap: 32px;
          margin-top: 24px;
          padding: 20px;
          background: var(--white);
          border-radius: 8px;
        }
        
        .stat-item {
          display: flex;
          gap: 8px;
        }
        
        .stat-label {
          color: var(--text-light);
        }
        
        .stat-value {
          font-weight: 600;
        }
      `}</style>
    </div>
  );
};

export default MyScores;
