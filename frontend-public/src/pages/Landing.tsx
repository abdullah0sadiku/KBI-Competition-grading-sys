import { useState, useEffect } from 'react';
import { Link } from 'react-router-dom';
import { motion } from 'framer-motion';
import { getCategories, Category } from '../api';
import './Landing.css';

const getCountdownTarget = () => {
  const now = new Date();
  let target = new Date(now.getFullYear(), now.getMonth(), 15, 23, 59, 59, 999);
  if (now.getDate() > 15) {
    target = new Date(now.getFullYear(), now.getMonth() + 1, 15, 23, 59, 59, 999);
  }
  return target;
};

const Landing = () => {
  const [categories, setCategories] = useState<Category[]>([]);
  const [loadingCategories, setLoadingCategories] = useState(true);
  const [timeLeft, setTimeLeft] = useState({ days: 0, hours: 0, minutes: 0, seconds: 0 });

  useEffect(() => {
    loadCategories();
  }, []);

  useEffect(() => {
    const target = getCountdownTarget();
    const tick = () => {
      const now = new Date();
      const diff = target.getTime() - now.getTime();
      if (diff <= 0) {
        setTimeLeft({ days: 0, hours: 0, minutes: 0, seconds: 0 });
        return;
      }
      const days = Math.floor(diff / (1000 * 60 * 60 * 24));
      const hours = Math.floor((diff % (1000 * 60 * 60 * 24)) / (1000 * 60 * 60));
      const minutes = Math.floor((diff % (1000 * 60 * 60)) / (1000 * 60));
      const seconds = Math.floor((diff % (1000 * 60)) / 1000);
      setTimeLeft({ days, hours, minutes, seconds });
    };
    tick();
    const id = setInterval(tick, 1000);
    return () => clearInterval(id);
  }, []);

  const loadCategories = async () => {
    try {
      const data = await getCategories();
      setCategories(data);
    } catch (err) {
      console.error('Failed to load categories:', err);
    } finally {
      setLoadingCategories(false);
    }
  };

  return (
    <div className="landing">
      {/* Header */}
      <header className="landing-header">
        <div className="container">
          <nav className="landing-nav">
            <div className="nav-logo-section">
              <img src="KBI-Gjilan.png" alt="KBI Logo" className="logo-image" />
              <div className="nav-logo-text">
                <span className="nav-logo-label">Gara e Kuranit Fisnik</span>
                <p className="nav-logo-title">Edicioni i 3të 2026</p>
              </div>
            </div>
            <div className="nav-links">
              <Link to="#about" className="nav-link">Rreth Nesh</Link>
              <Link to="#categories" className="nav-link">Kategoritë</Link>
              <Link to="#schedule" className="nav-link">Programi</Link>
            </div>
            <Link to="/register" className="btn btn-gold btn-nav">
              Regjistrohuni
            </Link>
          </nav>
        </div>
      </header>

      <main>
        {/* Hero Section - Full viewport */}
        <section className="hero">
          {/* Corner decorative images */}
          <div className="hero-image-corner hero-image-top-left"></div>
          <div className="hero-image-corner hero-image-bottom-right"></div>
          <div className="hero-image-corner hero-image-top-right"></div>
          <div className="hero-image-corner hero-image-bottom-left"></div>

          {/* Main Content */}
          <div className="container">
            <motion.div
              className="hero-content"
              initial={{ opacity: 0, y: 30 }}
              animate={{ opacity: 1, y: 0 }}
              transition={{ duration: 0.6 }}
            >
              <p className="hero-label">Njoftimi</p>
              <h1 className="hero-title">
                Gara e Kuranit Fisnik<br />
              </h1>
              <p className="hero-subtitle">Edicioni i 3të — 2026</p>
              <p className="hero-description">
                Nxitoni te merrni pjesë në garen per fjalen e Allahut.
              </p>
              <div className="hero-buttons">
                <Link to="/register" className="btn btn-primary btn-lg">
                  Regjistrohuni
                </Link>
                <Link to="#about" className="btn btn-outline btn-lg">
                  Mësoni Më Shumë
                </Link>
              </div>
            </motion.div>
          </div>

          {/* Scroll indicator */}
          <div className="hero-scroll-indicator"></div>
        </section>

        {/* About Section */}
        <section id="about" className="about-section">
          <div className="container">
            <div className="about-grid">
              {/* Left - Content */}
              <motion.div
                className="about-content"
                initial={{ opacity: 0 }}
                whileInView={{ opacity: 1 }}
                viewport={{ once: true }}
              >
                <p className="section-label">Rreth Garës</p>
                <p className="section-label-small">Edicioni i dytë - Mars 2024</p>
                <h2 className="section-title-left">
                  Një Përvojë e<br />
                  Fjalës së Zotit të Shpëtë
                </h2>
                <div className="section-divider"></div>
                <p className="about-text">
                  Gara e Kuranit Fisnik është një aktivitet vjetor i organizuar me qëllim të nxitjes së mësimit dhe recitimit të saktë të Kuranit Fisnik. Gara ofron mundësi për të gjithë besimtarët që të demonstrojnë aftësitë e tyre në hifz dhe texhvid, duke u vlerësuar nga gjyqtarë të kualifikuar dhe me përvojë.
                </p>
                <Link to="#categories" className="about-link">
                  Mësoni Më Shumë <span className="about-link-arrow">→</span>
                </Link>
              </motion.div>
              
              {/* Right - Image Grid */}
              <div className="about-images">
                <div className="about-image-grid">
                  <div className="about-image-item about-image-item-3">
                    <img src="https://scontent.fprn3-1.fna.fbcdn.net/v/t39.30808-6/481306634_658478906537776_7158418628572643065_n.jpg?_nc_cat=106&ccb=1-7&_nc_sid=127cfc&_nc_ohc=tFf5kfeM8sgQ7kNvwEiVUCl&_nc_oc=AdnbMYh1kiLV2URhl8T0YsWIkPr91k0uIzpJKa0NZay9U1JK-5JTptU5aL9ekD8ZKWo&_nc_zt=23&_nc_ht=scontent.fprn3-1.fna&_nc_gid=Hcu6jZCDYn6BJpLJaC_P9A&oh=00_AfuyXR5F8xpa7ZL-hkLjSG_mvmeRHyFRb0-gyQ0g6FZ8Xw&oe=698A7121" alt="about image 4" />
                  </div>
                  <div className="about-image-item about-image-item-4">
                    <img src="https://scontent.fprn3-1.fna.fbcdn.net/v/t39.30808-6/482087419_658479199871080_1340474460171527060_n.jpg?_nc_cat=101&ccb=1-7&_nc_sid=127cfc&_nc_ohc=oh07-3AMZ7sQ7kNvwGgFJKQ&_nc_oc=AdnJzFUp0ajCShAugt4P7QsS-6uczVzQRBwQEZfKg9yXUkw9Xg0jyaWnXxvr-yPpxYw&_nc_zt=23&_nc_ht=scontent.fprn3-1.fna&_nc_gid=3r-OpZVardffO7MHGM-yhQ&oh=00_Afu0DfMYCNmVhPvBLQw24EHo9jgGDofyiM5f0H68oqjA2w&oe=698A4DA1" alt="About Image 2" />
                  </div>
                  <div className="about-image-item about-image-item-1">
                    <img src="https://scontent.fprn3-1.fna.fbcdn.net/v/t39.30808-6/481941404_658479143204419_7909969309629476075_n.jpg?_nc_cat=111&ccb=1-7&_nc_sid=127cfc&_nc_ohc=Tj2UW0EWJVgQ7kNvwFbb6LC&_nc_oc=AdmpoeuQjKzPIrSi7Njq9b0sBBPWZmVEa5w-5fc0OrkP9GNUMDNV92KqRUkIQFc7BrM&_nc_zt=23&_nc_ht=scontent.fprn3-1.fna&_nc_gid=xL9woCV29GAfkhCCD9iY9Q&oh=00_AfsxAlrPrgM2vbOvsZci_FfKWfLyBWFRDcIcSYlqSclVfg&oe=698A5FF0" alt="About Image 1" />
                  </div>
                  <div className="about-image-item about-image-item-5">
                    <img src="https://scontent.fprn3-1.fna.fbcdn.net/v/t39.30808-6/482083957_658478819871118_7429645311782323868_n.jpg?_nc_cat=108&ccb=1-7&_nc_sid=127cfc&_nc_ohc=aK4RlXOHv4oQ7kNvwHfWhzD&_nc_oc=AdmIaT0RWfMlyRa5Y2X6_mgDBmozMYTgG6mVl81lEZ_WyeoqOruDDmj5N9O_o0Utgj8&_nc_zt=23&_nc_ht=scontent.fprn3-1.fna&_nc_gid=4SL81gm81R8fQZ_QQQ-KFQ&oh=00_AfutmRROilwLSR0GX5sMNSE5G_FJn1tPOB8k_F5gWoYtbA&oe=698A7FDB" alt="about image 4" />
                  </div>
                  <div className="about-image-item about-image-item-2">
                    <img src="https://scontent.fprn3-1.fna.fbcdn.net/v/t39.30808-6/481681062_658479153204418_6381366288543888388_n.jpg?_nc_cat=104&ccb=1-7&_nc_sid=127cfc&_nc_ohc=R4dGqm-aLnoQ7kNvwG7xrtP&_nc_oc=AdmIFrph_IQ2ZUWhlVQTvP72rPz-hvyi4FjqZfDZoWFODBNywH66BvzDxSfcJmqAhEY&_nc_zt=23&_nc_ht=scontent.fprn3-1.fna&_nc_gid=TszVBSDzvg5jEDtjECl53A&oh=00_AfurrjAV8BoVVIjaEhT-5yvPPw6XwCpyeyJQouFgCww4zw&oe=698A6F71" alt="About Image 2" />
                  </div>
                </div>
                <div className="about-image-decorative"></div>
              </div>
            </div>
          </div>
        </section>

        {/* Stats Bar */}
        <section className="stats-section">
          <div className="container">
            <div className="stats-grid">
              <div className="stat-item">
                <div className="stat-value">70+</div>
                <div className="stat-label">Pjesëmarrës</div>
              </div>
              <div className="stat-item">
                <div className="stat-value">{categories.length || '5'}</div>
                <div className="stat-label">Kategoritë</div>
              </div>
              <div className="stat-item">
                <div className="stat-value">3</div>
                <div className="stat-label">Gjyqtarë</div>
              </div>
              <div className="stat-item">
                <div className="stat-label">Edicioni</div>
                <div className="stat-value">i 3të</div>
              </div>
            </div>
          </div>
        </section>

        {/* Categories Section */}
        <section id="categories" className="categories-section">
          <div className="container">
            <div className="section-header">
              <p className="section-label">Pjesëmarrni Në</p>
              <h2 className="section-title">
                Kategoritë e Gjësës
              </h2>
            </div>
            
            {loadingCategories ? (
              <div className="loading-spinner">
                <div className="spinner"></div>
              </div>
            ) : categories.length === 0 ? (
              <p className="no-categories">Kategoritë do të shpallen së shpejti</p>
            ) : (
              <motion.div
                className="categories-grid"
                initial={{ opacity: 0, y: 20 }}
                whileInView={{ opacity: 1, y: 0 }}
                viewport={{ once: true }}
              >
                {categories.map((cat, idx) => (
                  <motion.div
                    key={cat.id}
                    className="category-card"
                    initial={{ opacity: 0, y: 20 }}
                    whileInView={{ opacity: 1, y: 0 }}
                    viewport={{ once: true }}
                    transition={{ delay: idx * 0.1 }}
                  >
                    <div className="category-icon-border">
                      <div className="category-icon">
                        <svg width="28" height="28" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="1">
                          <path d="M4 19.5A2.5 2.5 0 0 1 6.5 17H20"/>
                          <path d="M6.5 2H20v20H6.5A2.5 2.5 0 0 1 4 19.5v-15A2.5 2.5 0 0 1 6.5 2z"/>
                        </svg>
                      </div>
                    </div>
                    <p className="category-subtitle">Age {cat.min_age} - {cat.max_age}</p>
                    <h3 className="category-title">{cat.name}</h3>
                    <p className="category-description">
                      Pikë Maksimale: {cat.max_score}
                    </p>
                  </motion.div>
                ))}
              </motion.div>
            )}
          </div>
        </section>

        {/* Event Details Section */}
        <section id="schedule" className="event-details-section">
          <div className="event-details-grid">
            {/* Left - Image */}
            <div className="event-image">
              <div className="event-image-placeholder"></div>
              <div className="event-image-overlay">
                <p className="event-overlay-label">Ruajeni Datën</p>
                <h3 className="event-overlay-title">15-20 Mars, 2026</h3>
              </div>
            </div>
            
            {/* Right - Details */}
            <div className="event-details-content">
              <p className="section-label">Informohuni Për</p>
              <h2 className="section-title-left">
                Programin dhe Detajet
              </h2>
              
              <div className="event-info-list">
                <div className="event-info-item">
                  <div className="event-info-icon">
                    <svg width="20" height="20" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="1">
                      <rect x="3" y="4" width="18" height="18" rx="2" ry="2"/>
                      <line x1="16" y1="2" x2="16" y2="6"/>
                      <line x1="8" y1="2" x2="8" y2="6"/>
                      <line x1="3" y1="10" x2="21" y2="10"/>
                    </svg>
                  </div>
                  <div>
                    <h4 className="event-info-title">Data</h4>
                    <p className="event-info-text">15 - 20 Mars, 2026</p>
                  </div>
                </div>
                
                <div className="event-info-item">
                  <div className="event-info-icon">
                    <svg width="20" height="20" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="1">
                      <path d="M21 10c0 7-9 13-9 13s-9-6-9-13a9 9 0 0 1 18 0z"/>
                      <circle cx="12" cy="10" r="3"/>
                    </svg>
                  </div>
                  <div>
                    <h4 className="event-info-title">Vendndodhja</h4>
                    <p className="event-info-text">Xhamia e Madhe , Gjilan</p>
                  </div>
                </div>
                
                <div className="event-info-item">
                  <div className="event-info-icon">
                    <svg width="20" height="20" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="1">
                      <circle cx="12" cy="12" r="10"/>
                      <polyline points="12 6 12 12 16 14"/>
                    </svg>
                  </div>
                  <div>
                    <h4 className="event-info-title">Ora</h4>
                    <p className="event-info-text">12:00 - 19:00 Ditën e Plotë</p>
                  </div>
                </div>
              </div>
              
              <Link to="#registration" className="btn btn-gold">
                Programi i Plotë <span className="btn-arrow">→</span>
              </Link>
            </div>
          </div>
        </section>

       

        {/* Scoring Criteria Section */}
        <section className="criteria">
          <div className="container">
            <motion.h2
              className="section-title"
              initial={{ opacity: 0 }}
              whileInView={{ opacity: 1 }}
              viewport={{ once: true }}
            >
              Kriteret e Garës
            </motion.h2>
            
            <motion.div
              className="criteria-list"
              initial={{ opacity: 0, y: 20 }}
              whileInView={{ opacity: 1, y: 0 }}
              viewport={{ once: true }}
            >
              <div className="criteria-item">
                <span className="criteria-label">Hifzi</span>
                <span className="criteria-value">-2 pikë për çdo gabim</span>
              </div>
              <div className="criteria-item">
                <span className="criteria-label">Texhvidi</span>
                <span className="criteria-value">-5 pikë për çdo gabim</span>
              </div>
              <div className="criteria-item">
                <span className="criteria-label">Gabimi</span>
                <span className="criteria-value">-1 pikë për çdo ngurrim</span>
              </div>
              <div className="criteria-item total">
                <span className="criteria-label">Pikët Maksimale: 100 pikë</span>
              </div>
            </motion.div>
          </div>
        </section>

         {/* Countdown Section */}
         <section className="countdown-section">
          <div className="countdown-decorative"></div>
          <div className="container">
            <div className="countdown-content">
              <p className="section-label">Ora e Mbetur</p>
              <h2 className="countdown-title">
                Regjistrimi Mbyllet Në
              </h2>
              
              <div className="countdown-grid">
                <div className="countdown-item">
                  <div className="countdown-value">{String(timeLeft.days).padStart(2, '0')}</div>
                  <div className="countdown-label">Ditë</div>
                </div>
                <div className="countdown-item">
                  <div className="countdown-value">{String(timeLeft.hours).padStart(2, '0')}</div>
                  <div className="countdown-label">Orë</div>
                </div>
                <div className="countdown-item">
                  <div className="countdown-value">{String(timeLeft.minutes).padStart(2, '0')}</div>
                  <div className="countdown-label">Minuta</div>
                </div>
                <div className="countdown-item">
                  <div className="countdown-value">{String(timeLeft.seconds).padStart(2, '0')}</div>
                  <div className="countdown-label">Sekonda</div>
                </div>
              </div>
            </div>
          </div>
        </section>

        

        {/* Rules Section */}
        <section className="rules-section">
          <div className="container">
            <motion.h2
              className="section-title"
              initial={{ opacity: 0 }}
              whileInView={{ opacity: 1 }}
              viewport={{ once: true }}
            >
              Rregullat e Garës
            </motion.h2>
            
            <motion.div
              className="rules-grid"
              initial={{ opacity: 0, y: 20 }}
              whileInView={{ opacity: 1, y: 0 }}
              viewport={{ once: true }}
            >
              <div className="rule-card">
                <div className="rule-number">1</div>
                <h3>Regjistrimi Në Garë</h3>
                <p>Plotësoni formularin e regjistrimit me të dhënat e sakta personale dhe ngarkoni dokumentet e kërkuara.</p>
              </div>
              <div className="rule-card">
                <div className="rule-number">2</div>
                <h3>Aprovimi Në Garë</h3>
                <p>Pas regjistrimit, aplikimi juaj do të shqyrtohet nga komisioni. Do të njoftoheni me email për statusin.</p>
              </div>
              <div className="rule-card">
                <div className="rule-number">3</div>
                <h3>Vlerësimi Në Garë Në Qindësorë</h3>
                <p>Çdo garues vlerësohet nga tre gjyqtarë të pavarur. Rezultati final është mesatarja e të tre vlerësimeve.</p>
              </div>
              <div className="rule-card">
                <div className="rule-number">4</div>
                <h3>Rezultatet Në Garë Në Qindësorë</h3>
                <p>Rezultatet shpallen pas përfundimit të garës. Fituesit shpallen bazuar në mesataren më të lartë.</p>
              </div>
            </motion.div>
          </div>
        </section>

        {/* Registration Section */}
        <section id="registration" className="registration-section">
          <div className="container">
            <div className="registration-content">
              <p className="section-label">Pjesëmarrni Në</p>
              <h2 className="section-title-left">
                Regjistrohuni Tani
              </h2>
              <p className="registration-description">
                Përfshihuni në këtë përvojë të fjalës së Zotit të Shpëtë, duke u përfshirë në gjithë kategoritë e mundshme.
                Datë e mbylljes: 15 shkurt, 2026.
              </p>
              
              <Link to="/register" className="btn btn-primary btn-lg">
                Shkoje Te Formularin e Regjistrimit
                <span className="btn-arrow">→</span>
              </Link>
            </div>
          </div>
        </section>
      </main>

      {/* Footer */}
      <footer className="landing-footer">
        <div className="container">
          <div className="footer-grid">
            {/* Logo & About */}
            <div className="footer-section footer-about">
              <div className="footer-logo-section">
                <img src="KBI-Gjilan.png" alt="KBI Logo" className="footer-logo" />
                <div>
                  <p className="footer-logo-label">Quran Competition</p>
                  <p className="footer-logo-title">3rd Batch 2025</p>
                </div>
              </div>
              <p className="footer-description">
                Gara e Kuranit Fisnik është një aktivitet vjetor i organizuar nga Komuniteti Bektashijan i Gjilanit 
                me qëllim të nxitjes së mësimit dhe recitimit të saktë të Kuranit Fisnik.
              </p>
            </div>
            
            {/* Quick Links */}
            <div className="footer-section">
              <h4 className="footer-heading">Lënërime të Shpejta</h4>
              <ul className="footer-links">
                <li><Link to="#about">Rreth Nesh</Link></li>
                <li><Link to="#categories">Kategoritë</Link></li>
                <li><Link to="#schedule">Programi</Link></li>
                <li><Link to="/register">Regjistrohuni</Link></li>
              </ul>
            </div>
            
            {/* Contact */}
            <div className="footer-section">
              <h4 className="footer-heading">Kontakt</h4>
              <ul className="footer-contact">
                <li>
                  <svg width="16" height="16" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="1.5">
                    <path d="M4 4h16c1.1 0 2 .9 2 2v12c0 1.1-.9 2-2 2H4c-1.1 0-2-.9-2-2V6c0-1.1.9-2 2-2z"/>
                    <polyline points="22,6 12,13 2,6"/>
                  </svg>
                  <span>info@kbi.com</span>
                </li>
                <li>
                  <svg width="16" height="16" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="1.5">
                    <path d="M22 16.92v3a2 2 0 0 1-2.18 2 19.79 19.79 0 0 1-8.63-3.07 19.5 19.5 0 0 1-6-6 19.79 19.79 0 0 1-3.07-8.67A2 2 0 0 1 4.11 2h3a2 2 0 0 1 2 1.72 12.84 12.84 0 0 0 .7 2.81 2 2 0 0 1-.45 2.11L8.09 9.91a16 16 0 0 0 6 6l1.27-1.27a2 2 0 0 1 2.11-.45 12.84 12.84 0 0 0 2.81.7A2 2 0 0 1 22 16.92z"/>
                  </svg>
                  <span>+383 44 000 000</span>
                </li>
                <li>
                  <svg width="16" height="16" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="1.5">
                    <path d="M21 10c0 7-9 13-9 13s-9-6-9-13a9 9 0 0 1 18 0z"/>
                    <circle cx="12" cy="10" r="3"/>
                  </svg>
                  <span>Gjilan, Kosovo</span>
                </li>
              </ul>
            </div>
          </div>
          
          {/* Bottom bar */}
          <div className="footer-bottom">
            <p className="footer-copyright">
              © 2026 Gara e Kuranit Fisnik - Të gjitha të drejtat e rezervuara
            </p>
          </div>
        </div>
      </footer>
    </div>
  );
};

export default Landing;
