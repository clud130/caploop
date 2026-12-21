// Every user action goes through apply(). It checks the role, enforces the rules from the manuscript,
// updates the sample data, writes the audit log, and creates notifications.
import {
  LEVELS, OUTCOMES, FORM_APPROVER, UPLOAD_FORMS,
  defenseOverall, pendingPanelists, implementationGate, paperReleaseAt, fileProblem, isEmail, sheetFor,
} from '../lib/rules.js';
import { SETTINGS_META, ROLE_NAMES } from '../data/seed.js';

const err = (error) => ({ error });
const nextId = (list) => list.reduce((m, x) => Math.max(m, x.id ?? 0), 0) + 1;
const nameOf = (s, id) => s.users.find((u) => u.id === id)?.fullName ?? 'Unknown user';
const groupOfUser = (s, uid) => s.members.find((m) => m.userId === uid)?.groupId ?? null;
const studentsOf = (s, gid) => s.members.filter((m) => m.groupId === gid).map((m) => m.userId);
const usersWith = (s, role) => s.users.filter((u) => u.roles.includes(role) && u.status === 'Active').map((u) => u.id);
const groupTitle = (s, gid) => s.groups.find((g) => g.id === gid)?.title.split(':')[0] ?? 'Group';

function addFile(s, groupId, userId, file, now) {
  const ext = file.name.split('.').pop().toLowerCase();
  const version = s.files.filter((f) => f.groupId === groupId && f.name.replace(/_v\d+(?=\.)/i, '') === file.name.replace(/_v\d+(?=\.)/i, '')).length + 1;
  const row = { id: nextId(s.files), groupId, uploadedBy: userId, name: file.name, type: ext, size: file.size, version, uploadedAt: now };
  s.files.push(row);
  return row.id;
}

const handlers = {
  // ---- Account and access management (Module 1)
  registerGroup({ s, a, actor, now, ctx }) {
    if (!actor.roles.includes('Student')) return err('Only students can register a group.');
    if (groupOfUser(s, actor.id)) return err('You already belong to a group.');
    const title = (a.title || '').trim();
    if (title.length < 10) return err('Project title must be at least 10 characters.');
    if (!a.term) return err('Choose the academic term.');
    const advisor = s.users.find((u) => u.id === Number(a.advisorId) && u.roles.includes('Advisor') && u.status === 'Active');
    if (!advisor) return err('Choose an active advisor.');
    const emails = [...new Set((a.memberEmails || []).map((e) => e.trim().toLowerCase()).filter(Boolean))];
    if (emails.length < 1 || emails.length > 4) return err('Add 1 to 4 other members by email (a group has 2 to 5 students).');
    const memberIds = [];
    for (const email of emails) {
      if (!isEmail(email)) return err(`"${email}" is not a valid email address.`);
      const u = s.users.find((x) => x.email === email && x.roles.includes('Student') && x.status === 'Active');
      if (!u) return err(`No active student account uses ${email}.`);
      if (u.id === actor.id) return err('You are added automatically as the group leader.');
      if (groupOfUser(s, u.id)) return err(`${u.fullName} already belongs to another group.`);
      memberIds.push(u.id);
    }
    const gid = nextId(s.groups);
    s.groups.push({ id: gid, title, stage: 'Project 1', term: a.term, status: 'Registered', createdAt: now });
    s.members.push({ groupId: gid, userId: actor.id, memberRole: 'Leader' }, ...memberIds.map((userId) => ({ groupId: gid, userId, memberRole: 'Member' })));
    s.agreements.push({ id: nextId(s.agreements), groupId: gid, advisorId: advisor.id, status: 'Pending', signedAt: null });
    s.forms.push(
      { id: nextId(s.forms), groupId: gid, type: 'Gantt Chart', stage: 'Project 1', status: 'Draft', submittedBy: null, approvedBy: null, approvedAt: null, fileId: null, remarks: '', updatedAt: now },
      { id: nextId(s.forms) + 1, groupId: gid, type: 'Endorsement', stage: 'Project 1', status: 'Draft', submittedBy: null, approvedBy: null, approvedAt: null, fileId: null, remarks: '', updatedAt: now },
    );
    ctx.log('Register', 'capstone_group', gid, null, { title });
    ctx.notify([advisor.id], `${actor.fullName} registered a group and asks you to sign the advisor agreement.`, 'agreement', gid);
    ctx.notify(memberIds, `${actor.fullName} added you to the group "${title}".`, 'group', gid);
    return { message: 'Group registered. Your advisor was asked to sign the agreement.' };
  },

  createUser({ s, a, actor, now, ctx }) {
    if (!actor.roles.includes('Administrator')) return err('Only the administrator can manage accounts.');
    const fullName = (a.fullName || '').trim();
    const email = (a.email || '').trim().toLowerCase();
    if (fullName.length < 3) return err('Enter the full name.');
    if (!isEmail(email)) return err('Enter a valid email address.');
    if (s.users.some((u) => u.email === email)) return err('That email address is already used.');
    const roles = (a.roles || []).filter((r) => ROLE_NAMES.includes(r));
    if (!roles.length) return err('Choose at least one role.');
    const id = nextId(s.users);
    s.users.push({ id, fullName, email, roles, status: 'Active', createdAt: now });
    ctx.log('Create', 'user', id, null, { email, roles });
    return { message: `Account created for ${fullName}.` };
  },

  setUserStatus({ s, a, actor, ctx }) {
    if (!actor.roles.includes('Administrator')) return err('Only the administrator can manage accounts.');
    const u = s.users.find((x) => x.id === a.userId);
    if (!u) return err('User not found.');
    if (!['Active', 'Inactive'].includes(a.status)) return err('Status must be Active or Inactive.');
    if (u.id === actor.id) return err('You cannot deactivate your own account.');
    const old = u.status;
    u.status = a.status;
    ctx.log('Set status', 'user', u.id, { status: old }, { status: a.status });
    return { message: `${u.fullName} is now ${a.status}.` };
  },

  setUserRoles({ s, a, actor, ctx }) {
    if (!actor.roles.includes('Administrator')) return err('Only the administrator can manage roles.');
    const u = s.users.find((x) => x.id === a.userId);
    if (!u) return err('User not found.');
    const roles = (a.roles || []).filter((r) => ROLE_NAMES.includes(r));
    if (!roles.length) return err('A user needs at least one role.');
    if (u.id === actor.id && !roles.includes('Administrator')) return err('You cannot remove your own Administrator role.');
    const old = [...u.roles];
    u.roles = roles;
    ctx.log('Set roles', 'user', u.id, { roles: old }, { roles });
    return { message: `Roles of ${u.fullName} updated.` };
  },

  // ---- Lifecycle management (Module 2)
  signAgreement({ s, a, actor, now, ctx }) {
    const ag = s.agreements.find((x) => x.id === a.agreementId);
    if (!ag) return err('Agreement not found.');
    if (ag.advisorId !== actor.id) return err('Only the advisor of this group can sign the agreement.');
    if (ag.status === 'Signed') return err('The agreement is already signed.');
    ag.status = 'Signed';
    ag.signedAt = now;
    ctx.log('Sign', 'advisor_agreement', ag.id, { status: 'Pending' }, { status: 'Signed' });
    ctx.notify(studentsOf(s, ag.groupId), `${actor.fullName} signed the advisor agreement.`, 'agreement', ag.id);
    return { message: 'Advisor agreement signed.' };
  },

  submitForm({ s, a, actor, now, ctx }) {
    const f = s.forms.find((x) => x.id === a.formId);
    if (!f) return err('Form not found.');
    if (groupOfUser(s, actor.id) !== f.groupId) return err('You can only submit forms of your own group.');
    if (!['Draft', 'Returned'].includes(f.status)) return err(`This form is already ${f.status}.`);
    if (UPLOAD_FORMS.includes(f.type)) {
      const problem = fileProblem(a.file);
      if (problem) return err(problem);
      f.fileId = addFile(s, f.groupId, actor.id, a.file, now);
    }
    const old = f.status;
    f.status = 'Submitted';
    f.submittedBy = actor.id;
    f.remarks = '';
    f.updatedAt = now;
    ctx.log('Submit', 'form_record', f.id, { status: old }, { status: 'Submitted' });
    const approver = FORM_APPROVER[f.type];
    let to = usersWith(s, approver);
    if (approver === 'Advisor') to = [s.agreements.find((x) => x.groupId === f.groupId)?.advisorId].filter(Boolean);
    ctx.notify(to, `${groupTitle(s, f.groupId)} submitted: ${f.type}.`, 'form', f.id);
    return { message: `${f.type} submitted to the ${approver.toLowerCase()}.` };
  },

  decideForm({ s, a, actor, now, ctx }) {
    const f = s.forms.find((x) => x.id === a.formId);
    if (!f) return err('Form not found.');
    if (f.status !== 'Submitted') return err('Only submitted forms can be decided.');
    const role = FORM_APPROVER[f.type];
    if (!actor.roles.includes(role)) return err(`Only the ${role.toLowerCase()} decides on ${f.type}.`);
    if (role === 'Advisor' && s.agreements.find((x) => x.groupId === f.groupId)?.advisorId !== actor.id) return err('You are not the advisor of this group.');
    if (!['Approved', 'Returned'].includes(a.decision)) return err('Choose Approved or Returned.');
    const remarks = (a.remarks || '').trim();
    if (a.decision === 'Returned' && remarks.length < 5) return err('Write the remarks (at least 5 characters) so the group knows what to fix.');
    const group = s.groups.find((g) => g.id === f.groupId);

    if (a.decision === 'Approved') {
      if (f.type === 'Endorsement') {
        const signed = s.agreements.find((x) => x.groupId === f.groupId)?.status === 'Signed';
        const gantt = s.forms.some((x) => x.groupId === f.groupId && x.type === 'Gantt Chart' && x.status === 'Approved');
        if (!signed) return err('The advisor agreement must be signed before endorsement.');
        if (!gantt) return err('The Gantt chart must be approved by the advisor before endorsement.');
      }
      if (f.type === 'Approval for Oral Defense') return err('Approve this in Defenses: assign the panel, and the approval is recorded with it.');
      if (f.type === 'Approval for Implementation' || f.type === 'Approval of Manuscript') {
        const gate = implementationGate(s, f.groupId);
        if (!gate.ok) {
          const list = gate.blocking.map((i) => `#${i.id} ${i.chapterSection} (${i.status})`).join('; ');
          return err(`Approval refused. ${gate.reason}${list ? ' ' + list : ''}`);
        }
      }
      if (f.type === 'Approval for Printing' && !s.forms.some((x) => x.groupId === f.groupId && x.type === 'Approval of Manuscript' && x.status === 'Approved')) {
        return err('The manuscript must be approved before the approval for printing.');
      }
    }

    const old = f.status;
    f.status = a.decision;
    f.remarks = a.decision === 'Returned' ? remarks : '';
    f.approvedBy = a.decision === 'Approved' ? actor.id : null;
    f.approvedAt = a.decision === 'Approved' ? now : null;
    f.updatedAt = now;
    ctx.log(a.decision === 'Approved' ? 'Approve' : 'Return', 'form_record', f.id, { status: old }, { status: f.status });
    ctx.notify(studentsOf(s, f.groupId), `${f.type} was ${a.decision.toLowerCase()} by ${actor.fullName}.${remarks ? ' Remarks: ' + remarks : ''}`, 'form', f.id);

    if (a.decision === 'Approved') {
      if (f.type === 'Endorsement') {
        group.status = 'Endorsed';
        const defenseId = nextId(s.defenses);
        s.defenses.push({ id: defenseId, groupId: group.id, type: group.stage === 'Project 1' ? 'Proposal' : 'Final', scheduledAt: null, venue: '', paperReleaseAt: null, status: 'Scheduled', overallRating: null, outcome: null, outcomeRecordedAt: null, isLocked: false, panelAssigned: false });
        s.forms.push({ id: nextId(s.forms), groupId: group.id, type: 'Approval for Oral Defense', stage: group.stage, status: 'Submitted', submittedBy: actor.id, approvedBy: null, approvedAt: null, fileId: null, remarks: '', updatedAt: now });
        ctx.notify(usersWith(s, 'Chairperson'), `${groupTitle(s, group.id)} was endorsed. Please approve the defense and assign the panel.`, 'defense', defenseId);
      }
      if (f.type === 'Approval for Implementation') group.status = 'Approved for implementation';
      if (f.type === 'Approval of Manuscript') group.status = 'Manuscript approved';
      if (f.type === 'Approval for Printing') group.status = 'Approved for printing';
    }
    return { message: `${f.type} ${a.decision.toLowerCase()}.` };
  },

  // ---- Defense evaluation (Module 3)
  setPanel({ s, a, actor, now, ctx }) {
    if (!actor.roles.includes('Chairperson')) return err('Only the chairperson approves the defense and assigns the panel.');
    const d = s.defenses.find((x) => x.id === a.defenseId);
    if (!d) return err('Defense not found.');
    if (d.outcome) return err('The outcome is already recorded; the panel cannot change.');
    const members = a.members || [];
    if (members.length < 3) return err('A panel needs at least 3 members.');
    if (members.filter((m) => m.role === 'Chair').length !== 1) return err('Choose exactly one panel chair.');
    const ids = members.map((m) => Number(m.userId));
    if (new Set(ids).size !== ids.length) return err('A panel member can only be listed once.');
    const advisorId = s.agreements.find((x) => x.groupId === d.groupId)?.advisorId;
    for (const id of ids) {
      const u = s.users.find((x) => x.id === id);
      if (!u || !u.roles.includes('Panel Member') || u.status !== 'Active') return err('Every member must be an active panel member.');
      if (id === advisorId) return err(`${u.fullName} is the advisor of this group and cannot sit on the panel.`);
    }
    s.panel = s.panel.filter((p) => p.defenseId !== d.id).concat(members.map((m) => ({ defenseId: d.id, userId: Number(m.userId), role: m.role })));
    d.panelAssigned = true;
    const form = s.forms.find((f) => f.groupId === d.groupId && f.type === 'Approval for Oral Defense' && f.status === 'Submitted');
    if (form) { form.status = 'Approved'; form.approvedBy = actor.id; form.approvedAt = now; form.updatedAt = now; }
    s.groups.find((g) => g.id === d.groupId).status = 'Defense approved';
    ctx.log('Assign panel', 'defense', d.id, null, { panel: ids });
    ctx.notify(usersWith(s, 'Coordinator'), `The defense of ${groupTitle(s, d.groupId)} is approved and the panel is assigned. Please set the schedule.`, 'defense', d.id);
    ctx.notify(ids, `You were assigned to the panel of ${groupTitle(s, d.groupId)}.`, 'defense', d.id);
    ctx.notify(studentsOf(s, d.groupId), 'Your defense was approved and your panel is assigned.', 'defense', d.id);
    return { message: 'Defense approved and panel assigned.' };
  },

  scheduleDefense({ s, a, actor, now, ctx }) {
    if (!actor.roles.includes('Coordinator')) return err('Only the coordinator schedules defenses.');
    const d = s.defenses.find((x) => x.id === a.defenseId);
    if (!d) return err('Defense not found.');
    if (d.outcome) return err('This defense is already closed.');
    if (!d.panelAssigned) return err('The chairperson must assign the panel first.');
    if (!a.date || !a.time) return err('Choose the date and the time.');
    const when = new Date(`${a.date}T${a.time}`);
    if (Number.isNaN(when.getTime())) return err('The date or time is not valid.');
    if (when.getTime() <= new Date(now).getTime()) return err('The defense must be scheduled in the future.');
    const venue = (a.venue || '').trim();
    if (venue.length < 3) return err('Enter the venue.');
    d.scheduledAt = when.toISOString();
    d.venue = venue;
    d.paperReleaseAt = paperReleaseAt(d.scheduledAt, s.settings.paper_release_days);
    s.groups.find((g) => g.id === d.groupId).status = 'Defense scheduled';
    ctx.log('Schedule', 'defense', d.id, null, { scheduledAt: d.scheduledAt, venue });
    const panelIds = s.panel.filter((p) => p.defenseId === d.id).map((p) => p.userId);
    const text = `The defense of ${groupTitle(s, d.groupId)} is set on ${when.toLocaleString()} at ${venue}. The paper is released on ${new Date(d.paperReleaseAt).toLocaleDateString()}.`;
    ctx.notify([...panelIds, ...studentsOf(s, d.groupId)], text, 'defense', d.id);
    return { message: `Defense scheduled. The paper will be released ${s.settings.paper_release_days} days before.` };
  },

  saveSheet({ s, a, actor, ctx }) {
    const d = s.defenses.find((x) => x.id === a.defenseId);
    if (!d) return err('Defense not found.');
    if (!s.panel.some((p) => p.defenseId === d.id && p.userId === actor.id)) return err('You are not on the panel of this defense.');
    if (d.isLocked) return err('The scores are locked because the outcome is recorded.');
    if (!d.scheduledAt) return err('The defense is not scheduled yet.');
    const rubric = s.rubrics.find((r) => r.id === a.rubricId && r.active);
    if (!rubric) return err('Rubric not found.');
    let sheet = sheetFor(s.sheets, d.id, actor.id, rubric.id);
    if (sheet && sheet.status !== 'Draft') return err('This sheet is already submitted and cannot be changed.');
    const picks = {};
    for (const c of rubric.criteria) {
      const v = a.picks?.[c.id];
      if (v == null) continue;
      if (!LEVELS.includes(Number(v))) return err('Ratings must be 20, 50, 70, 90, or 100.');
      picks[c.id] = Number(v);
    }
    if (!sheet) {
      sheet = { id: nextId(s.sheets), defenseId: d.id, panelistId: actor.id, rubricId: rubric.id, status: 'Draft', picks: {}, remarks: {}, submittedAt: null };
      s.sheets.push(sheet);
    }
    sheet.picks = picks;
    sheet.remarks = a.remarks || {};
    if (d.status === 'Scheduled') d.status = 'Ongoing';
    ctx.log('Save draft', 'rating_sheet', sheet.id, null, { rubric: rubric.name });
    return { message: 'Draft saved.' };
  },

  submitSheet({ s, a, actor, now, ctx }) {
    const d = s.defenses.find((x) => x.id === a.defenseId);
    if (!d) return err('Defense not found.');
    if (!s.panel.some((p) => p.defenseId === d.id && p.userId === actor.id)) return err('You are not on the panel of this defense.');
    if (d.isLocked) return err('The scores are locked because the outcome is recorded.');
    const rubric = s.rubrics.find((r) => r.id === a.rubricId && r.active);
    const sheet = rubric && sheetFor(s.sheets, d.id, actor.id, rubric.id);
    if (!sheet) return err('Rate the criteria and save a draft first.');
    if (sheet.status !== 'Draft') return err('This sheet is already submitted.');
    const missing = rubric.criteria.filter((c) => sheet.picks[c.id] == null).map((c) => c.name);
    if (missing.length) return err(`Rate every criterion before submitting. Missing: ${missing.join(', ')}.`);
    sheet.status = 'Submitted';
    sheet.submittedAt = now;
    ctx.log('Submit', 'rating_sheet', sheet.id, { status: 'Draft' }, { status: 'Submitted' });
    if (pendingPanelists(s, d.id).length === 0) {
      d.status = 'Rated';
      ctx.notify(usersWith(s, 'Coordinator'), `All ratings for ${groupTitle(s, d.groupId)} are submitted. Open the calibration view and record the outcome.`, 'defense', d.id);
    }
    return { message: `${rubric.name} submitted.` };
  },

  recordOutcome({ s, a, actor, now, ctx }) {
    if (!actor.roles.includes('Coordinator')) return err('Only the coordinator records the outcome.');
    const d = s.defenses.find((x) => x.id === a.defenseId);
    if (!d) return err('Defense not found.');
    if (d.outcome) return err('The outcome is already recorded.');
    if (!OUTCOMES.includes(a.outcome)) return err('Choose one of the five outcomes.');
    const pending = pendingPanelists(s, d.id);
    if (!d.panelAssigned || pending.length) {
      return err(`Ratings are not submitted yet by: ${pending.map((id) => nameOf(s, id)).join(', ') || 'the panel'}.`);
    }
    d.overallRating = defenseOverall(s, d.id);
    d.outcome = a.outcome;
    d.outcomeRecordedAt = now;
    d.isLocked = true;
    d.status = 'Closed';
    s.sheets.filter((x) => x.defenseId === d.id).forEach((x) => { x.status = 'Locked'; });
    const group = s.groups.find((g) => g.id === d.groupId);
    if (a.outcome === 'Fail') group.status = 'Ended (Fail)';
    else if (a.outcome === 'Redefense') {
      group.status = 'For redefense';
      const id = nextId(s.defenses);
      s.defenses.push({ id, groupId: group.id, type: 'Redefense', scheduledAt: null, venue: '', paperReleaseAt: null, status: 'Scheduled', overallRating: null, outcome: null, outcomeRecordedAt: null, isLocked: false, panelAssigned: true });
      s.panel.push(...s.panel.filter((p) => p.defenseId === d.id).map((p) => ({ ...p, defenseId: id })));
    } else if (a.outcome === 'Pass') group.status = 'Passed';
    else group.status = 'Revision cycle';
    ctx.log('Record outcome', 'defense', d.id, { outcome: null, is_locked: false }, { outcome: a.outcome, is_locked: true, overall_rating: d.overallRating });
    ctx.notify(studentsOf(s, d.groupId), `The panel outcome for your defense: ${a.outcome}.`, 'defense', d.id);
    ctx.notify(usersWith(s, 'Chairperson'), `${groupTitle(s, d.groupId)}: ${a.outcome}.`, 'defense', d.id);
    return { message: `Outcome recorded: ${a.outcome}. The scores are locked.` };
  },

  // ---- Revision tracking (Module 4)
  addComment({ s, a, actor, now, ctx }) {
    const d = s.defenses.find((x) => x.id === a.defenseId);
    if (!d || !s.panel.some((p) => p.defenseId === d.id && p.userId === actor.id)) return err('Choose a defense where you are on the panel.');
    const chapterSection = (a.chapterSection || '').trim();
    const commentText = (a.commentText || '').trim();
    if (chapterSection.length < 3) return err('Enter the chapter or section.');
    if (commentText.length < 10) return err('The comment must be at least 10 characters.');
    const id = nextId(s.comments);
    s.comments.push({ id, defenseId: d.id, panelistId: actor.id, chapterSection, commentText, createdAt: now });
    ctx.log('Comment', 'panel_comment', id, null, { chapterSection });
    ctx.notify(usersWith(s, 'Coordinator'), `${actor.fullName} added a comment on ${chapterSection}.`, 'comment', id);
    return { message: 'Comment recorded.' };
  },

  consolidate({ s, a, actor, now, ctx }) {
    if (!actor.roles.includes('Coordinator')) return err('Only the coordinator consolidates comments into revision items.');
    const d = s.defenses.find((x) => x.id === a.defenseId);
    if (!d) return err('Defense not found.');
    const ids = a.commentIds || [];
    if (!ids.length) return err('Select at least one comment to merge.');
    const comments = ids.map((id) => s.comments.find((c) => c.id === id && c.defenseId === d.id));
    if (comments.some((c) => !c)) return err('Every comment must belong to this defense.');
    if (comments.some((c) => s.itemSources.some((x) => x.commentId === c.id))) return err('A selected comment is already part of a revision item.');
    const requiredAction = (a.requiredAction || '').trim();
    if (requiredAction.length < 10) return err('Describe the required action (at least 10 characters).');
    if (!['Minor', 'Major'].includes(a.severity)) return err('Choose Minor or Major.');
    if (a.dueDate && a.dueDate < now.slice(0, 10)) return err('The due date cannot be in the past.');
    const id = nextId(s.items);
    s.items.push({ id, defenseId: d.id, groupId: d.groupId, chapterSection: (a.chapterSection || comments[0].chapterSection).trim(), requiredAction, severity: a.severity, status: 'Open', raisedBy: comments[0].panelistId, consolidatedBy: actor.id, dueDate: a.dueDate || null, createdAt: now });
    comments.forEach((c) => s.itemSources.push({ itemId: id, commentId: c.id }));
    ctx.log('Consolidate', 'revision_item', id, null, { comments: ids });
    ctx.notify(studentsOf(s, d.groupId), `A new revision item #${id} was opened: ${requiredAction}`, 'revision', id);
    return { message: `Revision item #${id} opened and the group was notified.` };
  },

  respondItem({ s, a, actor, now, ctx }) {
    const item = s.items.find((x) => x.id === a.itemId);
    if (!item) return err('Revision item not found.');
    if (groupOfUser(s, actor.id) !== item.groupId) return err('You can only answer the items of your own group.');
    if (!['Open', 'Returned'].includes(item.status)) return err(`This item is ${item.status} and cannot be answered now.`);
    const description = (a.description || '').trim();
    if (description.length < 10) return err('Describe the change you made (at least 10 characters).');
    const problem = fileProblem(a.file);
    if (problem) return err(problem);
    const fileId = addFile(s, item.groupId, actor.id, a.file, now);
    const id = nextId(s.responses);
    s.responses.push({ id, itemId: item.id, respondedBy: actor.id, description, fileId, submittedAt: now });
    const old = item.status;
    item.status = 'Addressed';
    ctx.log('Respond', 'revision_item', item.id, { status: old }, { status: 'Addressed' });
    ctx.notify([item.raisedBy], `${groupTitle(s, item.groupId)} answered revision item #${item.id}. Please verify it.`, 'revision', item.id);
    return { message: 'Response sent. The panel member was notified.' };
  },

  decideItem({ s, a, actor, now, ctx }) {
    const item = s.items.find((x) => x.id === a.itemId);
    if (!item) return err('Revision item not found.');
    if (item.raisedBy !== actor.id) return err('Only the panel member who raised the item can verify or return it.');
    if (item.status !== 'Addressed') return err('Only an answered (Addressed) item can be verified or returned.');
    if (!['Verified', 'Returned'].includes(a.decision)) return err('Choose Verified or Returned.');
    const remarks = (a.remarks || '').trim();
    if (a.decision === 'Returned' && remarks.length < 5) return err('Write the remarks (at least 5 characters) so the group knows what to fix.');
    const response = [...s.responses].reverse().find((r) => r.itemId === item.id);
    s.verifications.push({ id: nextId(s.verifications), itemId: item.id, responseId: response.id, verifiedBy: actor.id, decision: a.decision, remarks, verifiedAt: now });
    item.status = a.decision;
    ctx.log(a.decision === 'Verified' ? 'Verify' : 'Return', 'revision_item', item.id, { status: 'Addressed' }, { status: a.decision });
    ctx.notify(studentsOf(s, item.groupId), a.decision === 'Verified' ? `Revision item #${item.id} was verified.` : `Revision item #${item.id} was returned: ${remarks}`, 'revision', item.id);
    if (implementationGate(s, item.groupId).ok) {
      ctx.notify([...usersWith(s, 'Coordinator'), ...usersWith(s, 'Chairperson')], `All revision items of ${groupTitle(s, item.groupId)} are Verified. The approval for implementation can now be recorded.`, 'revision', item.id);
    }
    return { message: a.decision === 'Verified' ? 'Item verified.' : 'Item returned to the group.' };
  },

  // ---- Rubrics and settings (Administrator and Coordinator)
  updateRubric({ s, a, actor, ctx }) {
    if (!actor.roles.some((r) => ['Administrator', 'Coordinator'].includes(r))) return err('Only the administrator or the coordinator configures rubrics.');
    const rubric = s.rubrics.find((r) => r.id === a.rubricId);
    if (!rubric) return err('Rubric not found.');
    let total = 0;
    for (const c of rubric.criteria) {
      const w = Number(a.weights?.[c.id]);
      if (!Number.isFinite(w) || w <= 0) return err(`The weight of "${c.name}" must be a number greater than 0.`);
      total += w;
    }
    if (Math.round(total * 100) / 100 !== 100) return err(`The weights must total 100. They total ${total}.`);
    const old = Object.fromEntries(rubric.criteria.map((c) => [c.id, c.weight]));
    rubric.criteria.forEach((c) => { c.weight = Number(a.weights[c.id]); });
    ctx.log('Update weights', 'rubric', rubric.id, old, a.weights);
    return { message: `${rubric.name} weights saved.` };
  },

  updateSettings({ s, a, actor, ctx }) {
    if (!actor.roles.some((r) => ['Administrator', 'Coordinator'].includes(r))) return err('Only the administrator or the coordinator changes the settings.');
    const next = {};
    for (const [key, meta] of Object.entries(SETTINGS_META)) {
      const raw = a.values?.[key];
      const v = Number(raw);
      if (raw === '' || raw == null || !Number.isInteger(v) || v < meta.min || v > meta.max) return err(`${meta.label} must be a whole number from ${meta.min} to ${meta.max}.`);
      next[key] = String(v);
    }
    const old = { ...s.settings };
    s.settings = next;
    ctx.log('Update settings', 'system_settings', 0, old, next);
    return { message: 'Settings saved.' };
  },

  // ---- Notifications
  markRead({ s, a, actor }) {
    const n = s.notifications.find((x) => x.id === a.id && x.userId === actor.id);
    if (n) n.isRead = true;
    return { message: '' };
  },
  markAllRead({ s, actor }) {
    s.notifications.filter((n) => n.userId === actor.id).forEach((n) => { n.isRead = true; });
    return { message: 'All notifications marked as read.' };
  },
};

export function apply(state, action) {
  const s = structuredClone(state);
  const handler = handlers[action.type];
  if (!handler) return { error: 'Unknown action.', state };
  const actor = s.users.find((u) => u.id === action.by);
  if (!actor || actor.status !== 'Active') return { error: 'Your account is not active.', state };
  const now = action.now || new Date().toISOString();
  const ctx = {
    log(act, entityType, entityId, oldValue, newValue) {
      s.audit.push({ id: nextId(s.audit), userId: actor.id, action: act, entityType, entityId, oldValue, newValue, createdAt: now });
    },
    notify(userIds, message, relatedType, relatedId) {
      [...new Set(userIds)].filter((id) => id !== actor.id).forEach((userId) => {
        s.notifications.push({ id: nextId(s.notifications), userId, message, relatedType, relatedId, channel: 'In-app', isRead: false, createdAt: now });
      });
    },
  };
  const result = handler({ s, a: action, actor, now, ctx });
  if (result?.error) return { error: result.error, state };
  return { state: s, ok: true, message: result?.message ?? 'Saved.' };
}
