import { useState } from 'react';
import { useStore } from '../state/store.jsx';
import { roleOf, groupName, userName } from '../lib/select.js';
import { Badge, Banner, Card, EmptyState, Field, PageHeader, Table } from '../components/ui.jsx';
import { fmtDate } from '../lib/format.js';

function PanelistView() {
  const { state: s, user, perform } = useStore();
  const defenses = s.defenses.filter((d) => d.scheduledAt && s.panel.some((p) => p.defenseId === d.id && p.userId === user.id));
  const [defenseId, setDefenseId] = useState(defenses[0]?.id ?? '');
  const [chapter, setChapter] = useState('');
  const [text, setText] = useState('');
  const [errors, setErrors] = useState({});
  const mine = s.comments.filter((c) => c.panelistId === user.id);

  const submit = (e) => {
    e.preventDefault();
    const next = {};
    if (!defenseId) next.defense = 'Choose a defense.';
    if (chapter.trim().length < 3) next.chapter = 'Enter the chapter or section, for example "Chapter 3: Methodology".';
    if (text.trim().length < 10) next.text = 'Write the comment (at least 10 characters).';
    setErrors(next);
    if (Object.keys(next).length) return;
    const r = perform({ type: 'addComment', defenseId: Number(defenseId), chapterSection: chapter, commentText: text });
    if (!r.error) { setChapter(''); setText(''); }
  };

  return (
    <>
      <Card title="Add a comment">
        {defenses.length === 0 ? <EmptyState title="No scheduled defenses" text="You can add comments once a defense you sit on is scheduled." /> : (
          <form onSubmit={submit} noValidate>
            <div className="form-grid">
              <Field label="Defense" htmlFor="cd" error={errors.defense}>
                <select id="cd" value={defenseId} onChange={(e) => setDefenseId(e.target.value)}>{defenses.map((d) => <option key={d.id} value={d.id}>{groupName(s, d.groupId)} ({d.type})</option>)}</select>
              </Field>
              <Field label="Chapter or section" htmlFor="cc" error={errors.chapter}>
                <input id="cc" type="text" value={chapter} onChange={(e) => setChapter(e.target.value)} />
              </Field>
            </div>
            <Field label="Comment" htmlFor="ct" error={errors.text}><textarea id="ct" value={text} onChange={(e) => setText(e.target.value)} /></Field>
            <button className="btn" type="submit">Record comment</button>
          </form>
        )}
      </Card>
      <Card title="Your comments">
        <Table rows={mine} columns={[
          { label: 'Group', render: (c) => groupName(s, s.defenses.find((d) => d.id === c.defenseId).groupId) },
          { label: 'Chapter or section', key: 'chapterSection' },
          { label: 'Comment', key: 'commentText' },
          { label: 'Status', render: (c) => { const src = s.itemSources.find((x) => x.commentId === c.id); return src ? <Badge status={s.items.find((i) => i.id === src.itemId).status}>{`Item #${src.itemId}: ${s.items.find((i) => i.id === src.itemId).status}`}</Badge> : <Badge status="Pending">Waiting for the coordinator</Badge>; } },
        ]} empty={<EmptyState title="No comments yet" />} />
      </Card>
    </>
  );
}

function CoordinatorView() {
  const { state: s, perform } = useStore();
  const defenses = s.defenses.filter((d) => s.comments.some((c) => c.defenseId === d.id));
  const [defenseId, setDefenseId] = useState(defenses[0]?.id ?? '');
  const [picked, setPicked] = useState([]);
  const [chapter, setChapter] = useState('');
  const [action, setAction] = useState('');
  const [severity, setSeverity] = useState('Minor');
  const [due, setDue] = useState('');
  const [error, setError] = useState('');
  const comments = s.comments.filter((c) => c.defenseId === Number(defenseId));
  const merged = (c) => s.itemSources.find((x) => x.commentId === c.id);
  const toggle = (c) => {
    const next = picked.includes(c.id) ? picked.filter((x) => x !== c.id) : [...picked, c.id];
    setPicked(next);
    if (!chapter && next.length) setChapter(c.chapterSection);
    setError('');
  };
  const submit = (e) => {
    e.preventDefault();
    const r = perform({ type: 'consolidate', defenseId: Number(defenseId), commentIds: picked, chapterSection: chapter, requiredAction: action, severity, dueDate: due });
    if (r.error) setError(r.error); else { setPicked([]); setChapter(''); setAction(''); setDue(''); }
  };
  if (!defenses.length) return <Card><EmptyState title="No panel comments yet" text="Panel members record comments after the defense." /></Card>;
  return (
    <>
      <Card title="Panel comments">
        <Field label="Defense" htmlFor="cdef">
          <select id="cdef" value={defenseId} onChange={(e) => { setDefenseId(e.target.value); setPicked([]); }}>{defenses.map((d) => <option key={d.id} value={d.id}>{groupName(s, d.groupId)} ({d.type})</option>)}</select>
        </Field>
        <Table rows={comments} columns={[
          { label: 'Merge', render: (c) => merged(c) ? <span className="muted">Item #{merged(c).itemId}</span> : <input type="checkbox" aria-label={`Select comment ${c.id}`} checked={picked.includes(c.id)} onChange={() => toggle(c)} /> },
          { label: 'Panel member', render: (c) => userName(s, c.panelistId) },
          { label: 'Chapter or section', key: 'chapterSection' },
          { label: 'Comment', key: 'commentText' },
          { label: 'Date', render: (c) => fmtDate(c.createdAt) },
        ]} />
      </Card>
      <Card title="Merge the selected comments into one revision item">
        <form onSubmit={submit} noValidate>
          {error && <Banner tone="error">{error}</Banner>}
          {picked.length === 0 && <p className="muted">Tick one or more comments above. Comments that ask for the same thing become one item.</p>}
          <div className="form-grid">
            <Field label="Chapter or section" htmlFor="ic"><input id="ic" type="text" value={chapter} onChange={(e) => setChapter(e.target.value)} /></Field>
            <Field label="Severity" htmlFor="is"><select id="is" value={severity} onChange={(e) => setSeverity(e.target.value)}><option>Minor</option><option>Major</option></select></Field>
          </div>
          <Field label="Required action for the group" htmlFor="ia"><textarea id="ia" value={action} onChange={(e) => { setAction(e.target.value); setError(''); }} /></Field>
          <Field label="Due date (optional)" htmlFor="id"><input id="id" type="date" value={due} onChange={(e) => setDue(e.target.value)} /></Field>
          <button type="submit" className="btn" disabled={picked.length === 0}>Open revision item and notify the group</button>
        </form>
      </Card>
    </>
  );
}

export default function Comments() {
  const { user } = useStore();
  return (
    <>
      <PageHeader title="Comments" srs="Figure 8 · Figure 11 · Table 16 panel_comments, revision_items, item_sources" />
      {roleOf(user) === 'Panel Member' ? <PanelistView /> : <CoordinatorView />}
    </>
  );
}
