import { useState } from 'react';
import { useNavigate } from 'react-router-dom';
import { useStore } from '../state/store.jsx';
import { roleOf } from '../lib/select.js';
import { Card, EmptyState, PageHeader } from '../components/ui.jsx';
import { fmtDateTime } from '../lib/format.js';

const TARGET = { revision: '/revisions', defense: '/defenses', form: '/forms', agreement: '/forms', group: '/group', comment: '/comments' };

export default function Notifications() {
  const { state: s, user, perform } = useStore();
  const navigate = useNavigate();
  const [unreadOnly, setUnreadOnly] = useState(false);
  const all = s.notifications.filter((n) => n.userId === user.id).sort((a, b) => new Date(b.createdAt) - new Date(a.createdAt));
  const rows = unreadOnly ? all.filter((n) => !n.isRead) : all;
  const open = (n) => {
    perform({ type: 'markRead', id: n.id });
    let to = TARGET[n.relatedType];
    if (n.relatedType === 'agreement' && roleOf(user) === 'Student') to = '/group';
    if (to) navigate(to);
  };
  return (
    <>
      <PageHeader title="Notifications" srs="Figure 9 (receive notifications) · Table 16 notifications">
        <label className="check"><input type="checkbox" checked={unreadOnly} onChange={(e) => setUnreadOnly(e.target.checked)} /> Unread only</label>
        <button type="button" className="btn btn-ghost" onClick={() => perform({ type: 'markAllRead' })} disabled={!all.some((n) => !n.isRead)}>Mark all as read</button>
      </PageHeader>
      <Card>
        {rows.length === 0 ? <EmptyState title={unreadOnly ? 'No unread notifications' : 'No notifications yet'} text="Alerts about forms, defenses, and revision items appear here." /> : rows.map((n) => (
          <div key={n.id} className={`notif ${n.isRead ? 'read' : 'unread'}`}>
            <span className="dot" aria-label={n.isRead ? 'Read' : 'Unread'} />
            <div style={{ flex: 1 }}>
              <div>{n.message}</div>
              <small className="muted">{fmtDateTime(n.createdAt)} · {n.channel}</small>
            </div>
            <button type="button" className="btn btn-ghost btn-sm" onClick={() => open(n)}>Open</button>
          </div>
        ))}
      </Card>
    </>
  );
}
