import { useState } from 'react';
import { Link, useLocation, useSearchParams } from 'react-router-dom';
import { Check, Copy } from 'lucide-react';
import { api } from '../../lib/api';
import { useSession, useToast } from '../../lib/session';
import { useLoad, useAction } from '../../lib/hooks';
import { pkr } from '../../lib/format';
import { CAUSES, LIMITS } from '../../../../shared/rules';
import { Field, Masthead } from '../../components/ui';
import { Jar } from '../../three/lazy';

const QUICK = [1000, 5000, 10000, 25000];

export default function Give() {
  const { user } = useSession();
  const toast = useToast();
  const { state } = useLocation();
  const [query] = useSearchParams();
  const appeals = useLoad('/appeals').data?.appeals || [];
  const organisations = useLoad('/organisations').data?.organisations || [];
  const cause = CAUSES.includes(query.get('cause')) ? query.get('cause') : CAUSES[0];
  const first = query.get('appeal') ? `appeal:${query.get('appeal')}` : query.get('organisation') ? `org:${query.get('organisation')}` : `cause:${cause}`;
  const [target, setTarget] = useState(first);
  const [form, setForm] = useState({ amount: state?.amount ? String(state.amount) : '', name: '', contact: '', note: '', anonymous: false });
  const [done, setDone] = useState(null);
  const action = useAction();
  const set = (k) => (e) => setForm((f) => ({ ...f, [k]: e.target.type === 'checkbox' ? e.target.checked : e.target.value }));

  const submit = async (e) => {
    e.preventDefault();
    const [kind, id] = [target.slice(0, target.indexOf(':')), target.slice(target.indexOf(':') + 1)];
    const out = await action.run(() => api('/pledges', {
      method: 'POST',
      body: {
        ...form, amount: Number(form.amount),
        cause: kind === 'cause' ? id : CAUSES[0],
        appealId: kind === 'appeal' ? Number(id) : undefined,
        organisationId: kind === 'org' ? Number(id) : undefined,
      },
    }));
    if (out) setDone(out);
  };

  if (done) {
    return (
      <div className="container narrow section">
        <div className="panel done-panel">
          <Jar amount={done.amount} />
          <span className="tick"><Check size={30} /></span>
          <h1>Your pledge is recorded</h1>
          <p>You pledged <strong>{pkr(done.amount)}</strong>. No money has been taken. Arrange payment with the administrator and quote this reference; the pledge moves to “Received” only after they confirm it.</p>
          <button type="button" className="reference" onClick={() => navigator.clipboard?.writeText(done.reference).then(() => toast('Reference copied'))}>{done.reference} <Copy size={16} /></button>
          {!user && <p className="muted">Keep this reference. It is the only way to check this pledge without an account.</p>}
          <div className="row center">
            <Link className="btn primary" to={user ? `/app/pledges/${done.id}` : `/pledge/${done.reference}`}>Follow this pledge</Link>
            <button type="button" className="btn" onClick={() => { setDone(null); setForm((f) => ({ ...f, amount: '', note: '' })); }}>Make another</button>
          </div>
        </div>
      </div>
    );
  }

  return (
    <>
    <Masthead title="Pledge your Zakat">A pledge records what you intend to give. Online payment is not enabled, so nothing is charged here.</Masthead>
    <div className="container section">
      <div className="split-form">
        <form className="panel" onSubmit={submit}>
          <Field label="Give to">{(id) => (
            <select id={id} value={target} onChange={(e) => setTarget(e.target.value)}>
              <optgroup label="Causes">{CAUSES.map((c) => <option key={c} value={`cause:${c}`}>{c}</option>)}</optgroup>
              {appeals.length > 0 && <optgroup label="Approved requests">{appeals.map((a) => <option key={a.id} value={`appeal:${a.id}`}>{a.scheme}, {a.district} ({pkr(a.amount)} sought)</option>)}</optgroup>}
              {organisations.length > 0 && <optgroup label="Organisations">{organisations.map((o) => <option key={o.id} value={`org:${o.id}`}>{o.name}</option>)}</optgroup>}
            </select>
          )}</Field>
          <div className="chips">
            {QUICK.map((q) => <button key={q} type="button" aria-pressed={form.amount === String(q)} onClick={() => setForm((f) => ({ ...f, amount: String(q) }))}>{q.toLocaleString('en-US')}</button>)}
          </div>
          <Field label="Amount (PKR)" hint={`Smallest pledge: ${pkr(LIMITS.pledgeMin)}`}>{(id) => <input id={id} type="number" required min={LIMITS.pledgeMin} max={LIMITS.pledgeMax} value={form.amount} onChange={set('amount')} />}</Field>
          {!user && (
            <div className="two">
              <Field label="Your name (optional)">{(id) => <input id={id} maxLength="80" value={form.name} onChange={set('name')} />}</Field>
              {!form.anonymous && <Field label="Email or phone" hint="Seen only by the administrator, to arrange payment.">{(id) => <input id={id} required minLength="5" maxLength="120" value={form.contact} onChange={set('contact')} />}</Field>}
            </div>
          )}
          <Field label="Note (optional)">{(id) => <textarea id={id} rows="2" maxLength="300" value={form.note} onChange={set('note')} />}</Field>
          <label className="check"><input type="checkbox" checked={form.anonymous} onChange={set('anonymous')} /> Give anonymously: your name and contact are hidden, including from staff</label>
          {action.error && <p className="note error" role="alert">{action.error}</p>}
          <button className="btn primary block large" disabled={action.busy}>{action.busy ? 'Recording...' : 'Record my pledge'}</button>
        </form>
        <aside className="side">
          <div className="panel jar-panel"><Jar amount={form.amount} /></div>
          <h2>What happens next</h2>
          <ol className="steps-list">
            <li><strong>You get a reference.</strong> Quote it when you hand over or transfer the money.</li>
            <li><strong>An administrator confirms it.</strong> Only then does it read “Received”.</li>
            <li><strong>It is allocated, then distributed.</strong> Each step is dated on your pledge.</li>
          </ol>
          <p>Not sure of the amount? <Link to="/calculator">Use the calculator</Link>.</p>
          {!user && <p><Link to="/signin">Sign in</Link> to keep your pledges in one place.</p>}
        </aside>
      </div>
    </div>
    </>
  );
}
