import { Link, useParams } from 'react-router-dom';
import { useStore } from '../state/store.jsx';
import { groupName, userName, advisorOf, fileName, visibleGroups } from '../lib/select.js';
import { LIFECYCLE, lifecycleStep, implementationGate, defenseStage, FORM_APPROVER } from '../lib/rules.js';
import { Badge, Banner, Card, EmptyState, PageHeader, Stepper, Table } from '../components/ui.jsx';
import { fmtDate, fmtDateTime } from '../lib/format.js';

function Detail({ gid }) {
  const { state: s, user } = useStore();
  const group = s.groups.find((g) => g.id === gid);
  const allowed = visibleGroups(s, user).some((g) => g.id === gid);
  if (!group || !allowed) return <Card><EmptyState title="Group not found" action={<Link className="btn" to="/lifecycle">Back to groups</Link>} /></Card>;
  const forms = s.forms.filter((f) => f.groupId === gid);
  const defenses = s.defenses.filter((d) => d.groupId === gid);
  const items = s.items.filter((i) => i.groupId === gid);
  const gate = implementationGate(s, gid);
  const agreement = s.agreements.find((a) => a.groupId === gid);
  return (
    <>
      <PageHeader title={groupName(s, gid)} srs="Figure 10 · Figure 7 · Table 14">
        <Link className="btn btn-ghost" to="/lifecycle">All groups</Link>
      </PageHeader>
      <Card title={group.title} action={<Badge status={group.status} />}>
        <p className="muted">{group.stage} · {group.term} · Advisor {userName(s, advisorOf(s, gid))} ({agreement?.status})</p>
        <Stepper steps={LIFECYCLE} current={lifecycleStep(s, gid)} />
        <p>Members: {s.members.filter((m) => m.groupId === gid).map((m) => `${userName(s, m.userId)}${m.memberRole === 'Leader' ? ' (Leader)' : ''}`).join(', ')}</p>
      </Card>
      {items.length > 0 && <Banner tone={gate.ok ? 'ok' : 'warn'} title={gate.ok ? 'Ready for approval for implementation' : 'Approval for implementation is blocked'}>{gate.ok ? 'Every revision item is Verified.' : gate.reason}</Banner>}
      <Card title="Forms">
        <Table rows={forms} columns={[
          { label: 'Form', key: 'type' },
          { label: 'Stage', key: 'stage' },
          { label: 'Decided by', render: (f) => FORM_APPROVER[f.type] },
          { label: 'Status', render: (f) => <Badge status={f.status} /> },
          { label: 'File', render: (f) => fileName(s, f.fileId)?.name ?? '-' },
          { label: 'Date', render: (f) => fmtDate(f.approvedAt || f.updatedAt) },
        ]} />
      </Card>
      <Card title="Defenses">
        <Table rows={defenses} columns={[
          { label: 'Type', key: 'type' },
          { label: 'Stage', render: (d) => <Badge status={defenseStage(d)} /> },
          { label: 'Schedule', render: (d) => fmtDateTime(d.scheduledAt) },
          { label: 'Outcome', render: (d) => (d.outcome ? <Badge status={d.outcome} /> : '-') },
          { label: 'Rating', render: (d) => d.overallRating ?? '-' },
        ]} empty={<EmptyState title="No defense yet" text="A defense is created when the coordinator endorses the group." />} />
      </Card>
      <Card title="Revision items" action={<Link className="btn btn-ghost btn-sm" to="/revisions">Open revisions</Link>}>
        <Table rows={items} columns={[
          { label: '#', key: 'id' },
          { label: 'Chapter or section', key: 'chapterSection' },
          { label: 'Severity', render: (i) => <Badge status={i.severity} /> },
          { label: 'Status', render: (i) => <Badge status={i.status} /> },
          { label: 'Raised by', render: (i) => userName(s, i.raisedBy) },
        ]} empty={<EmptyState title="No revision items" />} />
      </Card>
    </>
  );
}

export default function Lifecycle() {
  const { groupId } = useParams();
  const { state: s, user } = useStore();
  if (groupId) return <Detail gid={Number(groupId)} />;
  const groups = visibleGroups(s, user);
  return (
    <>
      <PageHeader title="Lifecycle: status of all groups" srs="Figure 7 · Figure 10 · replaces the paper folder inspection" />
      <Card>
        <Table rows={groups} columns={[
          { label: 'Group', render: (g) => <Link to={`/lifecycle/${g.id}`}>{groupName(s, g.id)}</Link> },
          { label: 'Stage', key: 'stage' },
          { label: 'Status', render: (g) => <Badge status={g.status} /> },
          { label: 'Step', render: (g) => `${lifecycleStep(s, g.id) + 1} of ${LIFECYCLE.length}: ${LIFECYCLE[lifecycleStep(s, g.id)]}` },
          { label: 'Forms approved', render: (g) => `${s.forms.filter((f) => f.groupId === g.id && f.status === 'Approved').length} of ${s.forms.filter((f) => f.groupId === g.id).length}` },
          { label: 'Unverified items', render: (g) => s.items.filter((i) => i.groupId === g.id && i.status !== 'Verified').length },
        ]} empty={<EmptyState title="No groups" text="Groups appear when students register." />} />
      </Card>
    </>
  );
}
