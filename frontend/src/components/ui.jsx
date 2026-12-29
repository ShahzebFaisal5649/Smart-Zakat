import { useEffect, useId, useRef, useState } from 'react';
import { Link } from 'react-router-dom';
import { ArrowLeft, RotateCw } from 'lucide-react';
import { reducedMotion } from '../lib/hooks';
import { PLEDGE_LABEL, APPLICATION_STATUS, TICKET_STATUS } from '../../../shared/rules';

const LABELS = { ...PLEDGE_LABEL, ...APPLICATION_STATUS, ...TICKET_STATUS, pending: 'Waiting for review', approved: 'Approved', rejected: 'Not approved' };
export const Status = ({ value, label }) => <span className={`status s-${value}`}>{label || LABELS[value] || value}</span>;

export const Loading = ({ rows = 3 }) => (
  <div className="skeleton" aria-busy="true" aria-label="Loading">{Array.from({ length: rows }, (_, i) => <i key={i} />)}</div>
);

export const Failed = ({ error, retry }) => (
  <div className="note error" role="alert">
    <span>{error.message}</span>
    {retry && <button type="button" className="btn small" onClick={retry}><RotateCw size={14} /> Try again</button>}
  </div>
);

export const Empty = ({ title, children, action }) => (
  <div className="empty">
    <svg viewBox="0 0 64 40" width="64" height="40" aria-hidden="true">
      <g fill="none" stroke="currentColor" strokeWidth="1.5">
        {[30, 23, 16].map((y) => <ellipse key={y} cx="32" cy={y} rx="18" ry="6" />)}
      </g>
    </svg>
    <h3>{title}</h3>
    {children && <p>{children}</p>}
    {action}
  </div>
);

export const Field = ({ label, hint, children }) => {
  const id = useId();
  return (
    <div className="field">
      <label htmlFor={id}>{label}</label>
      {children(id)}
      {hint && <small>{hint}</small>}
    </div>
  );
};

// The dark band that opens every public page.
export const Masthead = ({ title, children, actions, aside, className = '' }) => (
  <header className={`masthead ${className}`}>
    <div className={`container masthead-in ${aside ? 'has-aside' : ''}`}>
      <div className="masthead-copy">
        <h1>{title}</h1>
        {children && <p>{children}</p>}
        {actions && <div className="page-actions">{actions}</div>}
      </div>
      {aside && <div className="masthead-aside">{aside}</div>}
    </div>
  </header>
);

export const Stats = ({ items }) => (
  <dl className="stats">{items.map(([label, value]) => <div key={label}><dt>{label}</dt><dd>{value}</dd></div>)}</dl>
);

// Four beads showing how far a pledge has travelled.
export const Beads = ({ stages, status }) => {
  const at = stages.findIndex((s) => s.key === status);
  return <span className="beads" aria-hidden="true">{stages.map((s, i) => <i key={s.key} className={i <= at ? 'on' : ''} />)}</span>;
};

// Filter buttons that also say how many there are of each.
export const Filters = ({ options, value, onChange, count, label }) => (
  <div className="filters" role="group" aria-label={label}>
    {[['', 'All'], ...options].map(([key, text]) => (
      <button key={key} type="button" aria-pressed={value === key} onClick={() => onChange(key)}>{text}<b>{count(key)}</b></button>
    ))}
  </div>
);

export const PageHead = ({ title, children, actions, back }) => (
  <header className="page-head">
    <div>
      {back && <Link to={back[0]} className="back"><ArrowLeft size={15} /> {back[1]}</Link>}
      <h1>{title}</h1>
      {children && <p>{children}</p>}
    </div>
    {actions && <div className="page-actions">{actions}</div>}
  </header>
);

export function Reveal({ children, as: Tag = 'div', delay = 0, className = '' }) {
  const ref = useRef(null);
  const [shown, setShown] = useState(false);
  useEffect(() => {
    const seen = new IntersectionObserver(([e]) => { if (e.isIntersecting) { setShown(true); seen.disconnect(); } }, { threshold: 0.12 });
    seen.observe(ref.current);
    return () => seen.disconnect();
  }, []);
  return <Tag ref={ref} className={`reveal ${shown ? 'in' : ''} ${className}`} style={{ transitionDelay: `${delay}ms` }}>{children}</Tag>;
}

export function CountUp({ value, format = (n) => Math.round(n).toLocaleString('en-US') }) {
  const [shown, setShown] = useState(0);
  const from = useRef(0);
  useEffect(() => {
    const start = performance.now();
    const origin = from.current;
    const length = reducedMotion() ? 0 : 700;
    let frame;
    const step = (now) => {
      // A frame can be stamped slightly before the start, so the time is held between 0 and 1.
      const t = length ? Math.max(0, Math.min(1, (now - start) / length)) : 1;
      from.current = origin + (value - origin) * (1 - (1 - t) ** 3);
      setShown(from.current);
      if (t < 1) frame = requestAnimationFrame(step);
    };
    frame = requestAnimationFrame(step);
    return () => cancelAnimationFrame(frame);
  }, [value]);
  return format(shown);
}

export const Bars = ({ items, format = (n) => n, empty = 'Nothing recorded yet.' }) => {
  const max = Math.max(1, ...items.map((i) => i.value));
  if (!items.some((i) => i.value)) return <p className="muted">{empty}</p>;
  return (
    <dl className="bars">
      {items.map((i, n) => (
        <div key={i.name}>
          <dt>{i.name}</dt>
          <dd><i style={{ width: `${(i.value / max) * 100}%`, minWidth: i.value ? 3 : 0, animationDelay: `${n * 60}ms` }} /><span>{format(i.value)}</span></dd>
        </div>
      ))}
    </dl>
  );
};

export function Confirm({ label, question, onYes, className = 'btn', disabled }) {
  const [asking, setAsking] = useState(false);
  if (!asking) return <button type="button" className={className} disabled={disabled} onClick={() => setAsking(true)}>{label}</button>;
  return (
    <span className="confirm">
      {question}
      <button type="button" className="btn small danger" onClick={() => { setAsking(false); onYes(); }}>Yes</button>
      <button type="button" className="btn small" onClick={() => setAsking(false)}>No</button>
    </span>
  );
}

export const Journey = ({ stages, status, events }) => {
  const reached = new Map(events.map((e) => [e.stage, e]));
  const cancelled = status === 'cancelled';
  return (
    <ol className="journey">
      {stages.map((s) => {
        const e = reached.get(s.key);
        return (
          <li key={s.key} className={e ? 'done' : ''}>
            <strong>{s.label}</strong>
            <span>{e ? new Date(e.at).toLocaleDateString('en-GB', { day: 'numeric', month: 'short', year: 'numeric' }) : cancelled ? 'Cancelled' : 'Waiting'}</span>
            <p>{e?.note || s.text}</p>
          </li>
        );
      })}
    </ol>
  );
};
