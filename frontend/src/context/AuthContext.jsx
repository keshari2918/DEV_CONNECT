import { createContext, useCallback, useContext, useEffect, useState } from 'react';
import apiClient from '../api/client';

const AuthContext = createContext(null);

export function AuthProvider({ children }) {
  const [user, setUser] = useState(() => {
    try {
      const raw = localStorage.getItem('devconnect_user');
      return raw ? JSON.parse(raw) : null;
    } catch {
      return null;
    }
  });
  const [token, setToken] = useState(() => localStorage.getItem('devconnect_token'));
  const [loading, setLoading] = useState(Boolean(localStorage.getItem('devconnect_token')));

  const saveAuth = useCallback((nextToken, nextUser) => {
    localStorage.setItem('devconnect_token', nextToken);
    localStorage.setItem('devconnect_user', JSON.stringify(nextUser));
    setToken(nextToken);
    setUser(nextUser);
  }, []);

  const logout = useCallback(() => {
    localStorage.removeItem('devconnect_token');
    localStorage.removeItem('devconnect_user');
    setToken(null);
    setUser(null);
  }, []);

  const refreshProfile = useCallback(async () => {
    if (!localStorage.getItem('devconnect_token')) {
      setLoading(false);
      return;
    }
    try {
      const { data } = await apiClient.get('/users/me');
      localStorage.setItem('devconnect_user', JSON.stringify(data));
      setUser(data);
    } catch {
      logout();
    } finally {
      setLoading(false);
    }
  }, [logout]);

  useEffect(() => {
    refreshProfile();
  }, [refreshProfile]);

  const login = async (email, password) => {
    const { data } = await apiClient.post('/auth/login', { email, password });
    saveAuth(data.token, data.user);
    return data.user;
  };

  const register = async (name, email, password, role) => {
    const { data } = await apiClient.post('/auth/register', { name, email, password, role });
    saveAuth(data.token, data.user);
    return data.user;
  };

  return (
    <AuthContext.Provider
      value={{
        user,
        token,
        loading,
        isAuthenticated: Boolean(token && user),
        isAdmin: user?.platformRole === 'ADMIN',
        canCreateProject: user?.platformRole === 'ADMIN' || user?.platformRole === 'TEAM_LEADER',
        login,
        register,
        logout,
        refreshProfile,
        setUser: (u) => {
          localStorage.setItem('devconnect_user', JSON.stringify(u));
          setUser(u);
        },
      }}
    >
      {children}
    </AuthContext.Provider>
  );
}

export function useAuth() {
  const ctx = useContext(AuthContext);
  if (!ctx) throw new Error('useAuth must be used inside AuthProvider');
  return ctx;
}
