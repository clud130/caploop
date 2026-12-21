import { useState } from 'react';
import { useNavigate } from 'react-router-dom';
import { useStore } from '../state/store.jsx';
import { DEMO_PASSWORD } from '../data/seed.js';
import { Banner, Field } from '../components/ui.jsx';
import { isEmail } from '../lib/rules.js';

const DEMO_IDS = [
  [1, 'Group in the revision cycle'], [4, 'Defense in 3 days, ratings open'], [20, 'No group yet (registration)'], [9, 'Project 2 group'],
  [11, 'Advisor'], [13, 'Panel member'], [15, 'Panel member, rating pending'], [17, 'Coordinator'], [18, 'Chairperson'], [19, 'Administrator'], [22, 'Inactive account (error case)'],
];

export default function Login() {
  const { state, login } = useStore();
  const navigate = useNavigate();
  const [email, setEmail] = useState('');
  const [password, setPassword] = useState('');
  const [errors, setErrors] = useState({});
  const [failure, setFailure] = useState('');
  const [busy, setBusy] = useState(false);

  const submit = (e) => {
    e.preventDefault();
    const next = {};
    if (!email.trim()) next.email = 'Enter your email address.';
    else if (!isEmail(email)) next.email = 'This is not a valid email address.';
    if (!password) next.password = 'Enter your password.';
    setErrors(next);
    setFailure('');
    if (Object.keys(next).length) return;
    setBusy(true);
    setTimeout(() => {
      const r = login(email, password);
      setBusy(false);
      if (r.error) setFailure(r.error);
      else navigate('/');
    }, 450);
  };

  return (
    <div className="login-wrap">
      <section className="login-side">
        <h1>CapLoop</h1>
        <p>A closed-loop capstone lifecycle system for the IT Department: every panel comment is answered, verified, and traceable before approval.</p>
        <ul>
          <li>Lifecycle from registration to approval for implementation</li>
          <li>Rubric-calibrated defense ratings (20, 50, 70, 90, 100)</li>
          <li>Revision items: Open, Addressed, Verified, or Returned</li>
        </ul>
        <small>Frontend demo with sample data. Nothing is sent to a server.</small>
      </section>
      <section className="login-form">
        <h2>Sign in</h2>
        <form onSubmit={submit} noValidate>
          {failure && <Banner tone="error" title="Could not sign in">{failure}</Banner>}
          <Field label="Email" htmlFor="email" error={errors.email}>
            <input id="email" type="email" autoComplete="username" value={email} onChange={(e) => setEmail(e.target.value)} />
          </Field>
          <Field label="Password" htmlFor="password" error={errors.password}>
            <input id="password" type="password" autoComplete="current-password" value={password} onChange={(e) => setPassword(e.target.value)} />
          </Field>
          <button className="btn" type="submit" disabled={busy}>{busy ? 'Signing in...' : 'Sign in'}</button>
        </form>
        <h3 style={{ marginTop: '1.6rem' }}>Demo accounts</h3>
        <p className="muted">All accounts use the password <code>{DEMO_PASSWORD}</code>. Tap one to fill the form.</p>
        <div className="demo-grid">
          {DEMO_IDS.map(([id, hint]) => {
            const u = state.users.find((x) => x.id === id);
            return (
              <button key={id} type="button" className="demo-btn" onClick={() => { setEmail(u.email); setPassword(DEMO_PASSWORD); setFailure(''); setErrors({}); }}>
                <strong>{u.fullName}</strong>
                <small>{u.roles[0]}: {hint}</small>
              </button>
            );
          })}
        </div>
      </section>
    </div>
  );
}
