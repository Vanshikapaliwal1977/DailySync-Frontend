import { createContext, useCallback, useContext, useEffect, useState } from 'react';
import api, { tokenStore } from '../services/api';

const AuthContext = createContext(null);

const clearAppCaches = () => {
  try {
    for (let i = localStorage.length - 1; i >= 0; i -= 1) {
      const key = localStorage.key(i);
      if (
        key &&
        (key.startsWith('dailysync_workspaces_') || key.startsWith('dailysync_tasks_'))
      ) {
        localStorage.removeItem(key);
      }
    }
  } catch {
    // Ignore storage errors
  }
};

export function AuthProvider({ children }) {
  const [token, setToken] = useState(() => tokenStore.get());
  const [user, setUser] = useState(() => (tokenStore.get() ? tokenStore.getUser() : null));
  // Only block with <Boot /> if a token exists without a cached user profile.
  const [loading, setLoading] = useState(() => Boolean(tokenStore.get() && !tokenStore.getUser()));

  const verifySession = useCallback(async () => {
    const savedToken = tokenStore.get();
    if (!savedToken) {
      setUser(null);
      setToken(null);
      setLoading(false);
      return;
    }

    try {
      const { data } = await api.get('/auth/me');
      tokenStore.setUser(data.user);
      setUser(data.user);
      setToken(savedToken);
    } catch (err) {
      // Only log out on an explicit 401; keep cached session during cold starts or offline
      if (err?.response?.status === 401) {
        tokenStore.clear();
        clearAppCaches();
        setUser(null);
        setToken(null);
      }
    } finally {
      setLoading(false);
    }
  }, []);

  useEffect(() => {
    verifySession();
  }, [verifySession]);

  const login = async (email, password, remember = true) => {
    const { data } = await api.post('/auth/login', { email, password });
    tokenStore.set(data.token, remember, data.user);
    setToken(data.token);
    setUser(data.user);
    return data.user;
  };

  const register = async (name, email, password) => {
    const { data } = await api.post('/auth/register', { name, email, password });
    tokenStore.set(data.token, true, data.user);
    setToken(data.token);
    setUser(data.user);
    return data.user;
  };

  const logout = async () => {
    try {
      await api.post('/auth/logout');
    } catch {
      // Proceed with client-side token cleanup even if request fails
    } finally {
      tokenStore.clear();
      clearAppCaches();
      setToken(null);
      setUser(null);
    }
  };

  return (
    <AuthContext.Provider value={{ user, token, loading, login, register, logout }}>
      {children}
    </AuthContext.Provider>
  );
}

export function useAuth() {
  const ctx = useContext(AuthContext);
  if (!ctx) {
    throw new Error('useAuth must be used within an AuthProvider');
  }
  return ctx;
}
