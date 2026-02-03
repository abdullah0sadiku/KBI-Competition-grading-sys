import { useState, useEffect } from 'react';
import { Link } from 'react-router-dom';
import { adminApi } from '../../api';
import type { Category, ResultEntry } from '../../types';

const Results = () => {
  const [results, setResults] = useState<ResultEntry[]>([]);
  const [categories, setCategories] = useState<Category[]>([]);
  const [loading, setLoading] = useState(true);
  const [exporting, setExporting] = useState(false);
  const [categoryFilter, setCategoryFilter] = useState<string>('');

  useEffect(() => {
    loadData();
  }, [categoryFilter]);

  const loadData = async () => {
    try {
      const [res, cats] = await Promise.all([
        adminApi.getResults(categoryFilter ? parseInt(categoryFilter) : undefined, 'score_desc'),
        adminApi.getCategories(),
      ]);
      setResults(res);
      setCategories(cats);
    } catch (err) {
      console.error('Failed to load data:', err);
    } finally {
      setLoading(false);
    }
  };

  const handleExportCSV = async () => {
    setExporting(true);
    try {
      await adminApi.exportResultsCSV(categoryFilter ? parseInt(categoryFilter) : undefined);
    } catch (err) {
      console.error('Export failed:', err);
      alert('Eksportimi dështoi');
    } finally {
      setExporting(false);
    }
  };

  const handleExportPDF = async () => {
    setExporting(true);
    try {
      await adminApi.exportResultsPDF(categoryFilter ? parseInt(categoryFilter) : undefined);
    } catch (err) {
      console.error('PDF export failed:', err);
      alert('Eksportimi i PDF dështoi');
    } finally {
      setExporting(false);
    }
  };

  const getMedalIcon = (rank: number) => {
    switch (rank) {
      case 1: return <span className="medal gold">1</span>;
      case 2: return <span className="medal silver">2</span>;
      case 3: return <span className="medal bronze">3</span>;
      default: return <span className="rank-number">{rank}</span>;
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
      <div className="page-header">
        <h1>Rezultatet</h1>
        {results.length > 0 && (
          <div className="export-buttons">
            <button 
              className="btn btn-secondary export-btn"
              onClick={handleExportCSV}
              disabled={exporting}
            >
              <svg width="16" height="16" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2">
                <path d="M21 15v4a2 2 0 0 1-2 2H5a2 2 0 0 1-2-2v-4"/>
                <polyline points="7 10 12 15 17 10"/>
                <line x1="12" y1="15" x2="12" y2="3"/>
              </svg>
              {exporting ? 'Duke eksportuar...' : 'Eksporto CSV'}
            </button>
            <button 
              className="btn btn-primary export-btn"
              onClick={handleExportPDF}
              disabled={exporting}
            >
              <svg width="16" height="16" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2">
                <path d="M14 2H6a2 2 0 0 0-2 2v16a2 2 0 0 0 2 2h12a2 2 0 0 0 2-2V8z"/>
                <polyline points="14 2 14 8 20 8"/>
                <line x1="16" y1="13" x2="8" y2="13"/>
                <line x1="16" y1="17" x2="8" y2="17"/>
                <polyline points="10 9 9 9 8 9"/>
              </svg>
              {exporting ? 'Duke eksportuar...' : 'Eksporto PDF'}
            </button>
          </div>
        )}
      </div>

      <div className="filters-bar">
        <div className="filter-group">
          <label>Kategoria:</label>
          <select
            value={categoryFilter}
            onChange={(e) => setCategoryFilter(e.target.value)}
          >
            <option value="">Të Gjitha Kategoritë</option>
            {categories.map((cat) => (
              <option key={cat.id} value={cat.id}>
                {cat.name}
              </option>
            ))}
          </select>
        </div>

        <div className="filter-stats">
          {results.length} rezultate
        </div>
      </div>

      {results.length === 0 ? (
        <div className="card">
          <div className="card-body">
            <div className="empty-state">
              <div className="empty-state-icon">
                <svg width="48" height="48" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2">
                  <path d="M6 9H4.5a2.5 2.5 0 0 1 0-5H6"/><path d="M18 9h1.5a2.5 2.5 0 0 0 0-5H18"/>
                  <path d="M4 22h16"/><path d="M10 14.66V17c0 .55-.47.98-.97 1.21C7.85 18.75 7 20.24 7 22"/>
                  <path d="M14 14.66V17c0 .55.47.98.97 1.21C16.15 18.75 17 20.24 17 22"/>
                  <path d="M18 2H6v7a6 6 0 0 0 12 0V2Z"/>
                </svg>
              </div>
              <p>Ende nuk ka rezultate</p>
              <p style={{ fontSize: 14, marginTop: 8 }}>
                Rezultatet do të shfaqen këtu pasi të përfundojë vlerësimi i garuesve
              </p>
            </div>
          </div>
        </div>
      ) : (
        <div className="results-grid">
          {/* Top 3 Podium */}
          {results.length >= 3 && (
            <div className="podium">
              {[1, 0, 2].map((idx) => {
                const entry = results[idx];
                if (!entry) return null;
                const position = idx === 0 ? 2 : idx === 1 ? 1 : 3;
                return (
                  <div key={entry.candidate.id} className={`podium-item position-${position}`}>
                    <div className={`podium-medal medal-${position}`}>{position}</div>
                    <Link to={`/candidates/${entry.candidate.id}`} className="podium-name">
                      {entry.candidate.full_name}
                    </Link>
                    <div className="podium-category">{entry.candidate.category?.name}</div>
                    <div className="podium-score">{entry.candidate.final_average_score?.toFixed(1)}</div>
                    <div className={`podium-stand stand-${position}`}></div>
                  </div>
                );
              })}
            </div>
          )}

          {/* Results Table */}
          <div className="card">
            <div className="table-container">
              <table>
                <thead>
                  <tr>
                    <th>Renditja</th>
                    <th>Emri</th>
                    <th>Kategoria</th>
                    <th>Pikët</th>
                    <th>Mesatarja</th>
                  </tr>
                </thead>
                <tbody>
                  {results.map((entry) => (
                    <tr key={entry.candidate.id}>
                      <td>
                        {getMedalIcon(entry.rank)}
                      </td>
                      <td>
                        <Link to={`/candidates/${entry.candidate.id}`}>
                          <strong>{entry.candidate.full_name}</strong>
                        </Link>
                      </td>
                      <td>{entry.candidate.category?.name || '-'}</td>
                      <td>
                        <div className="scores-list">
                          {entry.candidate.scores.map((s, i) => (
                            <span key={i} className="score-chip" title={s.judge_name}>
                              {s.final_score}
                            </span>
                          ))}
                        </div>
                      </td>
                      <td>
                        <strong className="final-score">
                          {entry.candidate.final_average_score?.toFixed(1)}
                        </strong>
                      </td>
                    </tr>
                  ))}
                </tbody>
              </table>
            </div>
          </div>
        </div>
      )}

      <style>{`
        .page-header {
          display: flex;
          justify-content: space-between;
          align-items: center;
          margin-bottom: 24px;
        }
        
        .export-buttons {
          display: flex;
          gap: 12px;
        }
        
        .export-btn {
          display: flex;
          align-items: center;
          gap: 8px;
        }
        
        .export-btn svg {
          flex-shrink: 0;
        }
        
        .filters-bar {
          display: flex;
          gap: 20px;
          align-items: center;
          margin-bottom: 24px;
          padding: 16px;
          background: var(--white);
          border-radius: 8px;
        }
        
        .filter-group {
          display: flex;
          align-items: center;
          gap: 8px;
        }
        
        .filter-group select {
          padding: 8px 12px;
          border: 1px solid var(--bg-dark);
          border-radius: 6px;
        }
        
        .filter-stats {
          margin-left: auto;
          color: var(--text-light);
        }
        
        .empty-state-icon {
          color: var(--text-light);
          margin-bottom: 16px;
        }
        
        .medal {
          display: inline-flex;
          align-items: center;
          justify-content: center;
          width: 28px;
          height: 28px;
          border-radius: 50%;
          font-weight: 700;
          font-size: 14px;
        }
        
        .medal.gold { background: #ffd700; color: #5c4a00; }
        .medal.silver { background: #c0c0c0; color: #4a4a4a; }
        .medal.bronze { background: #cd7f32; color: #3d2a00; }
        
        .rank-number {
          font-weight: 500;
          color: var(--text-light);
        }
        
        .podium {
          display: flex;
          justify-content: center;
          align-items: flex-end;
          gap: 16px;
          margin-bottom: 32px;
          padding: 24px;
        }
        
        .podium-item {
          display: flex;
          flex-direction: column;
          align-items: center;
          text-align: center;
        }
        
        .podium-medal {
          width: 48px;
          height: 48px;
          border-radius: 50%;
          display: flex;
          align-items: center;
          justify-content: center;
          font-size: 24px;
          font-weight: 700;
          margin-bottom: 12px;
        }
        
        .medal-1 { background: #ffd700; color: #5c4a00; }
        .medal-2 { background: #c0c0c0; color: #4a4a4a; }
        .medal-3 { background: #cd7f32; color: #3d2a00; }
        
        .podium-name {
          font-weight: 600;
          margin-bottom: 4px;
        }
        
        .podium-category {
          font-size: 13px;
          color: var(--text-light);
          margin-bottom: 8px;
        }
        
        .podium-score {
          font-size: 28px;
          font-weight: 700;
          color: var(--primary);
          margin-bottom: 16px;
        }
        
        .podium-stand {
          width: 120px;
          background: linear-gradient(135deg, var(--primary) 0%, var(--primary-dark) 100%);
          border-radius: 8px 8px 0 0;
        }
        
        .stand-1 { height: 120px; }
        .stand-2 { height: 90px; }
        .stand-3 { height: 60px; }
        
        .position-1 { order: 2; }
        .position-2 { order: 1; }
        .position-3 { order: 3; }
        
        .scores-list {
          display: flex;
          gap: 6px;
        }
        
        .score-chip {
          padding: 4px 8px;
          background: var(--bg);
          border-radius: 4px;
          font-size: 13px;
        }
        
        .final-score {
          font-size: 20px;
          color: var(--primary);
        }
        
        @media (max-width: 768px) {
          .podium {
            flex-direction: column;
            align-items: center;
          }
          
          .podium-item {
            order: unset !important;
          }
        }
      `}</style>
    </div>
  );
};

export default Results;
