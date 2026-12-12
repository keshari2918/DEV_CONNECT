import { createContext, useCallback, useContext, useEffect, useState } from 'react';
import apiClient, {
  clearStoredAuth,
  getStoredToken,
  getStoredUser,
  saveStoredAuth,
  updateStoredUser,
} from '../api/client';

const AuthContext = createContext(null);

export function AuthProvider({ children }) {
  const [user, setUser] = useState(() => getStoredUser());
  const [token, setToken] = useState(() => getStoredToken());
  const [loading, setLoading] = useState(Boolean(getStoredToken()));

  const logout = useCallback(() => {
    clearStoredAuth();
    setToken(null);
    setUser(null);
  }, []);

  const refreshProfile = useCallback(async () => {
    const existingToken = getStoredToken();
    if (!existingToken) {
      setLoading(false);
      return;
    }
    try {
      const { data } = await apiClient.get('/users/me');
      updateStoredUser(data);
      setUser(data);
    } catch (err) {
      if (err?.response?.status === 401 || err?.response?.status === 403 || !getStoredUser()) {
        logout();
      }
    } finally {
      setLoading(false);
    }
  }, [logout]);

  useEffect(() => {
    refreshProfile();
  }, [refreshProfile]);

  const login = async (email, password, rememberMe = true) => {
    const normalizedEmail = email.trim().toLowerCase();
    const { data } = await apiClient.post('/auth/login', {
      email: normalizedEmail,
      password,
    });
    if (!data?.token || !data?.user) {
      throw new Error('Invalid authentication response from server');
    }
    saveStoredAuth(data.token, data.user, rememberMe);
    setToken(data.token);
    setUser(data.user);
    return data.user;
  };

  const register = async (name, email, password, role) => {
    const { data } = await apiClient.post('/auth/register', {
      name: name.trim(),
      email: email.trim().toLowerCase(),
      password,
      role,
    });
    if (!data?.token || !data?.user) {
      throw new Error('Invalid registration response from server');
    }
    saveStoredAuth(data.token, data.user, true);
    setToken(data.token);
    setUser(data.user);
    return data.user;
  };

  const completeOAuthLogin = useCallback(
    async (oauthToken) => {
      if (!oauthToken) {
        throw new Error('Missing authentication token');
      }
      saveStoredAuth(oauthToken, null, true);
      setToken(oauthToken);
      try {
        const { data } = await apiClient.get('/users/me');
        saveStoredAuth(oauthToken, data, true);
        setUser(data);
        return data;
      } catch (err) {
        logout();
        throw err;
      }
    },
    [logout]
  );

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
        completeOAuthLogin,
        logout,
        refreshProfile,
        setUser: (u) => {
          updateStoredUser(u);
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
