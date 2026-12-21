import { Link, useParams } from 'react-router-dom';
import { useStore } from '../state/store.jsx';
import { roleOf, groupName, userName } from '../lib/select.js';
import { calibration, pendingPanelists } from '../lib/rules.js';
import { Badge, Banner, Card, EmptyState, PageHeader, Table } from '../components/ui.jsx';

export default function Calibration() {
  const { defenseId } = useParams();
  const { state: s, user } = useStore();
  const defense = s.defenses.find((d) => d.id === Number(defenseId));
  if (!defense) return <Card><EmptyState title="Defense not found" action={<Link className="btn" to="/defenses">Back to defenses</Link>} /></Card>;
  const cal = calibration(s, defense.id);
  const pending = pendingPanelists(s, defense.id);
  const cell = (v, flagged) => <span className={`cell ${v == null ? 'wait' : flagged ? 'flag' : ''}`}>{v == null ? 'waiting' : v}</span>;
  const columns = [
    { label: 'Criterion', render: (r) => <span>{r.criterion.name} <small className="muted">({r.rubric.type}, {r.criterion.weight}%)</small></span> },
    ...cal.panelists.map((uid) => ({ label: userName(s, uid), render: (r) => cell(r.values[uid], r.flagged) })),
    { label: 'Spread', render: (r) => r.spread },
    { label: 'Flag', render: (r) => (r.flagged ? <Badge status="Returned">Discuss</Badge> : <span className="muted">OK</span>) },
  ];
  const flagged = cal.rows.filter((r) => r.flagged);
  return (
    <>
      <PageHeader title={`Calibration: ${groupName(s, defense.groupId)}`} srs="Figure 8 (view calibration) · Table 16 system_settings · 2nd specific objective">
        <Link className="btn btn-ghost" to="/defenses">Back</Link>
        {roleOf(user) === 'Coordinator' && !defense.outcome && <Link className="btn btn-ok" to={`/outcome/${defense.id}`}>Record outcome</Link>}
      </PageHeader>
      <Banner tone={flagged.length || cal.overallFlagged ? 'warn' : 'ok'} title={`Threshold: ${cal.threshold} points`}>
        Ratings that differ by {cal.threshold} points or more are flagged so the panel can discuss them before the outcome is recorded. The system flags differences; it does not decide the outcome.
      </Banner>
      {pending.length > 0 && <Banner tone="info" title="Waiting for ratings">Not submitted yet: {pending.map((id) => userName(s, id)).join(', ')}. Their cells show "waiting" and the comparison will update when they submit.</Banner>}
      <Card title={`Criterion by criterion (${flagged.length} flagged)`}>
        <Table rows={cal.rows} rowKey="key" columns={columns} empty={<EmptyState title="No ratings submitted yet" text="The comparison appears when panel members submit their sheets." />} />
      </Card>
      <Card title="Weighted overall rating per panel member">
        <Table rows={cal.panelists.map((uid) => ({ uid }))} rowKey="uid" columns={[
          { label: 'Panel member', render: (r) => `${userName(s, r.uid)}${s.panel.find((p) => p.defenseId === defense.id && p.userId === r.uid)?.role === 'Chair' ? ' (Chair)' : ''}` },
          { label: 'Overall rating', render: (r) => (cal.overall[r.uid] == null ? <span className="muted">not complete</span> : <strong>{cal.overall[r.uid]}</strong>) },
        ]} />
        <p>Spread across panel members: <strong>{cal.overallSpread}</strong> {cal.overallFlagged && <Badge status="Returned">Discuss</Badge>}</p>
      </Card>
    </>
  );
}
