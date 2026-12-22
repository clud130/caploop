import { useState, type ReactNode } from "react";
import { Link, Navigate, useNavigate, useParams } from "react-router-dom";
import { Badge, Card, Hr, Intro, Row } from "./components";
import { ADVISEES, CRITERIA, GROUP, RATINGS, RUBRIC, PANELISTS, fmtDay, fmtSchedule, SCORE_SAMPLES, type SampleId } from "./data";
import { FileLinks } from "./files";
import { useStore } from "./store";

const WHO = "Group 01 · Antonio, Bacalso & Patagoc";

function Workspace({ title, sub, queue, status }: { title: string; sub: string; queue: ReactNode; status: ReactNode }) {
  return (
    <>
      <Intro eyebrow="MSU-NAAWAN  /  ROLE WORKSPACE" title={title} sub={sub} />
      <div className="hero" style={{ minHeight: 0 }}>
        <h2 style={{ fontSize: 20 }}>CapLoop · Group 01</h2>
        <p style={{ color: "var(--soft)", fontSize: 14 }}>{WHO}</p>
        <p style={{ color: "var(--soft)", fontSize: 12, fontWeight: 600 }}>{GROUP.program.split(" · ")[0]} · AY 2025–26</p>
      </div>
      <div className="cols">
        <div className="col"><Card title="Review queue" note="Open the next task for Group 01." pad>{queue}</Card></div>
        <div className="col"><Card title="Group 01 status" note="Changes made within the prototype appear on both platforms." pad>{status}</Card></div>
      </div>
    </>
  );
}

const Back = ({ label = "Back to workspace" }: { label?: string }) => <Link className="btn secondary" to="/">{label}</Link>;
const manuscriptStatus = (done: unknown) => (done ? "Submitted" : "Not submitted");
const approval = (done: boolean) => (done ? "Approved" : "Pending");

function useManuscript() {
  return useStore().submissions["manuscript"];
}

function useRev001() {
  return useStore().revisions.find((r) => r.id === "REV-001")!;
}

/* Submitted chapters, manuscript and the latest revision, with View and Download */
function SubmittedFiles({ only }: { only?: string[] }) {
  const { requirements, files, versions } = useStore();
  const items = requirements.filter((r) => files[r.id] && (!only || only.includes(r.id)));
  const revision = versions.find((v) => v.fileName);
  return (
    <div className="status-box">
      <small>SUBMITTED FILES</small>
      {items.length === 0 && !revision && <span className="note">The group has not attached a file yet.</span>}
      {items.map((r) => <div key={r.id} className="filerow"><b>{r.name}</b><FileLinks id={r.id} name={files[r.id]} /></div>)}
      {revision && <div className="filerow"><b>{revision.title}</b><FileLinks id={revision.id} name={revision.fileName} /></div>}
    </div>
  );
}

/* ================= Adviser ================= */
export function AdviserHome() {
  const { adviserApproved, recommendation } = useStore();
  const manuscript = useManuscript();
  const rev = useRev001();
  return (
    <Workspace title="Adviser workspace" sub="Monitor your advisees, review evidence, and approve eligible submissions."
      queue={<>
        <Row tall title="Review final manuscript" sub="Review the submission or post a recommendation." status={manuscriptStatus(manuscript)} to="/adviser/review" />
        <Row tall title="Monitor advisee progress" sub="Open implementation milestones." to="/adviser/progress" />
        <Row tall title="Verify Chapter 3 revision" sub="Check that the revision is ready for panel verification." status={rev.status} to="/adviser/review" />
      </>}
      status={<>
        <Row tall title="Adviser decision" sub="Final submission approval" status={approval(adviserApproved)} chev={false} />
        <Row tall title="Recommendation" sub={recommendation || "No recommendation posted."} chev={false} />
      </>} />
  );
}

export function AdviserReview() {
  const { files, adviserApproved, recommendation, decide, say } = useStore();
  const manuscript = useManuscript();
  const rev = useRev001();
  const [text, setText] = useState(recommendation || "Confirm that inclusion criteria are cited in the final archival copy.");
  return (
    <>
      <Intro eyebrow="ADVISER / REVIEW SUBMISSION" title="Review Group 01 manuscript" sub={WHO} />
      <Card title="Submission review" note="Review the sample document and any unresolved panel items." pad>
        <Row tall title={files["manuscript"] ?? "Final manuscript"} sub="Final package · Chapter 3 sampling method and criteria" status={manuscriptStatus(manuscript)} chev={false} />
        <SubmittedFiles />
        <Row tall title="Revision verification" sub="REV-001 · Chapter 3" status={rev.status} chev={false} />
        <label className="field">Prepared recommendation<textarea value={text} onChange={(e) => setText(e.target.value)} /></label>
        <Row tall title="Adviser approval" sub="Approval status" status={approval(adviserApproved)} chev={false} />
        {!manuscript && <p className="note">Approval opens after the group submits the final manuscript.</p>}
        <div className="actions">
          <button className="btn" disabled={!manuscript || adviserApproved}
            onClick={() => { decide({ adviserApproved: true }, "Adviser approved the final submission", "Adviser", "/documents"); say("Final submission approved"); }}>
            Approve final submission
          </button>
          <button className="btn secondary" disabled={!text.trim()}
            onClick={() => { decide({ recommendation: text.trim() }, "Adviser posted a recommendation", "Adviser", "/documents"); say("Recommendation posted"); }}>
            Post recommendation
          </button>
          <Back />
        </div>
      </Card>
    </>
  );
}

export function AdviseeProgress() {
  const { say } = useStore();
  return (
    <>
      <Intro eyebrow="ADVISER / PROJECT 2" title="Implementation progress" sub="Advisees during Project 2">
        <button className="btn" onClick={() => say("Milestone signed off")}>Sign off milestone</button>
      </Intro>
      <div className="grid3">
        {ADVISEES.map((a) => (
          <Card key={a.group} title={a.group} note={a.title} pad>
            <div className="metric"><b>{a.pct}%</b><span className="note">{a.pct}% of milestones complete (sample)</span></div>
            <div className="track"><i style={{ width: `${a.pct}%` }} /></div>
            {["Advisor agreement", "Approval for implementation", "Quality assurance certificate"].map((f, i) => (
              <Row key={f} title={f} status={a.forms[i]} chev={false} />
            ))}
          </Card>
        ))}
      </div>
      <div><Back /></div>
    </>
  );
}

/* ================= Panelist ================= */
export function PanelistHome() {
  const { defenseDate, defenseTime, venue, score, panelApproved, adviserApproved, decide, say } = useStore();
  const rev = useRev001();
  const approve = () => {
    if (panelApproved) return say("Panel review already approved");
    if (!adviserApproved || rev.status !== "Verified") return say("Needs adviser approval and a verified REV-001");
    decide({ panelApproved: true }, "Panel review approved", "Panelist A", "/rubrics");
    say("Panel review approved");
  };
  return (
    <Workspace title="Panelist workspace" sub="Review your assigned manuscript, verify revisions, and submit a defense evaluation."
      queue={<>
        <Row tall title="Open oral defense packet" sub="View the released Chapters 1–5 manuscript." to="/panel/packet" />
        <Row tall title="Review manuscript and comment" sub="Chapter 3 · Methodology" to="/panel/comment" />
        <Row tall title="Verify completed revision" sub="REV-001 · Group 01" status={rev.status} to="/panel/verify" />
        <Row tall title="Score final defense" sub="Weighted assessment · 100 points" status={score ? `${score} / 100` : "Not yet scored"} to="/panel/score" />
        <Row tall title="Approve final panel review" sub="Requires adviser approval and revision verification." status={approval(panelApproved)} onClick={approve} />
      </>}
      status={<>
        <Row tall title="Final defense verdict" sub="Group 01 · panel result" status={score ? "Pass with minor revisions" : "Awaiting evaluation"} chev={false} />
        <Row tall title="Defense schedule" sub={fmtSchedule(defenseDate, defenseTime, venue)} status={venue ? "Scheduled" : "Tentative"} chev={false} />
      </>} />
  );
}

export function DefensePacket() {
  const { files, submitted, defenseApproved, defenseDate, defenseTime, venue } = useStore();
  const manuscript = useManuscript();
  const released = defenseApproved && !!manuscript;
  return (
    <>
      <Intro eyebrow="PANEL MEMBER / PROJECT 1" title="Oral defense packet" sub="Group 01 · Access the exact compiled manuscript released for oral defense." />
      <Card title="Assigned manuscript" pad>
        <div className="status-box"><small>PROJECT 1 STATUS</small><b style={{ fontSize: 14 }}>{submitted ? "All items submitted" : "Not submitted"}</b></div>
        {!released && <div className="quote"><b>Paper not available yet</b><p>The Coordinator releases the paper after the Chairperson approves the defense and announces the panel.</p></div>}
        <Row tall title="Compiled manuscript" sub={released ? files["manuscript"] ?? "Final manuscript" : "No manuscript submitted"} chev={false} />
        <Row tall title="Released version" sub={released ? `Submitted ${manuscript}` : "—"} chev={false} />
        <Row tall title="Oral defense" sub={fmtSchedule(defenseDate, defenseTime, venue)} chev={false} />
        {released && <SubmittedFiles />}
        {released && (
          <div className="quote"><b>Manuscript preview · Chapter 3</b>
            <p>The CapLoop study uses purposive sampling to recruit BS Information Technology student representatives, advisers, and panel members familiar with the capstone workflow.</p>
          </div>
        )}
        <div className="actions"><Back /></div>
      </Card>
    </>
  );
}

export function PanelComment() {
  const { addComment, say } = useStore();
  const nav = useNavigate();
  const [text, setText] = useState("Please cite the source of the inclusion criteria.");
  return (
    <>
      <Intro eyebrow="PANELIST / MANUSCRIPT REVIEW" title="Add chapter comment" sub={WHO} />
      <Card title="Chapter 3 · Methodology" note="Version 2 · Panelist A" pad>
        <SubmittedFiles only={["ch3"]} />
        <b style={{ fontSize: 13 }}>Relevant excerpt</b>
        <div className="quote">Participants will be selected based on their experience of the capstone workflow.</div>
        <label className="field">Prepared feedback<textarea value={text} onChange={(e) => setText(e.target.value)} /></label>
        <div className="actions">
          <button className="btn" disabled={!text.trim()} onClick={() => { addComment(text.trim()); say("Comment posted to the group"); nav("/"); }}>Post panel comment</button>
          <Back label="Cancel" />
        </div>
      </Card>
    </>
  );
}

export function VerifyRevision() {
  const { setRevision, say } = useStore();
  const nav = useNavigate();
  const rev = useRev001();
  const [remarks, setRemarks] = useState("Please connect the inclusion criteria to the chosen sampling approach.");
  const done = (status: "Verified" | "In Progress", msg: string) => { setRevision(rev.id, status); say(msg); nav("/"); };
  return (
    <>
      <Intro eyebrow="PANELIST / REV-001" title="Verify Chapter 3 revision" sub={WHO} />
      <Card title="Evidence review" note="Confirm that the response addresses the original Chapter 3 request." pad>
        <Row tall title="Original request" sub="Clarify sampling method and define inclusion criteria." status={rev.status} chev={false} />
        <div className="quote">
          <p>Evidence: CapLoop_Chapter3_v3.pdf · Chapter 3 sampling approach and inclusion criteria.</p>
          <p>Student response: The sampling method and inclusion criteria are now in Chapter 3.</p>
        </div>
        <SubmittedFiles only={["ch3"]} />
        <label className="field">Prepared return remarks<textarea value={remarks} onChange={(e) => setRemarks(e.target.value)} /></label>
        <div className="actions">
          <button className="btn" disabled={rev.status === "Verified"} onClick={() => done("Verified", "Revision verified")}>Verify completed revision</button>
          <button className="btn secondary" disabled={!remarks.trim()} onClick={() => done("In Progress", "Returned to the group with remarks")}>Return with remarks</button>
          <Back label="Back to panelist workspace" />
        </div>
      </Card>
    </>
  );
}

export function ScoreDefense() {
  return (
    <>
      <Intro eyebrow="PANELIST / FINAL DEFENSE" title="Score final defense" sub={WHO} />
      <Card title="Weighted rubric" note="Select or review a sample scoring sheet before submission." pad>
        <SubmittedFiles only={["manuscript"]} />
        {RUBRIC.map((r) => <Row key={r.name} tall title={r.name} sub="Maximum score" status={`${r.max} pts`} chev={false} />)}
        <div className="actions">
          <Link className="btn" to="/panel/score/94">Review sample scores A</Link>
          <Link className="btn secondary" to="/panel/score/96">Review sample scores B</Link>
          <Link className="btn secondary" to="/panel/rating-sheet">Open original rating sheet</Link>
        </div>
      </Card>
      <div><Back label="Back to panelist workspace" /></div>
    </>
  );
}

export function ReviewScore() {
  const { sample } = useParams();
  const { decide, say } = useStore();
  const nav = useNavigate();
  const [comment, setComment] = useState("Strong implementation walkthrough. Cite the sampling criteria in the archived manuscript.");
  if (sample !== "94" && sample !== "96") return <Navigate to="/panel/score" replace />;
  const id: SampleId = sample;
  return (
    <>
      <Intro eyebrow="PANELIST / FINAL DEFENSE" title="Review assessment" sub={WHO} />
      <Card title="Weighted rubric" note="Select or review a sample scoring sheet before submission." pad>
        {RUBRIC.map((r, i) => <Row key={r.name} tall title={r.name} sub={r.note} status={`${SCORE_SAMPLES[id][i]} / ${r.max}`} chev={false} />)}
        <div className="result">Weighted total: {id} / 100 · Pass with minor revisions</div>
        <label className="field">Panelist comment<textarea value={comment} onChange={(e) => setComment(e.target.value)} /></label>
        <div className="actions">
          <button className="btn" onClick={() => { decide({ score: id }, "Defense evaluation submitted", `${id} / 100 · Pass with minor revisions`, "/chair/results", "Chairperson"); say("Evaluation submitted"); nav("/"); }}>Submit evaluation</button>
          <Link className="btn secondary" to="/panel/score">Change scores</Link>
        </div>
      </Card>
      <div><Back label="Back to panelist workspace" /></div>
    </>
  );
}

export function RatingSheet() {
  const { say } = useStore();
  const [tab, setTab] = useState<keyof typeof CRITERIA>("Manuscript");
  const [picked, setPicked] = useState<Record<string, number>>({});
  const all = Object.values(CRITERIA).flat();
  return (
    <>
      <Intro eyebrow="PANELIST / RATING SHEET" title={`${tab} rating sheet`} sub="Select one value per criterion">
        {(Object.keys(CRITERIA) as (keyof typeof CRITERIA)[]).map((t) => (
          <button key={t} className={`btn ${t === tab ? "" : "secondary"}`} onClick={() => setTab(t)}>{t}</button>
        ))}
      </Intro>
      <Card title="Criteria" pad>
        {CRITERIA[tab].map((c, i) => (
          <div key={c}>{i > 0 && <Hr />}
            <div className="criterion">{c}
              <div className="ratings" role="group" aria-label={c}>
                {RATINGS.map((n) => <button key={n} aria-pressed={picked[c] === n} onClick={() => setPicked({ ...picked, [c]: n })}>{n}</button>)}
              </div>
            </div>
          </div>
        ))}
        <p className="note">Weighted overall: computed from instructor weights.</p>
        <div className="actions">
          <button className="btn" disabled={!all.every((c) => picked[c])} onClick={() => say("Ratings submitted")}>Submit ratings</button>
          <Link className="btn secondary" to="/panel/comment">Add revision comment</Link>
          <Link className="btn secondary" to="/panel/score">Back</Link>
        </div>
        {!all.every((c) => picked[c]) && <p className="note">Rate every criterion on both tabs to submit.</p>}
      </Card>
    </>
  );
}

/* ================= Chairperson ================= */
export function ChairHome() {
  const { score, adviserApproved, panelApproved, cleared } = useStore();
  return (
    <Workspace title="Chairperson workspace" sub="Review panel results and verify final approval requirements."
      queue={<>
        <Row tall title="Approve oral defense" sub="Project 1 · Approve the endorsement and announce the panel." to="/chair/defense" />
        <Row tall title="Verify Project 2 and approve printing" sub="Check the QA certificate and archival-copy record." to="/chair/printing" />
        <Row tall title="Review panel results" sub="Group 01 final defense · weighted results" status={score ? `${score} / 100` : "Not yet scored"} to="/chair/results" />
        <Row tall title="Verify clearance requirements" sub="Final package, signatures, and documentation." status={cleared ? "Issued" : "Pending"} to="/chair/clearance" />
        <Row tall title="Open original approvals queue" sub="Review other groups and previous approval requests." to="/chair/approvals" />
      </>}
      status={<>
        <Row tall title="Panel verdict" sub="Group 01 · final defense" status={score ? "Pass with minor revisions" : "Awaiting evaluation"} chev={false} />
        <Row tall title="Adviser approval" sub="Final submission review" status={approval(adviserApproved)} chev={false} />
        <Row tall title="Panelist approval" sub="Verification and evaluation" status={approval(panelApproved)} chev={false} />
      </>} />
  );
}

export function ApproveDefense() {
  const { submitted, defenseApproved, defenseDate, panel, decide, say } = useStore();
  const [date, setDate] = useState(defenseDate);
  const [picked, setPicked] = useState<string[]>(panel.length ? panel : PANELISTS.slice(0, 3));
  const today = new Date().toLocaleDateString("en-CA");
  const problem = !submitted ? "Approval opens after the group submits every posted item."
    : !date || date < today ? "Choose a defense date that is not in the past."
    : picked.length < 3 ? "Assign at least three panelists." : "";
  const approve = () => {
    const list = PANELISTS.filter((p) => picked.includes(p));
    decide({ defenseApproved: true, defenseDate: date, panel: list }, "Oral defense approved", `${fmtDay(date)} · ${list.join(", ")}`, "/documents");
    say("Defense scheduled and panel announced");
  };
  return (
    <>
      <Intro eyebrow="CHAIRPERSON / PROJECT 1" title="Approve oral defense" sub="Group 01 · Schedule the defense date and assign the panel." />
      <Card title="Oral-defense approval" pad>
        <div className="status-box"><small>PROJECT 1 STATUS</small><b style={{ fontSize: 14 }}>{defenseApproved ? "Defense approved" : submitted ? "All items submitted" : "Not submitted"}</b></div>
        <label className="field">Defense date<input type="date" min={today} value={date} disabled={defenseApproved} onChange={(e) => setDate(e.target.value)} /></label>
        <SubmittedFiles />
        <b style={{ fontSize: 13 }}>Assign panel</b>
        {PANELISTS.map((p) => (
          <label key={p} className="check">
            <input type="checkbox" checked={picked.includes(p)} disabled={defenseApproved}
              onChange={(e) => setPicked(e.target.checked ? [...picked, p] : picked.filter((x) => x !== p))} />
            {p}
          </label>
        ))}
        {!defenseApproved && problem && <p className="note">{problem}</p>}
        <div className="actions">
          <button className="btn" disabled={defenseApproved || !!problem} onClick={approve}>Approve and announce panel</button>
          <Back />
        </div>
      </Card>
    </>
  );
}

export function ApprovePrinting() {
  const { cleared, qaFile, copiesRecorded, printingApproved, decide, say } = useStore();
  const ready = cleared && !!qaFile && copiesRecorded;
  return (
    <>
      <Intro eyebrow="CHAIRPERSON / PROJECT 2" title="Verify documents and approve printing" sub="Check the final manuscript decision, QA certificate, and five archival copies before issuing printing approval." />
      <Card title="Project 2 documentation" pad>
        <Row tall title="Final clearance" status={cleared ? "Issued" : "Not submitted"} chev={false} />
        <Row tall title="QA certificate" sub={qaFile || "The group uploads this from Final approval and clearance."} status={qaFile ? "Uploaded" : "Not submitted"} chev={false} />
        {qaFile && <FileLinks id="qa" name={qaFile} />}
        <Row tall title="Archival copies" sub={copiesRecorded ? "5 of 5 recorded" : "0 of 5 recorded"} status={copiesRecorded ? "Recorded" : "Pending"} chev={false} />
        <Row tall title="Printing approval" status={printingApproved ? "Approved" : "Pending"} chev={false} />
        <div className="actions">
          <button className="btn secondary" disabled={copiesRecorded} onClick={() => { decide({ copiesRecorded: true }, "Five archival copies recorded", "Chairperson", "/clearance"); say("Five copies recorded"); }}>Record five copies</button>
          <button className="btn" disabled={!ready || printingApproved} onClick={() => { decide({ printingApproved: true }, "Printing approved", "Chairperson", "/clearance"); say("Printing approved"); }}>Approve printing</button>
          <Back />
        </div>
      </Card>
    </>
  );
}

export function PanelResults() {
  const { score } = useStore();
  return (
    <>
      <Intro eyebrow="CHAIRPERSON / DEFENSE RESULTS" title="Panel results" sub="Group 01 final defense · weighted results" />
      <Card title="Weighted rubric" pad>
        {RUBRIC.map((r, i) => <Row key={r.name} tall title={r.name} sub={r.note} status={score ? `${SCORE_SAMPLES[score][i]} / ${r.max}` : "Not yet scored"} chev={false} />)}
        {score && <div className="result">Weighted total: {score} / 100 · Pass with minor revisions</div>}
        <div className="actions"><Back /></div>
      </Card>
    </>
  );
}

export function ReviewClearance() {
  const { score, adviserApproved, panelApproved, cleared, decide, say } = useStore();
  const manuscript = useManuscript();
  const ready = !!manuscript && !!score && adviserApproved && panelApproved;
  return (
    <>
      <Intro eyebrow="CHAIRPERSON / FINAL RELEASE" title="Review final clearance" sub={WHO} />
      <Card title="Approval prerequisites" note="Check the signed manuscript and final defense results before publishing clearance." pad>
        <Row tall title="Final manuscript" sub="Signed PDF and archived documentation" status={manuscriptStatus(manuscript)} chev={false} />
        <Row tall title="Final defense" sub="Panelist-evaluated rubric" status={score ? `${score} / 100` : "Not yet scored"} chev={false} />
        <Row tall title="Defense verdict" sub="Recorded by panel" status={score ? "Pass with minor revisions" : "Awaiting evaluation"} chev={false} />
        <Row tall title="Adviser approval" sub="Submission review" status={approval(adviserApproved)} chev={false} />
        <Row tall title="Panelist approval" sub="Verified revision and evaluation" status={approval(panelApproved)} chev={false} />
        <SubmittedFiles only={["manuscript"]} />
        <b style={{ fontSize: 13 }}>Documentation check</b>
        <div className="quote">Archival PDF, defense evaluation record, and adviser/panel sign-offs.</div>
        <div className="actions">
          <button className="btn" disabled={!ready || cleared}
            onClick={() => { decide({ cleared: true }, "Final clearance issued", "Chairperson", "/clearance"); say("Clearance issued"); }}>
            Verify documents & issue clearance
          </button>
          <Back label="Back to chairperson workspace" />
        </div>
      </Card>
    </>
  );
}

export function Approvals() {
  const { defenseApproved, say } = useStore();
  const [decided, setDecided] = useState<string[]>([]);
  const rows = [
    ["Approval for oral defense", "Group 1", defenseApproved ? "Approved" : "Submitted"],
    ["Approval for implementation", "Group 1", "Blocked"],
    ["Request for amendment", "Group 3", "Submitted"],
    ["Approval of manuscript and printing", "Group 2", "Submitted"],
  ];
  return (
    <>
      <Intro eyebrow="CHAIRPERSON / APPROVALS" title="Approvals" sub="Defense, implementation, amendments, and printing" />
      <Card title="Waiting for your decision" note="Sample data" pad>
        <table className="tbl">
          <thead><tr><th>Request</th><th>Group</th><th>Status</th><th>Action</th></tr></thead>
          <tbody>
            {rows.map(([name, group, status], i) => (
              <tr key={name}>
                <td>{name}</td><td>{group}</td>
                <td><Badge status={decided.includes(name) ? "Approved" : status} /></td>
                <td>
                  {i === 0 ? <Link className="lnk" to="/chair/defense">Review</Link>
                    : status === "Blocked" ? <span className="note">1 item unverified</span>
                    : decided.includes(name) ? "—"
                    : <button className="lnk" onClick={() => { setDecided([...decided, name]); say(`${name} approved`); }}>Decide</button>}
                </td>
              </tr>
            ))}
          </tbody>
        </table>
        <div className="actions"><Back /></div>
      </Card>
    </>
  );
}
