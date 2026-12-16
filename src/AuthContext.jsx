import { createContext, useContext, useEffect, useState } from 'react';
import { api } from './api.js';

const Ctx = createContext(null);
export const useAuth = () => useContext(Ctx);

export function AuthProvider({ children }) {
  const [user, setUser] = useState(null);
  const [loading, setLoading] = useState(true);
  useEffect(() => { api.me().then(setUser).finally(() => setLoading(false)); }, []);
  const value = {
    user, loading,
    login: async (d) => setUser(await api.login(d)),
    signup: async (d) => setUser(await api.signup(d)),
    logout: () => { api.logout(); setUser(null); },
    setUser,
  };
  return <Ctx.Provider value={value}>{children}</Ctx.Provider>;
}