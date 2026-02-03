import axios from 'axios';
import type {
  AuthResponse,
  LoginCredentials,
  User,
  Category,
  CategoryCreate,
  Candidate,
  CandidateJudgeView,
  Score,
  ScoreCreate,
  ScoringConfig,
  JudgeAssignment,
  AuditLog,
  ResultEntry,
} from './types';

const API_URL = import.meta.env.VITE_API_URL || 'http://localhost:8000';

const api = axios.create({
  baseURL: API_URL,
  headers: {
    'Content-Type': 'application/json',
  },
});

// Add auth token to requests
api.interceptors.request.use((config) => {
  const token = localStorage.getItem('token');
  if (token) {
    config.headers.Authorization = `Bearer ${token}`;
  }
  return config;
});

// Handle 401 errors
api.interceptors.response.use(
  (response) => response,
  (error) => {
    if (error.response?.status === 401) {
      localStorage.removeItem('token');
      localStorage.removeItem('user');
      window.location.href = '/login';
    }
    return Promise.reject(error);
  }
);

// Auth API
export const authApi = {
  login: async (credentials: LoginCredentials): Promise<AuthResponse> => {
    const response = await api.post('/auth/login', credentials);
    return response.data;
  },
  
  getCurrentUser: async (): Promise<User> => {
    const response = await api.get('/auth/me');
    return response.data;
  },
};

// Admin API
export const adminApi = {
  // Users
  getUsers: async (): Promise<User[]> => {
    const response = await api.get('/admin/users');
    return response.data;
  },
  
  createUser: async (data: { name: string; email: string; password: string; role: string }): Promise<User> => {
    const response = await api.post('/admin/users', data);
    return response.data;
  },
  
  updateUser: async (id: string, data: Partial<User & { password?: string }>): Promise<User> => {
    const response = await api.put(`/admin/users/${id}`, data);
    return response.data;
  },
  
  deleteUser: async (id: string): Promise<void> => {
    await api.delete(`/admin/users/${id}`);
  },
  
  getJudges: async (): Promise<User[]> => {
    const response = await api.get('/admin/judges');
    return response.data;
  },
  
  // Categories
  getCategories: async (): Promise<Category[]> => {
    const response = await api.get('/admin/categories');
    return response.data;
  },
  
  createCategory: async (data: CategoryCreate): Promise<Category> => {
    const response = await api.post('/admin/categories', data);
    return response.data;
  },
  
  updateCategory: async (id: number, data: Partial<CategoryCreate>): Promise<Category> => {
    const response = await api.put(`/admin/categories/${id}`, data);
    return response.data;
  },
  
  deleteCategory: async (id: number): Promise<void> => {
    await api.delete(`/admin/categories/${id}`);
  },
  
  // Candidates
  getCandidates: async (status?: string, categoryId?: number): Promise<Candidate[]> => {
    const params = new URLSearchParams();
    if (status) params.append('status_filter', status);
    if (categoryId) params.append('category_id', categoryId.toString());
    const response = await api.get(`/admin/candidates?${params}`);
    return response.data;
  },

  createCandidate: async (formData: FormData): Promise<Candidate> => {
    const response = await api.post('/admin/candidates', formData, {
      headers: { 'Content-Type': 'multipart/form-data' },
    });
    return response.data;
  },
  
  getCandidate: async (id: number): Promise<Candidate> => {
    const response = await api.get(`/admin/candidates/${id}`);
    return response.data;
  },
  
  updateCandidate: async (id: number, data: Partial<Candidate>): Promise<Candidate> => {
    const response = await api.put(`/admin/candidates/${id}`, data);
    return response.data;
  },
  
  deleteCandidate: async (id: number): Promise<void> => {
    await api.delete(`/admin/candidates/${id}`);
  },
  
  approveCandidate: async (id: number): Promise<Candidate> => {
    const response = await api.post(`/admin/candidates/${id}/approve`);
    return response.data;
  },
  
  reopenCandidate: async (id: number, reason?: string): Promise<Candidate> => {
    const response = await api.post(`/admin/candidates/${id}/reopen`, { reason });
    return response.data;
  },
  
  // Judge assignments
  assignJudges: async (data: JudgeAssignment): Promise<void> => {
    await api.post('/admin/assign-judges', data);
  },
  
  // Results
  getResults: async (categoryId?: number, sort?: string): Promise<ResultEntry[]> => {
    const params = new URLSearchParams();
    if (categoryId) params.append('category_id', categoryId.toString());
    if (sort) params.append('sort', sort);
    const response = await api.get(`/admin/results?${params}`);
    return response.data;
  },
  
  exportResultsCSV: async (categoryId?: number): Promise<void> => {
    const params = new URLSearchParams();
    if (categoryId) params.append('category_id', categoryId.toString());
    const response = await api.get(`/admin/results/export/csv?${params}`, {
      responseType: 'blob'
    });
    
    // Create download link
    const url = window.URL.createObjectURL(new Blob([response.data]));
    const link = document.createElement('a');
    link.href = url;
    const contentDisposition = response.headers['content-disposition'];
    const filename = contentDisposition 
      ? contentDisposition.split('filename=')[1]?.replace(/"/g, '') 
      : `rezultatet_${new Date().toISOString().split('T')[0]}.csv`;
    link.setAttribute('download', filename);
    document.body.appendChild(link);
    link.click();
    link.remove();
    window.URL.revokeObjectURL(url);
  },
  
  exportResultsPDF: async (categoryId?: number): Promise<void> => {
    const params = new URLSearchParams();
    if (categoryId) params.append('category_id', categoryId.toString());
    const response = await api.get(`/admin/results/export/pdf?${params}`, {
      responseType: 'blob'
    });
    
    // Create download link
    const url = window.URL.createObjectURL(new Blob([response.data], { type: 'application/pdf' }));
    const link = document.createElement('a');
    link.href = url;
    const contentDisposition = response.headers['content-disposition'];
    const filename = contentDisposition 
      ? contentDisposition.split('filename=')[1]?.replace(/"/g, '') 
      : `rezultatet_${new Date().toISOString().split('T')[0]}.pdf`;
    link.setAttribute('download', filename);
    document.body.appendChild(link);
    link.click();
    link.remove();
    window.URL.revokeObjectURL(url);
  },
  
  // Audit logs
  getAuditLogs: async (skip = 0, limit = 100): Promise<AuditLog[]> => {
    const response = await api.get(`/admin/audit-logs?skip=${skip}&limit=${limit}`);
    return response.data;
  },
  
  exportAuditLogsCSV: async (skip = 0, limit = 1000): Promise<void> => {
    const params = new URLSearchParams();
    params.append('skip', skip.toString());
    params.append('limit', limit.toString());
    const response = await api.get(`/admin/audit-logs/export/csv?${params}`, {
      responseType: 'blob'
    });
    
    // Create download link
    const url = window.URL.createObjectURL(new Blob([response.data]));
    const link = document.createElement('a');
    link.href = url;
    const contentDisposition = response.headers['content-disposition'];
    const filename = contentDisposition 
      ? contentDisposition.split('filename=')[1]?.replace(/"/g, '') 
      : `audit_logs_${new Date().toISOString().split('T')[0]}.csv`;
    link.setAttribute('download', filename);
    document.body.appendChild(link);
    link.click();
    link.remove();
    window.URL.revokeObjectURL(url);
  },
  
  exportAuditLogsPDF: async (skip = 0, limit = 1000): Promise<void> => {
    const params = new URLSearchParams();
    params.append('skip', skip.toString());
    params.append('limit', limit.toString());
    const response = await api.get(`/admin/audit-logs/export/pdf?${params}`, {
      responseType: 'blob'
    });
    
    // Create download link
    const url = window.URL.createObjectURL(new Blob([response.data], { type: 'application/pdf' }));
    const link = document.createElement('a');
    link.href = url;
    const contentDisposition = response.headers['content-disposition'];
    const filename = contentDisposition 
      ? contentDisposition.split('filename=')[1]?.replace(/"/g, '') 
      : `audit_logs_${new Date().toISOString().split('T')[0]}.pdf`;
    link.setAttribute('download', filename);
    document.body.appendChild(link);
    link.click();
    link.remove();
    window.URL.revokeObjectURL(url);
  },
};

// Judge API
export const judgeApi = {
  getCandidates: async (): Promise<CandidateJudgeView[]> => {
    const response = await api.get('/judge/candidates');
    return response.data;
  },
  
  getCandidate: async (id: number): Promise<CandidateJudgeView> => {
    const response = await api.get(`/judge/candidates/${id}`);
    return response.data;
  },
  
  getScoringConfig: async (candidateId: number): Promise<ScoringConfig> => {
    const response = await api.get(`/judge/candidates/${candidateId}/scoring-config`);
    return response.data;
  },
  
  submitScore: async (candidateId: number, data: ScoreCreate): Promise<Score> => {
    const response = await api.post(`/judge/score/${candidateId}`, data);
    return response.data;
  },
  
  getMyScores: async (): Promise<Score[]> => {
    const response = await api.get('/judge/scores');
    return response.data;
  },
};

export default api;
