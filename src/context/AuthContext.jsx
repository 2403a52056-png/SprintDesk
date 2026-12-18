import { createContext, useCallback, useContext, useEffect, useState } from 'react';
import api, { setInMemoryToken } from '../services/api.js';

const AuthContext = createContext(null);

export function AuthProvider({ children }) {
  const [user, setUser] = useState(null);
  const [loading, setLoading] = useState(true);
  const [hasUsers, setHasUsers] = useState(true);
  const [demoAccounts, setDemoAccounts] = useState([]);

  const checkBootstrap = useCallback(async () => {
    try {
      const res = await api.get('/auth/bootstrap-status');
      setHasUsers(Boolean(res.data?.hasUsers));
      setDemoAccounts(res.data?.demoAccounts || []);
    } catch {
      setHasUsers(true);
      setDemoAccounts([]);
    }
  }, []);

  const loadSession = useCallback(async () => {
    setLoading(true);
    try {
      await checkBootstrap();
      const res = await api.get('/auth/me');
      setUser(res.data?.user || null);
    } catch {
      setUser(null);
      setInMemoryToken(null);
    } finally {
      setLoading(false);
    }
  }, [checkBootstrap]);

  useEffect(() => {
    loadSession();
  }, [loadSession]);

  const login = async (email, password) => {
    const res = await api.post('/auth/login', { email, password });
    setInMemoryToken(res.data.token);
    setUser(res.data.user);
    setHasUsers(true);
    await checkBootstrap();
    return res.data;
  };

  const register = async (payload) => {
    const res = await api.post('/auth/register', payload);
    setInMemoryToken(res.data.token);
    setUser(res.data.user);
    setHasUsers(true);
    await checkBootstrap();
    return res.data;
  };

  const bootstrapDemo = async (password) => {
    const res = await api.post('/auth/bootstrap-demo', { password });
    setInMemoryToken(res.data.token);
    setUser(res.data.user);
    setHasUsers(true);
    await checkBootstrap();
    return res.data;
  };

  const logout = async () => {
    try {
      await api.post('/auth/logout');
    } finally {
      setInMemoryToken(null);
      setUser(null);
      await checkBootstrap();
    }
  };

  const updateProfile = async (payload) => {
    const res = await api.put('/auth/profile', payload);
    setUser(res.data.user);
    return res.data;
  };

  return (
    <AuthContext.Provider
      value={{
        user,
        loading,
        hasUsers,
        demoAccounts,
        isAuthenticated: Boolean(user),
        isAdmin: user?.role === 'Admin',
        login,
        register,
        bootstrapDemo,
        logout,
        updateProfile,
        refreshSession: loadSession,
      }}
    >
      {children}
    </AuthContext.Provider>
  );
}

export function useAuth() {
  const ctx = useContext(AuthContext);
  if (!ctx) {
    throw new Error('useAuth must be used inside AuthProvider');
  }
  return ctx;
}
