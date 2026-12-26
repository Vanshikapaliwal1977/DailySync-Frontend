import axios from 'axios';

const API_URL = import.meta.env.VITE_API_URL || '/api';
export const TOKEN_KEY = 'dailysync_token';
export const USER_KEY = 'dailysync_user';

const readStored = (key) => localStorage.getItem(key) || sessionStorage.getItem(key);

// "Keep me logged in" stores the token in localStorage; otherwise it lives in
// sessionStorage and disappears when the browser closes.
export const tokenStore = {
  get: () => readStored(TOKEN_KEY),
  getUser: () => {
    try {
      const raw = readStored(USER_KEY);
      return raw ? JSON.parse(raw) : null;
    } catch {
      return null;
    }
  },
  set: (token, remember = true, user = null) => {
    localStorage.removeItem(TOKEN_KEY);
    sessionStorage.removeItem(TOKEN_KEY);
    localStorage.removeItem(USER_KEY);
    sessionStorage.removeItem(USER_KEY);
    const store = remember ? localStorage : sessionStorage;
    store.setItem(TOKEN_KEY, token);
    if (user) store.setItem(USER_KEY, JSON.stringify(user));
  },
  setUser: (user) => {
    if (!user) return;
    const store = localStorage.getItem(TOKEN_KEY) ? localStorage : sessionStorage;
    store.setItem(USER_KEY, JSON.stringify(user));
  },
  clear: () => {
    localStorage.removeItem(TOKEN_KEY);
    sessionStorage.removeItem(TOKEN_KEY);
    localStorage.removeItem(USER_KEY);
    sessionStorage.removeItem(USER_KEY);
  },
};

const api = axios.create({
  baseURL: API_URL,
  timeout: 30000,
  headers: {
    'Content-Type': 'application/json',
  },
});

api.interceptors.request.use((config) => {
  const token = tokenStore.get();
  if (token) {
    config.headers.Authorization = `Bearer ${token}`;
  }
  return config;
});

api.interceptors.response.use(
  (response) => response,
  (error) => {
    if (error.response?.status === 401) {
      tokenStore.clear();
    }
    return Promise.reject(error);
  }
);

export const errorMessage = (err, fallback = 'Something went wrong. Try again.') => {
  if (!err?.response) return navigator.onLine ? fallback : "You're offline. Check your connection.";
  return err.response?.data?.message || fallback;
};

export default api;
