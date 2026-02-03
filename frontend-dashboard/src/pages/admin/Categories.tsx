import { useState, useEffect } from 'react';
import { motion, AnimatePresence } from 'framer-motion';
import { adminApi } from '../../api';
import type { Category, CategoryCreate } from '../../types';

const Categories = () => {
  const [categories, setCategories] = useState<Category[]>([]);
  const [loading, setLoading] = useState(true);
  const [showModal, setShowModal] = useState(false);
  const [editingCategory, setEditingCategory] = useState<Category | null>(null);
  const [error, setError] = useState('');
  const [formData, setFormData] = useState<CategoryCreate>({
    name: '',
    min_age: 1,
    max_age: 100,
    max_score: 100,
  });

  useEffect(() => {
    loadCategories();
  }, []);

  const loadCategories = async () => {
    try {
      const data = await adminApi.getCategories();
      setCategories(data);
    } catch (err) {
      console.error('Failed to load categories:', err);
    } finally {
      setLoading(false);
    }
  };

  const openModal = (category?: Category) => {
    if (category) {
      setEditingCategory(category);
      setFormData({
        name: category.name,
        min_age: category.min_age,
        max_age: category.max_age,
        max_score: category.max_score,
      });
    } else {
      setEditingCategory(null);
      setFormData({ name: '', min_age: 1, max_age: 100, max_score: 100 });
    }
    setError('');
    setShowModal(true);
  };

  const closeModal = () => {
    setShowModal(false);
    setEditingCategory(null);
  };

  const handleSubmit = async (e: React.FormEvent) => {
    e.preventDefault();
    setError('');

    try {
      if (editingCategory) {
        await adminApi.updateCategory(editingCategory.id, formData);
      } else {
        await adminApi.createCategory(formData);
      }
      await loadCategories();
      closeModal();
    } catch (err: any) {
      setError(err.response?.data?.detail || 'Ndodhi një gabim');
    }
  };

  const handleDelete = async (id: number) => {
    if (!confirm('A jeni i sigurt që dëshironi ta fshini këtë kategori?')) return;
    
    try {
      await adminApi.deleteCategory(id);
      await loadCategories();
    } catch (err: any) {
      alert(err.response?.data?.detail || 'Fshirja dështoi');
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
        <h1>Kategoritë</h1>
        <button className="btn btn-primary" onClick={() => openModal()}>
          + Shto Kategori
        </button>
      </div>

      <div className="card">
        <div className="table-container">
          <table>
            <thead>
              <tr>
                <th>#</th>
                <th>Emri</th>
                <th>Mosha (nga)</th>
                <th>Mosha (deri)</th>
                <th>Pikët Max</th>
                <th>Garuesit</th>
                <th>Veprimet</th>
              </tr>
            </thead>
            <tbody>
              {categories.length === 0 ? (
                <tr>
                  <td colSpan={7} className="empty-state">
                    Nuk ka kategori
                  </td>
                </tr>
              ) : (
                categories.map((cat, idx) => (
                  <tr key={cat.id}>
                    <td>{idx + 1}</td>
                    <td><strong>{cat.name}</strong></td>
                    <td>{cat.min_age}</td>
                    <td>{cat.max_age}</td>
                    <td>{cat.max_score}</td>
                    <td>{cat.candidate_count}</td>
                    <td>
                      <div style={{ display: 'flex', gap: 8 }}>
                        <button
                          className="btn btn-sm btn-secondary"
                          onClick={() => openModal(cat)}
                        >
                          Ndrysho
                        </button>
                        <button
                          className="btn btn-sm btn-danger"
                          onClick={() => handleDelete(cat.id)}
                          disabled={cat.candidate_count > 0}
                        >
                          Fshi
                        </button>
                      </div>
                    </td>
                  </tr>
                ))
              )}
            </tbody>
          </table>
        </div>
      </div>

      <AnimatePresence>
        {showModal && (
          <motion.div
            className="modal-overlay"
            initial={{ opacity: 0 }}
            animate={{ opacity: 1 }}
            exit={{ opacity: 0 }}
            onClick={closeModal}
          >
            <motion.div
              className="modal"
              initial={{ scale: 0.9, opacity: 0 }}
              animate={{ scale: 1, opacity: 1 }}
              exit={{ scale: 0.9, opacity: 0 }}
              onClick={(e) => e.stopPropagation()}
            >
              <div className="modal-header">
                <h3>{editingCategory ? 'Ndrysho Kategorinë' : 'Shto Kategori të Re'}</h3>
                <button className="modal-close" onClick={closeModal}>×</button>
              </div>
              <form onSubmit={handleSubmit}>
                <div className="modal-body">
                  {error && <div className="alert alert-error">{error}</div>}
                  
                  <div className="form-group">
                    <label>Emri i Kategorisë</label>
                    <input
                      type="text"
                      value={formData.name}
                      onChange={(e) => setFormData({ ...formData, name: e.target.value })}
                      placeholder="Shembull: Fëmijët (6-10 vjeç)"
                      required
                    />
                  </div>

                  <div className="form-row">
                    <div className="form-group">
                      <label>Mosha nga</label>
                      <input
                        type="number"
                        value={formData.min_age}
                        onChange={(e) => setFormData({ ...formData, min_age: parseInt(e.target.value) })}
                        min="1"
                        max="150"
                        required
                      />
                    </div>
                    <div className="form-group">
                      <label>Mosha deri</label>
                      <input
                        type="number"
                        value={formData.max_age}
                        onChange={(e) => setFormData({ ...formData, max_age: parseInt(e.target.value) })}
                        min="1"
                        max="150"
                        required
                      />
                    </div>
                  </div>

                  <div className="form-group">
                    <label>Pikët Maksimale</label>
                    <input
                      type="number"
                      value={formData.max_score}
                      onChange={(e) => setFormData({ ...formData, max_score: parseInt(e.target.value) })}
                      min="1"
                      max="1000"
                      required
                    />
                  </div>
                </div>
                <div className="modal-footer">
                  <button type="button" className="btn btn-secondary" onClick={closeModal}>
                    Anulo
                  </button>
                  <button type="submit" className="btn btn-primary">
                    {editingCategory ? 'Ruaj Ndryshimet' : 'Shto'}
                  </button>
                </div>
              </form>
            </motion.div>
          </motion.div>
        )}
      </AnimatePresence>

      <style>{`
        .page-header {
          display: flex;
          justify-content: space-between;
          align-items: center;
          margin-bottom: 24px;
        }
        .page-header h1 {
          margin: 0;
        }
      `}</style>
    </div>
  );
};

export default Categories;
