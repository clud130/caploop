import { useEffect, useRef } from 'react';
import { Link } from 'react-router-dom';

const TONES = {
  Approved: 'green', Verified: 'green', Signed: 'green', Active: 'green', Pass: 'green', Passed: 'green', Closed: 'green', Rated: 'green', Locked: 'green',
  'Pass with Minor Revision': 'amber', 'Pass with Major Revision': 'amber', Redefense: 'amber', 'For redefense': 'amber', Returned: 'amber', Pending: 'amber', Major: 'red', Fail: 'red', 'Ended (Fail)': 'red',
  Submitted: 'blue', Open: 'blue', Scheduled: 'blue', Ongoing: 'blue', Endorsed: 'blue', 'Revision cycle': 'blue', Addressed: 'purple',
};
export const Badge = ({ status, children }) => <span className={`badge badge-${TONES[status] || 'grey'}`}>{children || status}</span>;

export function PageHeader({ title, srs, children }) {
  return (
    <div className="page-head">
      <div>
        <h1>{title}</h1>
        {srs && (
          <Link className="srs-chip" to="/srs-map" title="See the SRS requirement behind this screen">
            SRS: {srs}
          </Link>
        )}
      </div>
      {children && <div className="page-actions">{children}</div>}
    </div>
  );
}

export const Card = ({ title, action, children, className = '' }) => (
  <section className={`card ${className}`}>
    {(title || action) && (
      <header className="card-head">
        {title && <h2>{title}</h2>}
        {action}
      </header>
    )}
    {children}
  </section>
);

export const Stat = ({ label, value, hint, tone = '' }) => (
  <div className={`stat ${tone}`}>
    <div className="stat-value">{value}</div>
    <div className="stat-label">{label}</div>
    {hint && <div className="stat-hint">{hint}</div>}
  </div>
);

export function EmptyState({ title, text, action }) {
  return (
    <div className="empty" role="status">
      <div className="empty-icon" aria-hidden="true">○</div>
      <strong>{title}</strong>
      {text && <p>{text}</p>}
      {action}
    </div>
  );
}

export function Table({ columns, rows, empty, rowKey = 'id' }) {
  if (!rows.length) return empty || <EmptyState title="Nothing to show yet" />;
  return (
    <div className="table-wrap">
      <table className="tbl">
        <thead>
          <tr>{columns.map((c) => <th key={c.label} scope="col">{c.label}</th>)}</tr>
        </thead>
        <tbody>
          {rows.map((r, i) => (
            <tr key={r[rowKey] ?? i}>
              {columns.map((c) => (
                <td key={c.label} data-label={c.label}>{c.render ? c.render(r) : r[c.key]}</td>
              ))}
            </tr>
          ))}
        </tbody>
      </table>
    </div>
  );
}

export function Modal({ title, onClose, children, footer }) {
  const box = useRef(null);
  useEffect(() => {
    const onKey = (e) => e.key === 'Escape' && onClose();
    window.addEventListener('keydown', onKey);
    box.current?.querySelector('input,select,textarea,button')?.focus();
    return () => window.removeEventListener('keydown', onKey);
  }, [onClose]);
  return (
    <div className="modal-backdrop" onMouseDown={(e) => e.target === e.currentTarget && onClose()}>
      <div className="modal" role="dialog" aria-modal="true" aria-label={title} ref={box}>
        <header>
          <h2>{title}</h2>
          <button type="button" className="icon-btn" aria-label="Close" onClick={onClose}>×</button>
        </header>
        <div className="modal-body">{children}</div>
        {footer && <footer>{footer}</footer>}
      </div>
    </div>
  );
}

export function Field({ label, error, hint, children, htmlFor }) {
  return (
    <div className={`field ${error ? 'has-error' : ''}`}>
      <label htmlFor={htmlFor}>{label}</label>
      {children}
      {hint && !error && <small className="hint">{hint}</small>}
      {error && <small className="error" role="alert">{error}</small>}
    </div>
  );
}

export function FilePicker({ id, file, onChange, error }) {
  return (
    <Field label="Attach a file" htmlFor={id} error={error} hint="PDF, DOCX, PPTX, XLSX, PNG, or JPG, up to 10 MB.">
      <input id={id} type="file" accept=".pdf,.docx,.pptx,.xlsx,.png,.jpg,.jpeg" onChange={(e) => {
        const f = e.target.files?.[0];
        onChange(f ? { name: f.name, size: f.size } : null);
      }} />
      {file && <small className="hint">Selected: {file.name}</small>}
    </Field>
  );
}

export function Stepper({ steps, current }) {
  return (
    <ol className="stepper" aria-label="Lifecycle progress">
      {steps.map((label, i) => (
        <li key={label} className={i < current ? 'done' : i === current ? 'now' : ''} aria-current={i === current ? 'step' : undefined}>
          <span className="dot">{i < current ? '✓' : i + 1}</span>
          <span className="step-label">{label}</span>
        </li>
      ))}
    </ol>
  );
}

export const Skeleton = () => (
  <div className="skeleton" aria-busy="true" aria-label="Loading">
    <div className="sk sk-title" />
    <div className="sk-row"><div className="sk sk-card" /><div className="sk sk-card" /><div className="sk sk-card" /></div>
    <div className="sk sk-block" />
  </div>
);

export const Banner = ({ tone = 'info', title, children }) => (
  <div className={`banner banner-${tone}`} role={tone === 'error' ? 'alert' : 'status'}>
    {title && <strong>{title}</strong>}
    <div>{children}</div>
  </div>
);
