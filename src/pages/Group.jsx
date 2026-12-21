import { useState } from 'react';
import { useStore } from '../state/store.jsx';
import { myGroupId, userName } from '../lib/select.js';
import { TERMS } from '../data/seed.js';
import { Badge, Banner, Card, EmptyState, Field, PageHeader, Table } from '../components/ui.jsx';
import { fmtDate } from '../lib/format.js';

function Register() {
  const { state: s, perform } = useStore();
  const [title, setTitle] = useState('');
  const [term, setTerm] = useState(TERMS[0]);
  const [advisorId, setAdvisorId] = useState('');
  const [emails, setEmails] = useState('');
  const [errors, setErrors] = useState({});
  const [failure, setFailure] = useState('');
  const advisors = s.users.filter((u) => u.roles.includes('Advisor') && u.status === 'Active');

  const submit = (e) => {
    e.preventDefault();
    const next = {};
    if (title.trim().length < 10) next.title = 'Enter the project title (at least 10 characters).';
    if (!advisorId) next.advisorId = 'Choose your advisor.';
    const list = emails.split(/[\n,;]+/).map((x) => x.trim()).filter(Boolean);
    if (!list.length) next.emails = 'Add at least one other member by email.';
    setErrors(next);
    setFailure('');
    if (Object.keys(next).length) return;
    const r = perform({ type: 'registerGroup', title, term, advisorId, memberEmails: list });
    if (r.error) setFailure(r.error);
  };

  return (
    <Card title="Register your capstone group">
      <form onSubmit={submit} noValidate>
        {failure && <Banner tone="error" title="The group was not registered">{failure}</Banner>}
        <Field label="Project title" htmlFor="title" error={errors.title}>
          <input id="title" type="text" value={title} onChange={(e) => setTitle(e.target.value)} placeholder="Example: BayanApp: A Barangay Service Request Tracker" />
        </Field>
        <div className="form-grid">
          <Field label="Academic term" htmlFor="term">
            <select id="term" value={term} onChange={(e) => setTerm(e.target.value)}>{TERMS.map((t) => <option key={t}>{t}</option>)}</select>
          </Field>
          <Field label="Advisor" htmlFor="advisor" error={errors.advisorId}>
            <select id="advisor" value={advisorId} onChange={(e) => setAdvisorId(e.target.value)}>
              <option value="">Choose an advisor</option>
              {advisors.map((a) => <option key={a.id} value={a.id}>{a.fullName}</option>)}
            </select>
          </Field>
        </div>
        <Field label="Other members (email, one per line)" htmlFor="emails" error={errors.emails} hint="You are added as the leader. Try noel.cortez@caploop.demo.">
          <textarea id="emails" value={emails} onChange={(e) => setEmails(e.target.value)} />
        </Field>
        <button className="btn" type="submit">Register group</button>
      </form>
    </Card>
  );
}

export default function Group() {
  const { state: s, user, perform } = useStore();
  const gid = myGroupId(s, user.id);
  if (!gid) {
    return (
      <>
        <PageHeader title="My group" srs="Figure 7 (register group) · Table 14 capstone_groups" />
        <Banner title="You are not in a group yet">Fill in the form below. The advisor receives a request to sign the advisor agreement.</Banner>
        <Register />
      </>
    );
  }
  const group = s.groups.find((g) => g.id === gid);
  const agreement = s.agreements.find((a) => a.groupId === gid);
  const members = s.members.filter((m) => m.groupId === gid);
  const files = s.files.filter((f) => f.groupId === gid);
  return (
    <>
      <PageHeader title="My group" srs="Figure 7 · Table 14 capstone_groups, group_members, advisor_agreements, files" />
      <Card title={group.title} action={<Badge status={group.status} />}>
        <p className="muted">{group.stage} · {group.term} · Registered {fmtDate(group.createdAt)}</p>
      </Card>
      <div className="grid cols-2">
        <Card title="Members">
          <Table rows={members} rowKey="userId" columns={[
            { label: 'Name', render: (m) => userName(s, m.userId) },
            { label: 'Role in group', key: 'memberRole' },
          ]} />
        </Card>
        <Card title="Advisor agreement">
          <p><strong>{userName(s, agreement.advisorId)}</strong></p>
          <p><Badge status={agreement.status} /> {agreement.signedAt && <span className="muted">Signed {fmtDate(agreement.signedAt)}</span>}</p>
          {agreement.status === 'Pending' && <Banner tone="warn">Your advisor has been asked to sign. You cannot be endorsed before the agreement is signed.</Banner>}
          {user.roles.includes('Advisor') && agreement.advisorId === user.id && agreement.status === 'Pending' && <button type="button" className="btn" onClick={() => perform({ type: 'signAgreement', agreementId: agreement.id })}>Sign</button>}
        </Card>
      </div>
      <Card title="Uploaded files and versions">
        <Table rows={files} columns={[
          { label: 'File', key: 'name' },
          { label: 'Version', render: (f) => `v${f.version}` },
          { label: 'Uploaded by', render: (f) => userName(s, f.uploadedBy) },
          { label: 'Date', render: (f) => fmtDate(f.uploadedAt) },
        ]} empty={<EmptyState title="No files yet" text="Files appear here when you submit a form or answer a revision item." />} />
      </Card>
    </>
  );
}
