import axios from 'axios';

const API_URL = import.meta.env.VITE_API_URL || 'http://localhost:5000/api';
export const TOKEN_STORAGE_KEY = 'voice_query_auth_token';

export const apiClient = axios.create({
  baseURL: API_URL,
});

apiClient.interceptors.request.use((config) => {
  const token = localStorage.getItem(TOKEN_STORAGE_KEY);
  if (token) {
    config.headers.Authorization = `Bearer ${token}`;
  }
  return config;
});

export interface UserAccount {
  id: number;
  name: string;
  email: string;
  bio: string;
  role: string;
  created_at: string;
  last_login_at: string;
}

export interface QueryHistoryItem {
  id: number;
  question: string;
  sql_query: string;
  summary: string;
  row_count: number;
  created_at: string;
}

export interface UserProfileResponse {
  user: UserAccount;
  stats: {
    totalQueries: number;
    queriesLast7Days: number;
    totalRowsAnalyzed: number;
  };
  recentQueries: QueryHistoryItem[];
}

export interface AuthResponse {
  user: UserAccount;
  token: string;
}

export const signup = async (payload: { name: string; password: string; email?: string }): Promise<AuthResponse> => {
  const response = await apiClient.post('/auth/signup', payload);
  return response.data;
};

export const login = async (payload: { name: string; password: string }): Promise<AuthResponse> => {
  const response = await apiClient.post('/auth/login', payload);
  return response.data;
};

export const fetchCurrentUser = async (): Promise<{ user: UserAccount }> => {
  const response = await apiClient.get('/auth/me');
  return response.data;
};

export const fetchUserProfile = async (): Promise<UserProfileResponse> => {
  const response = await apiClient.get('/auth/profile');
  return response.data;
};

export const updateProfile = async (payload: {
  name?: string;
  email?: string;
  bio?: string;
  role?: string;
}): Promise<AuthResponse> => {
  const response = await apiClient.put('/auth/profile', payload);
  return response.data;
};

export const changePassword = async (payload: {
  currentPassword: string;
  newPassword: string;
}): Promise<{ success: boolean; message: string }> => {
  const response = await apiClient.put('/auth/password', payload);
  return response.data;
};

export const deleteHistoryItem = async (id: number): Promise<void> => {
  await apiClient.delete(`/auth/history/${id}`);
};

export const clearHistory = async (): Promise<void> => {
  await apiClient.delete('/auth/history');
};

export const sendQuery = async (question: string) => {
  const response = await apiClient.post('/query', { question });
  return response.data;
};

export const transcribeAudio = async (audioBlob: Blob) => {
  const formData = new FormData();
  formData.append('audio', audioBlob, 'recording.webm');

  const response = await apiClient.post('/speech/transcribe', formData, {
    headers: { 'Content-Type': 'multipart/form-data' },
  });
  return response.data;
};
