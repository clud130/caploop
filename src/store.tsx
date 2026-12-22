import { createContext, useContext, useEffect, useMemo, useState, type ReactNode } from "react";
import {
  INITIAL_NOTICES, INITIAL_REQUIREMENTS, INITIAL_REVISIONS, INITIAL_VERSIONS, fmtDeadline,
  type Notice, type Requirement, type SampleId, type Revision, type RevisionStatus, type Version,
} from "./data";

const KEY = "caploop-state-v2";

export type Platform = "web" | "desktop" | "mobile";

interface State {
  signedIn: boolean;
  role: string;
  submitted: boolean; // true once every posted item is submitted
  requirements: Requirement[]; // chapters + manuscript posted by the Coordinator
  submissions: Record<string, string | null>; // requirement id -> date submitted
  revisions: Revision[];
  versions: Version[];
  notices: Notice[];
  platform: Platform;
  defenseDate: string; // set by the Chairperson
  panel: string[]; // assigned by the Chairperson
  defenseTime: string; // set by the Coordinator
  venue: string;
  qaFile: string; // quality assurance certificate from the group
  copiesRecorded: boolean; // five archival copies
  recommendation: string; // posted by the Adviser
  adviserApproved: boolean;
  defenseApproved: boolean; // Chairperson approved the oral defense
  score: SampleId | null; // submitted Panelist evaluation
  panelApproved: boolean;
  cleared: boolean;
  printingApproved: boolean;
}

const initial: State = {
  signedIn: false,
  role: "Student",
  submitted: false,
  requirements: INITIAL_REQUIREMENTS,
  submissions: {},
  revisions: INITIAL_REVISIONS,
  versions: INITIAL_VERSIONS,
  notices: INITIAL_NOTICES,
  platform: "web",
  defenseDate: "",
  panel: [],
  defenseTime: "",
  venue: "",
  qaFile: "",
  copiesRecorded: false,
  recommendation: "",
  adviserApproved: false,
  defenseApproved: false,
  score: null,
  panelApproved: false,
  cleared: false,
  printingApproved: false,
};

type Decisions = Pick<State, "defenseDate" | "panel" | "defenseTime" | "venue" | "qaFile" | "copiesRecorded" | "recommendation" | "adviserApproved" | "defenseApproved" | "score" | "panelApproved" | "cleared" | "printingApproved">;

interface Store extends State {
  signIn: (role?: string) => void;
  signOut: () => void;
  submitChapters: () => void;
  submitItems: (ids: string[]) => void;
  editRequirement: (id: string, deadline: string) => void;
  postRequirements: (ids: string[]) => string | null; // returns an error message, or null when posted
  setRevision: (id: string, status: RevisionStatus) => void;
  addVersion: (v: Omit<Version, "id" | "status" | "author" | "date">) => Version;
  markRead: (id: string) => void;
  setPlatform: (p: Platform) => void;
  reset: () => void;
  decide: (change: Partial<Decisions>, title: string, detail: string, to: string, role?: string) => void;
  addComment: (comment: string) => void;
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

  const submitAll = () => {
    const today = new Date().toLocaleDateString("en-GB", { day: "numeric", month: "short", year: "numeric" });
    setS((p) => {
      const submissions = { ...p.submissions };
      p.requirements.filter((r) => r.posted).forEach((r) => { submissions[r.id] = today; });
      return { ...p, submissions, submitted: p.requirements.every((r) => r.posted && submissions[r.id]) };
    });
  };

  const value = useMemo<Store>(() => ({
    ...s,
    toast,
    say,
    signIn: (role = "Student") => setS((p) => ({ ...p, signedIn: true, role })),
    signOut: () => setS((p) => ({ ...p, signedIn: false })),
    submitChapters: () => submitAll(),
    submitItems: (ids) =>
      setS((p) => {
        const today = new Date().toLocaleDateString("en-GB", { day: "numeric", month: "short", year: "numeric" });
        const submissions = { ...p.submissions };
        ids.forEach((id) => { submissions[id] = today; });
        const submitted = p.requirements.every((r) => r.posted && submissions[r.id]);
        return { ...p, submissions, submitted };
      }),
    editRequirement: (id, deadline) =>
      setS((p) => ({ ...p, requirements: p.requirements.map((r) => (r.id === id ? { ...r, deadline } : r)) })),
    postRequirements: (ids) => {
      const targets = s.requirements.filter((r) => ids.includes(r.id));
      if (targets.length === 0) return "Choose at least one item to post.";
      if (targets.some((r) => !r.deadline)) return "Set a deadline for every item you post.";
      if (targets.some((r) => new Date(r.deadline).getTime() < Date.now())) return "A deadline cannot be in the past.";
      setS((p) => ({
        ...p,
        requirements: p.requirements.map((r) => (ids.includes(r.id) ? { ...r, posted: true } : r)),
        submitted: false,
        notices: [
          ...targets.map((r) => ({ id: `post-${r.id}-${Date.now()}`, title: `${r.name} posted`, detail: `Deadline ${fmtDeadline(r.deadline)}`, to: "/submissions", read: false })),
          ...p.notices,
        ],
      }));
      return null;
    },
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
    setPlatform: (platform) => setS((p) => ({ ...p, platform })),
    decide: (change, title, detail, to, role) =>
      setS((p) => ({ ...p, ...change, notices: [{ id: `n-${Date.now()}`, title, detail, to, role, read: false }, ...p.notices] })),
    addComment: (comment) =>
      setS((p) => {
        const id = `REV-${String(p.revisions.length + 1).padStart(3, "0")}`;
        return {
          ...p,
          revisions: [...p.revisions, { id, title: "Panel comment on Chapter 3", where: "Ch. 3 Methodology · Panelist A", status: "Pending" as const, comment }],
          notices: [{ id: `n-${id}`, title: "Revision request added", detail: "Panelist A · Chapter 3", to: `/feedback/${id}`, read: false }, ...p.notices],
        };
      }),
    reset: () => setS((p) => ({ ...initial, signedIn: true, platform: p.platform })),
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
  if (["Completed", "Approved", "Verified", "Resolved", "Submitted", "Posted", "Issued", "Recorded", "Scheduled", "Uploaded"].includes(status)) return "ok";
  if (["Pending", "Upcoming", "Draft", "Not submitted"].includes(status)) return "warn";
  if (["Needs Revision", "Overdue", "Blocked"].includes(status)) return "bad";
  return "";
};
