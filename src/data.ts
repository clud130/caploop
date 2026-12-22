export type RevisionStatus = "Pending" | "In Progress" | "Resolved" | "Verified";

export interface Revision {
  id: string;
  title: string;
  where: string; // chapter + panelist
  status: RevisionStatus;
  comment: string;
}

export type VersionStatus = "Approved" | "Needs Revision" | "Pending";

export interface Version {
  id: string; // "v1"
  title: string;
  chapters: string;
  date: string;
  author: string;
  status: VersionStatus;
  notes: string;
  fileName?: string;
}

export interface Notice {
  id: string;
  title: string;
  detail: string;
  to: string;
  read: boolean;
  role?: string; // who sees it; Student when empty
}

export const STAGES = [
  { n: 1, name: "Chapters 1–5", note: "Project 1 milestone", state: "Completed" },
  { n: 2, name: "Endorsement", note: "Project 1 milestone", state: "Approved" },
  { n: 3, name: "Oral defense", note: "Project 1 milestone", state: "Completed" },
  { n: 4, name: "Panel revisions", note: "Student and panel review", state: "In Progress" },
  { n: 5, name: "Implementation approval", note: "Project 2 milestone", state: "Pending" },
  { n: 6, name: "Final defense", note: "Project 2 milestone", state: "Pending" },
] as const;

export const STAGE_ROUTE: Record<number, string> = { 1: "/documents", 2: "/documents", 3: "/rubrics", 4: "/feedback", 5: "/clearance", 6: "/rubrics" };

export const INITIAL_REVISIONS: Revision[] = [
  { id: "REV-001", title: "Clarify the sampling method", where: "Ch. 3 Methodology · Panelist A", status: "Pending", comment: "Explain how participants are selected and add the inclusion criteria." },
  { id: "REV-002", title: "Add missing field types", where: "Ch. 4 Data dictionary · Panelist B", status: "In Progress", comment: "Several data dictionary entries have no field type." },
  { id: "REV-003", title: "Align DFD levels", where: "Ch. 4 Diagrams · Panelist B", status: "Pending", comment: "Level 1 and Level 2 diagrams do not balance." },
  { id: "REV-004", title: "Chapter 5 diagram", where: "Ch. 5 Design · Panelist C", status: "Verified", comment: "Chapter 5 diagram verified." },
];

export const INITIAL_VERSIONS: Version[] = [
  { id: "v2", title: "v2 · Revised manuscript", chapters: "Ch. 4–5", date: "12 Jun 2026", author: "Cluden Bacalso", status: "Needs Revision", notes: "Added the data dictionary field types and aligned DFD levels." },
  { id: "v1", title: "v1 · Chapters 1–5", chapters: "Ch. 1–5", date: "29 May 2026", author: "Alesandra Antonio", status: "Approved", notes: "Original submission for oral defense." },
];

export const INITIAL_NOTICES: Notice[] = [
  { id: "n1", title: "Revision request added", detail: "Panelist A · Chapter 3", to: "/feedback/REV-001", read: false },
  { id: "n2", title: "Endorsement approved", detail: "Coordinator", to: "/documents", read: true },
  { id: "n3", title: "Oral defense result released", detail: "Pass with minor revisions", to: "/rubrics", read: true },
];

export const FORMS = [
  { name: "Endorsement", by: "Coordinator", status: "Approved" },
  { name: "Approval for oral defense", by: "Chairperson", status: "Approved" },
  { name: "Adviser agreement", by: "Adviser", status: "Approved" },
  { name: "Approval for implementation", by: "Chairperson", status: "Pending" },
  { name: "Gantt chart / timeline", by: "Adviser", status: "Draft" },
];

export const WEEKLY = [
  { week: "29 May", pct: 35 },
  { week: "5 Jun", pct: 46 },
  { week: "12 Jun", pct: 57 },
  { week: "19 Jun", pct: 68 },
];

export const GROUP = {
  number: "01",
  members: ["Alesandra Antonio", "Cluden Bacalso", "Anttonete Patagoc"],
  title: "CapLoop: A Closed-Loop Capstone Lifecycle Management System",
  program: "BS Information Technology · MSU-Naawan",
};

/* ---------- Chapters, manuscript and deadlines (posted by the Coordinator) ---------- */
export interface Requirement {
  id: string;
  name: string;
  posted: boolean;
  deadline: string;
}

export const INITIAL_REQUIREMENTS: Requirement[] = [
  { id: "ch1", name: "Chapter 1 · Introduction", posted: true, deadline: "2026-12-18T17:00" },
  { id: "ch2", name: "Chapter 2 · Review of related literature", posted: true, deadline: "2026-12-18T17:00" },
  { id: "ch3", name: "Chapter 3 · Methodology", posted: true, deadline: "2026-12-20T17:00" },
  { id: "ch4", name: "Chapter 4 · Results and discussion", posted: false, deadline: "" },
  { id: "ch5", name: "Chapter 5 · Summary and conclusion", posted: false, deadline: "" },
  { id: "manuscript", name: "Final manuscript", posted: false, deadline: "" },
];

export const fmtDeadline = (iso: string) =>
  iso
    ? new Date(iso).toLocaleString("en-GB", { day: "numeric", month: "short", year: "numeric", hour: "numeric", minute: "2-digit" })
    : "—";

/* ---------- Staff workspaces (Adviser, Panelist, Chairperson) ---------- */
export const PANELISTS = ["Panelist A", "Panelist B", "Panelist C", "Panelist D"];

export const fmtDay = (iso: string) =>
  iso ? new Date(`${iso}T00:00`).toLocaleDateString("en-GB", { day: "numeric", month: "long", year: "numeric" }) : "Date not set";

export const fmtSchedule = (date: string, time: string, venue: string) =>
  date ? `${fmtDay(date)} · ${time || "time to follow"} · ${venue || "venue to follow"}` : "Not scheduled yet";

export const SCORE_SAMPLES = {
  "94": [38, 28, 28],
  "96": [39, 28, 29],
} as const;

export type SampleId = keyof typeof SCORE_SAMPLES;

export const RUBRIC = [
  { name: "Manuscript quality", note: "Methods and supporting evidence", max: 40 },
  { name: "Presentation", note: "Clarity and delivery", max: 30 },
  { name: "Technical defense", note: "Accuracy and responses to questions", max: 30 },
];

export const RATINGS = [20, 50, 70, 90, 100];

export const CRITERIA = {
  Manuscript: ["Chapter 2 Related literature", "Chapter 3 Methodology", "Chapters 4–5 Diagrams", "Data dictionary"],
  Presentation: ["Content mastery", "Organization", "Visual skills", "Delivery", "Response to questions"],
};

export const ADVISEES = [
  { group: "Group 1", title: "[Sample] Project title", pct: 40, forms: ["Approved", "Approved", "Pending"] },
  { group: "Group 2", title: "[Sample] Project title", pct: 65, forms: ["Approved", "Approved", "Pending"] },
  { group: "Group 3", title: "[Sample] Project title", pct: 85, forms: ["Approved", "Approved", "Pending"] },
];
