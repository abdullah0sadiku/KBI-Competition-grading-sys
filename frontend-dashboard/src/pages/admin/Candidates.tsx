import { useState, useEffect } from 'react';
import { Link } from 'react-router-dom';
import { motion, AnimatePresence } from 'framer-motion';
import { adminApi } from '../../api';
import type { Candidate, Category, CandidateStatus } from '../../types';

const statusLabels: Record<CandidateStatus, string> = {
  PENDING: 'Në Pritje',
  APPROVED: 'I Aprovuar',
  IN_PROGRESS: 'Në Vlerësim',
  COMPLETED: 'I Përfunduar',
  REOPENED: 'Rihapur',
};

const Candidates = () => {
  const [candidates, setCandidates] = useState<Candidate[]>([]);
  const [categories, setCategories] = useState<Category[]>([]);
  const [loading, setLoading] = useState(true);
  const [statusFilter, setStatusFilter] = useState<string>('');
  const [categoryFilter, setCategoryFilter] = useState<string>('');
  const [showAddModal, setShowAddModal] = useState(false);
  const [submitError, setSubmitError] = useState<string | null>(null);
  const [submitting, setSubmitting] = useState(false);

  const openAddModal = () => {
    setSubmitError(null);
    setShowAddModal(true);
  };

  const closeAddModal = () => {
    setShowAddModal(false);
    setSubmitError(null);
  };

  useEffect(() => {
    loadData();
  }, [statusFilter, categoryFilter]);

  const loadData = async () => {
    try {
      const [cands, cats] = await Promise.all([
        adminApi.getCandidates(
          statusFilter || undefined,
          categoryFilter ? parseInt(categoryFilter) : undefined
        ),
        adminApi.getCategories(),
      ]);
      setCandidates(cands);
      setCategories(cats);
    } catch (err) {
      console.error('Failed to load data:', err);
    } finally {
      setLoading(false);
    }
  };

  const handleApprove = async (id: number) => {
    try {
      await adminApi.approveCandidate(id);
      await loadData();
    } catch (err: any) {
      alert(err.response?.data?.detail || 'Aprovimi dështoi');
    }
  };

  const handleDelete = async (id: number) => {
    if (!confirm('A jeni i sigurt që dëshironi ta fshini këtë garues?')) return;
    
    try {
      await adminApi.deleteCandidate(id);
      await loadData();
    } catch (err: any) {
      alert(err.response?.data?.detail || 'Fshirja dështoi');
    }
  };

  const handleAddCandidateSubmit = async (e: React.FormEvent<HTMLFormElement>) => {
    e.preventDefault();
    setSubmitError(null);
    const form = e.currentTarget;
    const formData = new FormData(form);
    const fullName = (formData.get('full_name') as string)?.trim();
    const email = (formData.get('email') as string)?.trim();
    const age = formData.get('age');
    const categoryId = formData.get('category_id');
    const photo = formData.get('photo') as File;
    const validId = formData.get('valid_id') as File;

    if (!fullName || fullName.length < 2) {
      setSubmitError('Emri i plotë duhet të jetë të paktën 2 karaktere.');
      return;
    }
    if (!email || !email.includes('@')) {
      setSubmitError('Email i pavlefshëm.');
      return;
    }
    if (!age || !categoryId) {
      setSubmitError('Zgjidhni moshën dhe kategorinë.');
      return;
    }
    if (!photo?.size) {
      setSubmitError('Ngarkoni një foto profili.');
      return;
    }
    if (!validId?.size) {
      setSubmitError('Ngarkoni imazhin e dokumentit të identitetit.');
      return;
    }

    const payload = new FormData();
    payload.append('full_name', fullName);
    payload.append('email', email);
    payload.append('age', String(age));
    payload.append('category_id', String(categoryId));
    payload.append('gender', (formData.get('gender') as string) || 'MALE');
    payload.append('photo', photo);
    payload.append('valid_id', validId);

    setSubmitting(true);
    try {
      await adminApi.createCandidate(payload);
      closeAddModal();
      form.reset();
      await loadData();
    } catch (err: any) {
      const detail = err.response?.data?.detail;
      setSubmitError(Array.isArray(detail) ? detail.map((x: any) => x?.msg || x).join(', ') : detail || 'Shtimi dështoi.');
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

  return (
    <div>
      <div className="page-header">
        <h1>Garuesit</h1>
        <button type="button" className="btn btn-primary" onClick={openAddModal}>
          Shto Garues
        </button>
      </div>

      <AnimatePresence>
        {showAddModal && (
          <motion.div
            className="modal-overlay"
            initial={{ opacity: 0 }}
            animate={{ opacity: 1 }}
            exit={{ opacity: 0 }}
            onClick={closeAddModal}
          >
            <motion.div
              className="modal modal-add-candidate"
              initial={{ scale: 0.9, opacity: 0 }}
              animate={{ scale: 1, opacity: 1 }}
              exit={{ scale: 0.9, opacity: 0 }}
              onClick={(e) => e.stopPropagation()}
            >
              <div className="modal-header">
                <h3>Shto Garues</h3>
                <button type="button" className="modal-close" onClick={closeAddModal}>×</button>
              </div>
              <form onSubmit={handleAddCandidateSubmit}>
                <div className="modal-body">
                  {submitError && <div className="alert alert-error">{submitError}</div>}
                  <div className="form-group">
                    <label>Emri i plotë *</label>
                    <input name="full_name" type="text" required minLength={2} maxLength={200} placeholder="Emri i plotë" />
                  </div>
                  <div className="form-group">
                    <label>Email *</label>
                    <input name="email" type="email" required placeholder="email@example.com" />
                  </div>
                  <div className="form-group">
                    <label>Mosha *</label>
                    <input name="age" type="number" required min={1} max={150} placeholder="Mosha" />
                  </div>
                  <div className="form-group">
                    <label>Gjinia *</label>
                    <select name="gender" required>
                      <option value="MALE">Mashkull</option>
                      <option value="FEMALE">Femër</option>
                    </select>
                  </div>
                  <div className="form-group">
                    <label>Kategoria *</label>
                    <select name="category_id" required>
                      <option value="">Zgjidhni kategorinë</option>
                      {categories.map((cat) => (
                        <option key={cat.id} value={cat.id}>
                          {cat.name} ({cat.min_age}-{cat.max_age} vjet)
                        </option>
                      ))}
                    </select>
                  </div>
                  <div className="form-group">
                    <label>Foto profili *</label>
                    <input name="photo" type="file" accept="image/jpeg,image/png,image/webp" required />
                  </div>
                  <div className="form-group">
                    <label>Dokumenti i identitetit *</label>
                    <input name="valid_id" type="file" accept="image/jpeg,image/png,image/webp,application/pdf" required />
                  </div>
                </div>
                <div className="modal-footer">
                  <button type="button" className="btn btn-secondary" onClick={closeAddModal} disabled={submitting}>
                    Anulo
                  </button>
                  <button type="submit" className="btn btn-primary" disabled={submitting}>
                    {submitting ? 'Duke shtuar...' : 'Shto'}
                  </button>
                </div>
              </form>
            </motion.div>
          </motion.div>
        )}
      </AnimatePresence>

      <div className="filters-bar">
        <div className="filter-group">
          <label>Statusi:</label>
          <select
            value={statusFilter}
            onChange={(e) => setStatusFilter(e.target.value)}
          >
            <option value="">Të Gjithë</option>
            <option value="PENDING">Në Pritje</option>
            <option value="APPROVED">Të Aprovuar</option>
            <option value="IN_PROGRESS">Në Vlerësim</option>
            <option value="COMPLETED">Të Përfunduar</option>
            <option value="REOPENED">Rihapur</option>
          </select>
        </div>

        <div className="filter-group">
          <label>Kategoria:</label>
          <select
            value={categoryFilter}
            onChange={(e) => setCategoryFilter(e.target.value)}
          >
            <option value="">Të Gjitha</option>
            {categories.map((cat) => (
              <option key={cat.id} value={cat.id}>
                {cat.name}
              </option>
            ))}
          </select>
        </div>

        <div className="filter-stats">
          {candidates.length} garues
        </div>
      </div>

      <div className="card">
        <div className="table-container">
          <table>
            <thead>
              <tr>
                <th>#</th>
                <th>Emri</th>
                <th>Mosha</th>
                <th>Gjinia</th>
                <th>Kategoria</th>
                <th>Statusi</th>
                <th>Gjyqtarët</th>
                <th>Pikët</th>
                <th>Veprimet</th>
              </tr>
            </thead>
            <tbody>
              {candidates.length === 0 ? (
                <tr>
                  <td colSpan={9} className="empty-state">
                    Nuk ka garues
                  </td>
                </tr>
              ) : (
                candidates.map((c, idx) => (
                  <tr key={c.id}>
                    <td>{idx + 1}</td>
                    <td>
                      <Link to={`/candidates/${c.id}`}>
                        <strong>{c.full_name}</strong>
                      </Link>
                    </td>
                    <td>{c.age}</td>
                    <td>{c.gender === 'MALE' ? 'Mashkull' : 'Femër'}</td>
                    <td>{c.category?.name || '-'}</td>
                    <td>
                      <span className={`badge badge-${c.status.toLowerCase().replace('_', '-')}`}>
                        {statusLabels[c.status]}
                      </span>
                    </td>
                    <td>
                      {c.assigned_judges.length > 0 ? (
                        <span title={c.assigned_judges.map(j => j.name).join(', ')}>
                          {c.assigned_judges.length}/3
                        </span>
                      ) : (
                        <span style={{ color: 'var(--text-light)' }}>-</span>
                      )}
                    </td>
                    <td>
                      {c.final_average_score !== null ? (
                        <strong>{c.final_average_score.toFixed(1)}</strong>
                      ) : c.scores.length > 0 ? (
                        <span style={{ color: 'var(--text-light)' }}>
                          {c.scores.length}/3
                        </span>
                      ) : (
                        '-'
                      )}
                    </td>
                    <td>
                      <div style={{ display: 'flex', gap: 8 }}>
                        <Link to={`/candidates/${c.id}`} className="btn btn-sm btn-secondary">
                          Shiko
                        </Link>
                        {c.status === 'PENDING' && (
                          <button
                            className="btn btn-sm btn-success"
                            onClick={() => handleApprove(c.id)}
                          >
                            Aprovo
                          </button>
                        )}
                        {(c.status === 'PENDING' || c.status === 'APPROVED') && (
                          <button
                            className="btn btn-sm btn-danger"
                            onClick={() => handleDelete(c.id)}
                          >
                            Fshi
                          </button>
                        )}
                      </div>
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
        
        .filters-bar {
          display: flex;
          gap: 20px;
          align-items: center;
          margin-bottom: 20px;
          padding: 16px;
          background: var(--white);
          border-radius: 8px;
          box-shadow: 0 1px 3px rgba(0,0,0,0.1);
        }
        
        .filter-group {
          display: flex;
          align-items: center;
          gap: 8px;
        }
        
        .filter-group label {
          font-weight: 500;
          color: var(--text-light);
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
        
        .modal-add-candidate .modal-body {
          max-height: 70vh;
          overflow-y: auto;
        }
      `}</style>
    </div>
  );
};

export default Candidates;
