import { createContext, useContext, useEffect, useState } from 'react';
import { io } from 'socket.io-client';
import { api } from './api';

const Ctx = createContext();
export const useAuth = () => useContext(Ctx);

export function AuthProvider({ children }) {
  const [user, setUser] = useState(null);
  const [ready, setReady] = useState(false);
  const [notifs, setNotifs] = useState([]);
  const [toast, setToast] = useState(null);

  useEffect(() => {
    if (!localStorage.getItem('token')) { setReady(true); return; }
    api('/auth/me').then((d) => setUser(d.user)).catch(() => localStorage.removeItem('token')).finally(() => setReady(true));
  }, []);

  // Load history, then listen for live notifications while logged in
  useEffect(() => {
    if (!user) { setNotifs([]); return; }
    api('/notifications').then(setNotifs).catch(() => {});
    const API = import.meta.env.VITE_API_URL;
const auth = { token: localStorage.getItem('token') };
const socket = API ? io(API, { auth }) : io({ auth });
    socket.on('notification', (n) => { setNotifs((p) => [n, ...p]); setToast(n); });
    return () => socket.disconnect();
  }, [user?.id]);

  useEffect(() => {
    if (!toast) return;
    const t = setTimeout(() => setToast(null), 5000);
    return () => clearTimeout(t);
  }, [toast]);

  const enter = (d) => { localStorage.setItem('token', d.token); setUser(d.user); };
  const login = async (body) => enter(await api('/auth/login', { method: 'POST', body }));
  const register = async (body) => enter(await api('/auth/register', { method: 'POST', body }));
  const logout = () => { localStorage.removeItem('token'); setUser(null); };
  const markRead = async () => {
    await api('/notifications/read', { method: 'POST' });
    setNotifs((p) => p.map((n) => ({ ...n, read: true })));
  };

  return (
    <Ctx.Provider value={{ user, ready, login, register, logout, notifs, markRead, toast, setToast, setUser }}>
      {children}
    </Ctx.Provider>
  );
}
