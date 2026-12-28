/* eslint-disable react-refresh/only-export-components */
import { createContext, useCallback, useContext, useEffect, useMemo, useState } from 'react';
import { api, whenSignedOut } from './api';

const Session = createContext(null);
const Toast = createContext(() => {});

export const useSession = () => useContext(Session);
export const useToast = () => useContext(Toast);

export function SessionProvider({ children }) {
  const [user, setUser] = useState(undefined);
  const [toasts, setToasts] = useState([]);

  const refresh = useCallback(() => api('/me').then((r) => setUser(r.user)).catch(() => setUser(null)), []);
  useEffect(() => { whenSignedOut(() => setUser(null)); refresh(); }, [refresh]);

  const toast = useCallback((message, kind = 'ok') => {
    const id = Math.random();
    setToasts((t) => [...t.slice(-2), { id, message, kind }]);
    setTimeout(() => setToasts((t) => t.filter((x) => x.id !== id)), 4500);
  }, []);

  const value = useMemo(() => ({
    user, setUser, refresh,
    signOut: async () => { await api('/signout', { method: 'POST' }).catch(() => {}); setUser(null); },
  }), [user, refresh]);

  return (
    <Session.Provider value={value}>
      <Toast.Provider value={toast}>
        {children}
        <div className="toasts" role="status" aria-live="polite">
          {toasts.map((t) => <div key={t.id} className={`toast ${t.kind}`}>{t.message}</div>)}
        </div>
      </Toast.Provider>
    </Session.Provider>
  );
}
