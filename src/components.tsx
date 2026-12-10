import { useState, type ReactNode } from "react";
import { Link, NavLink, Outlet, useNavigate } from "react-router-dom";
import { badgeTone, useStore } from "./store";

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

/* ---------- Submit Chapters 1–5 overlay (the "⟹ !open" prototype link) ---------- */
export function SubmitChaptersModal({ onClose }: { onClose: () => void }) {
  const { submitChapters, submitted, say } = useStore();
  const chapters = ["Chapter 1", "Chapter 2", "Chapter 3", "Chapter 4", "Chapter 5", "Compiled manuscript"];
  const [picked, setPicked] = useState<string[]>(submitted ? chapters : []);
  const ready = picked.length === chapters.length;

  return (
    <Modal title="Submit Chapters 1–5" onClose={onClose}>
      <p className="note">Submit five chapter drafts and the compiled manuscript for Coordinator review.</p>
      {chapters.map((c) => (
        <label key={c} className="check">
          <input type="checkbox" checked={picked.includes(c)} disabled={submitted}
            onChange={(e) => setPicked(e.target.checked ? [...picked, c] : picked.filter((x) => x !== c))} />
          {c}
        </label>
      ))}
      {!ready && !submitted && <p className="err">Attach all six items before submitting.</p>}
      <div className="actions">
        <button className="btn" disabled={!ready || submitted} onClick={() => { submitChapters(); say("Submitted to the Coordinator"); onClose(); }}>
          {submitted ? "Already submitted" : "Submit"}
        </button>
        <button className="btn secondary" onClick={onClose}>Close</button>
      </div>
    </Modal>
  );
}

/* ---------- app shell ---------- */
const NAV = [
  ["/", "Dashboard", "home"],
  ["/lifecycle", "Capstone lifecycle", "lifecycle"],
  ["/documents", "Documents", "docs"],
  ["/versions", "Version history", "versions"],
  ["/feedback", "Panel feedback", "feedback"],
  ["/analytics", "Progress analytics", "analytics"],
  ["/rubrics", "Evaluation rubrics", "rubrics"],
  ["/clearance", "Final approval and clearance", "clear"],
  ["/notifications", "Notifications", "alerts"],
  ["/profile", "Profile", "profile"],
  ["/settings", "Settings", "settings"],
] as const;

export function Shell() {
  const { mobilePreview, toggleMobile, signOut, toast, notices } = useStore();
  const nav = useNavigate();
  const unread = notices.filter((n) => !n.read).length;

  const body = (
    <div className={`shell ${mobilePreview ? "compact" : ""}`}>
      <aside className="sidebar">
        <div className="brand">
          <div className="seal">MSU<img src={`${import.meta.env.BASE_URL}assets/seal.png`} alt="" onError={(e) => (e.currentTarget.style.display = "none")} /></div>
          <div><b>CapLoop</b><small>MSU-Naawan</small></div>
        </div>
        <div className="ws-label">STUDENT WORKSPACE</div>
        {NAV.map(([to, label, icon]) => (
          <NavLink key={to} to={to} end={to === "/"} className={({ isActive }) => `nav ${isActive ? "active" : ""}`}>
            <Icon name={icon} />{label}
          </NavLink>
        ))}
        <div className="spacer" />
        <button className="nav" style={{ border: 0, background: "none", textAlign: "left" }} onClick={() => { signOut(); nav("/login"); }}>
          <Icon name="signout" />Sign out
        </button>
      </aside>
      <div className="workspace">
        <header className="appbar">
          <div className="id"><b>Capstone workspace</b><small>MSU-Naawan / Academic workspace</small></div>
          <button className="appbtn" onClick={toggleMobile}><span>{mobilePreview ? "Web" : "Mobile"}</span>{mobilePreview ? "🖥" : "📱"}</button>
          <button className="appbtn" onClick={() => nav("/notifications")}><Icon name="alerts" size={18} /><span>Notifications{unread ? ` (${unread})` : ""}</span></button>
          <button className="appbtn" onClick={() => nav("/roles")}><span>Switch role</span>⇄</button>
        </header>
        <div className="scroll"><main className="content"><Outlet /></main></div>
      </div>
      {toast && <div className="toast" role="status">{toast}</div>}
    </div>
  );

  return mobilePreview ? <div className="phone"><div className="frame">{body}</div></div> : body;
}
