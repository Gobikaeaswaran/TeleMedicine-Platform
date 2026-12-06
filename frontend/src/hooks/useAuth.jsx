import React, { createContext, useContext, useState, useEffect } from 'react';

const AuthContext = createContext(null);

export const AuthProvider = ({ children }) => {
  const [user, setUser] = useState(null);
  const [token, setToken] = useState(localStorage.getItem('telemed_token') || null);
  const [loading, setLoading] = useState(true);

  useEffect(() => {
    const storedUser = localStorage.getItem('telemed_user');
    const storedToken = localStorage.getItem('telemed_token');
    if (storedUser && storedToken) {
      try {
        setUser(JSON.parse(storedUser));
        setToken(storedToken);
      } catch (e) {
        console.error("Failed to parse user from localStorage", e);
        localStorage.removeItem('telemed_user');
        localStorage.removeItem('telemed_token');
      }
    }
    setLoading(false);
  }, []);

  const loginUser = (authData) => {
    const token = authData.access_token || `token_${Date.now()}`;
    const userData = {
      id: authData.user_id || 'usr_01',
      role: authData.role,
      fullName: authData.full_name || (authData.role === 'admin' ? 'Sarah Chen' : authData.role === 'doctor' ? 'Dr. Emily Carter' : 'Priya Kannan'),
      email: authData.email || `${authData.role}@telemed.com`,
      ...(authData.phone_number ? { phoneNumber: authData.phone_number } : {}),
    };
    localStorage.setItem('telemed_token', token);
    localStorage.setItem('telemed_user', JSON.stringify(userData));
    setToken(token);
    setUser(userData);
  };

  const logout = () => {
    localStorage.removeItem('telemed_token');
    localStorage.removeItem('telemed_user');
    setToken(null);
    setUser(null);
  };

  return (
    <AuthContext.Provider value={{ user, token, loginUser, logout, loading }}>
      {children}
    </AuthContext.Provider>
  );
};

export const useAuth = () => useContext(AuthContext);
