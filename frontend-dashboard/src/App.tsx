import { Routes, Route, Navigate } from 'react-router-dom';
import { useAuth } from './context/AuthContext';
import Login from './pages/Login';
import AdminLayout from './layouts/AdminLayout';
import JudgeLayout from './layouts/JudgeLayout';

// Admin pages
import Dashboard from './pages/admin/Dashboard';
import Categories from './pages/admin/Categories';
import Candidates from './pages/admin/Candidates';
import CandidateDetail from './pages/admin/CandidateDetail';
import Users from './pages/admin/Users';
import Results from './pages/admin/Results';
import AuditLogs from './pages/admin/AuditLogs';

// Judge pages
import JudgeDashboard from './pages/judge/JudgeDashboard';
import ScoringPage from './pages/judge/ScoringPage';
import MyScores from './pages/judge/MyScores';

function App() {
  const { user, isLoading, isAdmin, isJudge } = useAuth();

  if (isLoading) {
    return (
      <div className="loading-container" style={{ height: '100vh' }}>
        <div className="spinner"></div>
        <span>جاري التحميل...</span>
      </div>
    );
  }

  return (
    <Routes>
      {/* Public route */}
      <Route
        path="/login"
        element={user ? <Navigate to="/" replace /> : <Login />}
      />

      {/* Admin routes */}
      {isAdmin && (
        <Route path="/" element={<AdminLayout />}>
          <Route index element={<Dashboard />} />
          <Route path="categories" element={<Categories />} />
          <Route path="candidates" element={<Candidates />} />
          <Route path="candidates/:id" element={<CandidateDetail />} />
          <Route path="users" element={<Users />} />
          <Route path="results" element={<Results />} />
          <Route path="audit-logs" element={<AuditLogs />} />
        </Route>
      )}

      {/* Judge routes */}
      {isJudge && (
        <Route path="/" element={<JudgeLayout />}>
          <Route index element={<JudgeDashboard />} />
          <Route path="score/:id" element={<ScoringPage />} />
          <Route path="my-scores" element={<MyScores />} />
        </Route>
      )}

      {/* Fallback */}
      <Route path="*" element={<Navigate to={user ? "/" : "/login"} replace />} />
    </Routes>
  );
}

export default App;
