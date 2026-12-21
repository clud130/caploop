import { createContext, useCallback, useContext, useEffect, useMemo, useRef, useState } from 'react';
import { makeSeed, DEMO_PASSWORD } from '../data/seed.js';
import { apply } from './reducer.js';

const STATE_KEY = 'caploop-demo-state-v3';
const SESSION_KEY = 'caploop-demo-session-v3';
const Ctx = createContext(null);

function readStorage(key) {
  try {
    return localStorage.getItem(key);
  } catch {
    return null; // storage can be blocked (private window); the app still works in memory
  }
}
function writeStorage(key, value) {
  try {
    if (value == null) localStorage.removeItem(key);
    else localStorage.setItem(key, value);
  } catch {
    /* storage unavailable: ignore */
  }
}
function loadState() {
  const raw = readStorage(STATE_KEY);
  if (raw) {
    try {
      const parsed = JSON.parse(raw);
      if (parsed.version === 3) return parsed;
    } catch {
      /* corrupt data: fall back to the seed */
    }
  }
  return makeSeed();
}

export function StoreProvider({ children }) {
  const [state, setState] = useState(loadState);
  const [userId, setUserId] = useState(() => Number(readStorage(SESSION_KEY)) || null);
  const [toast, setToast] = useState(null);
  const ref = useRef(state);
  ref.current = state;

  useEffect(() => writeStorage(STATE_KEY, JSON.stringify(state)), [state]);
  useEffect(() => writeStorage(SESSION_KEY, userId ? String(userId) : null), [userId]);
  useEffect(() => {
    if (!toast) return undefined;
    const t = setTimeout(() => setToast(null), 5200);
    return () => clearTimeout(t);
  }, [toast]);

  const user = useMemo(() => state.users.find((u) => u.id === userId && u.status === 'Active') ?? null, [state, userId]);

  const perform = useCallback(
    (action) => {
      const result = apply(ref.current, { ...action, by: userId });
      if (result.error) setToast({ kind: 'error', text: result.error });
      else {
        ref.current = result.state; // keep chained actions (save, then submit) in sync
        setState(result.state);
        if (result.message) setToast({ kind: 'ok', text: result.message });
      }
      return result;
    },
    [userId],
  );

  const login = useCallback((email, password) => {
    const u = ref.current.users.find((x) => x.email === email.trim().toLowerCase());
    if (!u || password !== DEMO_PASSWORD) return { error: 'Invalid email or password.' };
    if (u.status !== 'Active') return { error: 'This account is inactive. Contact the administrator.' };
    setUserId(u.id);
    return { ok: true };
  }, []);

  const logout = useCallback(() => setUserId(null), []);
  const reset = useCallback(() => {
    setState(makeSeed());
    setToast({ kind: 'ok', text: 'Demo data was reset.' });
  }, []);
  const say = useCallback((text, kind = 'ok') => setToast({ kind, text }), []);

  const value = useMemo(() => ({ state, user, perform, login, logout, reset, say, toast, dismissToast: () => setToast(null) }), [state, user, perform, login, logout, reset, say, toast]);
  return <Ctx.Provider value={value}>{children}</Ctx.Provider>;
}

export const useStore = () => useContext(Ctx);
