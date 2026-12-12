import axios from 'axios';

const API_BASE_URL = (import.meta.env.VITE_API_URL || '/api').replace(/\/+$/, '');
const TOKEN_KEY = 'devconnect_token';
const USER_KEY = 'devconnect_user';

export function getStoredToken() {
  return localStorage.getItem(TOKEN_KEY) || sessionStorage.getItem(TOKEN_KEY);
}

export function getStoredUser() {
  try {
    const raw = localStorage.getItem(USER_KEY) || sessionStorage.getItem(USER_KEY);
    return raw ? JSON.parse(raw) : null;
  } catch {
    return null;
  }
}

export function saveStoredAuth(token, user, rememberMe = true) {
  clearStoredAuth();
  const target = rememberMe ? localStorage : sessionStorage;
  target.setItem(TOKEN_KEY, token);
  target.setItem(USER_KEY, JSON.stringify(user));
}

export function updateStoredUser(user) {
  const target = localStorage.getItem(TOKEN_KEY) ? localStorage : sessionStorage;
  target.setItem(USER_KEY, JSON.stringify(user));
}

export function clearStoredAuth() {
  localStorage.removeItem(TOKEN_KEY);
  localStorage.removeItem(USER_KEY);
  sessionStorage.removeItem(TOKEN_KEY);
  sessionStorage.removeItem(USER_KEY);
}

export function getGoogleAuthUrl() {
  const raw = import.meta.env.VITE_API_URL;
  if (!raw || raw.startsWith('/')) {
    return '/oauth2/authorization/google';
  }
  const backendOrigin = raw.replace(/\/+$/, '').replace(/\/api$/, '');
  return `${backendOrigin}/oauth2/authorization/google`;
}

const apiClient = axios.create({
  baseURL: API_BASE_URL,
  timeout: 45000,
  headers: {
    'Content-Type': 'application/json',
  },
});

apiClient.interceptors.request.use((config) => {
  const token = getStoredToken();
  if (token) {
    config.headers.Authorization = `Bearer ${token}`;
  }
  return config;
});

apiClient.interceptors.response.use(
  (response) => response,
  (error) => {
    if (error.response?.status === 401 && !error.config?.url?.includes('/auth/')) {
      clearStoredAuth();
      if (
        window.location.pathname !== '/login' &&
        window.location.pathname !== '/register' &&
        window.location.pathname !== '/oauth2/callback'
      ) {
        window.location.href = '/login';
      }
    }
    return Promise.reject(error);
  }
);

export function getErrorMessage(err, fallback = 'Something went wrong') {
  if (err?.code === 'ECONNABORTED' || err?.message?.toLowerCase().includes('timeout')) {
    return 'Request timed out while waiting for the server. Please try again.';
  }
  if (!err?.response) {
    return 'Unable to reach the server. Please check your connection or retry in a moment.';
  }
  const data = err.response.data;
  if (!data || typeof data !== 'object') {
    return fallback;
  }
  if (data.fieldErrors && typeof data.fieldErrors === 'object') {
    const firstMsg = Object.values(data.fieldErrors)[0];
    if (firstMsg) return String(firstMsg);
  }
  return data.message || fallback;
}

export default apiClient;
