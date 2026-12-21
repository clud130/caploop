// Pure business rules taken from the CapLoop manuscript (Chapter 5, Tables 13-16, Figures 8, 10, 11).
// Keeping them free of React makes them easy to test and to explain during the defense.

export const LEVELS = [20, 50, 70, 90, 100];
export const LEVEL_NAMES = { 20: 'Beginning', 50: 'Developing', 70: 'Satisfactory', 90: 'Proficient', 100: 'Excellent' };

export const OUTCOMES = ['Pass', 'Pass with Minor Revision', 'Pass with Major Revision', 'Redefense', 'Fail'];
export const PASSING_OUTCOMES = ['Pass', 'Pass with Minor Revision', 'Pass with Major Revision'];
export const ITEM_STATUSES = ['Open', 'Addressed', 'Verified', 'Returned'];
export const FORM_TYPES = [
  'Endorsement',
  'Approval for Oral Defense',
  'Gantt Chart',
  'QA Certificate',
  'Approval for Implementation',
  'Approval of Manuscript',
  'Approval for Printing',
  'Request for Amendment',
];

// Who decides each form (Table 13 actors, Figure 7 lifecycle use cases).
export const FORM_APPROVER = {
  Endorsement: 'Coordinator',
  'Approval for Oral Defense': 'Chairperson',
  'Gantt Chart': 'Advisor',
  'QA Certificate': 'Coordinator',
  'Approval for Implementation': 'Chairperson',
  'Approval of Manuscript': 'Chairperson',
  'Approval for Printing': 'Chairperson',
  'Request for Amendment': 'Chairperson',
};

// Forms that need a file attached by the students; the others are requested with one click.
export const UPLOAD_FORMS = ['Gantt Chart', 'QA Certificate', 'Request for Amendment'];

export const ALLOWED_FILE_TYPES = ['pdf', 'docx', 'pptx', 'xlsx', 'png', 'jpg', 'jpeg'];
export const MAX_FILE_MB = 10;

export function criterionDescriptor(name, level) {
  const text = {
    20: 'is missing or unclear; major gaps that prevent the panel from judging it.',
    50: 'is partly shown; several important gaps or errors remain.',
    70: 'meets the basic requirement; some parts need correction.',
    90: 'is clear and well supported; only minor corrections are needed.',
    100: 'is complete, correct, and convincingly supported.',
  };
  return `${name} ${text[level]}`;
}

const round2 = (n) => Math.round(n * 100) / 100;

export function weightedRating(criteria, picks) {
  if (!criteria.length) return null;
  let total = 0;
  let weights = 0;
  for (const c of criteria) {
    const v = picks?.[c.id];
    if (v == null) return null;
    total += v * c.weight;
    weights += c.weight;
  }
  return weights ? round2(total / weights) : null;
}

export function missingCriteria(criteria, picks) {
  return criteria.filter((c) => picks?.[c.id] == null);
}

const isFinal = (sheet) => sheet && (sheet.status === 'Submitted' || sheet.status === 'Locked');

export function sheetFor(sheets, defenseId, panelistId, rubricId) {
  return sheets.find((s) => s.defenseId === defenseId && s.panelistId === panelistId && s.rubricId === rubricId);
}

// A panelist's overall rating mixes the Manuscript and Presentation sheets by the department's share setting.
export function panelistOverall(state, defenseId, panelistId) {
  const share = Number(state.settings.manuscript_share) / 100;
  const parts = state.rubrics
    .filter((r) => r.active)
    .map((r) => {
      const sheet = sheetFor(state.sheets, defenseId, panelistId, r.id);
      return { rubric: r, rating: isFinal(sheet) ? weightedRating(r.criteria, sheet.picks) : null };
    });
  const m = parts.find((p) => p.rubric.type === 'Manuscript');
  const p = parts.find((x) => x.rubric.type === 'Presentation');
  if (!m || !p || m.rating == null || p.rating == null) return null;
  return round2(m.rating * share + p.rating * (1 - share));
}

export function defenseOverall(state, defenseId) {
  const defense = state.defenses.find((d) => d.id === defenseId);
  if (!defense) return null;
  const values = state.panel.filter((p) => p.defenseId === defenseId).map((p) => panelistOverall(state, defenseId, p.userId));
  if (!values.length || values.some((v) => v == null)) return null;
  return round2(values.reduce((a, b) => a + b, 0) / values.length);
}

export function pendingPanelists(state, defenseId) {
  return state.panel
    .filter((p) => p.defenseId === defenseId)
    .filter((p) => panelistOverall(state, defenseId, p.userId) == null)
    .map((p) => p.userId);
}

// Calibration view (Figure 8): compare panelists criterion by criterion and flag large differences.
export function calibration(state, defenseId) {
  const threshold = Number(state.settings.calibration_threshold);
  const panelists = state.panel.filter((p) => p.defenseId === defenseId).map((p) => p.userId);
  const rows = [];
  for (const rubric of state.rubrics.filter((r) => r.active)) {
    for (const c of rubric.criteria) {
      const values = {};
      for (const uid of panelists) {
        const sheet = sheetFor(state.sheets, defenseId, uid, rubric.id);
        values[uid] = isFinal(sheet) && sheet.picks?.[c.id] != null ? sheet.picks[c.id] : null;
      }
      const present = Object.values(values).filter((v) => v != null);
      const spread = present.length > 1 ? Math.max(...present) - Math.min(...present) : 0;
      rows.push({ rubric, criterion: c, values, spread, flagged: spread >= threshold });
    }
  }
  const overall = {};
  for (const uid of panelists) overall[uid] = panelistOverall(state, defenseId, uid);
  const present = Object.values(overall).filter((v) => v != null);
  const overallSpread = present.length > 1 ? round2(Math.max(...present) - Math.min(...present)) : 0;
  return { threshold, panelists, rows, overall, overallSpread, overallFlagged: overallSpread >= threshold };
}

// The closed-loop rule (FR in Chapter 5, test case TC-RV-05): approval for implementation is refused
// while any revision item of the group is not Verified.
export function implementationGate(state, groupId) {
  const blocking = state.items.filter((i) => i.groupId === groupId && i.status !== 'Verified');
  const defenses = state.defenses.filter((d) => d.groupId === groupId && d.outcome);
  const last = defenses[defenses.length - 1];
  if (!last) return { ok: false, blocking, reason: 'No defense outcome has been recorded for this group yet.' };
  if (!PASSING_OUTCOMES.includes(last.outcome)) {
    return { ok: false, blocking, reason: `The latest outcome is "${last.outcome}", so the group cannot proceed to implementation.` };
  }
  if (blocking.length) {
    return { ok: false, blocking, reason: `${blocking.length} revision item${blocking.length > 1 ? 's are' : ' is'} not Verified yet.` };
  }
  return { ok: true, blocking: [], reason: '' };
}

export function paperReleaseAt(scheduledAtIso, days) {
  const d = new Date(scheduledAtIso);
  d.setDate(d.getDate() - Number(days));
  return d.toISOString();
}

export function defenseStage(d) {
  if (d.outcome) return 'Closed';
  if (!d.panelAssigned) return 'Awaiting panel';
  if (!d.scheduledAt) return 'Awaiting schedule';
  return d.status;
}

export function fileProblem(file) {
  if (!file || !file.name) return 'Choose a file to attach.';
  const ext = file.name.split('.').pop().toLowerCase();
  if (!ALLOWED_FILE_TYPES.includes(ext)) return `File type .${ext} is not allowed. Use ${ALLOWED_FILE_TYPES.join(', ')}.`;
  if (file.size > MAX_FILE_MB * 1024 * 1024) return `The file is larger than ${MAX_FILE_MB} MB.`;
  return '';
}

export const isEmail = (v) => /^[^\s@]+@[^\s@]+\.[^\s@]+$/.test(String(v || '').trim());

// Lifecycle steps shown on the stepper (Figure 10).
export const LIFECYCLE = [
  'Registered',
  'Endorsed',
  'Defense approved',
  'Defense scheduled',
  'Rated',
  'Outcome recorded',
  'Revisions verified',
  'Approved for implementation',
];

export function lifecycleStep(state, groupId) {
  const group = state.groups.find((g) => g.id === groupId);
  if (!group) return 0;
  const forms = state.forms.filter((f) => f.groupId === groupId);
  const approved = (t) => forms.some((f) => f.type === t && f.status === 'Approved');
  const defenses = state.defenses.filter((d) => d.groupId === groupId);
  const last = defenses[defenses.length - 1];
  let step = 0;
  if (approved('Endorsement')) step = 1;
  if (approved('Approval for Oral Defense')) step = 2;
  if (last?.scheduledAt) step = 3;
  if (last && (last.status === 'Rated' || last.outcome)) step = 4;
  if (last?.outcome) step = 5;
  if (last?.outcome && implementationGate(state, groupId).ok) step = 6;
  if (approved('Approval for Implementation')) step = 7;
  return step;
}
