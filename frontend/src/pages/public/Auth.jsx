import { useState } from 'react';
import { Link, Navigate, useLocation, useNavigate } from 'react-router-dom';
import { api } from '../../lib/api';
import { useSession } from '../../lib/session';
import { useLoad, useAction } from '../../lib/hooks';
import { Failed, Field, Loading } from '../../components/ui';
import { Table } from '../../three/lazy';

function useForm(initial) {
  const [form, setForm] = useState(initial);
  return [form, (k) => ({ value: form[k], onChange: (e) => setForm((f) => ({ ...f, [k]: e.target.value })) }), setForm];
}

function useSignInTo(path) {
  const { setUser } = useSession();
  const navigate = useNavigate();
  const action = useAction();
  const submit = (body) => async (e) => {
    e.preventDefault();
    const out = await action.run(() => api(path, { method: 'POST', body }));
    if (out) { setUser(out.user); navigate(history.state?.usr?.from || '/app', { replace: true }); }
  };
  return { ...action, submit };
}

const Frame = ({ title, text, children }) => (
  <div className="container auth">
    <div className="auth-side">
      <h1>{title}</h1>
      <p>{text}</p>
      <Table />
    </div>
    <div className="panel">{children}</div>
  </div>
);

export function SignIn() {
  const { user } = useSession();
  const [form, bind] = useForm({ email: '', password: '' });
  const { submit, busy, error } = useSignInTo('/signin');
  const from = useLocation().state?.from;
  if (user && !busy) return <Navigate to={from || '/app'} replace />;
  return (
    <Frame title="Welcome back" text="Sign in to see your pledges, requests and messages.">
      <form onSubmit={submit(form)}>
        <Field label="Email">{(id) => <input id={id} type="email" required autoComplete="email" {...bind('email')} />}</Field>
        <Field label="Password">{(id) => <input id={id} type="password" required autoComplete="current-password" {...bind('password')} />}</Field>
        {error && <p className="note error" role="alert">{error}</p>}
        <button className="btn primary block large" disabled={busy}>{busy ? 'Signing in...' : 'Sign in'}</button>
      </form>
      <p>New here? <Link to="/register" state={{ from }}>Create an account</Link></p>
      <p className="muted small-text">Forgotten password? Ask an administrator for a one-time code, then <Link to="/reset">set a new password</Link>. This site sends no email.</p>
    </Frame>
  );
}

export function Register() {
  const { user } = useSession();
  const [form, bind, setForm] = useForm({ name: '', email: '', password: '', phone: '', city: '', role: 'donor' });
  const { submit, busy, error } = useSignInTo('/register');
  if (user && !busy) return <Navigate to="/app" replace />;
  return (
    <Frame title="Create your account" text="One account to pledge, apply for help or list your organisation.">
      <form onSubmit={submit(form)}>
        <div className="segmented" role="group" aria-label="Account type">
          {[['donor', 'Personal', 'Give, or ask for help'], ['ngo', 'Organisation', 'List a charity']].map(([key, label, text]) => (
            <button key={key} type="button" aria-pressed={form.role === key} onClick={() => setForm((f) => ({ ...f, role: key }))}><strong>{label}</strong><span>{text}</span></button>
          ))}
        </div>
        <Field label="Your name">{(id) => <input id={id} required minLength="2" maxLength="80" autoComplete="name" {...bind('name')} />}</Field>
        <Field label="Email">{(id) => <input id={id} type="email" required autoComplete="email" {...bind('email')} />}</Field>
        <Field label="Password" hint="At least 8 characters.">{(id) => <input id={id} type="password" required minLength="8" autoComplete="new-password" {...bind('password')} />}</Field>
        <div className="two">
          <Field label="Phone (optional)">{(id) => <input id={id} maxLength="30" autoComplete="tel" {...bind('phone')} />}</Field>
          <Field label="City (optional)">{(id) => <input id={id} maxLength="60" {...bind('city')} />}</Field>
        </div>
        {error && <p className="note error" role="alert">{error}</p>}
        <button className="btn primary block large" disabled={busy}>{busy ? 'Creating...' : 'Create account'}</button>
      </form>
      <p>Already registered? <Link to="/signin">Sign in</Link></p>
    </Frame>
  );
}

export function Reset() {
  const [form, bind] = useForm({ email: '', code: '', password: '' });
  const { submit, busy, error } = useSignInTo('/reset');
  return (
    <Frame title="Set a new password" text="Use the one-time code an administrator gave you. It works once and expires after an hour.">
      <form onSubmit={submit(form)}>
        <Field label="Email">{(id) => <input id={id} type="email" required autoComplete="email" {...bind('email')} />}</Field>
        <Field label="One-time code">{(id) => <input id={id} required autoComplete="off" spellCheck="false" {...bind('code')} />}</Field>
        <Field label="New password" hint="At least 8 characters.">{(id) => <input id={id} type="password" required minLength="8" autoComplete="new-password" {...bind('password')} />}</Field>
        {error && <p className="note error" role="alert">{error}</p>}
        <button className="btn primary block large" disabled={busy}>Set password and sign in</button>
      </form>
      <p><Link to="/signin">Back to sign in</Link></p>
    </Frame>
  );
}

export function Setup() {
  const { data, error: loadError, reload } = useLoad('/setup');
  const [form, bind] = useForm({ secret: '', name: '', email: '', password: '' });
  const [recover, setRecover] = useState(false);
  const create = useSignInTo('/setup');
  const reset = useSignInTo('/setup/recover');
  if (loadError) return <div className="container narrow section"><Failed error={loadError} retry={reload} /></div>;
  if (!data) return <div className="container narrow section"><Loading /></div>;
  const recovering = !data.needed || recover;
  const act = recovering ? reset : create;
  return (
    <Frame title={data.needed ? 'Administrator setup' : 'Administrator recovery'} text="This needs the setup key held by whoever runs the server. Visitors cannot use it.">
      {!data.enabled ? (
        <p className="note warn">Setup is switched off. Add an ADMIN_SECRET of at least 16 characters to the server settings, redeploy, and reload this page.</p>
      ) : (
        <form onSubmit={act.submit(form)}>
          {!data.needed && <p className="note">An administrator already exists. With the setup key you can set a new password for that account.</p>}
          <Field label="Setup key">{(id) => <input id={id} type="password" required autoComplete="off" {...bind('secret')} />}</Field>
          {!recovering && <Field label="Your name">{(id) => <input id={id} required minLength="2" {...bind('name')} />}</Field>}
          <Field label="Administrator email">{(id) => <input id={id} type="email" required {...bind('email')} />}</Field>
          <Field label="New password" hint="At least 8 characters.">{(id) => <input id={id} type="password" required minLength="8" autoComplete="new-password" {...bind('password')} />}</Field>
          {act.error && <p className="note error" role="alert">{act.error}</p>}
          <button className="btn primary block large" disabled={act.busy}>{recovering ? 'Set new password' : 'Create administrator'}</button>
          {data.needed && <button type="button" className="btn quiet block" onClick={() => setRecover((r) => !r)}>{recover ? 'Create a new one' : 'Recover an account instead'}</button>}
        </form>
      )}
    </Frame>
  );
}
