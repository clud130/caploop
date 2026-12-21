import { describe, it, expect } from 'vitest';
import { makeSeed } from '../data/seed.js';
import {
  weightedRating,
  calibration,
  implementationGate,
  paperReleaseAt,
  defenseOverall,
  pendingPanelists,
  fileProblem,
  defenseStage,
} from './rules.js';
import { apply } from '../state/reducer.js';

const NOW = new Date('2026-12-21T08:00:00Z').getTime();
const seed = () => makeSeed(NOW);

describe('weighted overall rating', () => {
  const criteria = [
    { id: 1, name: 'A', weight: 60 },
    { id: 2, name: 'B', weight: 40 },
  ];
  it('weights the chosen levels', () => {
    expect(weightedRating(criteria, { 1: 100, 2: 50 })).toBe(80);
  });
  it('returns null while a criterion is still unrated', () => {
    expect(weightedRating(criteria, { 1: 100 })).toBeNull();
  });
});

describe('calibration view', () => {
  it('flags criteria where panelists differ by the department threshold or more', () => {
    const s = seed();
    const cal = calibration(s, 2);
    expect(cal.threshold).toBe(30);
    expect(cal.rows.some((r) => r.flagged)).toBe(true);
    expect(cal.rows.every((r) => r.spread >= 0)).toBe(true);
  });
});

describe('closed-loop approval for implementation (TC-RV-05)', () => {
  it('is refused while an item is not Verified', () => {
    const s = seed();
    const gate = implementationGate(s, 1);
    expect(gate.ok).toBe(false);
    expect(gate.blocking.length).toBeGreaterThan(0);
  });
  it('is blocked by the reducer for the chairperson, with the unverified items named', () => {
    const s = seed();
    const form = s.forms.find((f) => f.groupId === 1 && f.type === 'Approval for Implementation');
    const submitted = apply(s, { type: 'submitForm', by: 1, formId: form.id });
    expect(submitted.error).toBeUndefined();
    const r = apply(submitted.state, { type: 'decideForm', by: 18, formId: form.id, decision: 'Approved' });
    expect(r.error).toMatch(/not Verified/);
  });
  it('is accepted once every item is Verified', () => {
    let s = seed();
    for (const item of s.items.filter((i) => i.groupId === 1 && i.status !== 'Verified')) {
      if (item.status === 'Open' || item.status === 'Returned') {
        const r = apply(s, { type: 'respondItem', by: 1, itemId: item.id, description: 'Revised the section as requested.', file: { name: 'revision.pdf', size: 1000 } });
        expect(r.error).toBeUndefined();
        s = r.state;
      }
      const v = apply(s, { type: 'decideItem', by: item.raisedBy, itemId: item.id, decision: 'Verified', remarks: '' });
      expect(v.error).toBeUndefined();
      s = v.state;
    }
    expect(implementationGate(s, 1).ok).toBe(true);
    const form = s.forms.find((f) => f.groupId === 1 && f.type === 'Approval for Implementation');
    s = apply(s, { type: 'submitForm', by: 1, formId: form.id }).state;
    const done = apply(s, { type: 'decideForm', by: 18, formId: form.id, decision: 'Approved' });
    expect(done.error).toBeUndefined();
  });
});

describe('outcome recording', () => {
  it('is refused until every panelist has submitted, then locks the scores', () => {
    const s = seed();
    expect(pendingPanelists(s, 2).length).toBeGreaterThan(0);
    const refused = apply(s, { type: 'recordOutcome', by: 17, defenseId: 2, outcome: 'Pass' });
    expect(refused.error).toMatch(/not submitted/i);
  });
  it('only the coordinator may record it', () => {
    const r = apply(seed(), { type: 'recordOutcome', by: 13, defenseId: 2, outcome: 'Pass' });
    expect(r.error).toBeTruthy();
  });
  it('locks sheets and stores the overall rating once all are submitted', () => {
    let s = seed();
    for (const rubric of s.rubrics) {
      const sheet = s.sheets.find((x) => x.defenseId === 2 && x.panelistId === 15 && x.rubricId === rubric.id);
      const picks = Object.fromEntries(rubric.criteria.map((c) => [c.id, 70]));
      s = apply(s, { type: 'saveSheet', by: 15, defenseId: 2, rubricId: rubric.id, picks, remarks: {} }).state;
      const sub = apply(s, { type: 'submitSheet', by: 15, defenseId: 2, rubricId: rubric.id });
      expect(sub.error, sheet ? '' : 'sheet created on save').toBeUndefined();
      s = sub.state;
    }
    expect(defenseOverall(s, 2)).not.toBeNull();
    const done = apply(s, { type: 'recordOutcome', by: 17, defenseId: 2, outcome: 'Pass with Minor Revision' });
    expect(done.error).toBeUndefined();
    const d = done.state.defenses.find((x) => x.id === 2);
    expect(d.isLocked).toBe(true);
    expect(defenseStage(d)).toBe('Closed');
    expect(done.state.sheets.filter((x) => x.defenseId === 2).every((x) => x.status === 'Locked')).toBe(true);
  });
});

describe('small rules', () => {
  it('releases the paper the configured number of days before the defense', () => {
    expect(paperReleaseAt('2026-12-30T09:00:00.000Z', 5)).toBe('2026-12-25T09:00:00.000Z');
  });
  it('limits uploads by type and size', () => {
    expect(fileProblem({ name: 'x.exe', size: 10 })).toMatch(/not allowed/);
    expect(fileProblem({ name: 'x.pdf', size: 20 * 1024 * 1024 })).toMatch(/larger/);
    expect(fileProblem({ name: 'x.pdf', size: 1024 })).toBe('');
  });
});
