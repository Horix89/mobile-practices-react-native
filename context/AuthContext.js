import { createContext, useContext, useEffect, useState } from 'react';
import * as SecureStore from 'expo-secure-store';

export const AuthContext = createContext(null);

export function AuthProvider({ children }) {
  const [user, setUser] = useState(null);
  const [loading, setLoading] = useState(true);

  useEffect(() => {
    const restoreSession = async () => {
      try {
        const token = await SecureStore.getItemAsync('token');
        if (token) {
          setUser({ username: 'usuario' });
        }
      } catch {
        // no session to restore
      } finally {
        setLoading(false);
      }
    };
    restoreSession();
  }, []);

  const login = (username) => {
    setUser({ username });
  };

  const logout = async () => {
    try {
      await SecureStore.deleteItemAsync('token');
    } catch {
      // ignore
    }
    setUser(null);
  };

  return (
    <AuthContext.Provider value={{ user, loading, login, logout }}>
      {children}
    </AuthContext.Provider>
  );
}
