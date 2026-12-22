import { useEffect, useState, type ReactNode } from "react";
import { Link, NavLink, Outlet, useNavigate } from "react-router-dom";
import { SAVE_ERROR, saveFile } from "./files";
import { badgeTone, useStore, type Platform } from "./store";

/* ---------- icons (stroke icons drawn inline; replace with Figma exports if you prefer) ---------- */
const PATHS: Record<string, string> = {
  home: "M3 11l9-8 9 8M5 10v10h14V10",
  lifecycle: "M4 6h16M4 12h10M4 18h16",
  docs: "M3 6a2 2 0 012-2h4l2 2h8a2 2 0 012 2v10a2 2 0 01-2 2H5a2 2 0 01-2-2z",
  versions: "M3 12a9 9 0 109-9 9 9 0 00-6.4 2.6L3 8M3 3v5h5M12 7v5l3 2",
  feedback: "M4 4h16v12H8l-4 4z",
  analytics: "M4 20V4M4 20h16M8 16v-5M12 16V8M16 16v-3",
  rubrics: "M6 3h9l4 4v14H6zM9 12h7M9 16h7M9 8h3",
  clear: "M12 3l8 3v6c0 5-3.5 8-8 9-4.5-1-8-4-8-9V6zM9 12l2 2 4-4",
  alerts: "M6 9a6 6 0 1112 0c0 6 2 7 2 7H4s2-1 2-7M10 20a2 2 0 004 0",
  profile: "M12 12a4 4 0 100-8 4 4 0 000 8M4 21a8 8 0 0116 0",
  settings: "M4 7h10M18 7h2M4 17h2M10 17h10M14 5v4M6 15v4",
  swap: "M4 8h15l-4-4M20 16H5l4 4",
  signout: "M9 4H5v16h4M16 8l4 4-4 4M20 12H9",
};

export function Icon({ name, size = 16 }: { name: string; size?: number }) {
  return (
    <svg width={size} height={size} viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2" strokeLinecap="round" strokeLinejoin="round" aria-hidden>
      <path d={PATHS[name] ?? PATHS.home} />
    </svg>
  );
}

/* ---------- small building blocks ---------- */
export const Badge = ({ status }: { status: string }) => <span className={`badge ${badgeTone(status)}`}>{status}</span>;

export const Card = ({ title, note, children, pad }: { title?: string; note?: string; children: ReactNode; pad?: boolean }) => (
  <section className={`card ${pad ? "pad" : ""}`}>
    {title && <h2>{title}</h2>}
    {note && <p className="note">{note}</p>}
    {children}
  </section>
);

export const Hr = () => <div className="hr" />;

export function Row({ title, sub, status, to, onClick, tall, chev = true }: {
  title: string; sub?: string; status?: string; to?: string; onClick?: () => void; tall?: boolean; chev?: boolean;
}) {
  const inner = (
    <>
      <span className="txt"><b>{title}</b>{sub && <small>{sub}</small>}</span>
      {status && <Badge status={status} />}
      {chev && (to || onClick) && <span className="chev">›</span>}
    </>
  );
  const cls = `row ${tall ? "tall" : ""}`;
  if (to) return <Link to={to} className={cls}>{inner}</Link>;
  if (onClick) return <button className={cls} onClick={onClick}>{inner}</button>;
  return <div className={cls}>{inner}</div>;
}

export const Intro = ({ eyebrow, title, sub, children }: { eyebrow: string; title: string; sub?: string; children?: ReactNode }) => (
  <div className="intro">
    <div>
      <p className="eyebrow">{eyebrow}</p>
      <h1>{title}</h1>
      {sub && <p className="sub">{sub}</p>}
    </div>
    {children && <div className="actions">{children}</div>}
  </div>
);

export function Modal({ title, onClose, children }: { title: string; onClose: () => void; children: ReactNode }) {
  return (
    <div className="overlay" onClick={onClose} role="presentation">
      <div className="modal" role="dialog" aria-modal="true" aria-label={title} onClick={(e) => e.stopPropagation()}>
        <h2>{title}</h2>
        {children}
      </div>
    </div>
  );
}

/* ---------- Submit chapters overlay: only posted items, each with its own file ---------- */
export function SubmitChaptersModal({ onClose, only }: { onClose: () => void; only?: string }) {
  const { requirements, submissions, submitItems, say } = useStore();
  const open = requirements.filter((r) => r.posted && !submissions[r.id] && (!only || r.id === only));
  const [picked, setPicked] = useState<string[]>(open.map((r) => r.id));
  const [files, setFiles] = useState<Record<string, File | null>>({});
  const [err, setErr] = useState("");
  const missing = picked.filter((id) => !files[id]);

  const attach = (id: string, input: HTMLInputElement) => {
    const file = input.files?.[0];
    const ok = !!file && /\.(pdf|docx?)$/i.test(file.name);
    setErr(file && !ok ? "Only .pdf, .doc or .docx files are accepted." : "");
    if (file && !ok) input.value = "";
    setFiles((f) => ({ ...f, [id]: ok ? file : null }));
  };

  const submit = async () => {
    try {
      await Promise.all(picked.map((id) => saveFile(id, files[id]!)));
    } catch {
      return setErr(SAVE_ERROR);
    }
    submitItems(Object.fromEntries(picked.map((id) => [id, files[id]!.name])));
    say("Submitted to the Coordinator");
    onClose();
  };

  return (
    <Modal title="Submit chapters and manuscript" onClose={onClose}>
      <p className="note">Attach a PDF or Word file for each item you send to the Coordinator.</p>
      {open.length === 0 && <p className="note">Nothing is waiting for submission right now.</p>}
      {open.map((r) => (
        <div key={r.id} className="attach">
          <label className="check">
            <input type="checkbox" checked={picked.includes(r.id)}
              onChange={(e) => setPicked(e.target.checked ? [...picked, r.id] : picked.filter((x) => x !== r.id))} />
            {r.name}
          </label>
          <input type="file" accept=".pdf,.doc,.docx" aria-label={`File for ${r.name}`} hidden={!picked.includes(r.id)}
            onChange={(e) => attach(r.id, e.target)} />
        </div>
      ))}
      {err && <p className="err">{err}</p>}
      {open.length > 0 && picked.length === 0 && <p className="note">Select at least one item to submit.</p>}
      {missing.length > 0 && <p className="note">Attach a file for every selected item.</p>}
      <div className="actions">
        <button className="btn" disabled={picked.length === 0 || missing.length > 0} onClick={submit}>Submit</button>
        <button className="btn secondary" onClick={onClose}>Close</button>
      </div>
    </Modal>
  );
}

/* ---------- app shell ---------- */
export const isStaff = (role: string) => ["Adviser", "Panelist", "Chairperson"].includes(role);

const COORDINATOR_NAV = [
  ["/", "Chapters and manuscript", "docs"],
  ["/coordinator/schedule", "Defense schedule", "lifecycle"],
  ["/profile", "Profile", "profile"],
  ["/settings", "Settings", "settings"],
] as const;

const STAFF_NAV = [
  ["/", "Workspace", "home"],
  ["/notifications", "Notifications", "alerts"],
  ["/roles", "Switch role", "swap"],
] as const;

const NAV = [
  ["/", "Dashboard", "home"],
  ["/lifecycle", "Capstone lifecycle", "lifecycle"],
  ["/documents", "Documents", "docs"],
  ["/submissions", "Submissions", "docs"],
  ["/versions", "Version history", "versions"],
  ["/feedback", "Panel feedback", "feedback"],
  ["/analytics", "Progress analytics", "analytics"],
  ["/rubrics", "Evaluation rubrics", "rubrics"],
  ["/clearance", "Final approval and clearance", "clear"],
  ["/notifications", "Notifications", "alerts"],
  ["/profile", "Profile", "profile"],
  ["/settings", "Settings", "settings"],
] as const;

/* mobile bottom tabs: [route, label, icon] */
const TABS: Record<string, readonly (readonly [string, string, string])[]> = {
  Student: [["/", "Home", "home"], ["/documents", "Documents", "docs"], ["/feedback", "Revisions", "feedback"], ["/analytics", "Analytics", "analytics"], ["/profile", "Profile", "profile"]],
  Coordinator: [["/", "Chapters", "docs"], ["/coordinator/schedule", "Schedule", "lifecycle"], ["/profile", "Profile", "profile"], ["/settings", "Settings", "settings"]],
  Staff: [["/", "Workspace", "home"], ["/notifications", "Alerts", "alerts"], ["/roles", "Switch role", "swap"]],
};

const PLATFORMS: [Platform, string][] = [["web", "Web"], ["desktop", "Desktop"], ["mobile", "Mobile"]];

function useNarrow() {
  const query = "(max-width: 700px)";
  const [narrow, setNarrow] = useState(() => window.matchMedia(query).matches);
  useEffect(() => {
    const m = window.matchMedia(query);
    const on = () => setNarrow(m.matches);
    m.addEventListener("change", on);
    return () => m.removeEventListener("change", on);
  }, []);
  return narrow;
}

const Seal = () => (
  <div className="seal">MSU<img src={`${import.meta.env.BASE_URL}assets/seal.png`} alt="" onError={(e) => (e.currentTarget.style.display = "none")} /></div>
);

export function Shell() {
  const { platform, setPlatform, signOut, toast, notices, role } = useStore();
  const narrow = useNarrow();
  const view: Platform = narrow ? "mobile" : platform;
  const coordinator = role === "Coordinator";
  const staff = isStaff(role);
  const nav = useNavigate();
  const unread = notices.filter((n) => !n.read && (n.role ?? "Student") === role).length;
  const links = coordinator ? COORDINATOR_NAV : staff ? STAFF_NAV : NAV;
  const leave = () => { signOut(); nav("/login"); };

  const switcher = !narrow && (
    <div className="platforms" role="group" aria-label="Platform">
      {PLATFORMS.map(([id, label]) => <button key={id} aria-pressed={view === id} onClick={() => setPlatform(id)}>{label}</button>)}
    </div>
  );

  const body = (
    <div className={`shell ${view}`}>
      {view !== "mobile" && (
        <aside className="sidebar">
          <div className="brand">
            <Seal />
            <div>{view === "web" && <b>CapLoop</b>}<small>MSU-Naawan</small></div>
          </div>
          {view === "web" && <div className="ws-label">{coordinator ? "COORDINATOR WORKSPACE" : staff ? "STAFF WORKSPACE" : "STUDENT WORKSPACE"}</div>}
          {links.map(([to, label, icon]) => (
            <NavLink key={to} to={to} end={to === "/"} className={({ isActive }) => `nav ${isActive ? "active" : ""}`}>
              <Icon name={icon} />{label}
            </NavLink>
          ))}
          <div className="spacer" />
          {view === "desktop" && <div className="view-label">{role} view<small>Capstone lifecycle management</small></div>}
          <button className="nav" style={{ border: 0, background: "none", textAlign: "left" }} onClick={leave}>
            <Icon name="signout" />Sign out
          </button>
        </aside>
      )}
      <div className="workspace">
        <header className="appbar">
          {view === "mobile"
            ? <div className="id brand"><Seal /><div><b>CapLoop</b><small>MSU-Naawan</small></div></div>
            : <div className="id"><b>Capstone workspace</b><small>MSU-Naawan / {staff ? role : "Academic workspace"}</small></div>}
          {switcher}
          <button className="appbtn" aria-label="Notifications" onClick={() => nav("/notifications")}>
            <Icon name="alerts" size={18} />{view !== "mobile" && <span>Notifications{unread ? ` (${unread})` : ""}</span>}
          </button>
          {view !== "mobile" && <button className="appbtn" onClick={() => nav("/roles")}><span>Switch role</span>⇄</button>}
        </header>
        <div className="scroll"><main className="content"><Outlet /></main></div>
        {view === "mobile" && (
          <nav className="tabbar">
            {TABS[coordinator ? "Coordinator" : staff ? "Staff" : "Student"].map(([to, label, icon]) => (
              <NavLink key={to} to={to} end={to === "/"} className={({ isActive }) => `tab ${isActive ? "active" : ""}`}>
                <Icon name={icon} size={18} />{label}
              </NavLink>
            ))}
          </nav>
        )}
      </div>
      {toast && <div className="toast" role="status">{toast}</div>}
    </div>
  );

  if (view === "desktop") {
    return (
      <div className="window">
        <div className="titlebar">
          <b>CapLoop Desktop{role === "Panelist" ? " · Defense console" : ""}</b>
          <span aria-hidden>—</span><span aria-hidden>□</span>
          <button aria-label="Close desktop view" onClick={() => setPlatform("web")}>✕</button>
        </div>
        {body}
      </div>
    );
  }
  if (view === "mobile" && !narrow) return <div className="phone"><div className="frame">{body}</div></div>;
  return body;
}
