import { useState } from 'react';
import { Link, useNavigate, useOutletContext } from 'react-router-dom';
import { Star, Trash2, Bell, FileText, HandCoins, LifeBuoy } from 'lucide-react';
import { Columns } from '../../three/lazy';
import { api } from '../../lib/api';
import { useLoad, useAction } from '../../lib/hooks';
import { useSession } from '../../lib/session';
import { pkr, day, when, initials } from '../../lib/format';
import { FOCUS_AREAS, ROLES, isStaff } from '../../../../shared/rules';
import { Confirm, Empty, Failed, Field, Loading, PageHead, Status } from '../../components/ui';

export function Calculations() {
  const { data, error, reload } = useLoad('/calculations');
  const action = useAction();
  return (
    <>
      <PageHead title="Saved calculations" actions={<Link className="btn primary" to="/calculator">New calculation</Link>}>Compare what was due from one year to the next.</PageHead>
      {error && <Failed error={error} retry={reload} />}
      {!data && !error && <Loading />}
      {data?.calculations.length === 0 && <Empty title="Nothing saved yet">Use “Save to my account” on the calculator.</Empty>}
      {data?.calculations.length > 0 && (
        <section className="panel">
          <h2>Zakat due, oldest to newest</h2>
          <Columns label="Zakat due in each saved calculation, as stacks of coins" groups={data.calculations.slice(0, 6).reverse().map((c) => ({ label: c.label, values: [c.zakat] }))} names={['Zakat due']} />
        </section>
      )}
      <ul className="list rows">
        {data?.calculations.map((c) => (
          <li key={c.id}><div>
            <span><strong>{pkr(c.zakat)}</strong><small>{c.label}</small></span>
            <span className="meta"><small>Net wealth {pkr(c.netWealth)}</small><small>Nisab {pkr(c.nisab)} ({c.standard})</small></span>
            <button type="button" className="icon-btn" aria-label={`Delete ${c.label}`} onClick={async () => { await action.run(() => api(`/calculations/${c.id}`, { method: 'DELETE' }), 'Deleted'); reload(); }}><Trash2 size={16} /></button>
          </div></li>
        ))}
      </ul>
    </>
  );
}

export function Notifications() {
  const { data, error, reload } = useLoad('/notifications');
  const { reloadNotes } = useOutletContext();
  const navigate = useNavigate();
  const read = async (id) => { await api('/notifications/read', { method: 'POST', body: { id } }).catch(() => {}); reload(); reloadNotes(); };
  return (
    <>
      <PageHead title="Notifications" actions={<button type="button" className="btn" disabled={!data?.unread} onClick={() => read()}>Mark all as read</button>}>Changes to your pledges, requests and tickets appear here. No email is sent.</PageHead>
      {error && <Failed error={error} retry={reload} />}
      {!data && !error && <Loading />}
      {data?.notifications.length === 0 && <Empty title="You are up to date" />}
      <ul className="list rows">
        {data?.notifications.map((n) => (
          <li key={n.id} className={n.read ? '' : 'unread'}>
            <button type="button" onClick={async () => { await read(n.id); if (n.link) navigate(n.link); }}>
              <span className="avatar" aria-hidden="true">{n.link?.includes('pledges') ? <HandCoins size={17} /> : n.link?.includes('requests') ? <FileText size={17} /> : n.link?.includes('support') ? <LifeBuoy size={17} /> : <Bell size={17} />}</span>
              <span><strong>{n.title}</strong><small>{n.body}</small></span><span className="meta"><small>{when(n.at)}</small></span>
            </button>
          </li>
        ))}
      </ul>
    </>
  );
}

export function Settings() {
  const { user, setUser, signOut } = useSession();
  const [profile, setProfile] = useState({ name: user.name, phone: user.phone, city: user.city });
  const [pw, setPw] = useState({ current: '', next: '' });
  const bind = (state, set, k) => ({ value: state[k], onChange: (e) => set({ ...state, [k]: e.target.value }) });
  const a = useAction();
  const b = useAction();
  return (
    <>
      <PageHead title="Settings">{user.email}, {ROLES[user.role]}, joined {day(user.createdAt)}</PageHead>
      <div className="grid-2">
        <form className="panel" onSubmit={async (e) => { e.preventDefault(); const out = await a.run(() => api('/profile', { method: 'PATCH', body: profile }), 'Profile saved'); if (out) setUser(out.user); }}>
          <h2>Profile</h2>
          <Field label="Name">{(id) => <input id={id} required minLength="2" maxLength="80" {...bind(profile, setProfile, 'name')} />}</Field>
          <Field label="Phone">{(id) => <input id={id} maxLength="30" {...bind(profile, setProfile, 'phone')} />}</Field>
          <Field label="City">{(id) => <input id={id} maxLength="60" {...bind(profile, setProfile, 'city')} />}</Field>
          <button className="btn primary" disabled={a.busy}>Save profile</button>
        </form>
        <div>
          <form className="panel" onSubmit={async (e) => { e.preventDefault(); if (await b.run(() => api('/password', { method: 'POST', body: pw }), 'Password changed. Other devices were signed out.')) setPw({ current: '', next: '' }); }}>
            <h2>Password</h2>
            <Field label="Current password">{(id) => <input id={id} type="password" required autoComplete="current-password" {...bind(pw, setPw, 'current')} />}</Field>
            <Field label="New password" hint="At least 8 characters.">{(id) => <input id={id} type="password" required minLength="8" autoComplete="new-password" {...bind(pw, setPw, 'next')} />}</Field>
            {b.error && <p className="note error" role="alert">{b.error}</p>}
            <button className="btn primary" disabled={b.busy}>Change password</button>
          </form>
          <button type="button" className="btn" onClick={signOut}>Sign out of this device</button>
        </div>
      </div>
    </>
  );
}

export function MyOrganisation() {
  const { data, error, reload } = useLoad('/organisation');
  if (error) return <><PageHead title="My organisation" /><Failed error={error} retry={reload} /></>;
  if (!data) return <Loading rows={6} />;
  return <OrganisationForm key={data.organisation?.status || 'new'} current={data.organisation} reload={reload} />;
}

function OrganisationForm({ current, reload }) {
  const [form, setForm] = useState(current || { name: '', registrationNumber: '', email: '', phone: '', address: '', focusArea: FOCUS_AREAS[0], description: '', requiredAmount: '' });
  const bind = (k) => ({ value: form[k], onChange: (e) => setForm((f) => ({ ...f, [k]: e.target.value })) });
  const action = useAction();
  return (
    <>
      <PageHead title="My organisation">Send your registration details. After a reviewer approves them you appear in the public directory.</PageHead>
      {current && <div className="row"><Status value={current.status} />{current.comment && <p className="comment">{current.comment}</p>}</div>}
      <div className="split-form">
      <form className="panel" onSubmit={async (e) => { e.preventDefault(); if (await action.run(() => api('/organisation', { method: 'PUT', body: form }), 'Sent for review')) reload(); }}>
        <div className="two">
          <Field label="Organisation name">{(id) => <input id={id} required minLength="3" maxLength="120" {...bind('name')} />}</Field>
          <Field label="Registration number">{(id) => <input id={id} required minLength="3" maxLength="40" {...bind('registrationNumber')} />}</Field>
          <Field label="Public email">{(id) => <input id={id} type="email" required {...bind('email')} />}</Field>
          <Field label="Phone" hint="Seen by reviewers only.">{(id) => <input id={id} required minLength="7" maxLength="30" {...bind('phone')} />}</Field>
          <Field label="Address">{(id) => <input id={id} required minLength="5" maxLength="200" {...bind('address')} />}</Field>
          <Field label="Focus area">{(id) => <select id={id} {...bind('focusArea')}>{FOCUS_AREAS.map((a) => <option key={a}>{a}</option>)}</select>}</Field>
          <Field label="Amount sought (PKR, optional)">{(id) => <input id={id} type="number" min="0" {...bind('requiredAmount')} />}</Field>
        </div>
        <Field label="About your work" hint="At least 30 characters.">{(id) => <textarea id={id} rows="5" required minLength="30" maxLength="1500" {...bind('description')} />}</Field>
        {action.error && <p className="note error" role="alert">{action.error}</p>}
        <button className="btn primary" disabled={action.busy}>{current ? 'Save and send for review again' : 'Send for review'}</button>
        {current?.status === 'approved' && <p className="muted small-text">Saving changes takes the listing down until it is approved again.</p>}
      </form>
      <aside className="side">
        <h2>How listing works</h2>
        <ol className="steps-list">
          <li><strong>You send your details.</strong> A reviewer checks the registration number and records how before approving.</li>
          <li><strong>A reviewer decides.</strong> You are told in your notifications, with a reason if it is declined.</li>
          <li><strong>You are listed.</strong> Members can then pledge to your organisation.</li>
        </ol>
        {current?.status === 'approved' && <p><Link to="/organisations">See the public directory</Link></p>}
      </aside>
      </div>
    </>
  );
}

export function Feedback() {
  const { user } = useSession();
  const staff = isStaff(user.role);
  const { data, error, reload } = useLoad(`/stories/review${staff ? '?scope=all' : ''}`);
  const [message, setMessage] = useState('');
  const [rating, setRating] = useState(5);
  const action = useAction();
  const run = async (fn, done) => { const ok = await action.run(fn, done); reload(); return ok; };
  return (
    <>
      <PageHead title="Feedback">{staff ? 'Approve what may be shown publicly.' : 'Tell others how it went. It is published with your name once approved.'}</PageHead>
      {!staff && (
        <form className="panel form-wide" onSubmit={async (e) => { e.preventDefault(); if (await run(() => api('/stories', { method: 'POST', body: { message, rating } }), 'Sent for approval')) setMessage(''); }}>
          <div className="stars" role="radiogroup" aria-label="Rating">
            {[1, 2, 3, 4, 5].map((n) => <button key={n} type="button" role="radio" aria-checked={rating === n} aria-label={`${n} out of 5`} onClick={() => setRating(n)}><Star size={22} fill={n <= rating ? 'currentColor' : 'none'} /></button>)}
          </div>
          <Field label="Your feedback" hint={`${message.length}/600`}>{(id) => <textarea id={id} rows="4" required minLength="10" maxLength="600" value={message} onChange={(e) => setMessage(e.target.value)} />}</Field>
          <button className="btn primary" disabled={action.busy}>Send</button>
        </form>
      )}
      {error && <Failed error={error} retry={reload} />}
      {!data && !error && <Loading />}
      {data?.stories.length === 0 && <Empty title="No feedback yet" />}
      <ul className="list rows">
        {data?.stories.map((s) => (
          <li key={s.id}><div>
            <span className="avatar" aria-hidden="true">{initials(s.name)}</span>
            <span><strong>{s.message}</strong><small>{s.name}, rated {s.rating} out of 5, {day(s.createdAt)}</small></span>
            <Status value={s.approved ? 'approved' : 'pending'} label={s.approved ? 'Published' : 'Not published'} />
            <span className="row">
              {staff && <button type="button" className="btn small" onClick={() => run(() => api(`/stories/${s.id}`, { method: 'PATCH', body: { approved: !s.approved } }), s.approved ? 'Hidden' : 'Published')}>{s.approved ? 'Hide' : 'Publish'}</button>}
              <Confirm label="Delete" question="Delete?" className="btn small" onYes={() => run(() => api(`/stories/${s.id}`, { method: 'DELETE' }), 'Deleted')} />
            </span>
          </div></li>
        ))}
      </ul>
    </>
  );
}
