import { useState } from 'react';
import { Link } from 'react-router-dom';
import { useStore } from '../state/store.jsx';
import { roleOf, groupName, userName, fileName, myGroupId, visibleItems } from '../lib/select.js';
import { ITEM_STATUSES, implementationGate } from '../lib/rules.js';
import { Badge, Banner, Card, EmptyState, Field, FilePicker, Modal, PageHeader, Table } from '../components/ui.jsx';
import { fmtDate } from '../lib/format.js';

function RespondModal({ item, onClose }) {
  const { perform } = useStore();
  const [description, setDescription] = useState('');
  const [file, setFile] = useState(null);
  const [errors, setErrors] = useState({});
  const save = () => {
    const next = {};
    if (description.trim().length < 10) next.description = 'Describe the change you made (at least 10 characters).';
    if (!file) next.file = 'Attach the revised file or the evidence.';
    setErrors(next);
    if (Object.keys(next).length) return;
    const r = perform({ type: 'respondItem', itemId: item.id, description, file });
    if (r.error) setErrors({ file: r.error }); else onClose();
  };
  return (
    <Modal title={`Answer revision item #${item.id}`} onClose={onClose} footer={<>
      <button type="button" className="btn btn-ghost" onClick={onClose}>Cancel</button>
      <button type="button" className="btn" onClick={save}>Send response</button>
    </>}>
      <p><strong>{item.chapterSection}</strong><br />{item.requiredAction}</p>
      <Field label="What did you change?" htmlFor="rd" error={errors.description}><textarea id="rd" value={description} onChange={(e) => setDescription(e.target.value)} /></Field>
      <FilePicker id="rf" file={file} onChange={setFile} error={errors.file} />
    </Modal>
  );
}

function DecideModal({ item, decision, onClose }) {
  const { perform } = useStore();
  const [remarks, setRemarks] = useState('');
  const [error, setError] = useState('');
  const save = () => {
    const r = perform({ type: 'decideItem', itemId: item.id, decision, remarks });
    if (r.error) setError(r.error); else onClose();
  };
  return (
    <Modal title={`${decision === 'Verified' ? 'Verify' : 'Return'} item #${item.id}`} onClose={onClose} footer={<>
      <button type="button" className="btn btn-ghost" onClick={onClose}>Cancel</button>
      <button type="button" className={`btn ${decision === 'Verified' ? 'btn-ok' : 'btn-warn'}`} onClick={save}>{decision === 'Verified' ? 'Verify item' : 'Return to group'}</button>
    </>}>
      <Field label={decision === 'Verified' ? 'Remarks (optional)' : 'Remarks for the group'} htmlFor="dr" error={error}>
        <textarea id="dr" value={remarks} onChange={(e) => { setRemarks(e.target.value); setError(''); }} />
      </Field>
    </Modal>
  );
}

function ItemCard({ item }) {
  const { state: s, user } = useStore();
  const role = roleOf(user);
  const [modal, setModal] = useState(null);
  const sources = s.itemSources.filter((x) => x.itemId === item.id).map((x) => s.comments.find((c) => c.id === x.commentId));
  const events = [
    ...s.responses.filter((r) => r.itemId === item.id).map((r) => ({ at: r.submittedAt, kind: 'response', r })),
    ...s.verifications.filter((v) => v.itemId === item.id).map((v) => ({ at: v.verifiedAt, kind: 'decision', v })),
  ].sort((a, b) => new Date(a.at) - new Date(b.at));
  const canAnswer = role === 'Student' && myGroupId(s, user.id) === item.groupId && ['Open', 'Returned'].includes(item.status);
  const canDecide = role === 'Panel Member' && item.raisedBy === user.id && item.status === 'Addressed';
  return (
    <article className={`item ${item.status.toLowerCase()}`}>
      <div className="row">
        <strong>#{item.id} {item.chapterSection}</strong>
        <Badge status={item.status} />
        <Badge status={item.severity} />
        <span className="sp" />
        {role !== 'Student' && <span className="muted">{groupName(s, item.groupId)}</span>}
        {item.dueDate && <span className="muted">Due {fmtDate(item.dueDate)}</span>}
      </div>
      <p>{item.requiredAction}</p>
      <details>
        <summary>History ({events.length + 1} {events.length === 0 ? 'entry' : 'entries'})</summary>
        <div className="timeline">
          <div>Opened by {userName(s, item.consolidatedBy)} on {fmtDate(item.createdAt)}.</div>
          {sources.map((c) => c && <div key={c.id} className="quote">{userName(s, c.panelistId)}: {c.commentText}</div>)}
          {events.map((e) => e.kind === 'response' ? (
            <div key={`r${e.r.id}`}><strong>{userName(s, e.r.respondedBy)}</strong> answered on {fmtDate(e.at)}: {e.r.description} <span className="muted">[{fileName(s, e.r.fileId)?.name}]</span></div>
          ) : (
            <div key={`v${e.v.id}`}><strong>{userName(s, e.v.verifiedBy)}</strong> {e.v.decision.toLowerCase()} it on {fmtDate(e.at)}.{e.v.remarks && ` Remarks: ${e.v.remarks}`}</div>
          ))}
        </div>
      </details>
      {item.status === 'Returned' && role === 'Student' && <Banner tone="warn" title="Returned by the panel member">{[...s.verifications].reverse().find((v) => v.itemId === item.id)?.remarks}</Banner>}
      <div className="row">
        {canAnswer && <button type="button" className="btn btn-sm" onClick={() => setModal('respond')}>{item.status === 'Returned' ? 'Answer again' : 'Answer item'}</button>}
        {canDecide && <><button type="button" className="btn btn-sm btn-ok" onClick={() => setModal('Verified')}>Verify</button><button type="button" className="btn btn-sm btn-warn" onClick={() => setModal('Returned')}>Return with remarks</button></>}
        {role === 'Panel Member' && item.raisedBy === user.id && item.status !== 'Addressed' && <span className="muted">{item.status === 'Verified' ? 'You verified this item.' : 'Waiting for the group to answer.'}</span>}
      </div>
      {modal === 'respond' && <RespondModal item={item} onClose={() => setModal(null)} />}
      {(modal === 'Verified' || modal === 'Returned') && <DecideModal item={item} decision={modal} onClose={() => setModal(null)} />}
    </article>
  );
}

export default function Revisions() {
  const { state: s, user } = useStore();
  const role = roleOf(user);
  const [status, setStatus] = useState('All');
  const [group, setGroup] = useState('All');
  const all = visibleItems(s, user);
  const counts = Object.fromEntries(ITEM_STATUSES.map((x) => [x, all.filter((i) => i.status === x).length]));
  const shown = all.filter((i) => (status === 'All' || i.status === status) && (group === 'All' || i.groupId === Number(group)));
  const groupIds = [...new Set(all.map((i) => i.groupId))];
  const gid = myGroupId(s, user.id);
  const gate = role === 'Student' && gid ? implementationGate(s, gid) : null;
  const title = role === 'Panel Member' ? 'Verify items' : role === 'Advisor' ? 'Revision progress' : 'Revisions';

  return (
    <>
      <PageHeader title={title} srs="Figure 11 · Table 16 revision_items, revision_responses, verifications · TC-RV-05" />
      {gate && all.length > 0 && <Banner tone={gate.ok ? 'ok' : 'warn'} title={gate.ok ? 'All items are Verified' : 'Approval for implementation is blocked'}>{gate.ok ? 'The chairperson can now record the approval for implementation.' : gate.reason}</Banner>}
      {(role === 'Coordinator' || role === 'Chairperson') && (
        <Card title="Approval for implementation, by group">
          <Table rows={s.groups.filter((g) => s.items.some((i) => i.groupId === g.id))} columns={[
            { label: 'Group', render: (g) => <Link to={`/lifecycle/${g.id}`}>{groupName(s, g.id)}</Link> },
            { label: 'Verified', render: (g) => `${s.items.filter((i) => i.groupId === g.id && i.status === 'Verified').length} of ${s.items.filter((i) => i.groupId === g.id).length}` },
            { label: 'Approval', render: (g) => { const r = implementationGate(s, g.id); return r.ok ? <Badge status="Approved">Ready</Badge> : <Badge status="Fail">Blocked</Badge>; } },
          ]} />
        </Card>
      )}
      <div className="tabs" role="group" aria-label="Filter by status">
        {['All', ...ITEM_STATUSES].map((x) => (
          <button key={x} type="button" className="tab" aria-selected={status === x} onClick={() => setStatus(x)}>{x}{x !== 'All' ? ` (${counts[x]})` : ` (${all.length})`}</button>
        ))}
        {groupIds.length > 1 && role !== 'Student' && (
          <select aria-label="Filter by group" style={{ width: 'auto' }} value={group} onChange={(e) => setGroup(e.target.value)}>
            <option value="All">All groups</option>
            {groupIds.map((g) => <option key={g} value={g}>{groupName(s, g)}</option>)}
          </select>
        )}
      </div>
      {shown.length === 0 ? (
        <Card><EmptyState title={all.length === 0 ? 'No revision items' : 'No items match this filter'} text={all.length === 0 ? 'Items appear after the panel records comments and the coordinator merges them.' : 'Choose another status.'} /></Card>
      ) : shown.map((i) => <ItemCard key={i.id} item={i} />)}
    </>
  );
}
