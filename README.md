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
- Python 3.11+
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

---

## Quick Start

### Prerequisites

- **Python 3.11+** installed
- **Node.js 18+** and npm installed
- Git (optional, for cloning)

---

## Backend Setup

### 1. Navigate to backend directory

```bash
cd backend
```

### 2. Create and activate virtual environment

**Linux / macOS:**
```bash
python3 -m venv venv
source venv/bin/activate
```

**Windows (PowerShell):**
```powershell
python -m venv venv
.\venv\Scripts\Activate.ps1
```

**Windows (Command Prompt):**
```cmd
python -m venv venv
venv\Scripts\activate.bat
```

### 3. Install dependencies

```bash
pip install -r requirements.txt
```

### 4. Configure environment

```bash
cp .env.example .env
```

**IMPORTANT:** Edit `.env` and set a secure `SECRET_KEY`:

```bash
# Generate a secure key (run in Python):
python -c "import secrets; print(secrets.token_urlsafe(64))"
```

### 5. Initialize database and seed data

```bash
python seed.py
```

This creates the SQLite database and seeds default users.

### 6. Run the backend server

**Development mode (with auto-reload):**
```bash
uvicorn app.main:app --reload --host 0.0.0.0 --port 8000
```

**Production mode:**
```bash
uvicorn app.main:app --host 0.0.0.0 --port 8000 --workers 4
```

The API will be available at: **http://localhost:8000**

- Swagger UI: http://localhost:8000/docs
- ReDoc: http://localhost:8000/redoc

---

## Frontend Dashboard Setup (Admin & Judge Portal)

### 1. Navigate to dashboard directory

```bash
cd frontend-dashboard
```

### 2. Install dependencies

```bash
npm install
```

### 3. Configure environment

```bash
cp .env.example .env
```

Edit `.env` if your backend runs on a different URL:
```
VITE_API_URL=http://localhost:8000
```

### 4. Run the dashboard

**Development mode:**
```bash
npm run dev
```

Dashboard available at: **http://localhost:5174**

**Build for production:**
```bash
npm run build
```

**Preview production build:**
```bash
npm run preview
```

---

## Frontend Public Portal Setup (Registration)

### 1. Navigate to public portal directory

```bash
cd frontend-public
```

### 2. Install dependencies

```bash
npm install
```

### 3. Configure environment

```bash
cp .env.example .env
```

Edit `.env` if your backend runs on a different URL:
```
VITE_API_URL=http://localhost:8000
```

### 4. Run the public portal

**Development mode:**
```bash
npm run dev
```

Public portal available at: **http://localhost:5173**

**Build for production:**
```bash
npm run build
```

**Preview production build:**
```bash
npm run preview
```

---

## Default Credentials

After running `seed.py`, the following users are created:

| Role    | Email              | Password  |
|---------|--------------------|-----------|
| Admin   | admin@quran.com    | admin123  |
| Judge 1 | judge1@quran.com   | judge123  |
| Judge 2 | judge2@quran.com   | judge123  |
| Judge 3 | judge3@quran.com   | judge123  |
| Judge 4 | judge4@quran.com   | judge123  |

**IMPORTANT:** Change these passwords in production!

---

## Production Deployment

### Backend Production Checklist

1. **Set secure SECRET_KEY** in `.env`:
   ```bash
   python -c "import secrets; print(secrets.token_urlsafe(64))"
   ```

2. **Set DEBUG=false** in `.env`

3. **Configure CORS_ORIGINS** with your actual frontend domain(s)

4. **Run with multiple workers:**
   ```bash
   uvicorn app.main:app --host 0.0.0.0 --port 8000 --workers 4
   ```

5. **Use a process manager** (systemd, supervisor, or PM2) to keep the server running

### Frontend Production Build

1. **Set production API URL** in `.env`:
   ```
   VITE_API_URL=https://your-backend-domain.com
   ```

2. **Build the production bundle:**
   ```bash
   npm run build
   ```

3. **Serve the `dist/` folder** using a static file server (nginx, Apache, or any static hosting)

### Example: Serving Frontend with Python (Simple)

```bash
cd frontend-dashboard
npm run build
cd dist
python -m http.server 3001
```

### Example: Using nginx (Recommended)

```nginx
server {
    listen 80;
    server_name your-domain.com;
    root /path/to/frontend-dashboard/dist;
    
    location / {
        try_files $uri $uri/ /index.html;
    }
}
```

---

## All Commands Summary

### Backend Commands

| Action | Command |
|--------|---------|
| Create venv | `python -m venv venv` |
| Activate venv (Linux/Mac) | `source venv/bin/activate` |
| Activate venv (Windows PS) | `.\venv\Scripts\Activate.ps1` |
| Install dependencies | `pip install -r requirements.txt` |
| Initialize database | `python seed.py` |
| Run dev server | `uvicorn app.main:app --reload --host 0.0.0.0 --port 8000` |
| Run production | `uvicorn app.main:app --host 0.0.0.0 --port 8000 --workers 4` |

### Frontend Dashboard Commands

| Action | Command |
|--------|---------|
| Install dependencies | `npm install` |
| Run dev server | `npm run dev` |
| Build production | `npm run build` |
| Preview production | `npm run preview` |

### Frontend Public Commands

| Action | Command |
|--------|---------|
| Install dependencies | `npm install` |
| Run dev server | `npm run dev` |
| Build production | `npm run build` |
| Preview production | `npm run preview` |

---

## Scoring System

### Deductions (Configurable in `.env`)
- **تجويد (Tajweed)**: -2 points per error
- **خطأ (Error)**: -5 points per error  
- **شكّة (Hesitation)**: -1 point per hesitation

### Rules
1. Each candidate must be assigned exactly 3 judges
2. Each judge scores independently
3. Scores are locked upon submission
4. Final score = Average of 3 judges' scores
5. Candidate is marked COMPLETED when all 3 judges finish

---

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
│   ├── data/             # SQLite database (created on first run)
│   ├── uploads/          # Uploaded files
│   ├── seed.py           # Database seeder
│   ├── requirements.txt
│   └── .env.example
├── frontend-dashboard/   # Admin & Judge dashboard
│   ├── src/
│   ├── .env.example
│   └── package.json
├── frontend-public/      # Public registration portal
│   ├── src/
│   ├── .env.example
│   └── package.json
└── README.md
```

---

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

---

## Environment Variables

### Backend (`backend/.env`)

| Variable | Description | Default |
|----------|-------------|---------|
| SECRET_KEY | JWT signing key | (required - change!) |
| DEBUG | Enable debug mode | false |
| DATABASE_URL | SQLite database path | sqlite:///./data/quran_competition.db |
| CORS_ORIGINS | Allowed origins (comma-separated) | http://localhost:5173,http://localhost:5174 |
| PORT | Server port | 8000 |
| HOST | Server host | 0.0.0.0 |
| WORKERS | Uvicorn workers | 1 |
| LOG_LEVEL | Logging level | info |
| SMTP_HOST | Email server | smtp.gmail.com |
| SMTP_PORT | Email port | 587 |
| SMTP_USER | Email username | (optional) |
| SMTP_PASSWORD | Email password | (optional) |
| TAJWEED_DEDUCTION | Points per tajweed error | 2 |
| ERROR_DEDUCTION | Points per error | 5 |
| HESITATION_DEDUCTION | Points per hesitation | 1 |

### Frontend (`frontend-*/.env`)

| Variable | Description | Default |
|----------|-------------|---------|
| VITE_API_URL | Backend API URL | http://localhost:8000 |

---

## Troubleshooting

### Backend won't start
- Ensure Python 3.11+ is installed: `python --version`
- Ensure venv is activated (you should see `(venv)` in your prompt)
- Check if port 8000 is already in use

### Frontend can't connect to backend
- Verify backend is running at the URL specified in `VITE_API_URL`
- Check CORS_ORIGINS includes your frontend URL
- Ensure no firewall is blocking the connection

### Database errors
- Delete `backend/data/` folder and re-run `python seed.py`

---

## License

MIT License - Free to use for Quran competitions and educational purposes.

---

بارك الله فيكم - May Allah bless you
