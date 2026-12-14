/**
 * AuthContext — Global authentication state for GuestVoice.
 *
 * Stores JWT in localStorage under key 'guestvoice_token'.
 * Decodes the token payload to extract user info (no extra API call needed).
 *
 * Usage:
 *   const { user, token, login, logout, isAuthenticated } = useAuth();
 */

import { createContext, useContext, useState } from 'react';

const AuthContext = createContext(null);

/** Decode JWT payload without a library (base64url decode middle segment) and verify expiry. */
function decodeToken(token) {
  try {
    const parts = token.split('.');
    if (parts.length !== 3) return null;
    const base64 = parts[1].replace(/-/g, '+').replace(/_/g, '/');
    const payload = JSON.parse(atob(base64));
    if (payload.exp && Date.now() >= payload.exp * 1000) {
      return null;
    }
    if (!payload.sub || !payload.email) {
      return null;
    }
    return {
      id: payload.sub,
      email: payload.email,
      name: payload.name,
      provider: payload.provider || 'local',
    };
  } catch {
    return null;
  }
}

export function AuthProvider({ children }) {
  const [token, setToken] = useState(() => {
    const t = localStorage.getItem('guestvoice_token');
    if (t && !decodeToken(t)) {
      localStorage.removeItem('guestvoice_token');
      return null;
    }
    return t;
  });
  const [user, setUser] = useState(() => {
    const t = localStorage.getItem('guestvoice_token');
    return t ? decodeToken(t) : null;
  });

  /** Called after successful login or register — saves token + decodes user. */
  function login(newToken) {
    const decoded = decodeToken(newToken);
    if (!decoded) return;
    localStorage.setItem('guestvoice_token', newToken);
    setToken(newToken);
    setUser(decoded);
  }

  /** Clears session — token and user removed from memory and storage. */
  function logout() {
    localStorage.removeItem('guestvoice_token');
    setToken(null);
    setUser(null);
  }

  return (
    <AuthContext.Provider value={{
      token,
      user,
      login,
      logout,
      isAuthenticated: !!token && !!user,
    }}>
      {children}
    </AuthContext.Provider>
  );
}

/** Hook to access auth context from any component. */
export function useAuth() {
  return useContext(AuthContext);
}
