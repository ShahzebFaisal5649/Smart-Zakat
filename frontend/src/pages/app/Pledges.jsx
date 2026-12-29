import { useState } from 'react';
import { Link, useParams } from 'react-router-dom';
import { Download, Printer } from 'lucide-react';
import { api } from '../../lib/api';
import { useLoad, useAction } from '../../lib/hooks';
import { useSession } from '../../lib/session';
import { pkr, day, initials } from '../../lib/format';
import { Track } from '../../three/lazy';
import { downloadCsv } from '../../lib/csv';
import { PLEDGE_LABEL, PLEDGE_STAGES, isStaff, nextPledgeStage } from '../../../../shared/rules';
import { Beads, Confirm, Empty, Failed, Filters, Journey, Loading, PageHead, Status } from '../../components/ui';

const target = (p) => p.organisation?.name || (p.appeal ? `${p.appeal.scheme}, ${p.appeal.district}` : p.cause);

export function Pledges() {
  const { user } = useSession();
  const staff = isStaff(user.role);
  const { data, error, reload } = useLoad(`/pledges${staff ? '?scope=all' : ''}`);
  const [status, setStatus] = useState('');
  const [term, setTerm] = useState('');
  const rows = data?.pledges.filter((p) => (!status || p.status === status) && `${p.reference} ${target(p)} ${staff ? p.donor : ''}`.toLowerCase().includes(term.toLowerCase()));
  return (
    <>
      <PageHead title={staff ? 'All pledges' : 'My pledges'} actions={<>
        <button type="button" className="btn" disabled={!rows?.length} onClick={() => downloadCsv('pledges.csv', [['Reference', 'Date', 'For', 'Amount (PKR)', 'Status', ...(staff ? ['Donor', 'Contact'] : [])], ...rows.map((p) => [p.reference, day(p.createdAt), target(p), p.amount, PLEDGE_LABEL[p.status], ...(staff ? [p.donor, p.contact] : [])])])}><Download size={16} /> Export CSV</button>
        <Link to="/give" className="btn primary">New pledge</Link>
      </>} />
      {error && <Failed error={error} retry={reload} />}
      {!data && !error && <Loading />}
      {data && data.pledges.length === 0 && <Empty title="No pledges yet" action={<Link to="/give" className="btn primary">Make a pledge</Link>}>A pledge records what you intend to give.</Empty>}
      {data?.pledges.length > 0 && (
        <>
          <Filters label="Status" value={status} onChange={setStatus} options={Object.entries(PLEDGE_LABEL)} count={(k) => data.pledges.filter((p) => !k || p.status === k).length} />
          <div className="toolbar">
            <input type="search" aria-label="Search pledges" placeholder="Search by reference, purpose or donor" value={term} onChange={(e) => setTerm(e.target.value)} />
          </div>
          {rows.length === 0 ? <p className="muted">No pledge matches.</p> : (
            <ul className="list rows">
              {rows.map((p) => (
                <li key={p.id}><Link to={`/app/pledges/${p.id}`}>
                  <span className="avatar" aria-hidden="true">{initials(staff ? p.donor : target(p))}</span>
                  <span><strong>{pkr(p.amount)}</strong><small>{target(p)}</small></span>
                  <span className="meta"><small>{p.reference}</small><small>{staff ? `${p.donor}, ` : ''}{day(p.createdAt)}</small></span>
                  <Beads stages={PLEDGE_STAGES} status={p.status} />
                  <Status value={p.status} />
                </Link></li>
              ))}
            </ul>
          )}
        </>
      )}
    </>
  );
}

export function PledgeDetail() {
  const { id } = useParams();
  const { user } = useSession();
  const { data, error, reload } = useLoad(`/pledges/${id}`);
  const [note, setNote] = useState('');
  const action = useAction();
  if (error) return <><PageHead title="Pledge" back={['/app/pledges', 'Pledges']} /><Failed error={error} retry={reload} /></>;
  if (!data) return <Loading rows={5} />;
  const { pledge: p, events, mine } = data;
  const next = nextPledgeStage(p.status);
  const act = async (path, body, done) => { if (await action.run(() => api(path, { method: 'POST', body }), done)) { setNote(''); reload(); } };
  return (
    <>
      <PageHead title={pkr(p.amount)} back={['/app/pledges', 'Pledges']} actions={<button type="button" className="btn no-print" onClick={() => window.print()}><Printer size={16} /> Print record</button>}>
        For {target(p)}
      </PageHead>
      <section className="panel no-print"><Track status={p.status} /></section>
      <div className="grid-2">
        <section className="panel">
          <div className="row between"><h2>Progress</h2><Status value={p.status} /></div>
          <Journey stages={PLEDGE_STAGES} status={p.status} events={events} />
        </section>
        <div>
          <section className="panel">
            <h2>Pledge record</h2>
            <dl className="facts">
              <div><dt>Reference</dt><dd>{p.reference}</dd></div>
              <div><dt>Made on</dt><dd>{day(p.createdAt)}</dd></div>
              <div><dt>Donor</dt><dd>{p.donor}{p.anonymous && mine ? ' (shown to others as Anonymous)' : ''}</dd></div>
              {p.contact && <div><dt>Contact</dt><dd>{p.contact}</dd></div>}
              {p.note && <div><dt>Note</dt><dd>{p.note}</dd></div>}
            </dl>
            <p className="muted small-text">This records a pledge and the steps confirmed by the administrator. It is not a payment receipt or a tax certificate.</p>
            {mine && p.status === 'pledged' && <Confirm label="Cancel this pledge" question="Cancel it?" className="btn no-print" disabled={action.busy} onYes={() => act(`/pledges/${p.id}/cancel`, undefined, 'Pledge cancelled')} />}
          </section>
          {user.role === 'admin' && next && (
            <section className="panel no-print">
              <h2>Next step: {next.label}</h2>
              <p className="muted">{next.key === 'received' ? 'Only mark this once you have the money in hand or have seen it in the account.' : next.text}</p>
              <label htmlFor="stage-note">Note for the donor (optional)</label>
              <input id="stage-note" maxLength="300" value={note} onChange={(e) => setNote(e.target.value)} />
              <Confirm label={`Mark as ${next.label.toLowerCase()}`} question="Confirm?" className="btn primary" disabled={action.busy} onYes={() => act(`/pledges/${p.id}/stage`, { stage: next.key, note }, `Marked as ${next.label.toLowerCase()}`)} />
            </section>
          )}
        </div>
      </div>
    </>
  );
}
