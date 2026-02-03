# مسابقة القرآن الكريم - Quran Competition Management System

A complete Quran Competition Management & Grading System with synchronized scoring by 3 judges per candidate.

## Features

- **Public Registration Portal**: Candidates can register for the competition
- **Admin Dashboard**: Manage categories, candidates, users, and view results
- **Judge Dashboard**: Score candidates with real-time deduction buttons
- **Synchronized Scoring**: Exactly 3 judges score each candidate independently
- **Automatic Result Calculation**: Final average calculated when all 3 judges complete scoring
- **Audit Logging**: All actions are tracked
- **Email Notifications**: Gmail SMTP integration (optional)

## Tech Stack

### Backend
- Python 3.11
- FastAPI
- SQLAlchemy 2.0 (ORM)
- SQLite (file-based database)
- Pydantic v2
- JWT Authentication (python-jose)
- Password hashing (passlib/bcrypt)

### Frontend
- Vite
- React 18
- TypeScript
- React Router
- Axios
- Framer Motion

### Infrastructure
- Docker & Docker Compose
- Nginx (for frontend serving)

## Quick Start

### Using Docker (Recommended)

1. Clone the repository and navigate to the project:
```bash
cd "KBI-Gjilan sistemi i garave 2026"
```

2. Copy the environment file:
```bash
cp .env.example .env
```

3. Start all services:
```bash
docker-compose up --build
```

4. Access the applications:
   - **Public Portal**: http://localhost:3000
   - **Dashboard**: http://localhost:3001
   - **API**: http://localhost:8000

### Default Credentials

After first run, the database is seeded with:

| Role | Email | Password |
|------|-------|----------|
| Admin | admin@quran.com | admin123 |
| Judge 1 | judge1@quran.com | judge123 |
| Judge 2 | judge2@quran.com | judge123 |
| Judge 3 | judge3@quran.com | judge123 |
| Judge 4 | judge4@quran.com | judge123 |

## Development Setup

### Backend

```bash
cd backend
python -m venv venv
source venv/bin/activate  # Windows: venv\Scripts\activate
pip install -r requirements.txt
python seed.py  # Initialize database
uvicorn app.main:app --reload
```

### Frontend Public

```bash
cd frontend-public
npm install
npm run dev  # Runs on http://localhost:5173
```

### Frontend Dashboard

```bash
cd frontend-dashboard
npm install
npm run dev  # Runs on http://localhost:5174
```

## API Documentation

When the backend is running, visit:
- Swagger UI: http://localhost:8000/docs
- ReDoc: http://localhost:8000/redoc

## Scoring System

### Deductions (Configurable)
- **تجويد (Tajweed)**: -2 points per error
- **خطأ (Error)**: -5 points per error  
- **شكّة (Hesitation)**: -1 point per hesitation

### Rules
1. Each candidate must be assigned exactly 3 judges
2. Each judge scores independently
3. Scores are locked upon submission
4. Final score = Average of 3 judges' scores
5. Candidate is marked COMPLETED when all 3 judges finish

## Project Structure

```
├── backend/
│   ├── app/
│   │   ├── api/          # API routes
│   │   ├── models/       # SQLAlchemy models
│   │   ├── schemas/      # Pydantic schemas
│   │   ├── services/     # Business logic
│   │   ├── config.py     # Configuration
│   │   ├── database.py   # Database setup
│   │   └── main.py       # FastAPI app
│   ├── seed.py           # Database seeder
│   ├── requirements.txt
│   └── Dockerfile
├── frontend-public/      # Public registration portal
│   ├── src/
│   │   ├── pages/
│   │   ├── api.ts
│   │   └── App.tsx
│   └── Dockerfile
├── frontend-dashboard/   # Admin & Judge dashboard
│   ├── src/
│   │   ├── pages/
│   │   │   ├── admin/
│   │   │   └── judge/
│   │   ├── context/
│   │   ├── layouts/
│   │   └── App.tsx
│   └── Dockerfile
├── docker-compose.yml
└── README.md
```

## User Roles & Permissions

### ADMIN
- Create/edit/delete categories
- Create/edit/delete candidates
- Approve candidates
- Assign exactly 3 judges per candidate
- View all candidates and scores
- View final results (sorted by score)
- View audit logs
- Create/manage users

### JUDGE
- View only assigned candidates
- Score candidates once (locked after submission)
- Cannot edit candidate data
- Cannot see other judges' scores
- Cannot score completed candidates

## Environment Variables

| Variable | Description | Default |
|----------|-------------|---------|
| SECRET_KEY | JWT signing key | (required) |
| DATABASE_URL | SQLite database path | sqlite:///./data/quran_competition.db |
| CORS_ORIGINS | Allowed origins | http://localhost:5173,5174,3000,3001 |
| SMTP_HOST | Email server | smtp.gmail.com |
| SMTP_PORT | Email port | 587 |
| SMTP_USER | Email username | (optional) |
| SMTP_PASSWORD | Email password | (optional) |
| TAJWEED_DEDUCTION | Points per tajweed error | 2 |
| ERROR_DEDUCTION | Points per error | 5 |
| HESITATION_DEDUCTION | Points per hesitation | 1 |

## License

MIT License - Free to use for Quran competitions and educational purposes.

## Support

For issues or questions, please open a GitHub issue.

---

بارك الله فيكم - May Allah bless you
