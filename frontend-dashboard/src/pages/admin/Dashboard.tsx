import { useState, useEffect } from 'react';
import { Link } from 'react-router-dom';
import { motion } from 'framer-motion';
import { adminApi } from '../../api';
import type { Category, Candidate } from '../../types';

const Dashboard = () => {
  const [categories, setCategories] = useState<Category[]>([]);
  const [candidates, setCandidates] = useState<Candidate[]>([]);
  const [loading, setLoading] = useState(true);

  useEffect(() => {
    loadData();
  }, []);

  const loadData = async () => {
    try {
      const [cats, cands] = await Promise.all([
        adminApi.getCategories(),
        adminApi.getCandidates(),
      ]);
      setCategories(cats);
      setCandidates(cands);
    } catch (err) {
      console.error('Failed to load data:', err);
    } finally {
      setLoading(false);
    }
  };

  const stats = {
    totalCandidates: candidates.length,
    pending: candidates.filter(c => c.status === 'PENDING').length,
    approved: candidates.filter(c => c.status === 'APPROVED').length,
    inProgress: candidates.filter(c => c.status === 'IN_PROGRESS').length,
    completed: candidates.filter(c => c.status === 'COMPLETED').length,
    categories: categories.length,
  };

  if (loading) {
    return (
      <div className="loading-container">
        <div className="spinner"></div>
        <span>Duke u ngarkuar...</span>
      </div>
    );
  }

  return (
    <div>
      <h1 style={{ marginBottom: 24 }}>Paneli Kryesor</h1>

      <div className="stats-grid">
        <motion.div
          className="stat-card"
          initial={{ opacity: 0, y: 20 }}
          animate={{ opacity: 1, y: 0 }}
          transition={{ delay: 0.1 }}
        >
          <div className="stat-icon">
            <svg width="24" height="24" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2"><path d="M17 21v-2a4 4 0 0 0-4-4H5a4 4 0 0 0-4 4v2"/><circle cx="9" cy="7" r="4"/><path d="M23 21v-2a4 4 0 0 0-3-3.87"/><path d="M16 3.13a4 4 0 0 1 0 7.75"/></svg>
          </div>
          <div className="stat-value">{stats.totalCandidates}</div>
          <div className="stat-label">Totali i Garuesve</div>
        </motion.div>

        <motion.div
          className="stat-card pending"
          initial={{ opacity: 0, y: 20 }}
          animate={{ opacity: 1, y: 0 }}
          transition={{ delay: 0.2 }}
        >
          <div className="stat-icon">
            <svg width="24" height="24" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2"><circle cx="12" cy="12" r="10"/><polyline points="12 6 12 12 16 14"/></svg>
          </div>
          <div className="stat-value">{stats.pending}</div>
          <div className="stat-label">Në Pritje</div>
        </motion.div>

        <motion.div
          className="stat-card approved"
          initial={{ opacity: 0, y: 20 }}
          animate={{ opacity: 1, y: 0 }}
          transition={{ delay: 0.3 }}
        >
          <div className="stat-icon">
            <svg width="24" height="24" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2"><path d="M22 11.08V12a10 10 0 1 1-5.93-9.14"/><polyline points="22 4 12 14.01 9 11.01"/></svg>
          </div>
          <div className="stat-value">{stats.approved}</div>
          <div className="stat-label">Të Aprovuar</div>
        </motion.div>

        <motion.div
          className="stat-card in-progress"
          initial={{ opacity: 0, y: 20 }}
          animate={{ opacity: 1, y: 0 }}
          transition={{ delay: 0.4 }}
        >
          <div className="stat-icon">
            <svg width="24" height="24" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2"><path d="M11 4H4a2 2 0 0 0-2 2v14a2 2 0 0 0 2 2h14a2 2 0 0 0 2-2v-7"/><path d="M18.5 2.5a2.121 2.121 0 0 1 3 3L12 15l-4 1 1-4 9.5-9.5z"/></svg>
          </div>
          <div className="stat-value">{stats.inProgress}</div>
          <div className="stat-label">Në Vlerësim</div>
        </motion.div>

        <motion.div
          className="stat-card completed"
          initial={{ opacity: 0, y: 20 }}
          animate={{ opacity: 1, y: 0 }}
          transition={{ delay: 0.5 }}
        >
          <div className="stat-icon">
            <svg width="24" height="24" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2"><path d="M6 9H4.5a2.5 2.5 0 0 1 0-5H6"/><path d="M18 9h1.5a2.5 2.5 0 0 0 0-5H18"/><path d="M4 22h16"/><path d="M10 14.66V17c0 .55-.47.98-.97 1.21C7.85 18.75 7 20.24 7 22"/><path d="M14 14.66V17c0 .55.47.98.97 1.21C16.15 18.75 17 20.24 17 22"/><path d="M18 2H6v7a6 6 0 0 0 12 0V2Z"/></svg>
          </div>
          <div className="stat-value">{stats.completed}</div>
          <div className="stat-label">Të Përfunduar</div>
        </motion.div>

        <motion.div
          className="stat-card categories"
          initial={{ opacity: 0, y: 20 }}
          animate={{ opacity: 1, y: 0 }}
          transition={{ delay: 0.6 }}
        >
          <div className="stat-icon">
            <svg width="24" height="24" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2"><path d="M22 19a2 2 0 0 1-2 2H4a2 2 0 0 1-2-2V5a2 2 0 0 1 2-2h5l2 3h9a2 2 0 0 1 2 2z"/></svg>
          </div>
          <div className="stat-value">{stats.categories}</div>
          <div className="stat-label">Kategoritë</div>
        </motion.div>
      </div>

      <div className="dashboard-grid">
        <div className="card">
          <div className="card-header">
            <h2>Regjistrimet e Reja</h2>
            <Link to="/candidates" className="btn btn-sm btn-secondary">
              Shiko të Gjitha
            </Link>
          </div>
          <div className="card-body">
            {candidates.filter(c => c.status === 'PENDING').slice(0, 5).length === 0 ? (
              <div className="empty-state">
                <p>Nuk ka regjistrime të reja</p>
              </div>
            ) : (
              <table>
                <thead>
                  <tr>
                    <th>Emri</th>
                    <th>Kategoria</th>
                    <th>Data</th>
                  </tr>
                </thead>
                <tbody>
                  {candidates
                    .filter(c => c.status === 'PENDING')
                    .slice(0, 5)
                    .map(c => (
                      <tr key={c.id}>
                        <td>
                          <Link to={`/candidates/${c.id}`}>{c.full_name}</Link>
                        </td>
                        <td>{c.category?.name || '-'}</td>
                        <td>{new Date(c.created_at).toLocaleDateString('sq-AL')}</td>
                      </tr>
                    ))}
                </tbody>
              </table>
            )}
          </div>
        </div>

        <div className="card">
          <div className="card-header">
            <h2>Rezultatet e Fundit</h2>
            <Link to="/results" className="btn btn-sm btn-secondary">
              Shiko të Gjitha
            </Link>
          </div>
          <div className="card-body">
            {candidates.filter(c => c.status === 'COMPLETED').slice(0, 5).length === 0 ? (
              <div className="empty-state">
                <p>Ende nuk ka rezultate</p>
              </div>
            ) : (
              <table>
                <thead>
                  <tr>
                    <th>Emri</th>
                    <th>Kategoria</th>
                    <th>Pikët</th>
                  </tr>
                </thead>
                <tbody>
                  {candidates
                    .filter(c => c.status === 'COMPLETED')
                    .sort((a, b) => (b.final_average_score || 0) - (a.final_average_score || 0))
                    .slice(0, 5)
                    .map(c => (
                      <tr key={c.id}>
                        <td>
                          <Link to={`/candidates/${c.id}`}>{c.full_name}</Link>
                        </td>
                        <td>{c.category?.name || '-'}</td>
                        <td>
                          <strong>{c.final_average_score?.toFixed(1)}</strong>
                        </td>
                      </tr>
                    ))}
                </tbody>
              </table>
            )}
          </div>
        </div>
      </div>

      <style>{`
        .stats-grid {
          display: grid;
          grid-template-columns: repeat(auto-fit, minmax(180px, 1fr));
          gap: 20px;
          margin-bottom: 32px;
        }
        
        .stat-card {
          background: var(--white);
          border-radius: 12px;
          padding: 24px;
          text-align: center;
          box-shadow: 0 2px 8px rgba(0, 0, 0, 0.06);
        }
        
        .stat-icon {
          width: 48px;
          height: 48px;
          margin: 0 auto 12px;
          display: flex;
          align-items: center;
          justify-content: center;
          background: var(--bg);
          border-radius: 12px;
          color: var(--primary);
        }
        
        .stat-value {
          font-size: 36px;
          font-weight: 700;
          color: var(--primary);
        }
        
        .stat-label {
          color: var(--text-light);
          font-size: 14px;
          margin-top: 4px;
        }
        
        .stat-card.pending .stat-value { color: #856404; }
        .stat-card.pending .stat-icon { color: #856404; background: #fff3cd; }
        .stat-card.approved .stat-value { color: #004085; }
        .stat-card.approved .stat-icon { color: #004085; background: #cce5ff; }
        .stat-card.in-progress .stat-value { color: #0c5460; }
        .stat-card.in-progress .stat-icon { color: #0c5460; background: #d1ecf1; }
        .stat-card.completed .stat-value { color: #155724; }
        .stat-card.completed .stat-icon { color: #155724; background: #d4edda; }
        
        .dashboard-grid {
          display: grid;
          grid-template-columns: repeat(auto-fit, minmax(400px, 1fr));
          gap: 24px;
        }
        
        @media (max-width: 900px) {
          .dashboard-grid {
            grid-template-columns: 1fr;
          }
        }
      `}</style>
    </div>
  );
};

export default Dashboard;
