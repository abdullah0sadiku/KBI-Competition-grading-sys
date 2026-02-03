import { useState, useEffect } from 'react';
import { adminApi } from '../../api';
import type { AuditLog } from '../../types';

const AuditLogs = () => {
  const [logs, setLogs] = useState<AuditLog[]>([]);
  const [loading, setLoading] = useState(true);
  const [exporting, setExporting] = useState(false);

  useEffect(() => {
    loadLogs();
  }, []);

  const loadLogs = async () => {
    try {
      const data = await adminApi.getAuditLogs(0, 200);
      setLogs(data);
    } catch (err) {
      console.error('Failed to load logs:', err);
    } finally {
      setLoading(false);
    }
  };

  const getActionLabel = (action: string) => {
    const labels: Record<string, string> = {
      CREATE: 'Krijim',
      UPDATE: 'Ndryshim',
      DELETE: 'Fshirje',
      APPROVE: 'Aprovim',
      ASSIGN_JUDGES: 'Caktim Gjyqtarësh',
      SCORE_SUBMITTED: 'Dorëzim Pike',
      SCORING_COMPLETED: 'Vlerësim i Përfunduar',
    };
    return labels[action] || action;
  };

  const getEntityLabel = (entity: string) => {
    const labels: Record<string, string> = {
      User: 'Përdorues',
      Category: 'Kategori',
      Candidate: 'Garues',
      Score: 'Pikë',
    };
    return labels[entity] || entity;
  };

  const handleExportCSV = async () => {
    setExporting(true);
    try {
      await adminApi.exportAuditLogsCSV(0, 1000);
    } catch (err) {
      console.error('CSV export failed:', err);
      alert('Eksportimi i CSV dështoi');
    } finally {
      setExporting(false);
    }
  };

  const handleExportPDF = async () => {
    setExporting(true);
    try {
      await adminApi.exportAuditLogsPDF(0, 1000);
    } catch (err) {
      console.error('PDF export failed:', err);
      alert('Eksportimi i PDF dështoi');
    } finally {
      setExporting(false);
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
        <h1>Regjistri i Veprimeve</h1>
        {logs.length > 0 && (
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

      <div className="card">
        <div className="table-container">
          <table>
            <thead>
              <tr>
                <th>Koha</th>
                <th>Përdoruesi</th>
                <th>Veprimi</th>
                <th>Entiteti</th>
                <th>Detajet</th>
              </tr>
            </thead>
            <tbody>
              {logs.length === 0 ? (
                <tr>
                  <td colSpan={5} className="empty-state">
                    Nuk ka regjistrime
                  </td>
                </tr>
              ) : (
                logs.map((log) => (
                  <tr key={log.id}>
                    <td>
                      <span className="log-time">
                        {new Date(log.timestamp).toLocaleDateString('sq-AL')}
                        <br />
                        <small>{new Date(log.timestamp).toLocaleTimeString('sq-AL')}</small>
                      </span>
                    </td>
                    <td>
                      {log.user_name || <span style={{ color: 'var(--text-light)' }}>Sistemi</span>}
                    </td>
                    <td>
                      <span className={`action-badge action-${log.action.toLowerCase()}`}>
                        {getActionLabel(log.action)}
                      </span>
                    </td>
                    <td>
                      {getEntityLabel(log.entity)}
                      {log.entity_id && <span style={{ color: 'var(--text-light)' }}> #{log.entity_id}</span>}
                    </td>
                    <td>
                      <span className="log-details" title={log.details || ''}>
                        {log.details ? (log.details.length > 50 ? log.details.slice(0, 50) + '...' : log.details) : '-'}
                      </span>
                    </td>
                  </tr>
                ))
              )}
            </tbody>
          </table>
        </div>
      </div>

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
        
        .log-time {
          font-size: 13px;
        }
        
        .log-time small {
          color: var(--text-light);
        }
        
        .action-badge {
          padding: 4px 10px;
          border-radius: 4px;
          font-size: 12px;
          font-weight: 500;
        }
        
        .action-create { background: #d4edda; color: #155724; }
        .action-update { background: #cce5ff; color: #004085; }
        .action-delete { background: #f8d7da; color: #721c24; }
        .action-approve { background: #d4edda; color: #155724; }
        .action-assign_judges { background: #d1ecf1; color: #0c5460; }
        .action-score_submitted { background: #fff3cd; color: #856404; }
        .action-scoring_completed { background: #d4edda; color: #155724; }
        
        .log-details {
          font-size: 13px;
          color: var(--text-light);
        }
      `}</style>
    </div>
  );
};

export default AuditLogs;
