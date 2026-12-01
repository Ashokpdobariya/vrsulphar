import { createContext, useContext, useEffect, useState } from 'react';
import api from './api';

const Ctx = createContext(null);
export const useAuth = () => useContext(Ctx);

export function AuthProvider({ children }) {
  const [user, setUser] = useState(null);
  const [loading, setLoading] = useState(!!localStorage.getItem('token'));

  useEffect(() => {
    if (!localStorage.getItem('token')) return;
    api.get('/me').then((r) => setUser(r.data)).catch(() => localStorage.removeItem('token')).finally(() => setLoading(false));
  }, []);

  const signIn = (token, u) => { localStorage.setItem('token', token); setUser(u); };
  const signOut = async () => {
    try { await api.post('/logout'); } catch {}
    localStorage.removeItem('token'); setUser(null);
  };
  const isStaff = user && ['admin', 'subadmin'].includes(user.role);

  return <Ctx.Provider value={{ user, loading, signIn, signOut, isStaff }}>{children}</Ctx.Provider>;
}
