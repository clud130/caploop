import { useState } from 'react';
import { Link } from 'react-router-dom';
import { useStore } from '../state/store.jsx';
import { roleOf, groupName, userName, advisorOf, visibleDefenses } from '../lib/select.js';
import { defenseStage, pendingPanelists } from '../lib/rules.js';
import { Badge, Banner, Card, EmptyState, Field, Modal, PageHeader, Table } from '../components/ui.jsx';
import { fmtDateTime, fmtDate, tomorrowInput } from '../lib/format.js';

function PanelModal({ defense, onClose }) {
  const { state: s, perform } = useStore();
  const advisor = advisorOf(s, defense.groupId);
  const candidates = s.users.filter((u) => u.roles.includes('Panel Member') && u.status === 'Active' && u.id !== advisor);
  const current = s.panel.filter((p) => p.defenseId === defense.id);
  const [chosen, setChosen] = useState(new Set(current.map((p) => p.userId)));
  const [chair, setChair] = useState(current.find((p) => p.role === 'Chair')?.userId ?? null);
  const [error, setError] = useState('');
  const toggle = (id) => {
    const next = new Set(chosen);
    if (next.has(id)) { next.delete(id); if (chair === id) setChair(null); } else next.add(id);
    setChosen(next);
    setError('');
  };
  const save = () => {
    const members = [...chosen].map((userId) => ({ userId, role: userId === chair ? 'Chair' : 'Member' }));
    const r = perform({ type: 'setPanel', defenseId: defense.id, members });
    if (r.error) setError(r.error); else onClose();
  };
  return (
    <Modal title={`Approve defense and assign panel: ${groupName(s, defense.groupId)}`} onClose={onClose} footer={<>
      <button type="button" className="btn btn-ghost" onClick={onClose}>Cancel</button>
      <button type="button" className="btn btn-ok" onClick={save}>Approve and assign</button>
    </>}>
      <p className="muted">Choose at least 3 panel members and one chair. The group's advisor cannot be on the panel.</p>
      {error && <Banner tone="error">{error}</Banner>}
      {candidates.map((u) => (
        <div key={u.id} className="check" style={{ justifyContent: 'space-between' }}>
          <label className="row"><input type="checkbox" checked={chosen.has(u.id)} onChange={() => toggle(u.id)} /> {u.fullName}</label>
          <label className="row"><input type="radio" name="chair" disabled={!chosen.has(u.id)} checked={chair === u.id} onChange={() => { setChair(u.id); setError(''); }} /> Chair</label>
        </div>
      ))}
    </Modal>
  );
}

function ScheduleModal({ defense, onClose }) {
  const { state: s, perform } = useStore();
  const [date, setDate] = useState(defense.scheduledAt ? defense.scheduledAt.slice(0, 10) : tomorrowInput());
  const [time, setTime] = useState('09:00');
  const [venue, setVenue] = useState(defense.venue || '');
  const [error, setError] = useState('');
  const save = () => {
    const r = perform({ type: 'scheduleDefense', defenseId: defense.id, date, time, venue });
    if (r.error) setError(r.error); else onClose();
  };
  return (
    <Modal title={`Schedule: ${groupName(s, defense.groupId)}`} onClose={onClose} footer={<>
      <button type="button" className="btn btn-ghost" onClick={onClose}>Cancel</button>
      <button type="button" className="btn" onClick={save}>Save schedule</button>
    </>}>
      {error && <Banner tone="error">{error}</Banner>}
      <div className="form-grid">
        <Field label="Date" htmlFor="sd"><input id="sd" type="date" value={date} onChange={(e) => setDate(e.target.value)} /></Field>
        <Field label="Time" htmlFor="st"><input id="st" type="time" value={time} onChange={(e) => setTime(e.target.value)} /></Field>
      </div>
      <Field label="Venue" htmlFor="sv"><input id="sv" type="text" value={venue} onChange={(e) => setVenue(e.target.value)} placeholder="CBIT Room 204" /></Field>
      <Banner>The paper is released to the panel automatically {s.settings.paper_release_days} days before the defense. You do not need to release it by hand.</Banner>
    </Modal>
  );
}

export default function Defenses() {
  const { state: s, user, say } = useStore();
  const role = roleOf(user);
  const [modal, setModal] = useState(null);
  const rows = visibleDefenses(s, user);
  const released = (d) => d.paperReleaseAt && new Date(d.paperReleaseAt) <= new Date();
  const title = role === 'Panel Member' ? 'Defense queue' : role === 'Student' ? 'My defense' : 'Defenses';

  return (
    <>
      <PageHeader title={title} srs="Figure 8 · Figure 10 · Table 15 defenses, panel_assignments" />
      {role === 'Chairperson' && s.defenses.some((d) => !d.panelAssigned && !d.outcome) && <Banner tone="warn" title="Defenses are waiting for your approval">Open "Approve and assign panel" on the rows marked Awaiting panel.</Banner>}
      <Card>
        <Table rows={rows} columns={[
          { label: 'Group', render: (d) => groupName(s, d.groupId) },
          { label: 'Type', key: 'type' },
          { label: 'Stage', render: (d) => <Badge status={defenseStage(d)} /> },
          { label: 'Schedule', render: (d) => (d.scheduledAt ? `${fmtDateTime(d.scheduledAt)}, ${d.venue}` : '-') },
          { label: 'Paper to panel', render: (d) => (d.paperReleaseAt ? (released(d) ? `Released ${fmtDate(d.paperReleaseAt)}` : `Releases ${fmtDate(d.paperReleaseAt)}`) : '-') },
          { label: 'Panel', render: (d) => s.panel.filter((p) => p.defenseId === d.id).map((p) => `${userName(s, p.userId)}${p.role === 'Chair' ? ' (Chair)' : ''}`).join(', ') || '-' },
          { label: 'Result', render: (d) => (d.outcome ? <span><Badge status={d.outcome} /> {d.overallRating != null && <small>Rating {d.overallRating}</small>}</span> : '-') },
          { label: 'Action', render: (d) => {
            const stage = defenseStage(d);
            const pending = pendingPanelists(s, d.id);
            return (
              <span className="row">
                {role === 'Chairperson' && !d.outcome && <button type="button" className="btn btn-sm" onClick={() => setModal({ kind: 'panel', d })}>{d.panelAssigned ? 'Change panel' : 'Approve and assign panel'}</button>}
                {role === 'Coordinator' && !d.outcome && d.panelAssigned && <button type="button" className="btn btn-sm" onClick={() => setModal({ kind: 'schedule', d })}>{d.scheduledAt ? 'Reschedule' : 'Schedule'}</button>}
                {(role === 'Coordinator' || role === 'Chairperson') && d.scheduledAt && <Link className="btn btn-sm btn-ghost" to={`/calibration/${d.id}`}>Calibration</Link>}
                {role === 'Coordinator' && d.scheduledAt && !d.outcome && <Link className="btn btn-sm btn-ok" to={`/outcome/${d.id}`}>{pending.length ? 'Outcome (waiting)' : 'Record outcome'}</Link>}
                {role === 'Panel Member' && d.scheduledAt && !d.isLocked && <Link className="btn btn-sm" to={`/rate/${d.id}`}>Rate</Link>}
                {role === 'Panel Member' && d.scheduledAt && (
                  <button type="button" className="btn btn-sm btn-ghost" disabled={!released(d)} title={released(d) ? '' : 'The paper is not released yet'} onClick={() => say('Opening the paper (sample file).')}>Open paper</button>
                )}
                {role === 'Panel Member' && d.scheduledAt && <Link className="btn btn-sm btn-ghost" to="/comments">Comments</Link>}
                {role === 'Student' && stage === 'Closed' && <Link className="btn btn-sm btn-ghost" to="/revisions">See revisions</Link>}
              </span>
            );
          } },
        ]} empty={<EmptyState title="No defenses yet" text={role === 'Student' ? 'Your defense appears here after the coordinator endorses your group.' : 'Defenses appear after a group is endorsed.'} />} />
      </Card>
      {modal?.kind === 'panel' && <PanelModal defense={modal.d} onClose={() => setModal(null)} />}
      {modal?.kind === 'schedule' && <ScheduleModal defense={modal.d} onClose={() => setModal(null)} />}
    </>
  );
}
