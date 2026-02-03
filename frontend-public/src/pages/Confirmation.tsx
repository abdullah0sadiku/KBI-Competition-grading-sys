import { useParams, Link } from 'react-router-dom';
import { motion } from 'framer-motion';
import './Confirmation.css';

const Confirmation = () => {
  const { id } = useParams<{ id: string }>();

  return (
    <div className="confirmation-page">
      <main className="confirmation-main">
        <div className="container">
          <motion.div
            className="confirmation-card"
            initial={{ opacity: 0, scale: 0.9 }}
            animate={{ opacity: 1, scale: 1 }}
            transition={{ duration: 0.4 }}
          >
            <div className="success-icon">
              <svg width="40" height="40" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="3">
                <polyline points="20 6 9 17 4 12"/>
              </svg>
            </div>
            <h1>Regjistrimi u Krye me Sukses!</h1>
            <p className="confirmation-message">
              Faleminderit për regjistrimin në Garën e Kuranit Fisnik. Kërkesa juaj u pranua dhe do të shqyrtohet nga administrata.
            </p>
            
            <div className="registration-info">
              <div className="info-item">
                <span className="info-label">Numri i Regjistrimit:</span>
                <span className="info-value">#{id}</span>
              </div>
              <div className="info-item">
                <span className="info-label">Statusi:</span>
                <span className="status-badge pending">Në Pritje</span>
              </div>
            </div>

            <div className="confirmation-note">
              <p>
                Do të njoftoheni përmes email-it kur regjistrimi juaj të aprovohet.
              </p>
            </div>

            <div className="confirmation-actions">
              <Link to="/" className="btn btn-primary">
                Kthehu në Faqen Kryesore
              </Link>
            </div>
          </motion.div>
        </div>
      </main>
    </div>
  );
};

export default Confirmation;
