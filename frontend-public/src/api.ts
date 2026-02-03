import axios from 'axios';

const API_URL = import.meta.env.VITE_API_URL || 'http://localhost:8000';

const api = axios.create({
  baseURL: API_URL,
  headers: {
    'Content-Type': 'application/json',
  },
});

// Types
export interface Category {
  id: number;
  name: string;
  min_age: number;
  max_age: number;
  max_score: number;
}

export interface RegistrationData {
  full_name: string;
  age: number;
  gender: 'MALE' | 'FEMALE';
  email: string;
  category_id: number;
  photo?: File;
  valid_id?: File;
}

export interface RegistrationResponse {
  id: number;
  full_name: string;
  status: string;
  created_at: string;
}

// API functions
export const getCategories = async (): Promise<Category[]> => {
  const response = await api.get('/public/categories');
  return response.data;
};

export const getCategoriesByAge = async (age: number): Promise<Category[]> => {
  const response = await api.get(`/public/categories/by-age/${age}`);
  return response.data;
};

export const registerCandidate = async (data: RegistrationData): Promise<RegistrationResponse> => {
  const formData = new FormData();
  formData.append('full_name', data.full_name);
  formData.append('age', data.age.toString());
  formData.append('gender', data.gender);
  formData.append('email', data.email);
  formData.append('category_id', data.category_id.toString());
  
  if (data.photo) {
    formData.append('photo', data.photo);
  }
  if (data.valid_id) {
    formData.append('valid_id', data.valid_id);
  }
  
  const response = await api.post('/public/register', formData, {
    headers: {
      'Content-Type': 'multipart/form-data',
    },
  });
  return response.data;
};

export const checkRegistrationStatus = async (candidateId: number): Promise<RegistrationResponse> => {
  const response = await api.get(`/public/registration-status/${candidateId}`);
  return response.data;
};

export default api;
