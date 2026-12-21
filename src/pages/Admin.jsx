import { useState } from 'react';
import { useStore } from '../state/store.jsx';
import { userName } from '../lib/select.js';
import { ROLE_NAMES, SETTINGS_META } from '../data/seed.js';
import { Badge, Banner, Card, EmptyState, Field, Modal, PageHeader, Table } from '../components/ui.jsx';
import { fmtDateTime } from '../lib/format.js';

function RolesModal({ u, onClose }) {
  const { perform } = useStore();
  const [roles, setRoles] = useState(u.roles);
  const [error, setError] = useState('');
  const toggle = (r) => { setRoles(roles.includes(r) ? roles.filter((x) => x !== r) : [...roles, r]); setError(''); };
  return (
    <Modal title={`Roles of ${u.fullName}`} onClose={onClose} footer={<>
      <button type="button" className="btn btn-ghost" onClick={onClose}>Cancel</button>
      <button type="button" className="btn" onClick={() => { const r = perform({ type: 'setUserRoles', userId: u.id, roles }); if (r.error) setError(r.error); else onClose(); }}>Save roles</button>
    </>}>
      {error && <Banner tone="error">{error}</Banner>}
      {ROLE_NAMES.map((r) => <label key={r} className="check"><input type="checkbox" checked={roles.includes(r)} onChange={() => toggle(r)} /> {r}</label>)}
    </Modal>
  );
}

export function Accounts() {
  const { state: s, user, perform } = useStore();
  const [name, setName] = useState('');
  const [email, setEmail] = useState('');
  const [roles, setRoles] = useState(['Student']);
  const [errors, setErrors] = useState({});
  const [modal, setModal] = useState(null);
  const submit = (e) => {
    e.preventDefault();
    const next = {};
    if (name.trim().length < 3) next.name = 'Enter the full name.';
    if (!/^[^\s@]+@[^\s@]+\.[^\s@]+$/.test(email.trim())) next.email = 'Enter a valid email address.';
    if (!roles.length) next.roles = 'Choose at least one role.';
    setErrors(next);
    if (Object.keys(next).length) return;
    const r = perform({ type: 'createUser', fullName: name, email, roles });
    if (r.error) setErrors({ email: r.error }); else { setName(''); setEmail(''); setRoles(['Student']); }
  };
  return (
    <>
      <PageHeader title="Accounts and roles" srs="Figure 9 (manage accounts and roles) · Table 14 users, roles, user_roles" />
      <Card title="Create an account">
        <form onSubmit={submit} noValidate>
          <div className="form-grid">
            <Field label="Full name" htmlFor="an" error={errors.name}><input id="an" type="text" value={name} onChange={(e) => setName(e.target.value)} /></Field>
            <Field label="Email" htmlFor="ae" error={errors.email}><input id="ae" type="email" value={email} onChange={(e) => setEmail(e.target.value)} /></Field>
          </div>
          <Field label="Role" error={errors.roles}>
            <div className="row">{ROLE_NAMES.map((r) => <label key={r} className="check"><input type="checkbox" checked={roles.includes(r)} onChange={() => setRoles(roles.includes(r) ? roles.filter((x) => x !== r) : [...roles, r])} /> {r}</label>)}</div>
          </Field>
          <button className="btn" type="submit">Create account</button>
        </form>
      </Card>
      <Card title={`All accounts (${s.users.length})`}>
        <Table rows={s.users} columns={[
          { label: 'Name', key: 'fullName' },
          { label: 'Email', key: 'email' },
          { label: 'Roles', render: (u) => u.roles.join(', ') },
          { label: 'Status', render: (u) => <Badge status={u.status} /> },
          { label: 'Action', render: (u) => (
            <span className="row">
              <button type="button" className="btn btn-sm btn-ghost" onClick={() => setModal(u)}>Roles</button>
              <button type="button" className="btn btn-sm btn-ghost" disabled={u.id === user.id} onClick={() => perform({ type: 'setUserStatus', userId: u.id, status: u.status === 'Active' ? 'Inactive' : 'Active' })}>{u.status === 'Active' ? 'Deactivate' : 'Activate'}</button>
            </span>
          ) },
        ]} />
      </Card>
      {modal && <RolesModal u={modal} onClose={() => setModal(null)} />}
    </>
  );
}

function RubricCard({ rubric }) {
  const { perform } = useStore();
  const [weights, setWeights] = useState(Object.fromEntries(rubric.criteria.map((c) => [c.id, String(c.weight)])));
  const [error, setError] = useState('');
  const total = Object.values(weights).reduce((a, b) => a + (Number(b) || 0), 0);
  return (
    <Card title={rubric.name} action={<Badge status={rubric.active ? 'Active' : 'Inactive'} />}>
      {error && <Banner tone="error">{error}</Banner>}
      <div className="weights">
        {rubric.criteria.map((c) => (
          <div key={c.id} style={{ display: 'contents' }}>
            <label htmlFor={`w${c.id}`}>{c.sortOrder}. {c.name}</label>
            <input id={`w${c.id}`} type="number" min="1" max="100" value={weights[c.id]} onChange={(e) => { setWeights({ ...weights, [c.id]: e.target.value }); setError(''); }} />
          </div>
        ))}
      </div>
      <p className={total === 100 ? 'muted' : 'error'}>Total: {total} (must be 100)</p>
      <details>
        <summary>Level descriptors (20, 50, 70, 90, 100)</summary>
        {rubric.criteria.map((c) => <div key={c.id}><strong>{c.name}</strong><ul>{c.levels.map((l) => <li key={l.value}>{l.value}: {l.descriptor}</li>)}</ul></div>)}
      </details>
      <p><button type="button" className="btn" onClick={() => { const r = perform({ type: 'updateRubric', rubricId: rubric.id, weights }); if (r.error) setError(r.error); }}>Save weights</button></p>
    </Card>
  );
}

export function Rubrics() {
  const { state: s } = useStore();
  return (
    <>
      <PageHeader title="Rubrics" srs="Figure 9 (configure rubric) · Table 15 rubrics, rubric_criteria, rubric_levels" />
      <Banner>Rating sheets and rubrics are set by the handling instructor and are not fixed in the program. The weights below are sample values.</Banner>
      {s.rubrics.map((r) => <RubricCard key={r.id} rubric={r} />)}
    </>
  );
}

export function Settings() {
  const { state: s, perform } = useStore();
  const [values, setValues] = useState({ ...s.settings });
  const [error, setError] = useState('');
  return (
    <>
      <PageHeader title="Settings" srs="Figure 9 (configure settings) · Table 16 system_settings" />
      <Card>
        {error && <Banner tone="error">{error}</Banner>}
        {Object.entries(SETTINGS_META).map(([key, m]) => (
          <Field key={key} label={m.label} htmlFor={key} hint={`${m.description} (${m.min} to ${m.max})`}>
            <input id={key} type="number" value={values[key]} onChange={(e) => { setValues({ ...values, [key]: e.target.value }); setError(''); }} />
          </Field>
        ))}
        <button type="button" className="btn" onClick={() => { const r = perform({ type: 'updateSettings', values }); if (r.error) setError(r.error); }}>Save settings</button>
      </Card>
    </>
  );
}

export function Audit() {
  const { state: s } = useStore();
  const [entity, setEntity] = useState('All');
  const types = ['All', ...new Set(s.audit.map((a) => a.entityType))];
  const rows = [...s.audit].reverse().filter((a) => entity === 'All' || a.entityType === entity);
  const download = () => {
    const header = 'when,user,action,record,old,new\n';
    const body = rows.map((a) => [a.createdAt, userName(s, a.userId), a.action, `${a.entityType} #${a.entityId}`, JSON.stringify(a.oldValue ?? ''), JSON.stringify(a.newValue ?? '')].map((x) => `"${String(x).replace(/"/g, '""')}"`).join(',')).join('\n');
    const url = URL.createObjectURL(new Blob([header + body], { type: 'text/csv' }));
    const link = document.createElement('a');
    link.href = url;
    link.download = 'caploop-audit-report.csv';
    link.click();
    URL.revokeObjectURL(url);
  };
  return (
    <>
      <PageHeader title="Audit and evidence report" srs="Figure 9 (view audit and evidence report) · Table 16 audit_logs">
        <button type="button" className="btn btn-ghost" onClick={download} disabled={!rows.length}>Download CSV</button>
      </PageHeader>
      <Card>
        <div className="row" style={{ marginBottom: '.8rem' }}>
          <label htmlFor="ent" className="muted">Record type</label>
          <select id="ent" style={{ width: 'auto' }} value={entity} onChange={(e) => setEntity(e.target.value)}>{types.map((t) => <option key={t}>{t}</option>)}</select>
        </div>
        <Table rows={rows} columns={[
          { label: 'When', render: (a) => fmtDateTime(a.createdAt) },
          { label: 'User', render: (a) => userName(s, a.userId) },
          { label: 'Action', key: 'action' },
          { label: 'Record', render: (a) => `${a.entityType} #${a.entityId}` },
          { label: 'Before', render: (a) => (a.oldValue ? <code>{JSON.stringify(a.oldValue)}</code> : '-') },
          { label: 'After', render: (a) => (a.newValue ? <code>{JSON.stringify(a.newValue)}</code> : '-') },
        ]} empty={<EmptyState title="No audit entries" />} />
      </Card>
    </>
  );
}
