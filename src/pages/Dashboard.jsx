import { Link } from 'react-router-dom';
import { useStore } from '../state/store.jsx';
import { roleOf, myGroupId, groupName, userName, visibleGroups, visibleItems } from '../lib/select.js';
import { LIFECYCLE, lifecycleStep, implementationGate, defenseStage, pendingPanelists, FORM_APPROVER } from '../lib/rules.js';
import { Badge, Banner, Card, EmptyState, PageHeader, Stat, Stepper, Table } from '../components/ui.jsx';
import { fmtDate, fmtDateTime } from '../lib/format.js';

const Actions = ({ list, empty }) =>
  list.length ? (
    <ul className="action-list">
      {list.map((a) => (
        <li key={a.text}>
          <span>{a.text}</span>
          <Link className="btn btn-sm" to={a.to}>{a.cta || 'Open'}</Link>
        </li>
      ))}
    </ul>
  ) : (
    <EmptyState title="You are all caught up" text={empty} />
  );

function Student({ s, user }) {
  const gid = myGroupId(s, user.id);
  if (!gid) {
    return (
      <Card>
        <EmptyState title="You have not registered a group yet" text="Register your capstone group to start the lifecycle." action={<Link className="btn" to="/group">Register a group</Link>} />
      </Card>
    );
  }
  const group = s.groups.find((g) => g.id === gid);
  const forms = s.forms.filter((f) => f.groupId === gid);
  const todo = forms.filter((f) => ['Draft', 'Returned'].includes(f.status));
  const items = s.items.filter((i) => i.groupId === gid);
  const mine = items.filter((i) => ['Open', 'Returned'].includes(i.status));
  const defense = [...s.defenses.filter((d) => d.groupId === gid)].pop();
  const gate = implementationGate(s, gid);
  const actions = [];
  if (!s.agreements.find((a) => a.groupId === gid && a.status === 'Signed')) actions.push({ text: 'Your advisor has not signed the advisor agreement yet.', to: '/group', cta: 'View' });
  todo.forEach((f) => actions.push({ text: `${f.type} is ${f.status.toLowerCase()}. ${f.status === 'Returned' ? 'Read the remarks and submit again.' : 'Submit it for approval.'}`, to: '/forms' }));
  mine.forEach((i) => actions.push({ text: `Revision item #${i.id} (${i.chapterSection}) is ${i.status}.`, to: '/revisions', cta: 'Answer' }));
  return (
    <>
      <Card title={group.title} action={<Badge status={group.status} />}>
        <p className="muted">{group.stage} · {group.term}</p>
        <Stepper steps={LIFECYCLE} current={lifecycleStep(s, gid)} />
      </Card>
      <div className="grid cols-4 keep2" style={{ marginBottom: '1.1rem' }}>
        <Stat label="Forms to submit" value={todo.length} tone={todo.length ? 'warn' : 'good'} />
        <Stat label="Revision items to answer" value={mine.length} tone={mine.length ? 'warn' : 'good'} hint={`${items.filter((i) => i.status === 'Verified').length} of ${items.length} verified`} />
        <Stat label="Defense" value={defense ? defenseStage(defense) : 'None'} hint={defense?.scheduledAt ? fmtDateTime(defense.scheduledAt) : ''} />
        <Stat label="Outcome" value={defense?.outcome ? defense.outcome.replace('Pass with ', 'Pass, ') : 'Pending'} />
      </div>
      {items.length > 0 && (
        <Banner tone={gate.ok ? 'ok' : 'warn'} title={gate.ok ? 'Ready for approval for implementation' : 'Approval for implementation is blocked'}>
          {gate.ok ? 'All revision items are Verified. The chairperson can record the approval.' : gate.reason}
        </Banner>
      )}
      <Card title="What you need to do"><Actions list={actions} empty="No forms or revision items are waiting for you." /></Card>
    </>
  );
}

function Advisor({ s, user }) {
  const groups = visibleGroups(s, user);
  const ids = groups.map((g) => g.id);
  const pendingAg = s.agreements.filter((a) => a.advisorId === user.id && a.status === 'Pending');
  const forms = s.forms.filter((f) => ids.includes(f.groupId) && FORM_APPROVER[f.type] === 'Advisor' && f.status === 'Submitted');
  const items = visibleItems(s, user);
  const actions = [
    ...pendingAg.map((a) => ({ text: `${groupName(s, a.groupId)} asks you to sign the advisor agreement.`, to: '/forms', cta: 'Sign' })),
    ...forms.map((f) => ({ text: `${groupName(s, f.groupId)} submitted a ${f.type}.`, to: '/forms', cta: 'Review' })),
  ];
  return (
    <>
      <div className="grid cols-3" style={{ marginBottom: '1.1rem' }}>
        <Stat label="Advisees" value={groups.length} />
        <Stat label="Waiting for your signature or approval" value={actions.length} tone={actions.length ? 'warn' : 'good'} />
        <Stat label="Revision items not yet verified" value={items.filter((i) => i.status !== 'Verified').length} hint="Across your advisees" />
      </div>
      <Card title="Needs your action"><Actions list={actions} empty="No agreements or forms are waiting." /></Card>
      <Card title="Your advisees">
        <Table rows={groups} columns={[
          { label: 'Group', render: (g) => <Link to={`/lifecycle/${g.id}`}>{groupName(s, g.id)}</Link> },
          { label: 'Stage', key: 'stage' },
          { label: 'Status', render: (g) => <Badge status={g.status} /> },
        ]} />
      </Card>
    </>
  );
}

function Panelist({ s, user }) {
  const defenses = s.defenses.filter((d) => s.panel.some((p) => p.defenseId === d.id && p.userId === user.id));
  const toRate = defenses.filter((d) => d.scheduledAt && !d.isLocked && pendingPanelists(s, d.id).includes(user.id));
  const toVerify = s.items.filter((i) => i.raisedBy === user.id && i.status === 'Addressed');
  const actions = [
    ...toRate.map((d) => ({ text: `Rating sheets for ${groupName(s, d.groupId)} are not submitted yet.`, to: `/rate/${d.id}`, cta: 'Rate' })),
    ...toVerify.map((i) => ({ text: `Item #${i.id} of ${groupName(s, i.groupId)} was answered. Verify or return it.`, to: '/revisions', cta: 'Verify' })),
  ];
  return (
    <>
      <div className="grid cols-3" style={{ marginBottom: '1.1rem' }}>
        <Stat label="Defenses assigned" value={defenses.length} />
        <Stat label="Rating sheets to submit" value={toRate.length} tone={toRate.length ? 'warn' : 'good'} />
        <Stat label="Items waiting for your verification" value={toVerify.length} tone={toVerify.length ? 'warn' : 'good'} />
      </div>
      <Card title="Needs your action"><Actions list={actions} empty="No ratings or verifications are waiting." /></Card>
      <Card title="Your defenses">
        <Table rows={defenses} columns={[
          { label: 'Group', render: (d) => groupName(s, d.groupId) },
          { label: 'Type', key: 'type' },
          { label: 'Stage', render: (d) => <Badge status={defenseStage(d)} /> },
          { label: 'Date', render: (d) => fmtDateTime(d.scheduledAt) },
        ]} />
      </Card>
    </>
  );
}

function Staff({ s, role }) {
  const awaitingPanel = s.defenses.filter((d) => !d.panelAssigned && !d.outcome);
  const awaitingSchedule = s.defenses.filter((d) => d.panelAssigned && !d.scheduledAt && !d.outcome);
  const rated = s.defenses.filter((d) => d.status === 'Rated' && !d.outcome);
  const toDecide = s.forms.filter((f) => f.status === 'Submitted' && FORM_APPROVER[f.type] === role && f.type !== 'Approval for Oral Defense');
  const unmerged = s.comments.filter((c) => !s.itemSources.some((x) => x.commentId === c.id));
  const stuck = s.groups.filter((g) => !implementationGate(s, g.id).ok && s.items.some((i) => i.groupId === g.id));
  const actions =
    role === 'Coordinator'
      ? [
          ...toDecide.map((f) => ({ text: `${groupName(s, f.groupId)}: ${f.type} awaits your decision.`, to: '/forms', cta: 'Decide' })),
          ...awaitingSchedule.map((d) => ({ text: `${groupName(s, d.groupId)}: panel assigned, set the defense schedule.`, to: '/defenses', cta: 'Schedule' })),
          ...rated.map((d) => ({ text: `${groupName(s, d.groupId)}: all ratings are in. Check calibration, then record the outcome.`, to: `/calibration/${d.id}`, cta: 'Calibrate' })),
          ...(unmerged.length ? [{ text: `${unmerged.length} panel comment${unmerged.length > 1 ? 's are' : ' is'} not merged into a revision item.`, to: '/comments', cta: 'Consolidate' }] : []),
        ]
      : [
          ...awaitingPanel.map((d) => ({ text: `${groupName(s, d.groupId)}: approve the defense and assign the panel.`, to: '/defenses', cta: 'Assign panel' })),
          ...toDecide.map((f) => ({ text: `${groupName(s, f.groupId)}: ${f.type} awaits your decision.`, to: '/forms', cta: 'Decide' })),
        ];
  return (
    <>
      <div className="grid cols-4 keep2" style={{ marginBottom: '1.1rem' }}>
        <Stat label="Groups" value={s.groups.length} />
        <Stat label={role === 'Coordinator' ? 'To schedule or rate' : 'Panels to assign'} value={role === 'Coordinator' ? awaitingSchedule.length + rated.length : awaitingPanel.length} tone="warn" />
        <Stat label="Forms to decide" value={toDecide.length} tone={toDecide.length ? 'warn' : 'good'} />
        <Stat label="Groups blocked by unverified items" value={stuck.length} tone={stuck.length ? 'bad' : 'good'} />
      </div>
      <Card title="Needs your action"><Actions list={actions} empty="Nothing is waiting for you." /></Card>
      <Card title="All groups at a glance">
        <Table rows={s.groups} columns={[
          { label: 'Group', render: (g) => <Link to={`/lifecycle/${g.id}`}>{groupName(s, g.id)}</Link> },
          { label: 'Stage', key: 'stage' },
          { label: 'Status', render: (g) => <Badge status={g.status} /> },
          { label: 'Step', render: (g) => `${lifecycleStep(s, g.id) + 1} of ${LIFECYCLE.length}: ${LIFECYCLE[lifecycleStep(s, g.id)]}` },
          { label: 'Unverified items', render: (g) => s.items.filter((i) => i.groupId === g.id && i.status !== 'Verified').length },
        ]} />
      </Card>
    </>
  );
}

function Admin({ s }) {
  const active = s.users.filter((u) => u.status === 'Active').length;
  const recent = [...s.audit].reverse().slice(0, 5);
  return (
    <>
      <div className="grid cols-4 keep2" style={{ marginBottom: '1.1rem' }}>
        <Stat label="Accounts" value={s.users.length} hint={`${active} active`} />
        <Stat label="Inactive accounts" value={s.users.length - active} />
        <Stat label="Active rubrics" value={s.rubrics.filter((r) => r.active).length} />
        <Stat label="Paper release" value={`${s.settings.paper_release_days} days`} hint="before the defense" />
      </div>
      <Card title="Recent audit entries" action={<Link className="btn btn-ghost btn-sm" to="/audit">Open audit report</Link>}>
        <Table rows={recent} columns={[
          { label: 'When', render: (a) => fmtDateTime(a.createdAt) },
          { label: 'User', render: (a) => userName(s, a.userId) },
          { label: 'Action', key: 'action' },
          { label: 'Record', render: (a) => `${a.entityType} #${a.entityId}` },
        ]} />
      </Card>
    </>
  );
}

export default function Dashboard() {
  const { state: s, user } = useStore();
  const role = roleOf(user);
  const unread = s.notifications.filter((n) => n.userId === user.id && !n.isRead).length;
  return (
    <>
      <PageHeader title={`Welcome, ${user.fullName.replace(/^(Prof|Dr|Ms)\.? /, '').split(' ')[0]}`} srs="Table 13 · Figure 2 · Figure 12 (dashboards)">
        <Link className="btn btn-ghost" to="/notifications">{unread} unread notification{unread === 1 ? '' : 's'}</Link>
      </PageHeader>
      {role === 'Student' && <Student s={s} user={user} />}
      {role === 'Advisor' && <Advisor s={s} user={user} />}
      {role === 'Panel Member' && <Panelist s={s} user={user} />}
      {(role === 'Coordinator' || role === 'Chairperson') && <Staff s={s} role={role} />}
      {role === 'Administrator' && <Admin s={s} />}
      <p className="muted">Today: {fmtDate(new Date().toISOString())}. Sample data only.</p>
    </>
  );
}
