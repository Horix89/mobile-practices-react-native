import { createContext, useContext, useEffect, useState } from 'react';
import * as SecureStore from 'expo-secure-store';
import { desregistrarTareaBackground } from '../tasks/backgroundNotificationsTask';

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
    // Desregistramos la tarea background antes de limpiar la sesión,
    // para que el SO no siga chequeando novedades sin usuario activo
    await desregistrarTareaBackground();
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
