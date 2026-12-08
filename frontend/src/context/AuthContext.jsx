import React, { createContext, useContext, useState, useEffect } from 'react';

const AuthContext = createContext(null);

const STORAGE_KEY = 'swiftparcel_auth';
const THEME_KEY = 'swiftparcel_theme';

export function AuthProvider({ children }) {
  const [auth, setAuth] = useState(() => {
    try {
      const saved = localStorage.getItem(STORAGE_KEY);
      if (saved) {
        const parsed = JSON.parse(saved);
        return {
          customer: parsed.customer || null,
          token: parsed.token || null,
          role: parsed.role || null,
        };
      }
    } catch {
      // Ignore malformed storage
    }
    return { customer: null, token: null, role: null };
  });

  const [theme, setTheme] = useState(() => localStorage.getItem(THEME_KEY) || 'obsidian');

  useEffect(() => {
    document.documentElement.setAttribute('data-theme', theme);
    localStorage.setItem(THEME_KEY, theme);
  }, [theme]);

  const toggleTheme = () => {
    setTheme((prev) => (prev === 'obsidian' ? 'solaris' : 'obsidian'));
  };

  const login = (customerData, jwtToken) => {
    const nextAuth = {
      customer: customerData,
      token: jwtToken,
      role: customerData?.role || 'customer',
    };
    setAuth(nextAuth);
    localStorage.setItem(STORAGE_KEY, JSON.stringify(nextAuth));
  };

  const logout = () => {
    setAuth({ customer: null, token: null, role: null });
    localStorage.removeItem(STORAGE_KEY);
  };

  return (
    <AuthContext.Provider
      value={{
        customer: auth.customer,
        token: auth.token,
        role: auth.role,
        login,
        logout,
        theme,
        toggleTheme,
      }}
    >
      {children}
    </AuthContext.Provider>
  );
}

export function useAuth() {
  const ctx = useContext(AuthContext);
  if (!ctx) {
    throw new Error('useAuth must be used inside an AuthProvider');
  }
  return ctx;
}
