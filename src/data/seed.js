// Mock / sample data for CapLoop. Every table and field follows the manuscript's data dictionary
// (Tables 14 to 16). Names are fictional, except the CapLoop proponents who own the first group.
import { defenseOverall, criterionDescriptor, LEVELS } from '../lib/rules.js';

export const ROLE_NAMES = ['Student', 'Advisor', 'Panel Member', 'Coordinator', 'Chairperson', 'Administrator'];
export const DEMO_PASSWORD = 'caploop-demo';
export const TERMS = ['2026-2027, 1st Semester', '2026-2027, 2nd Semester'];

export const SETTINGS_META = {
  paper_release_days: { label: 'Paper release (days before defense)', description: 'The paper is released to the panel this many days before the defense.', min: 1, max: 30 },
  calibration_threshold: { label: 'Calibration threshold (points)', description: 'Ratings that differ by this many points or more are flagged in the calibration view.', min: 10, max: 80 },
  manuscript_share: { label: 'Manuscript share of the overall rating (%)', description: 'The rest is the Presentation rating. Set by the handling instructor.', min: 10, max: 90 },
};

const day = 24 * 60 * 60 * 1000;

function makeRubrics() {
  const build = (id, name, type, list, firstId) => ({
    id,
    name,
    type,
    active: true,
    criteria: list.map(([cname, weight], i) => ({
      id: firstId + i,
      name: cname,
      weight,
      sortOrder: i + 1,
      levels: LEVELS.map((v) => ({ value: v, descriptor: criterionDescriptor(cname, v) })),
    })),
  });
  return [
    build(1, 'Manuscript Rating Sheet', 'Manuscript', [
      ['Problem and objectives', 20],
      ['Review of related literature', 15],
      ['Methodology', 25],
      ['System design and diagrams', 25],
      ['Writing and format', 15],
    ], 101),
    build(2, 'Presentation Rating Sheet', 'Presentation', [
      ['Delivery and organization', 30],
      ['Mastery of content', 40],
      ['Response to questions', 30],
    ], 201),
  ];
}

export function makeSeed(now = Date.now()) {
  const iso = (offsetDays, hour) => {
    const d = new Date(now + offsetDays * day);
    if (hour != null) d.setUTCHours(hour, 0, 0, 0);
    return d.toISOString();
  };
  const mk = (id, fullName, roles, status = 'Active') => ({
    id,
    fullName,
    email: `${fullName.toLowerCase().replace(/^(prof|dr|ms)\.? /, '').replace(/[^a-z ]/g, '').trim().replace(/ +/g, '.')}@caploop.demo`,
    roles,
    status,
    createdAt: iso(-90),
  });

  const users = [
    mk(1, 'Alesandra Antonio', ['Student']),
    mk(2, 'Cluden Bacalso', ['Student']),
    mk(3, 'Anttonete Patagoc', ['Student']),
    mk(4, 'Jose Ramirez', ['Student']),
    mk(5, 'Mika Villanueva', ['Student']),
    mk(6, 'Paolo Mendoza', ['Student']),
    mk(7, 'Hannah Soriano', ['Student']),
    mk(8, 'Kyle Dizon', ['Student']),
    mk(9, 'Bea Macaraeg', ['Student']),
    mk(10, 'Rico Tan', ['Student']),
    mk(11, 'Prof. Elena Navarro', ['Advisor']),
    mk(12, 'Prof. Marco Reyes', ['Advisor']),
    mk(13, 'Prof. Liza Fernandez', ['Panel Member']),
    mk(14, 'Dr. Ramon Castillo', ['Panel Member']),
    mk(15, 'Prof. Joy Ocampo', ['Panel Member']),
    mk(16, 'Prof. Dennis Lim', ['Panel Member']),
    mk(17, 'Prof. Grace Alonzo', ['Coordinator']),
    mk(18, 'Dr. Victor Salazar', ['Chairperson']),
    mk(19, 'Ms. Anna Cruz', ['Administrator']),
    mk(20, 'Lia Bautista', ['Student']),
    mk(21, 'Noel Cortez', ['Student']),
    mk(22, 'Prof. Rey Garcia', ['Advisor'], 'Inactive'),
  ];

  const groups = [
    { id: 1, title: 'CapLoop: A Closed-Loop Capstone Lifecycle Management System with Traceable Panel Revisions', stage: 'Project 1', term: TERMS[0], status: 'Revision cycle', createdAt: iso(-80) },
    { id: 2, title: 'BantayBaha: A Flood Alert and Evacuation Tracker for Barangay Officials', stage: 'Project 1', term: TERMS[0], status: 'Defense scheduled', createdAt: iso(-75) },
    { id: 3, title: 'AgriLink: A Marketplace for Small Farmers and Local Buyers', stage: 'Project 1', term: TERMS[0], status: 'Registered', createdAt: iso(-10) },
    { id: 4, title: 'LibroKo: A Campus Library Reservation and Borrowing System', stage: 'Project 2', term: TERMS[0], status: 'Approved for implementation', createdAt: iso(-200) },
  ];
  const members = [
    [1, 1, 'Leader'], [1, 2, 'Member'], [1, 3, 'Member'],
    [2, 4, 'Leader'], [2, 5, 'Member'], [2, 6, 'Member'],
    [3, 7, 'Leader'], [3, 8, 'Member'],
    [4, 9, 'Leader'], [4, 10, 'Member'],
  ].map(([groupId, userId, memberRole]) => ({ groupId, userId, memberRole }));

  const agreements = [
    { id: 1, groupId: 1, advisorId: 11, status: 'Signed', signedAt: iso(-78) },
    { id: 2, groupId: 2, advisorId: 11, status: 'Signed', signedAt: iso(-72) },
    { id: 3, groupId: 3, advisorId: 12, status: 'Pending', signedAt: null },
    { id: 4, groupId: 4, advisorId: 12, status: 'Signed', signedAt: iso(-195) },
  ];

  const files = [
    [1, 1, 1, 'CapLoop_Gantt_Chart.xlsx', 'xlsx', 1, -76],
    [2, 1, 2, 'Chapter1_Revised_v2.pdf', 'pdf', 2, -6],
    [3, 1, 1, 'Chapter2_Literature_Table_v2.pdf', 'pdf', 2, -4],
    [4, 1, 3, 'Chapter4_Sampling_v2.pdf', 'pdf', 2, -3],
    [5, 2, 4, 'BantayBaha_Gantt_Chart.xlsx', 'xlsx', 1, -70],
    [6, 4, 9, 'LibroKo_QA_Certificate.pdf', 'pdf', 1, -5],
    [7, 4, 9, 'Amendment_Request_Letter.pdf', 'pdf', 1, -2],
  ].map(([id, groupId, uploadedBy, name, type, version, off]) => ({ id, groupId, uploadedBy, name, type, size: 240000 + id * 31000, version, uploadedAt: iso(off) }));

  const form = (id, groupId, type, stage, status, extra = {}) => ({
    id, groupId, type, stage, status,
    submittedBy: null, approvedBy: null, approvedAt: null, fileId: null, remarks: '', updatedAt: iso(-1),
    ...extra,
  });
  const forms = [
    form(1, 1, 'Gantt Chart', 'Project 1', 'Approved', { submittedBy: 1, approvedBy: 11, approvedAt: iso(-75), fileId: 1 }),
    form(2, 1, 'Endorsement', 'Project 1', 'Approved', { submittedBy: 1, approvedBy: 17, approvedAt: iso(-45) }),
    form(3, 1, 'Approval for Oral Defense', 'Project 1', 'Approved', { submittedBy: 17, approvedBy: 18, approvedAt: iso(-30) }),
    form(4, 1, 'Approval for Implementation', 'Project 1', 'Draft'),
    form(5, 2, 'Gantt Chart', 'Project 1', 'Approved', { submittedBy: 4, approvedBy: 11, approvedAt: iso(-68), fileId: 5 }),
    form(6, 2, 'Endorsement', 'Project 1', 'Approved', { submittedBy: 4, approvedBy: 17, approvedAt: iso(-20) }),
    form(7, 2, 'Approval for Oral Defense', 'Project 1', 'Approved', { submittedBy: 17, approvedBy: 18, approvedAt: iso(-12) }),
    form(8, 3, 'Gantt Chart', 'Project 1', 'Draft'),
    form(9, 3, 'Endorsement', 'Project 1', 'Draft'),
    form(10, 4, 'Approval for Implementation', 'Project 1', 'Approved', { submittedBy: 9, approvedBy: 18, approvedAt: iso(-120) }),
    form(11, 4, 'QA Certificate', 'Project 2', 'Submitted', { submittedBy: 9, fileId: 6 }),
    form(12, 4, 'Endorsement', 'Project 2', 'Approved', { submittedBy: 9, approvedBy: 17, approvedAt: iso(-8) }),
    form(13, 4, 'Approval for Oral Defense', 'Project 2', 'Approved', { submittedBy: 17, approvedBy: 18, approvedAt: iso(-6) }),
    form(14, 4, 'Approval of Manuscript', 'Project 2', 'Draft'),
    form(15, 4, 'Approval for Printing', 'Project 2', 'Draft'),
    form(16, 4, 'Request for Amendment', 'Project 2', 'Submitted', { submittedBy: 9, fileId: 7, remarks: '' }),
  ];

  const defenses = [
    { id: 1, groupId: 1, type: 'Proposal', scheduledAt: iso(-12, 1), venue: 'CBIT Room 204', paperReleaseAt: iso(-17, 1), status: 'Closed', overallRating: null, outcome: 'Pass with Minor Revision', outcomeRecordedAt: iso(-12, 4), isLocked: true, panelAssigned: true },
    { id: 2, groupId: 2, type: 'Proposal', scheduledAt: iso(3, 1), venue: 'CBIT Room 204', paperReleaseAt: iso(-2, 1), status: 'Ongoing', overallRating: null, outcome: null, outcomeRecordedAt: null, isLocked: false, panelAssigned: true },
    { id: 3, groupId: 4, type: 'Final', scheduledAt: null, venue: '', paperReleaseAt: null, status: 'Scheduled', overallRating: null, outcome: null, outcomeRecordedAt: null, isLocked: false, panelAssigned: true },
  ];
  const panel = [
    [1, 16, 'Chair'], [1, 13, 'Member'], [1, 14, 'Member'], [1, 15, 'Member'],
    [2, 13, 'Chair'], [2, 14, 'Member'], [2, 15, 'Member'],
    [3, 14, 'Chair'], [3, 13, 'Member'], [3, 16, 'Member'],
  ].map(([defenseId, userId, role]) => ({ defenseId, userId, role }));

  const rubrics = makeRubrics();
  const sheets = [];
  const addSheet = (defenseId, panelistId, rubricId, status, list, submittedOff) => {
    const rubric = rubrics.find((r) => r.id === rubricId);
    const picks = {};
    list.forEach((v, i) => { if (v != null) picks[rubric.criteria[i].id] = v; });
    sheets.push({ id: sheets.length + 1, defenseId, panelistId, rubricId, status, picks, remarks: {}, submittedAt: status === 'Draft' ? null : iso(submittedOff) });
  };
  const d1 = [
    [16, [90, 70, 70, 90, 90], [90, 90, 70]],
    [13, [90, 90, 70, 70, 90], [70, 90, 90]],
    [14, [70, 70, 70, 90, 70], [90, 70, 70]],
    [15, [90, 70, 90, 70, 90], [70, 70, 90]],
  ];
  for (const [uid, m, p] of d1) { addSheet(1, uid, 1, 'Locked', m, -12); addSheet(1, uid, 2, 'Locked', p, -12); }
  addSheet(2, 13, 1, 'Submitted', [90, 70, 90, 50, 90], -1); addSheet(2, 13, 2, 'Submitted', [90, 90, 70], -1);
  addSheet(2, 14, 1, 'Submitted', [50, 70, 50, 90, 70], -1); addSheet(2, 14, 2, 'Submitted', [70, 50, 90], -1);
  addSheet(2, 15, 1, 'Draft', [70, 70, null, null, null], 0);

  const comments = [
    [1, 1, 13, 'Chapter 1: Statement of the Problem', 'The objectives are not measurable. State the target values.'],
    [2, 1, 16, 'Chapter 1: Statement of the Problem', 'Link each objective to a result that can be checked.'],
    [3, 1, 14, 'Chapter 2: Related Literature', 'Compare at least three related systems on the same criteria and cite them.'],
    [4, 1, 15, 'Chapter 4: Methodology', 'Explain how the test participants were chosen and why the sample is enough.'],
    [5, 1, 16, 'Chapters 4-5: Diagrams', 'The diagrams use different symbols. Align the activity diagrams with the process in Chapter 1.'],
    [6, 1, 13, 'Chapter 4: Test Cases', 'Add test cases for the approval rule and for the calibration view.'],
    [7, 1, 14, 'Chapter 5: Data Dictionary', 'State how long the audit log is kept.'],
  ].map(([id, defenseId, panelistId, chapterSection, commentText]) => ({ id, defenseId, panelistId, chapterSection, commentText, createdAt: iso(-12) }));

  const item = (id, chapterSection, requiredAction, severity, status, raisedBy, dueOff) => ({
    id, defenseId: 1, groupId: 1, chapterSection, requiredAction, severity, status, raisedBy, consolidatedBy: 17, dueDate: iso(dueOff).slice(0, 10), createdAt: iso(-11),
  });
  const items = [
    item(1, 'Chapter 1: Statement of the Problem', 'State measurable objectives with target values.', 'Minor', 'Verified', 13, 4),
    item(2, 'Chapter 2: Related Literature', 'Add a comparison table of three related systems with citations.', 'Major', 'Addressed', 14, 6),
    item(3, 'Chapter 4: Methodology', 'Explain the sampling method and the sample size used for the usability test.', 'Major', 'Returned', 15, 5),
    item(4, 'Chapters 4-5: Diagrams', 'Use one set of symbols in all diagrams and match the activity diagram to Chapter 1.', 'Minor', 'Open', 16, 8),
    item(5, 'Chapter 4: Test Cases', 'Add test cases for the closed-loop approval rule and the calibration view.', 'Minor', 'Open', 13, 9),
  ];
  const itemSources = [[1, 1], [1, 2], [2, 3], [3, 4], [4, 5], [5, 6]].map(([itemId, commentId]) => ({ itemId, commentId }));
  const responses = [
    { id: 1, itemId: 1, respondedBy: 2, description: 'Objectives now list target values: SUS of 70 or more and task success of 90 percent.', fileId: 2, submittedAt: iso(-7) },
    { id: 2, itemId: 2, respondedBy: 1, description: 'Added a table that compares three related systems on lifecycle, traceability, and calibration.', fileId: 3, submittedAt: iso(-4) },
    { id: 3, itemId: 3, respondedBy: 3, description: 'Described purposive sampling of 30 participants across the six roles.', fileId: 4, submittedAt: iso(-3) },
  ];
  const verifications = [
    { id: 1, itemId: 1, responseId: 1, verifiedBy: 13, decision: 'Verified', remarks: '', verifiedAt: iso(-6) },
    { id: 2, itemId: 3, responseId: 3, verifiedBy: 15, decision: 'Returned', remarks: 'The sample size is still not justified. Show the table of participants per role.', verifiedAt: iso(-2) },
  ];

  const note = (id, userId, message, relatedType, relatedId, off, isRead = false, channel = 'In-app') => ({ id, userId, message, relatedType, relatedId, channel, isRead, createdAt: iso(off) });
  const notifications = [
    note(1, 1, 'Revision item 3 was returned by Prof. Joy Ocampo: the sample size is not justified.', 'revision', 3, -2),
    note(2, 1, 'Revision item 1 was verified by Prof. Liza Fernandez.', 'revision', 1, -6, true),
    note(3, 1, 'Two new revision items were opened for your group.', 'revision', 4, -11, true),
    note(4, 14, 'CapLoop answered revision item 2. Please verify it.', 'revision', 2, -4),
    note(5, 13, 'The paper of BantayBaha was released to you for the defense.', 'defense', 2, -2),
    note(6, 15, 'Your rating sheets for BantayBaha are not yet submitted.', 'defense', 2, -1),
    note(7, 17, 'Prof. Joy Ocampo has not submitted the ratings for BantayBaha.', 'defense', 2, -1),
    note(8, 17, 'LibroKo requested an endorsement for the final defense. A panel is assigned.', 'defense', 3, -6, true),
    note(9, 18, 'LibroKo submitted a Request for Amendment.', 'form', 16, -2),
    note(10, 12, 'AgriLink asks you to sign the advisor agreement.', 'agreement', 3, -9),
    note(11, 9, 'Your Request for Amendment was received by the chairperson.', 'form', 16, -2, true),
  ];

  const audit = [
    [1, 17, 'Record Outcome', 'defense', 1, { outcome: null }, { outcome: 'Pass with Minor Revision', is_locked: true }, -12],
    [2, 17, 'Consolidate', 'revision_item', 3, null, { status: 'Open' }, -11],
    [3, 15, 'Return', 'revision_item', 3, { status: 'Addressed' }, { status: 'Returned' }, -2],
    [4, 13, 'Verify', 'revision_item', 1, { status: 'Addressed' }, { status: 'Verified' }, -6],
    [5, 18, 'Approve', 'form_record', 3, { status: 'Submitted' }, { status: 'Approved' }, -30],
  ].map(([id, userId, action, entityType, entityId, oldValue, newValue, off]) => ({ id, userId, action, entityType, entityId, oldValue, newValue, createdAt: iso(off) }));

  const state = {
    version: 3,
    users, groups, members, agreements, files, forms, defenses, panel, rubrics, sheets,
    comments, items, itemSources, responses, verifications, notifications, audit,
    settings: { paper_release_days: '5', calibration_threshold: '30', manuscript_share: '60' },
  };
  state.defenses[0].overallRating = defenseOverall(state, 1);
  return state;
}
