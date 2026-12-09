import axios from 'axios';

const API_BASE_URL = import.meta.env.VITE_API_URL || '/api';

const apiClient = axios.create({
  baseURL: API_BASE_URL,
  headers: {
    'Content-Type': 'application/json',
  },
});

apiClient.interceptors.request.use((config) => {
  const token = localStorage.getItem('devconnect_token');
  if (token) {
    config.headers.Authorization = `Bearer ${token}`;
  }
  return config;
});

apiClient.interceptors.response.use(
  (response) => response,
  (error) => {
    if (error.response?.status === 401 && !error.config?.url?.includes('/auth/')) {
      localStorage.removeItem('devconnect_token');
      localStorage.removeItem('devconnect_user');
      if (window.location.pathname !== '/login' && window.location.pathname !== '/register') {
        window.location.href = '/login';
      }
    }
    return Promise.reject(error);
  }
);

export function getErrorMessage(err, fallback = 'Something went wrong') {
  const data = err?.response?.data;
  if (!data) return fallback;
  if (data.fieldErrors && typeof data.fieldErrors === 'object') {
    const first = Object.entries(data.fieldErrors)[0];
    if (first) return `${first[0]}: ${first[1]}`;
  }
  return data.message || fallback;
}

export default apiClient;
