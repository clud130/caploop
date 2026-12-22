import { useState } from "react";
import { Link, useNavigate, useParams } from "react-router-dom";
import { Badge, Card, Hr, Intro, Row, SubmitChaptersModal } from "./components";
import { FORMS, GROUP, STAGES, STAGE_ROUTE, WEEKLY, fmtDay, fmtDeadline, fmtSchedule } from "./data";
import { FileLinks, SAVE_ERROR, clearFiles, saveFile } from "./files";
import { useStore } from "./store";
import { AdviserHome, ChairHome, PanelistHome } from "./staff";

function SubmitButton({ label = "Submit Chapters 1–5" }: { label?: string }) {
  const [open, setOpen] = useState(false);
  return (
    <>
      <button className="btn" onClick={() => setOpen(true)}>{label}</button>
      {open && <SubmitChaptersModal onClose={() => setOpen(false)} />}
    </>
  );
}

const stageLabel = (s: string, n: number) =>
  s === "Completed" ? "✓  Completed" : s === "Approved" ? "✓  Approved" : `0${n}  ${s}`;

const progress = (done: number, total: number) => Math.round((done / total) * 100);

/* ---------- Dashboard ---------- */
export function Dashboard() {
  const { revisions, notices, submitted } = useStore();
  const open = revisions.filter((r) => r.status === "Pending" || r.status === "In Progress");
  const verified = revisions.filter((r) => r.status === "Verified").length;
  const pct = 68;
  return (
    <>
      <Intro eyebrow={"STUDENT WORKSPACE  /  AY 2025–26"} title="Welcome, Alesandra" sub={`Group ${GROUP.number} · Antonio, Bacalso & Patagoc`}>
        {submitted ? <span className="badge ok">Chapters 1–5 submitted</span> : <SubmitButton />}
        <Link className="btn" to="/upload">Upload revision</Link>
      </Intro>
      <div className="cols">
        <div className="col">
          <div className="hero">
            <p className="eyebrow">{"ACTIVE CAPSTONE  /  GROUP 01"}</p>
            <h2>{GROUP.title}</h2>
            <p className="stage">{"Stage 4 of 6  ·  Panel revisions"}</p>
            <div className="big"><b>{pct}%</b><span>Overall project progress</span></div>
            <div className="bar"><i style={{ width: `${pct}%` }} /></div>
          </div>
        </div>
        <div className="col">
          <Card title="Project group" note={GROUP.program} pad>
            <Row title="Alesandra Antonio" sub="Student · Group representative" chev={false} />
            <Row title="Cluden Bacalso & Anttonete Patagoc" sub="Project members" chev={false} />
            <div><Link className="btn secondary" to="/profile">View profile</Link></div>
          </Card>
        </div>
      </div>

      <Card title="Capstone lifecycle">
        <div className="stages">
          {STAGES.map((s) => (
            <Link key={s.n} to={STAGE_ROUTE[s.n]} className={`stage ${s.state === "Completed" || s.state === "Approved" ? "done" : s.state === "In Progress" ? "current" : ""}`}>
              <small>{stageLabel(s.state, s.n)}</small>{s.name}
            </Link>
          ))}
        </div>
      </Card>

      <div className="cols">
        <div className="col">
          <Card title="Pending revisions">
            {open.length === 0 && <p className="note">No pending revisions.</p>}
            {open.map((r, i) => (
              <div key={r.id}>{i > 0 && <Hr />}<Row title={r.title} sub={`${r.id} · ${r.where}`} status={r.status} to={`/feedback/${r.id}`} /></div>
            ))}
          </Card>
          <Card title="Upcoming deadlines">
            <Row title="Revised manuscript" sub="19 Jun · 5:00 PM" status="Upcoming" to="/versions" />
            <Hr />
            <Row title="Implementation endorsement" sub="24 Jun · Coordinator review" to="/lifecycle" />
          </Card>
        </div>
        <div className="col">
          <Card title="Defense evaluation" note="Oral defense · Pass with minor revisions">
            <Row title="Final defense verdict" sub="Release after panel evaluation" status="Awaiting evaluation" chev={false} />
            <div><Link className="btn secondary" to="/rubrics">View rubric results</Link></div>
          </Card>
          <Card title="Recent notifications">
            {notices.slice(0, 1).map((n) => <Row key={n.id} title={n.title} sub={n.detail} to={n.to} />)}
            <div><Link className="btn secondary" to="/notifications">All notifications</Link></div>
          </Card>
          <p className="note">Verified revisions: {verified} / {revisions.length}</p>
        </div>
      </div>
    </>
  );
}

/* ---------- Lifecycle ---------- */
export function Lifecycle() {
  const { submitted } = useStore();
  return (
    <>
      <Intro eyebrow="PROJECT TRACKING" title="Capstone lifecycle" sub="Project 1 and Project 2 stages · Each stage opens after the previous one is verified.">
        {!submitted && <SubmitButton label="Open Chapters 1–5 submission" />}
      </Intro>
      <Card title="Group 01 stages" pad>
        {STAGES.map((s, i) => (
          <div key={s.n}>{i > 0 && <Hr />}<Row tall title={`0${s.n} ${s.name}`} sub={s.note} status={s.state} to={STAGE_ROUTE[s.n]} /></div>
        ))}
      </Card>
      <div className="actions">
        <Link className="btn" to="/amendment?type=register">Register group</Link>
        <Link className="btn secondary" to="/amendment?type=amendment">Request amendment</Link>
        <Link className="btn secondary" to="/clearance">Project 2 requirements</Link>
      </div>
    </>
  );
}

/* ---------- Documents ---------- */
export function Documents() {
  const { submitted, recommendation, defenseDate, defenseTime, venue, panel } = useStore();
  const nav = useNavigate();
  return (
    <>
      <Intro eyebrow="MANUSCRIPTS & FORMS" title="Documents" sub="Forms and manuscript versions kept for your group.">
        <Link className="btn" to="/upload">Upload revision</Link>
      </Intro>
      {defenseDate && (
        <Card title="Oral defense" pad>
          <Row tall title={fmtSchedule(defenseDate, defenseTime, venue)} sub={panel.join(", ")} status={venue ? "Scheduled" : "Tentative"} chev={false} />
        </Card>
      )}
      <Card title="Project 1 submission" note="Submit five chapter drafts and the compiled manuscript for Coordinator review." pad>
        <div className="status-box"><small>PROJECT 1 STATUS</small><b style={{ fontSize: 14 }}>{submitted ? "All items submitted" : "Not submitted"}</b></div>
        <div className="actions">{!submitted && <SubmitButton />}<button className="btn secondary" onClick={() => nav("/submissions")}>View submission status</button></div>
      </Card>
      <div className="cols">
        <div className="col">
          <Card title="Manuscript repository" note="All versions are kept in order with chapter references." pad>
            <Row tall title="CapLoop manuscript" sub="Chapters 1–5 · Group 01" to="/versions" />
            <div><Link className="btn secondary" to="/versions">Open version history</Link></div>
            <p className="note"><b>Adviser recommendation:</b> {recommendation || "No recommendation posted."}</p>
          </Card>
        </div>
        <div className="col">
          <Card title="Form folder" note="Example records." pad>
            {FORMS.map((f, i) => <div key={f.name}>{i > 0 && <Hr />}<Row tall title={f.name} sub={f.by} status={f.status} chev={false} /></div>)}
          </Card>
        </div>
      </div>
    </>
  );
}

/* ---------- Versions ---------- */
export function Versions() {
  const { versions } = useStore();
  return (
    <>
      <Intro eyebrow="DOCUMENTS / HISTORY" title="Version history" sub="CapLoop manuscript · Group 01"><Link className="btn" to="/upload">Upload revision</Link></Intro>
      <Card title="Manuscript versions" note="Review chapter changes and approval status for every submission." pad>
        {versions.map((v, i) => (
          <div key={v.id}>
            {i > 0 && <Hr />}
            <Row tall title={v.title} sub={`${v.chapters} · ${v.date} · ${v.author}`} status={v.status} to={`/versions/${v.id}`} />
            <p className="desc">{v.notes}</p>
          </div>
        ))}
        <div className="actions">
          <Link className="btn secondary" to="/compare">Compare versions</Link>
        </div>
      </Card>
    </>
  );
}

export function VersionPreview() {
  const { id } = useParams();
  const { versions } = useStore();
  const v = versions.find((x) => x.id === id);
  if (!v) return <Intro eyebrow="DOCUMENTS / HISTORY" title="Version not found" />;
  return (
    <>
      <Intro eyebrow="DOCUMENTS / HISTORY" title={v.title} sub={`${v.chapters} · ${v.date} · ${v.author}`} />
      <Card title="Summary" pad><Badge status={v.status} /><p>{v.notes}</p>{v.fileName && <FileLinks id={v.id} name={v.fileName} />}</Card>
      <div className="actions"><Link className="btn secondary" to="/versions">Back to history</Link></div>
    </>
  );
}

export function Compare() {
  const { versions } = useStore();
  const [a, setA] = useState(versions[versions.length - 1]?.id ?? "");
  const [b, setB] = useState(versions[0]?.id ?? "");
  const va = versions.find((v) => v.id === a);
  const vb = versions.find((v) => v.id === b);
  const sel = (val: string, set: (s: string) => void) => (
    <select value={val} onChange={(e) => set(e.target.value)}>{versions.map((v) => <option key={v.id} value={v.id}>{v.title}</option>)}</select>
  );
  return (
    <>
      <Intro eyebrow="DOCUMENTS / HISTORY" title="Compare versions" />
      <Card pad>
        <div className="field">Left {sel(a, setA)}</div>
        <div className="field">Right {sel(b, setB)}</div>
        <div className="diff">
          {[va, vb].map((v, i) => v && (
            <div key={i}><b>{v.title}</b><Badge status={v.status} /><span>{v.chapters} · {v.date}</span><span>{v.author}</span><span>{v.notes}</span></div>
          ))}
        </div>
      </Card>
    </>
  );
}

/* ---------- Upload ---------- */
export function Upload() {
  const { addVersion, say } = useStore();
  const nav = useNavigate();
  const [title, setTitle] = useState("Revised manuscript");
  const [chapters, setChapters] = useState("Ch. 3");
  const [notes, setNotes] = useState("");
  const [file, setFile] = useState<File | null>(null);
  const [err, setErr] = useState("");

  const submit = async () => {
    if (!file) return setErr("Choose a PDF or Word file.");
    if (!/\.(pdf|docx?)$/i.test(file.name)) return setErr("Only .pdf, .doc or .docx files are accepted.");
    const version = addVersion({ title, chapters, notes: notes || "No notes.", fileName: file.name });
    try { await saveFile(version.id, file); } catch { return setErr(SAVE_ERROR); }
    say("Revision uploaded");
    nav("/versions");
  };
  return (
    <>
      <Intro eyebrow="DOCUMENTS / UPLOAD" title="Upload revision" />
      <Card pad>
        <label className="field">Title<input type="text" value={title} onChange={(e) => setTitle(e.target.value)} /></label>
        <label className="field">Chapters covered<input type="text" value={chapters} onChange={(e) => setChapters(e.target.value)} /></label>
        <label className="field">What changed<textarea value={notes} onChange={(e) => setNotes(e.target.value)} /></label>
        <label className="field">Manuscript file<input type="file" accept=".pdf,.doc,.docx" onChange={(e) => { setFile(e.target.files?.[0] ?? null); setErr(""); }} /></label>
        {err && <p className="err">{err}</p>}
        <div className="actions"><button className="btn" onClick={submit}>Upload</button><Link className="btn secondary" to="/versions">Cancel</Link></div>
      </Card>
    </>
  );
}

/* ---------- Panel feedback ---------- */
export function Feedback() {
  const { revisions } = useStore();
  return (
    <>
      <Intro eyebrow="PANEL FEEDBACK" title="Panel feedback" sub="Every revision request is traceable to a chapter and panelist." />
      <Card pad>
        {revisions.map((r, i) => <div key={r.id}>{i > 0 && <Hr />}<Row tall title={r.title} sub={`${r.id} · ${r.where}`} status={r.status} to={`/feedback/${r.id}`} /></div>)}
      </Card>
    </>
  );
}

export function Thread() {
  const { id } = useParams();
  const { revisions, setRevision, say } = useStore();
  const r = revisions.find((x) => x.id === id);
  const [reply, setReply] = useState("");
  const [replies, setReplies] = useState<string[]>([]);
  if (!r) return <Intro eyebrow="PANEL FEEDBACK" title="Revision not found" />;
  return (
    <>
      <Intro eyebrow={`PANEL FEEDBACK / ${r.id}`} title={r.title} sub={r.where} />
      <Card pad>
        <Badge status={r.status} />
        <p>{r.comment}</p>
        {replies.map((t, i) => <p key={i} className="note">You: {t}</p>)}
        <label className="field">Reply<textarea value={reply} onChange={(e) => setReply(e.target.value)} /></label>
        <div className="actions">
          <button className="btn secondary" disabled={!reply.trim()} onClick={() => { setReplies([...replies, reply]); setReply(""); }}>Send reply</button>
          <button className="btn" disabled={r.status === "Verified"} onClick={() => { setRevision(r.id, "In Progress"); say("Marked in progress"); }}>Start revision</button>
          <button className="btn secondary" disabled={r.status === "Verified"} onClick={() => { setRevision(r.id, "Resolved"); say("Sent to panel for verification"); }}>Mark resolved</button>
        </div>
      </Card>
      <div><Link className="btn secondary" to="/feedback">Back</Link></div>
    </>
  );
}

/* ---------- Analytics ---------- */
export function Analytics() {
  const { revisions } = useStore();
  const verified = revisions.filter((r) => r.status === "Verified").length;
  return (
    <>
      <Intro eyebrow="GROUP PERFORMANCE" title="Progress analytics" sub="AY 2025–26 · Group 01 performance and weekly progress." />
      <div className="grid3">
        <Card title="Overall completion" pad><div className="metric"><b>68%</b><span className="note">Weighted requirements</span></div></Card>
        <Card title="Requirements" pad><div className="metric"><b>8 / 12</b><span className="note">Completed · 4 pending</span></div></Card>
        <Card title="Revisions" pad><div className="metric"><b>{verified} / {revisions.length}</b><span className="note">Verified revisions</span></div></Card>
      </div>
      <div className="cols">
        <div className="col">
          <Card title="Weekly progress" note="Four-week progress trend · Completion (%)" pad>
            {WEEKLY.map((w) => (
              <div key={w.week}>
                <div style={{ display: "flex", justifyContent: "space-between", fontSize: 13 }}><span>{w.week}</span><span>{w.pct}%</span></div>
                <div className="track"><i style={{ width: `${w.pct}%` }} /></div>
              </div>
            ))}
          </Card>
        </div>
        <div className="col">
          <Card title="Requirement tracking" pad>
            <Row tall title="Manuscript submissions" sub="v1 approved; v2 needs revision" to="/versions" />
            <Hr />
            {revisions.slice(0, 2).map((r) => <Row key={r.id} tall title={r.id} sub={r.title} status={r.status} to={`/feedback/${r.id}`} />)}
            <Hr />
            <Row tall title="Final clearance" sub="Adviser, panel, and chair review" status="Not submitted" to="/clearance" />
          </Card>
        </div>
      </div>
    </>
  );
}

/* ---------- Rubrics / Clearance ---------- */
export function Rubrics() {
  const { score } = useStore();
  return (
    <>
      <Intro eyebrow="DEFENSE RESULTS" title="Evaluation rubrics" sub="Defense results and panel comments." />
      <Card title="Oral defense" note="Result: Pass with minor revisions" pad>
        <Row tall title="Manuscript rating" sub="Averaged across panelists" status="Completed" chev={false} />
        <Hr />
        <Row tall title="Presentation rating" sub="Averaged across panelists" status="Completed" chev={false} />
        <Hr />
        <Row tall title="Final defense" sub={score ? `Weighted total ${score} / 100 · Pass with minor revisions` : "Release after panel evaluation"} status={score ? "Completed" : "Awaiting evaluation"} chev={false} />
      </Card>
    </>
  );
}

export function Clearance() {
  const { score, cleared, printingApproved, qaFile, decide, say } = useStore();
  const [err, setErr] = useState("");
  const items = [
    ["Quality assurance certificate", qaFile || "Attach to the manuscript", qaFile ? "Uploaded" : "Pending"],
    ["Final defense", "Panel evaluation", score ? "Completed" : "Pending"],
    ["Approval for manuscript", "Adviser, panel, and chair review", cleared ? "Approved" : "Not submitted"],
    ["Hardbound copies", "Five copies", printingApproved ? "Approved" : "Not submitted"],
  ];
  return (
    <>
      <Intro eyebrow="PROJECT 2" title="Final approval and clearance" sub="Requirements and sign-offs." />
      <Card pad>{items.map(([t, s, st], i) => <div key={t}>{i > 0 && <Hr />}<Row tall title={t} sub={s} status={st} chev={false} /></div>)}</Card>
      <Card title="Quality assurance certificate" note="Upload the signed certificate as a PDF." pad>
        <label className="field">Certificate file
          <input type="file" accept=".pdf" onChange={async (e) => {
            const file = e.target.files?.[0];
            if (!file) return;
            if (!/\.pdf$/i.test(file.name)) return setErr("Only .pdf files are accepted.");
            try { await saveFile("qa", file); } catch { return setErr(SAVE_ERROR); }
            setErr("");
            decide({ qaFile: file.name }, "QA certificate uploaded", file.name, "/chair/printing", "Chairperson");
            say("Certificate uploaded");
          }} />
        </label>
        {qaFile && <FileLinks id="qa" name={qaFile} />}
        {err && <p className="err">{err}</p>}
      </Card>
    </>
  );
}

export function Amendment() {
  const { say } = useStore();
  const nav = useNavigate();
  const [reason, setReason] = useState("");
  return (
    <>
      <Intro eyebrow="REQUESTS" title="Request amendment" sub="Group recomposition or change of adviser." />
      <Card pad>
        <label className="field">Reason<textarea value={reason} onChange={(e) => setReason(e.target.value)} /></label>
        <div className="actions">
          <button className="btn" disabled={!reason.trim()} onClick={() => { say("Request sent to the Coordinator"); nav("/lifecycle"); }}>Send request</button>
          <Link className="btn secondary" to="/lifecycle">Cancel</Link>
        </div>
      </Card>
    </>
  );
}

/* ---------- Notifications / Profile / Settings ---------- */
export function Notifications() {
  const { notices: all, markRead, role } = useStore();
  const notices = all.filter((n) => (n.role ?? "Student") === role);
  const nav = useNavigate();
  return (
    <>
      <Intro eyebrow="ALERTS" title="Notifications" sub="Review recent project alerts." />
      <Card pad>
        {notices.length === 0 && <p className="note">No notifications yet.</p>}
        {notices.map((n, i) => (
          <div key={n.id}>{i > 0 && <Hr />}
            <Row tall title={n.title} sub={n.detail} status={n.read ? undefined : "New"} onClick={() => { markRead(n.id); nav(n.to); }} />
          </div>
        ))}
      </Card>
    </>
  );
}

export function Profile() {
  const { role } = useStore();
  if (role !== "Student") {
    return (
      <>
        <Intro eyebrow="YOUR ACCOUNT" title="Profile" sub="MSU-Naawan institutional profile." />
        <Card title={role} note="Sample staff account" pad>
          <Row tall title="Institution" sub="Mindanao State University at Naawan" chev={false} />
          <Row tall title="Settings" sub="Switch role, platform, or sign out" to="/settings" />
        </Card>
      </>
    );
  }
  return (
    <>
      <Intro eyebrow="YOUR ACCOUNT" title="Profile" sub="MSU-Naawan institutional profile." />
      <div className="cols">
        <div className="col">
          <Card title="Alesandra Antonio" note="Student · BS Information Technology" pad>
            <Row tall title="Institution" sub="Mindanao State University at Naawan" chev={false} />
            <Row tall title="Project group" sub="Group 01 · Antonio, Bacalso & Patagoc" chev={false} />
          </Card>
        </div>
        <div className="col">
          <Card title="Workspace links" pad>
            <Row tall title="Submissions" sub="Chapters 1–5 and manuscript" to="/submissions" /><Hr />
            <Row tall title="Evaluation rubrics" sub="Defense results and panel comments" to="/rubrics" /><Hr />
            <Row tall title="Final approval and clearance" sub="Requirements and sign-offs" to="/clearance" /><Hr />
            <Row tall title="Capstone lifecycle" sub="Group milestones" to="/lifecycle" /><Hr />
            <Row tall title="Settings" sub="Account and prototype access" to="/settings" />
          </Card>
        </div>
      </div>
    </>
  );
}

export function Settings() {
  const { platform, setPlatform, signOut, reset, say } = useStore();
  const nav = useNavigate();
  return (
    <>
      <Intro eyebrow="YOUR ACCOUNT" title="Settings" sub="Manage your workspace and preview preferences." />
      <Card title="Account preferences" pad>
        <Row tall title="Profile" sub="View your institutional information" to="/profile" /><Hr />
        <Row tall title="Notifications" sub="Review recent project alerts" to="/notifications" /><Hr />
        <Row tall title="Switch role" sub="Open a sample staff workspace" to="/roles" /><Hr />
        <Row tall title="Other platform" sub="Switch between Web, Desktop and Mobile" onClick={() => setPlatform(platform === "web" ? "desktop" : platform === "desktop" ? "mobile" : "web")} status={platform === "web" ? "Web" : platform === "desktop" ? "Desktop" : "Mobile"} /><Hr />
        <Row tall title="Reset demo data" sub="Restore the sample records" onClick={() => { clearFiles().catch(() => {}); reset(); say("Demo data reset"); }} /><Hr />
        <Row tall title="Sign out" sub="Return to institutional sign-in" onClick={() => { signOut(); nav("/login"); }} />
      </Card>
    </>
  );
}

/* ---------- Login / Roles ---------- */
export function Login() {
  const { signIn } = useStore();
  const nav = useNavigate();
  const [email, setEmail] = useState("");
  const [password, setPassword] = useState("");
  const [show, setShow] = useState(false);
  const [err, setErr] = useState("");
  return (
    <div className="center">
      <form className="login" onSubmit={(e) => {
        e.preventDefault();
        if (!/^\S+@\S+\.\S+$/.test(email)) return setErr("Enter your institutional email.");
        if (!password) return setErr("Enter your password.");
        if (password.length < 8) return setErr("Password must be at least 8 characters.");
        setErr("");
        signIn("Student"); nav("/");
      }}>
        <div className="brand"><div className="seal">MSU<img src={`${import.meta.env.BASE_URL}assets/seal.png`} alt="" onError={(e) => (e.currentTarget.style.display = "none")} /></div><div><b>CapLoop</b><small style={{ color: "#244bd8" }}>MSU-Naawan</small></div></div>
        <h2 style={{ margin: 0 }}>Institutional sign-in</h2>
        <label className="field">Institutional email<input type="text" value={email} onChange={(e) => setEmail(e.target.value)} placeholder="name@msunaawan.edu.ph" autoComplete="username" /></label>
        <label className="field">Password
          <span className="pw">
            <input type={show ? "text" : "password"} value={password} onChange={(e) => setPassword(e.target.value)} placeholder="Enter your password" autoComplete="current-password" />
            <button type="button" className="lnk" onClick={() => setShow(!show)}>{show ? "Hide" : "Show"}</button>
          </span>
        </label>
        {err && <p className="err">{err}</p>}
        <button className="btn" type="submit">Sign in</button>
        <p className="note">Prototype: any email-shaped value and a password of 8 or more characters signs you in. Real authentication needs the backend.</p>
      </form>
    </div>
  );
}

/* ---------- Student: submissions (chapters 1–5 and manuscript) ---------- */
export function Submissions() {
  const { requirements, submissions, files } = useStore();
  const [adding, setAdding] = useState<string | null>(null);
  const statusOf = (r: (typeof requirements)[number]) =>
    submissions[r.id] ? "Submitted"
    : !r.posted ? "Not posted"
    : new Date(r.deadline).getTime() < Date.now() ? "Overdue"
    : "Pending";
  const waiting = requirements.filter((r) => r.posted && !submissions[r.id]);
  return (
    <>
      <Intro eyebrow="PROJECT 1" title="Submissions" sub="Chapters 1–5 and the manuscript posted by your Coordinator.">
        {waiting.length > 0 && <SubmitButton label="Submit all posted items" />}
      </Intro>
      <Card title="Chapters and manuscript" note="Submit each item before its deadline." pad>
        <table className="tbl">
          <thead><tr><th>Item</th><th>Status</th><th>Deadline</th><th>Last submitted</th><th>File</th><th /></tr></thead>
          <tbody>
            {requirements.map((r) => {
              const st = statusOf(r);
              return (
                <tr key={r.id}>
                  <td>{r.name}</td>
                  <td><Badge status={st} /></td>
                  <td>{r.posted ? fmtDeadline(r.deadline) : "—"}</td>
                  <td>{submissions[r.id] ?? "—"}</td>
                  <td>{files[r.id] ? <FileLinks id={r.id} name={files[r.id]} /> : "—"}</td>
                  <td>
                    {submissions[r.id]
                      ? <Link className="lnk" to="/documents">View</Link>
                      : r.posted
                        ? <button className="lnk" onClick={() => setAdding(r.id)}>Attach and submit</button>
                        : <span className="note">Waiting for Coordinator</span>}
                  </td>
                </tr>
              );
            })}
          </tbody>
        </table>
      </Card>
      {adding && <SubmitChaptersModal only={adding} onClose={() => setAdding(null)} />}
    </>
  );
}

/* ---------- Coordinator: post chapters, manuscript and deadlines ---------- */
export function Requirements() {
  const { requirements, submissions, files, editRequirement, postRequirements, say } = useStore();
  const [err, setErr] = useState("");
  const drafts = requirements.filter((r) => !r.posted).map((r) => r.id);
  const post = (ids: string[], msg: string) => {
    const e = postRequirements(ids);
    setErr(e ?? "");
    if (!e) say(msg);
  };
  return (
    <>
      <Intro eyebrow="COORDINATOR" title="Chapters and manuscript" sub="Post what every group must submit and set a deadline for each." />
      <Card title="Required submissions" note="Groups are notified when an item is posted." pad>
        <table className="tbl">
          <thead><tr><th>Item</th><th>Status</th><th>Deadline</th><th>Group 01</th><th /></tr></thead>
          <tbody>
            {requirements.map((r) => (
              <tr key={r.id}>
                <td>{r.name}</td>
                <td><Badge status={r.posted ? "Posted" : "Draft"} /></td>
                <td>
                  <input type="datetime-local" aria-label={`Deadline for ${r.name}`} value={r.deadline}
                    onChange={(e) => editRequirement(r.id, e.target.value)} />
                </td>
                <td>{submissions[r.id] ? `Submitted ${submissions[r.id]}` : r.posted ? "Waiting" : "—"}{files[r.id] && <FileLinks id={r.id} name={files[r.id]} />}</td>
                <td>
                  <button className="lnk" onClick={() => post([r.id], r.posted ? "Deadline updated" : `${r.name} posted`)}>
                    {r.posted ? "Update" : "Post"}
                  </button>
                </td>
              </tr>
            ))}
          </tbody>
        </table>
        {err && <p className="err">{err}</p>}
        <div className="actions">
          <button className="btn" disabled={drafts.length === 0} onClick={() => post(drafts, "Requirements posted")}>Post requirements</button>
          <button className="btn secondary" onClick={() => say("Draft saved")}>Save draft</button>
        </div>
      </Card>
    </>
  );
}

export function Schedule() {
  const { defenseApproved, defenseDate, defenseTime, venue, panel, decide, say } = useStore();
  const [time, setTime] = useState(defenseTime);
  const [room, setRoom] = useState(venue);
  return (
    <>
      <Intro eyebrow="COORDINATOR" title="Defense schedule" sub="Set the time and venue after the Chairperson schedules the date and assigns the panel." />
      <Card title="Group 01 oral defense" pad>
        {!defenseApproved && <p className="note">Waiting for the Chairperson to approve the defense.</p>}
        <Row tall title="Date" sub={fmtDay(defenseDate)} chev={false} />
        <Row tall title="Panel" sub={panel.join(", ") || "Not assigned"} chev={false} />
        <label className="field">Time<input type="time" value={time} disabled={!defenseApproved} onChange={(e) => setTime(e.target.value)} /></label>
        <label className="field">Venue<input type="text" value={room} disabled={!defenseApproved} placeholder="IT Laboratory" onChange={(e) => setRoom(e.target.value)} /></label>
        <div className="actions">
          <button className="btn" disabled={!defenseApproved || !time || !room.trim()}
            onClick={() => { decide({ defenseTime: time, venue: room.trim() }, "Defense schedule set", fmtSchedule(defenseDate, time, room.trim()), "/documents"); say("Schedule saved"); }}>
            Save schedule
          </button>
        </div>
      </Card>
    </>
  );
}

export function Home() {
  const { role } = useStore();
  if (role === "Adviser") return <AdviserHome />;
  if (role === "Panelist") return <PanelistHome />;
  if (role === "Chairperson") return <ChairHome />;
  return role === "Coordinator" ? <Requirements /> : <Dashboard />;
}

export function Roles() {
  const { signIn, signOut } = useStore();
  const nav = useNavigate();
  return (
    <>
      <Intro eyebrow="PROTOTYPE" title="Switch role" sub="Open a sample workspace for each role." />
      <Card pad>
        {["Student", "Adviser", "Panelist", "Coordinator", "Chairperson"].map((r, i) => (
          <div key={r}>{i > 0 && <Hr />}
            <Row tall title={r} sub="Available" onClick={() => { signIn(r); nav("/"); }} />
          </div>
        ))}
      </Card>
      <div className="actions"><button className="btn secondary" onClick={() => { signOut(); nav("/login"); }}>Sign out</button></div>
    </>
  );
}

export { progress };
