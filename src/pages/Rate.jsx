import { useState } from 'react';
import { Link, useParams } from 'react-router-dom';
import { useStore } from '../state/store.jsx';
import { groupName } from '../lib/select.js';
import { LEVELS, LEVEL_NAMES, weightedRating, missingCriteria, sheetFor, defenseStage } from '../lib/rules.js';
import { Badge, Banner, Card, EmptyState, PageHeader } from '../components/ui.jsx';
import { fmtDateTime } from '../lib/format.js';

export default function Rate() {
  const { defenseId } = useParams();
  const { state: s, user, perform, say } = useStore();
  const defense = s.defenses.find((d) => d.id === Number(defenseId));
  const onPanel = defense && s.panel.some((p) => p.defenseId === defense.id && p.userId === user.id);
  const rubrics = s.rubrics.filter((r) => r.active);
  const [tab, setTab] = useState(rubrics[0]?.id);
  const [drafts, setDrafts] = useState(() => {
    const out = {};
    for (const r of rubrics) {
      const sh = defense && sheetFor(s.sheets, defense.id, user.id, r.id);
      out[r.id] = { picks: { ...(sh?.picks || {}) }, remarks: { ...(sh?.remarks || {}) } };
    }
    return out;
  });
  const [problem, setProblem] = useState('');

  if (!defense || !onPanel) {
    return <Card><EmptyState title="Defense not found" text="You can only rate defenses where you are on the panel." action={<Link className="btn" to="/defenses">Back to the defense queue</Link>} /></Card>;
  }
  const rubric = rubrics.find((r) => r.id === tab);
  const sheet = sheetFor(s.sheets, defense.id, user.id, rubric.id);
  const readOnly = defense.isLocked || (sheet && sheet.status !== 'Draft') || !defense.scheduledAt;
  const draft = drafts[rubric.id];
  const rating = weightedRating(rubric.criteria, draft.picks);
  const released = defense.paperReleaseAt && new Date(defense.paperReleaseAt) <= new Date();

  const setPick = (cid, v) => setDrafts({ ...drafts, [rubric.id]: { ...draft, picks: { ...draft.picks, [cid]: v } } });
  const setRemark = (cid, v) => setDrafts({ ...drafts, [rubric.id]: { ...draft, remarks: { ...draft.remarks, [cid]: v } } });
  const save = () => perform({ type: 'saveSheet', defenseId: defense.id, rubricId: rubric.id, picks: draft.picks, remarks: draft.remarks });
  const submit = () => {
    const missing = missingCriteria(rubric.criteria, draft.picks);
    if (missing.length) {
      setProblem(`Rate every criterion before submitting. Missing: ${missing.map((m) => m.name).join(', ')}.`);
      return;
    }
    setProblem('');
    if (!window.confirm('Submit this rating sheet? You cannot change it afterwards.')) return;
    const saved = save();
    if (!saved.error) perform({ type: 'submitSheet', defenseId: defense.id, rubricId: rubric.id });
  };

  return (
    <>
      <PageHeader title={`Rate: ${groupName(s, defense.groupId)}`} srs="Figure 8 · Table 15 rating_sheets, ratings, rubric_levels">
        <Link className="btn btn-ghost" to="/defenses">Back</Link>
        <button type="button" className="btn btn-ghost" disabled={!released} onClick={() => say('Opening the paper (sample file).')}>Open paper</button>
      </PageHeader>
      <Card>
        <div className="row">
          <Badge status={defenseStage(defense)} />
          <span>{fmtDateTime(defense.scheduledAt)}, {defense.venue}</span>
          <span className="sp" />
          <span className="muted">{released ? 'Paper released to the panel' : 'Paper not released yet'}</span>
        </div>
      </Card>
      {defense.isLocked && <Banner tone="ok" title="Scores are locked">The coordinator recorded the outcome, so the ratings can no longer change.</Banner>}
      {!defense.scheduledAt && <Banner tone="warn">This defense is not scheduled yet.</Banner>}
      <div className="tabs" role="tablist" aria-label="Rating sheets">
        {rubrics.map((r) => {
          const sh = sheetFor(s.sheets, defense.id, user.id, r.id);
          return (
            <button key={r.id} type="button" role="tab" className="tab" aria-selected={tab === r.id} onClick={() => { setTab(r.id); setProblem(''); }}>
              {r.type} {sh && sh.status !== 'Draft' ? `(${sh.status})` : ''}
            </button>
          );
        })}
      </div>
      {sheet && sheet.status !== 'Draft' && <Banner tone="ok" title={`This sheet is ${sheet.status.toLowerCase()}`}>It can no longer be edited.</Banner>}
      {problem && <Banner tone="error" title="Sheet not submitted">{problem}</Banner>}
      {rubric.criteria.map((c) => {
        const picked = draft.picks[c.id];
        const level = c.levels.find((l) => l.value === picked);
        return (
          <div className="crit" key={c.id}>
            <div className="row"><h3>{c.name}</h3><span className="sp" /><span className="muted">Weight {c.weight}%</span></div>
            <div className="levels" role="group" aria-label={`Rating for ${c.name}`}>
              {LEVELS.map((v) => (
                <button key={v} type="button" className="level-btn" aria-pressed={picked === v} disabled={readOnly} onClick={() => setPick(c.id, v)}>
                  <strong>{v}</strong><small>{LEVEL_NAMES[v]}</small>
                </button>
              ))}
            </div>
            <div className="descriptor" aria-live="polite">{level ? <><strong>{level.value} {LEVEL_NAMES[level.value]}:</strong> {level.descriptor}</> : 'Choose a level to see what it means.'}</div>
            <details>
              <summary>See what each level means</summary>
              <ul>{c.levels.map((l) => <li key={l.value}><strong>{l.value}</strong> {l.descriptor}</li>)}</ul>
            </details>
            <div className="field" style={{ marginTop: '.6rem' }}>
              <label htmlFor={`r${c.id}`}>Remarks (optional)</label>
              <textarea id={`r${c.id}`} style={{ minHeight: 60 }} disabled={readOnly} value={draft.remarks[c.id] || ''} onChange={(e) => setRemark(c.id, e.target.value)} />
            </div>
          </div>
        );
      })}
      <div className="sticky-total">
        <div>
          <div className="muted">Weighted rating, {rubric.type} sheet</div>
          <div className="big-rating">{rating == null ? 'Rate all criteria' : rating}</div>
        </div>
        {!readOnly && (
          <div className="row">
            <button type="button" className="btn btn-ghost" onClick={save}>Save draft</button>
            <button type="button" className="btn btn-ok" onClick={submit}>Submit sheet</button>
          </div>
        )}
      </div>
      <p className="muted">The system computes the weighted rating. The panel decides the outcome. The manuscript sheet counts {s.settings.manuscript_share}% and the presentation sheet {100 - Number(s.settings.manuscript_share)}% of your overall rating.</p>
    </>
  );
}
