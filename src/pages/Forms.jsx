import { useState } from 'react';
import { Link } from 'react-router-dom';
import { useStore } from '../state/store.jsx';
import { roleOf, groupName, userName, fileName, visibleGroups, advisorOf } from '../lib/select.js';
import { FORM_APPROVER, UPLOAD_FORMS, implementationGate } from '../lib/rules.js';
import { Badge, Banner, Card, EmptyState, Field, FilePicker, Modal, PageHeader, Table } from '../components/ui.jsx';
import { fmtDate } from '../lib/format.js';

function UploadModal({ form, onClose, onSubmit }) {
  const [file, setFile] = useState(null);
  const [error, setError] = useState('');
  return (
    <Modal title={`Submit: ${form.type}`} onClose={onClose} footer={<>
      <button type="button" className="btn btn-ghost" onClick={onClose}>Cancel</button>
      <button type="button" className="btn" onClick={() => { if (!file) return setError('Choose a file to attach.'); onSubmit(file, setError); }}>Submit</button>
    </>}>
      <FilePicker id="form-file" file={file} onChange={(f) => { setFile(f); setError(''); }} error={error} />
    </Modal>
  );
}

function ReturnModal({ form, onClose, onSubmit }) {
  const [remarks, setRemarks] = useState('');
  const [error, setError] = useState('');
  return (
    <Modal title={`Return: ${form.type}`} onClose={onClose} footer={<>
      <button type="button" className="btn btn-ghost" onClick={onClose}>Cancel</button>
      <button type="button" className="btn btn-warn" onClick={() => { if (remarks.trim().length < 5) return setError('Write the remarks (at least 5 characters).'); onSubmit(remarks); }}>Return to group</button>
    </>}>
      <Field label="Remarks for the group" htmlFor="remarks" error={error}>
        <textarea id="remarks" value={remarks} onChange={(e) => { setRemarks(e.target.value); setError(''); }} />
      </Field>
    </Modal>
  );
}

export default function Forms() {
  const { state: s, user, perform } = useStore();
  const role = roleOf(user);
  const staff = ['Coordinator', 'Chairperson', 'Advisor'].includes(role);
  const [status, setStatus] = useState('All');
  const [mineOnly, setMineOnly] = useState(staff);
  const [modal, setModal] = useState(null);
  const gids = new Set(visibleGroups(s, user).map((g) => g.id));
  const canDecide = (f) => FORM_APPROVER[f.type] === role && f.status === 'Submitted' && (role !== 'Advisor' || advisorOf(s, f.groupId) === user.id);

  let rows = s.forms.filter((f) => gids.has(f.groupId));
  if (status !== 'All') rows = rows.filter((f) => f.status === status);
  if (mineOnly && staff) rows = rows.filter(canDecide);
  const pendingAgreements = s.agreements.filter((a) => a.advisorId === user.id && a.status === 'Pending');
  const title = role === 'Student' ? 'Forms and files' : role === 'Coordinator' ? 'Endorsements and forms' : 'Approvals';

  const decide = (f, decision, remarks = '') => perform({ type: 'decideForm', formId: f.id, decision, remarks });

  return (
    <>
      <PageHeader title={title} srs="Figure 7 · Table 14 form_records · Table 13 actors" />
      {role === 'Advisor' && pendingAgreements.length > 0 && (
        <Card title="Advisor agreements to sign">
          <Table rows={pendingAgreements} columns={[
            { label: 'Group', render: (a) => groupName(s, a.groupId) },
            { label: 'Status', render: (a) => <Badge status={a.status} /> },
            { label: 'Action', render: (a) => <button type="button" className="btn btn-sm" onClick={() => perform({ type: 'signAgreement', agreementId: a.id })}>Sign agreement</button> },
          ]} />
        </Card>
      )}
      <Card>
        <div className="row" style={{ marginBottom: '.8rem' }}>
          <label htmlFor="status" className="muted">Status</label>
          <select id="status" style={{ width: 'auto' }} value={status} onChange={(e) => setStatus(e.target.value)}>
            {['All', 'Draft', 'Submitted', 'Approved', 'Returned'].map((x) => <option key={x}>{x}</option>)}
          </select>
          {staff && <label className="check"><input type="checkbox" checked={mineOnly} onChange={(e) => setMineOnly(e.target.checked)} /> Only forms waiting for my decision</label>}
        </div>
        <Table rows={rows} columns={[
          ...(role !== 'Student' ? [{ label: 'Group', render: (f) => <Link to={`/lifecycle/${f.groupId}`}>{groupName(s, f.groupId)}</Link> }] : []),
          { label: 'Form', key: 'type' },
          { label: 'Stage', key: 'stage' },
          { label: 'Decided by', render: (f) => FORM_APPROVER[f.type] },
          { label: 'Status', render: (f) => <Badge status={f.status} /> },
          { label: 'File', render: (f) => fileName(s, f.fileId)?.name ?? '-' },
          { label: 'Details', render: (f) => (
            <span>
              {f.status === 'Returned' && f.remarks && <em>Remarks: {f.remarks}</em>}
              {f.status === 'Approved' && <span className="muted">{userName(s, f.approvedBy)}, {fmtDate(f.approvedAt)}</span>}
              {f.type === 'Approval for Implementation' && f.status !== 'Approved' && !implementationGate(s, f.groupId).ok && role !== 'Advisor' && (
                <span className="error">Blocked: {implementationGate(s, f.groupId).reason}</span>
              )}
            </span>
          ) },
          { label: 'Action', render: (f) => {
            const mine = role === 'Student' && s.members.some((m) => m.groupId === f.groupId && m.userId === user.id);
            if (mine && ['Draft', 'Returned'].includes(f.status)) {
              return UPLOAD_FORMS.includes(f.type)
                ? <button type="button" className="btn btn-sm" onClick={() => setModal({ kind: 'upload', form: f })}>{f.status === 'Returned' ? 'Resubmit' : 'Submit'} file</button>
                : <button type="button" className="btn btn-sm" onClick={() => perform({ type: 'submitForm', formId: f.id })}>Request approval</button>;
            }
            if (canDecide(f)) {
              if (f.type === 'Approval for Oral Defense') return <Link className="btn btn-sm" to="/defenses">Assign panel</Link>;
              return (
                <span className="row">
                  <button type="button" className="btn btn-sm btn-ok" onClick={() => decide(f, 'Approved')}>Approve</button>
                  <button type="button" className="btn btn-sm btn-warn" onClick={() => setModal({ kind: 'return', form: f })}>Return</button>
                </span>
              );
            }
            return <span className="muted">-</span>;
          } },
        ]} empty={<EmptyState title="No forms match" text={mineOnly && staff ? 'No form is waiting for your decision. Untick the box to see all forms.' : 'Try another status.'} />} />
      </Card>
      {role === 'Student' && <Banner title="How approvals work">Each form is decided by the role shown in the table. The system records the decision with the date, replacing the signature on the paper folder.</Banner>}
      {modal?.kind === 'upload' && (
        <UploadModal form={modal.form} onClose={() => setModal(null)} onSubmit={(file, setError) => {
          const r = perform({ type: 'submitForm', formId: modal.form.id, file });
          if (r.error) setError(r.error); else setModal(null);
        }} />
      )}
      {modal?.kind === 'return' && (
        <ReturnModal form={modal.form} onClose={() => setModal(null)} onSubmit={(remarks) => {
          const r = decide(modal.form, 'Returned', remarks);
          if (!r.error) setModal(null);
        }} />
      )}
    </>
  );
}
