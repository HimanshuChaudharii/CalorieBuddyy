import { createContext, useCallback, useContext, useEffect, useState } from 'react';
import api from '../api/client';
import { useTheme } from './ThemeContext';

const AuthContext = createContext(null);

export function AuthProvider({ children }) {
  const [user, setUser] = useState(null);
  const [goals, setGoals] = useState(null);
  const [loading, setLoading] = useState(true);
  const { setTheme } = useTheme();

  const loadSession = useCallback(async () => {
    const token = localStorage.getItem('nutriscan_token');
    if (!token) {
      setLoading(false);
      return;
    }
    try {
      const { data } = await api.get('/api/auth/me');
      setUser(data.user);
      setGoals(data.goals);
    } catch {
      localStorage.removeItem('nutriscan_token');
      setUser(null);
      setGoals(null);
    } finally {
      setLoading(false);
    }
  }, [setTheme]);

  useEffect(() => {
    loadSession();
  }, [loadSession]);

  const login = async (email, password) => {
    const { data } = await api.post('/api/auth/login', { email, password });
    localStorage.setItem('nutriscan_token', data.access_token);
    setUser(data.user);
    setGoals(data.goals);
    return data;
  };

  const register = async (payload) => {
    const { data } = await api.post('/api/auth/register', payload);
    localStorage.setItem('nutriscan_token', data.access_token);
    setUser(data.user);
    setGoals(data.goals);
    return data;
  };

  const logout = async () => {
    try {
      await api.post('/api/auth/logout');
    } catch {
      // ignore network error on logout
    }
    localStorage.removeItem('nutriscan_token');
    setUser(null);
    setGoals(null);
  };

  const updateUserState = (nextUser, nextGoals) => {
    if (nextUser) setUser(nextUser);
    if (nextGoals) setGoals(nextGoals);
  };

  return (
    <AuthContext.Provider
      value={{
        user,
        goals,
        loading,
        login,
        register,
        logout,
        refreshSession: loadSession,
        updateUserState,
      }}
    >
      {children}
    </AuthContext.Provider>
  );
}

export function useAuth() {
  return useContext(AuthContext);
}
