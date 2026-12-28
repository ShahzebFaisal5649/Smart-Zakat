import { Link } from 'react-router-dom';
import { useLoad } from '../../lib/hooks';
import { useSession } from '../../lib/session';
import { pkr, day } from '../../lib/format';
import { Stacks } from '../../three/lazy';
import { CountUp, Empty, Failed, Loading, PageHead, Status } from '../../components/ui';

const QUEUE = [['requests', 'Requests to review', '/app/requests'], ['pledges', 'Pledges not yet received', '/app/pledges'], ['organisations', 'Organisations waiting', '/app/organisations'], ['tickets', 'Open tickets', '/app/support'], ['feedback', 'Feedback to approve', '/app/feedback']];

export default function Overview() {
  const { user } = useSession();
  const { data, error, reload } = useLoad('/overview');
  const nisab = useLoad('/nisab').data;
  return (
    <>
      <PageHead title={`Assalam o alaikum, ${user.name.split(' ')[0]}`}
        actions={<><Link className="btn" to="/calculator">Calculate Zakat</Link><Link className="btn" to="/app/requests/new">Ask for help</Link></>} />
      {error && <Failed error={error} retry={reload} />}
      {!data && !error && <Loading rows={5} />}
      {data && (
        <>
          {data.queue && (
            <ul className="tiles">
              {QUEUE.map(([key, label, to]) => (
                <li key={key}><Link to={to} className={data.queue[key] ? 'hot' : ''}><strong><CountUp value={data.queue[key]} /></strong><span>{label}</span></Link></li>
              ))}
            </ul>
          )}
          <ul className="tiles">
            <li><div><strong><CountUp value={data.pledged} format={pkr} /></strong><span>You have pledged</span></div></li>
            <li><div><strong><CountUp value={data.received} format={pkr} /></strong><span>Confirmed as received</span></div></li>
            <li><div><strong><CountUp value={data.pledgeCount} /></strong><span>{data.pledgeCount === 1 ? 'Pledge' : 'Pledges'}</span></div></li>
          </ul>
          <div className="grid-2">
            <section className="panel">
              <h2>Recent pledges</h2>
              {data.recent.length === 0 ? <Empty title="No pledges yet" action={<Link className="btn primary" to="/give">Make a pledge</Link>}>Your pledges and their progress appear here.</Empty> : (
                <ul className="list">
                  {data.recent.map((p) => <li key={p.id}><Link to={`/app/pledges/${p.id}`}><span><strong>{pkr(p.amount)}</strong><small>{p.cause}, {day(p.createdAt)}</small></span><Status value={p.status} /></Link></li>)}
                </ul>
              )}
            </section>
            <section className="panel">
              <h2>Your requests for help</h2>
              {data.requests.length === 0 ? <Empty title="No requests" action={<Link className="btn" to="/app/requests/new">Apply for assistance</Link>}>If you need support, you can apply here.</Empty> : (
                <ul className="list">
                  {data.requests.map((r) => <li key={r.id}><Link to={`/app/requests/${r.id}`}><span><strong>{r.scheme}</strong><small>Updated {day(r.updatedAt)}</small></span><Status value={r.status} /></Link></li>)}
                </ul>
              )}
            </section>
          </div>
          <section className="panel">
            <h2>One part in forty</h2>
            <p className="muted">{data.pledged ? `Your pledges of ${pkr(data.pledged)} are the 2.5% share of ${pkr(data.pledged * 40)}.` : 'A picture of the Zakat share: 2.5% is one stack in forty.'}</p>
            <Stacks wealth={data.pledged ? data.pledged * 40 : (nisab?.silverNisabThreshold || 100000) * 2} nisab={nisab?.silverNisabThreshold || 100000} />
          </section>
        </>
      )}
    </>
  );
}
