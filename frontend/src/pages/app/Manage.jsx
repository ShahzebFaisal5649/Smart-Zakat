import { useState } from 'react';
import { api, prepareUpload } from '../../lib/api';
import { useLoad, useAction } from '../../lib/hooks';
import { useSession } from '../../lib/session';
import { pkr, day, monthName, initials } from '../../lib/format';
import { Columns, NisabBars } from '../../three/lazy';
import { APPLICATION_STATUS, LIMITS, ROLES } from '../../../../shared/rules';
import { Bars, Confirm, Empty, Failed, Field, Loading, PageHead, Status } from '../../components/ui';

export function OrganisationReview() {
  const { data, error, reload } = useLoad('/organisations/review');
  const [comments, setComments] = useState({});
  const [checks, setChecks] = useState({});
  const action = useAction();
  const decide = async (id, status) => { await action.run(() => api(`/organisations/${id}/review`, { method: 'POST', body: { status, comment: comments[id] || '', check: checks[id] || '' } }), status === 'approved' ? 'Approved' : 'Not approved'); reload(); };
  return (
    <>
      <PageHead title="Organisations">Check the registration number with whoever issued it, then record how you checked. This site does not check it for you.</PageHead>
      {error && <Failed error={error} retry={reload} />}
      {!data && !error && <Loading />}
      {data?.organisations.length === 0 && <Empty title="No organisations have applied" />}
      {data?.organisations.map((o) => (
        <section key={o.id} className="panel">
          <div className="row between wrap"><h2 className="with-seal"><span className="seal" aria-hidden="true">{initials(o.name)}</span>{o.name}</h2><Status value={o.status} /></div>
          <p className="muted">{o.focusArea}. Registration {o.registrationNumber}. {o.address}. {o.email}, {o.phone}. Sought: {pkr(o.requiredAmount)}. Sent {day(o.createdAt)}.</p>
          <p className="pre">{o.description}</p>
          {o.checkNote && <p className="note">Registration checked {day(o.checkedAt)}: {o.checkNote}</p>}
          {o.status !== 'approved' && <Field label="How did you check the registration number?" hint="Needed to approve. Only the date is shown in public.">{(id) => <input id={id} maxLength="300" placeholder="For example: matched the certificate with the registrar's office" value={checks[o.id] || ''} onChange={(e) => setChecks({ ...checks, [o.id]: e.target.value })} />}</Field>}
          <div className="row wrap">
            <input aria-label={`Message to ${o.name}`} placeholder="Message (required to decline)" maxLength="1000" value={comments[o.id] ?? o.comment} onChange={(e) => setComments({ ...comments, [o.id]: e.target.value })} />
            {o.status !== 'approved' && <button type="button" className="btn primary" disabled={action.busy} onClick={() => decide(o.id, 'approved')}>Approve</button>}
            <button type="button" className="btn danger" disabled={action.busy} onClick={() => decide(o.id, 'rejected')}>{o.status === 'approved' ? 'Remove listing' : 'Do not approve'}</button>
          </div>
        </section>
      ))}
    </>
  );
}

export function UpdatesAdmin() {
  const { data, error, reload } = useLoad('/updates');
  const [form, setForm] = useState({ title: '', body: '', district: '' });
  const [file, setFile] = useState(null);
  const bind = (k) => ({ value: form[k], onChange: (e) => setForm((f) => ({ ...f, [k]: e.target.value })) });
  const action = useAction();
  const submit = async (e) => {
    e.preventDefault();
    const formEl = e.currentTarget;
    const ok = await action.run(async () => {
      const image = file ? (await prepareUpload(file, LIMITS.imageBytes)).data : undefined;
      await api('/updates', { method: 'POST', body: { ...form, image } });
    }, 'Published');
    if (ok) { setForm({ title: '', body: '', district: '' }); setFile(null); formEl.reset(); reload(); }
  };
  return (
    <>
      <PageHead title="Updates">Posts appear on the public Updates page. Get consent before showing anyone’s face.</PageHead>
      <form className="panel form-wide" onSubmit={submit}>
        <div className="two">
          <Field label="Title">{(id) => <input id={id} required minLength="3" maxLength="120" {...bind('title')} />}</Field>
          <Field label="District (optional)">{(id) => <input id={id} maxLength="60" {...bind('district')} />}</Field>
        </div>
        <Field label="Text">{(id) => <textarea id={id} rows="4" required minLength="10" maxLength="2000" {...bind('body')} />}</Field>
        <Field label="Photo (optional)">{(id) => <input id={id} type="file" accept="image/jpeg,image/png,image/webp" onChange={(e) => setFile(e.target.files[0] || null)} />}</Field>
        {action.error && <p className="note error" role="alert">{action.error}</p>}
        <button className="btn primary" disabled={action.busy}>Publish</button>
      </form>
      {error && <Failed error={error} retry={reload} />}
      <ul className="list rows">
        {data?.updates.map((u) => (
          <li key={u.id}><div>
            <span className="avatar" aria-hidden="true">{initials(u.title)}</span>
            <span><strong>{u.title}</strong><small>{day(u.createdAt)}{u.district ? `, ${u.district}` : ''}</small></span>
            <Confirm label="Delete" question="Delete?" className="btn small" onYes={async () => { await action.run(() => api(`/updates/${u.id}`, { method: 'DELETE' }), 'Deleted'); reload(); }} />
          </div></li>
        ))}
      </ul>
    </>
  );
}

export function People() {
  const { user } = useSession();
  const { data, error, reload } = useLoad('/people');
  const [term, setTerm] = useState('');
  const action = useAction();
  const [issued, setIssued] = useState(null);
  const giveCode = async (p) => { const out = await action.run(() => api(`/people/${p.id}/reset-code`, { method: 'POST' })); if (out) setIssued({ ...out, name: p.name, email: p.email }); };
  const change = async (id, body, done) => { await action.run(() => api(`/people/${id}`, { method: 'PATCH', body }), done); reload(); };
  const rows = data?.people.filter((p) => `${p.name} ${p.email} ${p.city}`.toLowerCase().includes(term.toLowerCase()));
  return (
    <>
      <PageHead title="People">Make someone a reviewer to share the work of reading requests.</PageHead>
      {error && <Failed error={error} retry={reload} />}
      {!data && !error && <Loading />}
      {data && (
        <>
          {issued && <div className="note warn" role="status"><span>One-time code for <strong>{issued.name}</strong> ({issued.email}): <code className="code">{issued.code}</code>. Valid for {issued.minutes} minutes and shown only now. They enter it at <strong>/reset</strong>.</span><button type="button" className="btn small" onClick={() => setIssued(null)}>Done</button></div>}
          <div className="toolbar"><input type="search" aria-label="Search people" placeholder="Search by name, email or city" value={term} onChange={(e) => setTerm(e.target.value)} /></div>
          <ul className="list rows">
            {rows.map((p) => (
              <li key={p.id}><div>
                <span className="avatar" aria-hidden="true">{initials(p.name)}</span>
                <span><strong>{p.name}{p.disabled ? ' (disabled)' : ''}</strong><small>{p.email}</small></span>
                <span className="meta"><small>{p.pledges} pledges, {p.applications} requests</small><small>Joined {day(p.createdAt || p.created_at)}</small></span>
                {p.id === user.id ? <span className="muted">You</span> : (
                  <span className="row">
                    <select aria-label={`Role of ${p.name}`} value={p.role} onChange={(e) => change(p.id, { role: e.target.value }, 'Role changed')}>{Object.entries(ROLES).map(([k, l]) => <option key={k} value={k}>{l}</option>)}</select>
                    {p.role !== 'admin' && !p.disabled && <button type="button" className="btn small" disabled={action.busy} onClick={() => giveCode(p)}>Reset code</button>}
                    <Confirm label={p.disabled ? 'Enable' : 'Disable'} question="Sure?" className="btn small" onYes={() => change(p.id, { disabled: !p.disabled }, 'Saved')} />
                  </span>
                )}
              </div></li>
            ))}
          </ul>
        </>
      )}
    </>
  );
}

const named = (list, labels) => list.map((i) => ({ name: labels?.[i.name] || i.name, value: Number(i.value) }));

export function Analytics() {
  const { data, error, reload } = useLoad('/analytics');
  if (error) return <><PageHead title="Analytics" /><Failed error={error} retry={reload} /></>;
  if (!data) return <Loading rows={6} />;
  return (
    <>
      <PageHead title="Analytics">Counted from the records in the database. Cancelled pledges are left out.</PageHead>
      <section className="panel">
        <h2>Pledged and received, last six months</h2>
        {data.monthly.every((m) => !m.pledged) ? <p className="muted">No pledges in this period.</p> : (
          <Columns label="Money pledged and received in each of the last six months, as stacks of coins" names={['Pledged', 'Received']}
            groups={data.monthly.map((m) => ({ label: monthName(m.month), values: [Number(m.pledged), Number(m.received)] }))} />
        )}
      </section>
      <div className="grid-2">
        <section className="panel"><h2>By cause</h2><Bars items={named(data.causes)} format={pkr} /></section>
        <section className="panel"><h2>Where pledges are</h2><Bars items={named(data.stages)} format={pkr} /></section>
        <section className="panel"><h2>Requests by status</h2><Bars items={named(data.requests, APPLICATION_STATUS)} /></section>
        <section className="panel"><h2>Requests by type</h2><Bars items={named(data.schemes)} /></section>
        <section className="panel"><h2>Accounts</h2><Bars items={named(data.members, ROLES)} /></section>
      </div>
    </>
  );
}

export function Prices() {
  const { data, error, reload } = useLoad('/nisab');
  const [form, setForm] = useState({ gold: '', silver: '' });
  const action = useAction();
  const save = async (body, done) => { if (await action.run(() => api('/prices', { method: 'PUT', body }), done)) { setForm({ gold: '', silver: '' }); reload(); } };
  return (
    <>
      <PageHead title="Metal prices">Nisab is calculated from these. Your prices override any other source until you remove them.</PageHead>
      {error && <Failed error={error} retry={reload} />}
      {!data && !error && <Loading />}
      {data && (
        <div className="grid-2">
          <section className="panel span-all">
            <h2>Nisab at these prices</h2>
            <NisabBars prices={data} />
          </section>
          <section className="panel">
            <h2>In use now</h2>
            <dl className="facts">
              <div><dt>Source</dt><dd>{{ admin: 'Set by you', live: 'Live price service', estimate: 'Built-in estimate' }[data.source]}</dd></div>
              <div><dt>Gold per gram</dt><dd>{pkr(data.goldPricePerGram)}</dd></div>
              <div><dt>Silver per gram</dt><dd>{pkr(data.silverPricePerGram)}</dd></div>
              <div><dt>Silver nisab</dt><dd>{pkr(data.silverNisabThreshold)}</dd></div>
              <div><dt>Gold nisab</dt><dd>{pkr(data.goldNisabThreshold)}</dd></div>
            </dl>
            {data.source === 'admin' && <button type="button" className="btn" onClick={() => save({ gold: null }, 'Your prices were removed')}>Remove my prices</button>}
          </section>
          <form className="panel" onSubmit={(e) => { e.preventDefault(); save(form, 'Prices updated'); }}>
            <h2>Set today’s prices</h2>
            <Field label="Gold, PKR per gram">{(id) => <input id={id} type="number" required min="100" step="any" value={form.gold} onChange={(e) => setForm({ ...form, gold: e.target.value })} />}</Field>
            <Field label="Silver, PKR per gram">{(id) => <input id={id} type="number" required min="1" step="any" value={form.silver} onChange={(e) => setForm({ ...form, silver: e.target.value })} />}</Field>
            <button className="btn primary" disabled={action.busy}>Save prices</button>
          </form>
        </div>
      )}
    </>
  );
}
