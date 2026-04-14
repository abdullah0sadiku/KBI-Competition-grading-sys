import { useState, useEffect } from 'react';
import { useNavigate, Link } from 'react-router-dom';
import { motion } from 'framer-motion';
import { getCategories, getCategoriesByAge, registerCandidate, Category } from '../api';
import './Register.css';

const Register = () => {
  const navigate = useNavigate();
  const [loading, setLoading] = useState(false);
  const [error, setError] = useState('');
  const [categories, setCategories] = useState<Category[]>([]);
  const [filteredCategories, setFilteredCategories] = useState<Category[]>([]);
  
  const [formData, setFormData] = useState({
    full_name: '',
    age: '',
    gender: '' as 'MALE' | 'FEMALE' | '',
    email: '',
    category_id: '',
  });
  
  const [photo, setPhoto] = useState<File | null>(null);
  const [validId, setValidId] = useState<File | null>(null);
  const [errors, setErrors] = useState<Record<string, string>>({});

  useEffect(() => {
    loadCategories();
  }, []);

  useEffect(() => {
    if (formData.age) {
      filterCategoriesByAge(parseInt(formData.age));
    } else {
      setFilteredCategories(categories);
    }
  }, [formData.age, categories]);

  const loadCategories = async () => {
    try {
      const data = await getCategories();
      setCategories(data);
      setFilteredCategories(data);
    } catch (err) {
      console.error('Failed to load categories:', err);
    }
  };

  const filterCategoriesByAge = async (age: number) => {
    try {
      const data = await getCategoriesByAge(age);
      setFilteredCategories(data);
      if (formData.category_id) {
        const isValid = data.some(c => c.id.toString() === formData.category_id);
        if (!isValid) {
          setFormData(prev => ({ ...prev, category_id: '' }));
        }
      }
    } catch (err) {
      setFilteredCategories([]);
    }
  };

  const validate = (): boolean => {
    const newErrors: Record<string, string> = {};
    
    if (!formData.full_name.trim()) {
      newErrors.full_name = 'Emri i plotë është i detyrueshëm';
    }
    
    if (!formData.age) {
      newErrors.age = 'Mosha është e detyrueshme';
    } else if (parseInt(formData.age) < 1 || parseInt(formData.age) > 150) {
      newErrors.age = 'Mosha nuk është e saktë';
    }
    
    if (!formData.gender) {
      newErrors.gender = 'Gjinia është e detyrueshme';
    }
    
    if (!formData.email.trim()) {
      newErrors.email = 'Email-i është i detyrueshëm';
    } else if (!/^[^\s@]+@[^\s@]+\.[^\s@]+$/.test(formData.email)) {
      newErrors.email = 'Email-i nuk është i saktë';
    }
    
    if (!formData.category_id) {
      newErrors.category_id = 'Kategoria është e detyrueshme';
    }
    
    setErrors(newErrors);
    return Object.keys(newErrors).length === 0;
  };

  const handleSubmit = async (e: React.FormEvent) => {
    e.preventDefault();
    setError('');
    
    if (!validate()) return;
    
    setLoading(true);
    
    try {
      const response = await registerCandidate({
        full_name: formData.full_name,
        age: parseInt(formData.age),
        gender: formData.gender as 'MALE' | 'FEMALE',
        email: formData.email,
        category_id: parseInt(formData.category_id),
        photo: photo || undefined,
        valid_id: validId || undefined,
      });
      
      navigate(`/confirmation/${response.id}`);
    } catch (err: any) {
      const message = err.response?.data?.detail || 'Ndodhi një gabim gjatë regjistrimit';
      setError(message);
    } finally {
      setLoading(false);
    }
  };

  const handleChange = (e: React.ChangeEvent<HTMLInputElement | HTMLSelectElement>) => {
    const { name, value } = e.target;
    setFormData(prev => ({ ...prev, [name]: value }));
    setErrors(prev => ({ ...prev, [name]: '' }));
  };

  const handleFileChange = (e: React.ChangeEvent<HTMLInputElement>, type: 'photo' | 'validId') => {
    const file = e.target.files?.[0];
    if (file) {
      if (type === 'photo') setPhoto(file);
      else setValidId(file);
    }
  };

  return (
    <div className="register-page">
      <header className="register-header">
        <div className="container">
          <Link to="/" className="back-link btn btn-primary">
            <svg width="20" height="20" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2">
              <path d="M15 19l-7-7 7-7"/>
            </svg>
            Kthehu në Faqen Kryesore
          </Link>
        </div>
      </header>

      <main className="register-main">
        <div className="container">
          <motion.div
            className="register-card"
            initial={{ opacity: 0, y: 20 }}
            animate={{ opacity: 1, y: 0 }}
            transition={{ duration: 0.4 }}
          >
            <h1>Regjistrimi në Garë</h1>
            <p className="register-subtitle">Plotëso të dhënat për t'u regjistruar në Garën e Kuranit Fisnik</p>

            {error && (
              <div className="alert alert-error">{error}</div>
            )}

            <form onSubmit={handleSubmit}>
              <div className="form-group">
                <label htmlFor="full_name">Emri i Plotë *</label>
                <input
                  type="text"
                  id="full_name"
                  name="full_name"
                  value={formData.full_name}
                  onChange={handleChange}
                  className={errors.full_name ? 'error' : ''}
                  placeholder="Shkruaj emrin e plotë"
                />
                {errors.full_name && <span className="error-text">{errors.full_name}</span>}
              </div>

              <div className="form-row">
                <div className="form-group">
                  <label htmlFor="age">Mosha *</label>
                  <input
                    type="number"
                    id="age"
                    name="age"
                    value={formData.age}
                    onChange={handleChange}
                    className={errors.age ? 'error' : ''}
                    placeholder="Shkruaj moshën"
                    min="1"
                    max="150"
                  />
                  {errors.age && <span className="error-text">{errors.age}</span>}
                </div>

                <div className="form-group">
                  <label htmlFor="gender">Gjinia *</label>
                  <select
                    id="gender"
                    name="gender"
                    value={formData.gender}
                    onChange={handleChange}
                    className={errors.gender ? 'error' : ''}
                  >
                    <option value="">Zgjidh gjininë</option>
                    <option value="MALE">Mashkull</option>
                    <option value="FEMALE">Femër</option>
                  </select>
                  {errors.gender && <span className="error-text">{errors.gender}</span>}
                </div>
              </div>

              <div className="form-group">
                <label htmlFor="email">Email *</label>
                <input
                  type="email"
                  id="email"
                  name="email"
                  value={formData.email}
                  onChange={handleChange}
                  className={errors.email ? 'error' : ''}
                  placeholder="example@email.com"
                  dir="ltr"
                />
                {errors.email && <span className="error-text">{errors.email}</span>}
              </div>

              <div className="form-group">
                <label htmlFor="category_id">Kategoria *</label>
                <select
                  id="category_id"
                  name="category_id"
                  value={formData.category_id}
                  onChange={handleChange}
                  className={errors.category_id ? 'error' : ''}
                >
                  <option value="">Zgjidh kategorinë</option>
                  {filteredCategories.map(cat => (
                    <option key={cat.id} value={cat.id}>
                      {cat.name}
                    </option>
                  ))}
                </select>
                {errors.category_id && <span className="error-text">{errors.category_id}</span>}
                {formData.age && filteredCategories.length === 0 && (
                  <span className="error-text">Nuk ka kategori të përshtatshme për moshën tuaj</span>
                )}
              </div>

              <div className="form-row">
                <div className="form-group">
                  <label htmlFor="photo">Fotografi Personale</label>
                  <input
                    type="file"
                    id="photo"
                    accept="image/jpeg,image/png,image/webp"
                    onChange={(e) => handleFileChange(e, 'photo')}
                    className="file-input"
                  />
                  {photo && <span className="file-name">{photo.name}</span>}
                </div>

                <div className="form-group">
                  <label htmlFor="valid_id">Kopje e Letërnjoftimit</label>
                  <input
                    type="file"
                    id="valid_id"
                    accept="image/jpeg,image/png,image/webp,application/pdf"
                    onChange={(e) => handleFileChange(e, 'validId')}
                    className="file-input"
                  />
                  {validId && <span className="file-name">{validId.name}</span>}
                </div>
              </div>

              <button
                type="submit"
                className="btn btn-primary btn-block"
                disabled={loading}
              >
                {loading ? (
                  <>
                    <span className="spinner-small"></span>
                    Duke u regjistruar...
                  </>
                ) : (
                  'Regjistrohu'
                )}
              </button>
            </form>
          </motion.div>
        </div>
      </main>
    </div>
  );
};

export default Register;
