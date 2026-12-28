import { useState } from 'react';
import { Link, useNavigate, useParams } from 'react-router-dom';
import { api } from '../../lib/api';
import { useLoad, useAction } from '../../lib/hooks';
import { useSession } from '../../lib/session';
import { day, when } from '../../lib/format';
import { TICKET_CATEGORIES, TICKET_PRIORITIES, TICKET_STATUS, isStaff } from '../../../../shared/rules';
import { Confirm, Empty, Failed, Field, Loading, PageHead, Status } from '../../components/ui';

const cap = (s) => s.charAt(0).toUpperCase() + s.slice(1);

export function Tickets() {
  const { user } = useSession();
  const staff = isStaff(user.role);
  const navigate = useNavigate();
  const { data, error, reload } = useLoad(`/tickets${staff ? '?scope=all' : ''}`);
  const [open, setOpen] = useState(false);
  const [form, setForm] = useState({ subject: '', category: 'general', priority: 'medium', description: '' });
  const bind = (k) => ({ value: form[k], onChange: (e) => setForm((f) => ({ ...f, [k]: e.target.value })) });
  const action = useAction();
  const submit = async (e) => {
    e.preventDefault();
    const out = await action.run(() => api('/tickets', { method: 'POST', body: form }), 'Ticket sent');
    if (out) navigate(`/app/support/${out.id}`);
  };
  return (
    <>
      <PageHead title={staff ? 'Support desk' : 'Support'} actions={<button type="button" className="btn primary" onClick={() => setOpen((o) => !o)}>{open ? 'Close form' : 'New ticket'}</button>} />
      {open && (
        <form className="panel form-wide" onSubmit={submit}>
          <Field label="Subject">{(id) => <input id={id} required minLength="3" maxLength="120" {...bind('subject')} />}</Field>
          <div className="two">
            <Field label="About">{(id) => <select id={id} {...bind('category')}>{TICKET_CATEGORIES.map((c) => <option key={c} value={c}>{cap(c)}</option>)}</select>}</Field>
            <Field label="Priority">{(id) => <select id={id} {...bind('priority')}>{TICKET_PRIORITIES.map((c) => <option key={c} value={c}>{cap(c)}</option>)}</select>}</Field>
          </div>
          <Field label="What happened?">{(id) => <textarea id={id} rows="4" required minLength="10" maxLength="2000" {...bind('description')} />}</Field>
          <button className="btn primary" disabled={action.busy}>Send ticket</button>
        </form>
      )}
      {error && <Failed error={error} retry={reload} />}
      {!data && !error && <Loading />}
      {data && data.tickets.length === 0 && <Empty title="No tickets">{staff ? 'Questions from members will appear here.' : 'If something is not working or you have a question, raise a ticket.'}</Empty>}
      <ul className="list rows">
        {data?.tickets.map((t) => (
          <li key={t.id}><Link to={`/app/support/${t.id}`}>
            <span><strong>{t.subject}</strong><small>{staff ? `${t.from}, ` : ''}{cap(t.category)}</small></span>
            <span className="meta"><small>{cap(t.priority)} priority</small><small>Updated {day(t.updatedAt)}</small></span>
            <Status value={t.status} />
          </Link></li>
        ))}
      </ul>
    </>
  );
}

export function TicketDetail() {
  const { id } = useParams();
  const { user } = useSession();
  const { data, error, reload } = useLoad(`/tickets/${id}`);
  const [message, setMessage] = useState('');
  const action = useAction();
  if (error) return <><PageHead title="Ticket" back={['/app/support', 'Support']} /><Failed error={error} retry={reload} /></>;
  if (!data) return <Loading rows={4} />;
  const { ticket: t, replies } = data;
  const staff = isStaff(user.role);
  const change = async (body, done) => { await action.run(() => api(`/tickets/${t.id}`, { method: 'PATCH', body }), done); reload(); };
  return (
    <>
      <PageHead title={t.subject} back={['/app/support', 'Support']}
        actions={!staff && t.status !== 'closed' && <Confirm label="Close ticket" question="Close it?" onYes={() => change({ status: 'closed' }, 'Ticket closed')} />}>
        {cap(t.category)}, {t.priority} priority, opened {day(t.createdAt)} by {t.from}
      </PageHead>
      <div className="row wrap">
        <Status value={t.status} />
        {staff && (
          <>
            <select aria-label="Status" value={t.status} onChange={(e) => change({ status: e.target.value }, 'Status updated')}>{Object.entries(TICKET_STATUS).map(([k, l]) => <option key={k} value={k}>{l}</option>)}</select>
            <select aria-label="Priority" value={t.priority} onChange={(e) => change({ priority: e.target.value }, 'Priority updated')}>{TICKET_PRIORITIES.map((p) => <option key={p} value={p}>{cap(p)}</option>)}</select>
          </>
        )}
      </div>
      <section className="panel thread">
        <article><small>{t.from}, {when(t.createdAt)}</small><p className="pre">{t.description}</p></article>
        {replies.map((r, i) => <article key={i} className={r.staff ? 'staff' : ''}><small>{r.staff ? `${r.name}, support` : r.name}, {when(r.at)}</small><p className="pre">{r.message}</p></article>)}
        {t.status !== 'closed' && (
          <form onSubmit={async (e) => { e.preventDefault(); if (await action.run(() => api(`/tickets/${t.id}/replies`, { method: 'POST', body: { message } }), 'Reply sent')) { setMessage(''); reload(); } }}>
            <label htmlFor="msg">Reply</label>
            <textarea id="msg" rows="3" required maxLength="2000" value={message} onChange={(e) => setMessage(e.target.value)} />
            <button className="btn primary" disabled={action.busy}>Send reply</button>
          </form>
        )}
      </section>
    </>
  );
}
