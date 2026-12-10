import { createContext, useContext, useEffect, useMemo, useState, type ReactNode } from "react";
import {
  INITIAL_NOTICES, INITIAL_REVISIONS, INITIAL_VERSIONS,
  type Notice, type Revision, type RevisionStatus, type Version,
} from "./data";

const KEY = "caploop-state-v1";

interface State {
  signedIn: boolean;
  role: string;
  submitted: boolean; // Chapters 1–5 submitted to the Coordinator
  revisions: Revision[];
  versions: Version[];
  notices: Notice[];
  mobilePreview: boolean;
}

const initial: State = {
  signedIn: false,
  role: "Student",
  submitted: false,
  revisions: INITIAL_REVISIONS,
  versions: INITIAL_VERSIONS,
  notices: INITIAL_NOTICES,
  mobilePreview: false,
};

interface Store extends State {
  signIn: (role?: string) => void;
  signOut: () => void;
  submitChapters: () => void;
  setRevision: (id: string, status: RevisionStatus) => void;
  addVersion: (v: Omit<Version, "id" | "status" | "author" | "date">) => Version;
  markRead: (id: string) => void;
  toggleMobile: () => void;
  reset: () => void;
  toast: string | null;
  say: (msg: string) => void;
}

const Ctx = createContext<Store | null>(null);

function load(): State {
  try {
    const raw = localStorage.getItem(KEY);
    if (raw) return { ...initial, ...JSON.parse(raw) };
  } catch { /* storage unavailable: fall back to defaults */ }
  return initial;
}

export function StoreProvider({ children }: { children: ReactNode }) {
  const [s, setS] = useState<State>(load);
  const [toast, setToast] = useState<string | null>(null);

  useEffect(() => {
    try { localStorage.setItem(KEY, JSON.stringify(s)); } catch { /* ignore */ }
  }, [s]);

  const say = (msg: string) => {
    setToast(msg);
    window.setTimeout(() => setToast(null), 2400);
  };

  const value = useMemo<Store>(() => ({
    ...s,
    toast,
    say,
    signIn: (role = "Student") => setS((p) => ({ ...p, signedIn: true, role })),
    signOut: () => setS((p) => ({ ...p, signedIn: false })),
    submitChapters: () => setS((p) => ({ ...p, submitted: true })),
    setRevision: (id, status) =>
      setS((p) => ({ ...p, revisions: p.revisions.map((r) => (r.id === id ? { ...r, status } : r)) })),
    addVersion: (v) => {
      const n = s.versions.length + 1;
      const version: Version = {
        ...v,
        id: `v${n}`,
        title: `v${n} · ${v.title}`,
        author: "Alesandra Antonio",
        date: new Date().toLocaleDateString("en-GB", { day: "numeric", month: "short", year: "numeric" }),
        status: "Pending",
      };
      setS((p) => ({ ...p, versions: [version, ...p.versions] }));
      return version;
    },
    markRead: (id) => setS((p) => ({ ...p, notices: p.notices.map((n) => (n.id === id ? { ...n, read: true } : n)) })),
    toggleMobile: () => setS((p) => ({ ...p, mobilePreview: !p.mobilePreview })),
    reset: () => setS({ ...initial, signedIn: true }),
  // eslint-disable-next-line react-hooks/exhaustive-deps
  }), [s, toast]);

  return <Ctx.Provider value={value}>{children}</Ctx.Provider>;
}

export function useStore() {
  const v = useContext(Ctx);
  if (!v) throw new Error("useStore must be used inside StoreProvider");
  return v;
}

export const badgeTone = (status: string): "" | "warn" | "ok" | "bad" => {
  if (["Completed", "Approved", "Verified", "Resolved"].includes(status)) return "ok";
  if (["Pending", "Upcoming", "Draft", "Not submitted"].includes(status)) return "warn";
  if (["Needs Revision"].includes(status)) return "bad";
  return "";
};
