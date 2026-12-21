import { useState } from 'react';
import { Link, useParams } from 'react-router-dom';
import { useStore } from '../state/store.jsx';
import { groupName, userName } from '../lib/select.js';
import { OUTCOMES, calibration, defenseOverall, pendingPanelists } from '../lib/rules.js';
import { Badge, Banner, Card, EmptyState, Modal, PageHeader, Table } from '../components/ui.jsx';
import { fmtDateTime } from '../lib/format.js';

const MEANING = {
  Pass: 'The group passes with no revision items.',
  'Pass with Minor Revision': 'The group revises; each comment becomes a revision item that must be Verified.',
  'Pass with Major Revision': 'The group revises substantially; every item must be Verified before approval.',
  Redefense: 'The group is endorsed again and defends before the same panel.',
  Fail: 'The process ends for the group.',
};

export default function Outcome() {
  const { defenseId } = useParams();
  const { state: s, perform } = useStore();
  const defense = s.defenses.find((d) => d.id === Number(defenseId));
  const [choice, setChoice] = useState('');
  const [confirm, setConfirm] = useState(false);
  if (!defense) return <Card><EmptyState title="Defense not found" action={<Link className="btn" to="/defenses">Back to defenses</Link>} /></Card>;
  const pending = pendingPanelists(s, defense.id);
  const overall = defenseOverall(s, defense.id);
  const cal = calibration(s, defense.id);
  const panel = s.panel.filter((p) => p.defenseId === defense.id);

  return (
    <>
      <PageHeader title={`Record outcome: ${groupName(s, defense.groupId)}`} srs="Figure 8 · Figure 10 · Table 15 defenses.outcome, is_locked">
        <Link className="btn btn-ghost" to={`/calibration/${defense.id}`}>Calibration view</Link>
      </PageHeader>
      <Card>
        <p className="muted">{defense.type} defense · {fmtDateTime(defense.scheduledAt)} · {defense.venue}</p>
        <Table rows={panel} rowKey="userId" columns={[
          { label: 'Panel member', render: (p) => `${userName(s, p.userId)} (${p.role})` },
          { label: 'Sheets', render: (p) => (pending.includes(p.userId) ? <Badge status="Pending">Not submitted</Badge> : <Badge status="Submitted" />) },
        ]} />
        <p>Weighted overall rating: <strong className="big-rating">{overall ?? 'not complete'}</strong></p>
      </Card>
      {defense.outcome ? (
        <Banner tone="ok" title={`Outcome recorded: ${defense.outcome}`}>The scores are locked. Recorded {fmtDateTime(defense.outcomeRecordedAt)}. Overall rating {defense.overallRating}.</Banner>
      ) : (
        <>
          {pending.length > 0 && <Banner tone="warn" title="You cannot record the outcome yet">Ratings are not submitted by: {pending.map((id) => userName(s, id)).join(', ')}.</Banner>}
          {pending.length === 0 && (cal.overallFlagged || cal.rows.some((r) => r.flagged)) && <Banner tone="warn" title="Large rating differences">The calibration view flags differences of {cal.threshold} points or more. Review them with the panel before you record the outcome.</Banner>}
          <Card title="Panel outcome after deliberation">
            <p className="muted">The system computes the rating but does not decide the outcome. Record what the panel decided.</p>
            {OUTCOMES.map((o) => (
              <label key={o} className="check" style={{ alignItems: 'flex-start' }}>
                <input type="radio" name="outcome" checked={choice === o} onChange={() => setChoice(o)} />
                <span><strong>{o}</strong><br /><small className="muted">{MEANING[o]}</small></span>
              </label>
            ))}
            <button type="button" className="btn btn-ok" disabled={!choice || pending.length > 0} onClick={() => setConfirm(true)}>Record outcome and lock scores</button>
          </Card>
        </>
      )}
      {confirm && (
        <Modal title="Record the outcome?" onClose={() => setConfirm(false)} footer={<>
          <button type="button" className="btn btn-ghost" onClick={() => setConfirm(false)}>Cancel</button>
          <button type="button" className="btn btn-ok" onClick={() => { const r = perform({ type: 'recordOutcome', defenseId: defense.id, outcome: choice }); if (!r.error) setConfirm(false); }}>Record and lock</button>
        </>}>
          <p>Outcome: <strong>{choice}</strong>.</p>
          <p>This locks every rating sheet of this defense and stores the overall rating ({overall}). It cannot be undone.</p>
        </Modal>
      )}
    </>
  );
}
