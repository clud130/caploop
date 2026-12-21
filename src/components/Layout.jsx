import { useEffect, useState } from 'react';
import { NavLink, Outlet, useLocation, useNavigate } from 'react-router-dom';
import { useStore } from '../state/store.jsx';
import { Skeleton } from './ui.jsx';
import { roleOf } from '../lib/select.js';

export const NAV = {
  Student: [['/', 'Dashboard'], ['/group', 'My group'], ['/forms', 'Forms and files'], ['/defenses', 'Defense'], ['/revisions', 'Revisions'], ['/notifications', 'Notifications']],
  Advisor: [['/', 'Dashboard'], ['/lifecycle', 'Advisees'], ['/forms', 'Approvals'], ['/revisions', 'Revision progress'], ['/notifications', 'Notifications']],
  'Panel Member': [['/', 'Dashboard'], ['/defenses', 'Defense queue'], ['/comments', 'Comments'], ['/revisions', 'Verify items'], ['/notifications', 'Notifications']],
  Coordinator: [['/', 'Dashboard'], ['/lifecycle', 'Lifecycle'], ['/forms', 'Endorsements'], ['/defenses', 'Defenses'], ['/comments', 'Comments'], ['/revisions', 'Revisions'], ['/rubrics', 'Rubrics'], ['/settings', 'Settings'], ['/audit', 'Audit report'], ['/notifications', 'Notifications']],
  Chairperson: [['/', 'Dashboard'], ['/lifecycle', 'Lifecycle'], ['/forms', 'Approvals'], ['/defenses', 'Defenses'], ['/revisions', 'Revisions'], ['/audit', 'Audit report'], ['/notifications', 'Notifications']],
  Administrator: [['/', 'Dashboard'], ['/accounts', 'Accounts and roles'], ['/rubrics', 'Rubrics'], ['/settings', 'Settings'], ['/audit', 'Audit report'], ['/notifications', 'Notifications']],
};

function Logo() {
  return (
    <svg width="30" height="30" viewBox="0 0 64 64" aria-hidden="true">
      <rect width="64" height="64" rx="14" fill="#ffd23f" />
      <path d="M20 24a14 14 0 0 1 24 0M44 40a14 14 0 0 1-24 0" fill="none" stroke="#14365d" strokeWidth="5" strokeLinecap="round" />
      <path d="M46 17v9h-9M18 47v-9h9" fill="none" stroke="#14365d" strokeWidth="5" strokeLinecap="round" strokeLinejoin="round" />
    </svg>
  );
}

export default function Layout() {
  const { state, user, logout, reset, toast, dismissToast } = useStore();
  const [open, setOpen] = useState(false);
  const [loading, setLoading] = useState(true);
  const { pathname } = useLocation();
  const navigate = useNavigate();
  const role = roleOf(user);
  const unread = state.notifications.filter((n) => n.userId === user.id && !n.isRead).length;

  useEffect(() => {
    setOpen(false);
    setLoading(true);
    const t = setTimeout(() => setLoading(false), 280);
    window.scrollTo(0, 0);
    return () => clearTimeout(t);
  }, [pathname]);

  return (
    <div className="shell">
      <a className="skip" href="#main">Skip to content</a>
      <aside className={`sidebar ${open ? 'open' : ''}`} aria-label="Main menu">
        <div className="brand"><Logo /><span>CapLoop</span></div>
        <nav>
          {NAV[role].map(([to, label]) => (
            <NavLink key={to} to={to} end={to === '/'} className={({ isActive }) => (isActive ? 'active' : '')}>
              {label}
              {to === '/notifications' && unread > 0 && <span className="count" aria-label={`${unread} unread`}>{unread}</span>}
            </NavLink>
          ))}
          <NavLink to="/srs-map" className={({ isActive }) => (isActive ? 'active' : '')}>SRS map</NavLink>
        </nav>
        <div className="side-foot">
          <button type="button" className="btn btn-ghost btn-sm" onClick={() => window.confirm('Reset all sample data to the starting scenario?') && reset()}>Reset demo data</button>
        </div>
      </aside>
      {open && <button type="button" className="scrim" aria-label="Close menu" onClick={() => setOpen(false)} />}
      <div className="main-col">
        <header className="topbar">
          <button type="button" className="icon-btn menu-btn" aria-label="Open menu" aria-expanded={open} onClick={() => setOpen(!open)}>☰</button>
          <div className="who">
            <strong>{user.fullName}</strong>
            <span className="role-chip">{role}</span>
          </div>
          <button type="button" className="bell" onClick={() => navigate('/notifications')} aria-label={`Notifications, ${unread} unread`}>
            🔔{unread > 0 && <span className="count">{unread}</span>}
          </button>
          <button type="button" className="btn btn-ghost btn-sm" onClick={() => { logout(); navigate('/login'); }}>Sign out</button>
        </header>
        <main id="main" tabIndex="-1">{loading ? <Skeleton /> : <Outlet />}</main>
      </div>
      {toast && (
        <div className={`toast toast-${toast.kind}`} role={toast.kind === 'error' ? 'alert' : 'status'}>
          <span>{toast.text}</span>
          <button type="button" className="icon-btn" aria-label="Dismiss" onClick={dismissToast}>×</button>
        </div>
      )}
    </div>
  );
}
