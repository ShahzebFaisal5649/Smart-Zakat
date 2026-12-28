import { Link } from 'react-router-dom';
import { useState } from 'react';
import { useLoad } from '../../lib/hooks';
import { pkr, day } from '../../lib/format';
import { Empty, Failed, Loading, Reveal } from '../../components/ui';

export function Organisations() {
  const { data, error, reload } = useLoad('/organisations');
  const [term, setTerm] = useState('');
  const shown = data?.organisations.filter((o) => `${o.name} ${o.focusArea} ${o.address}`.toLowerCase().includes(term.toLowerCase()));
  return (
    <div className="container section">
      <header className="page-head"><div><h1>Organisations</h1><p>Each has sent its registration details and been approved by a reviewer. Check the registration yourself before giving large sums.</p></div>
        <div className="page-actions"><Link to="/app/organisation" className="btn">List your organisation</Link></div></header>
      {error && <Failed error={error} retry={reload} />}
      {!data && !error && <Loading />}
      {data && data.organisations.length === 0 && <Empty title="No organisations listed yet">Charities can register an account and send their details for review.</Empty>}
      {data?.organisations.length > 0 && (
        <>
          <input type="search" className="search" aria-label="Search organisations" placeholder="Search by name, focus or place" value={term} onChange={(e) => setTerm(e.target.value)} />
          {shown.length === 0 && <p className="muted">No organisation matches “{term}”.</p>}
          <ul className="cards">
            {shown.map((o) => (
              <li key={o.id} className="card">
                <span className="muted">{o.focusArea}</span>
                <h3>{o.name}</h3>
                <p>{o.description}</p>
                <small className="muted">Registration {o.registrationNumber}<br />{o.address}<br /><a href={`mailto:${o.email}`}>{o.email}</a></small>
                <p><strong>{pkr(o.pledged)}</strong> pledged{o.requiredAmount ? ` of ${pkr(o.requiredAmount)} sought` : ''}</p>
                <Link className="btn" to={`/give?organisation=${o.id}`}>Pledge to them</Link>
              </li>
            ))}
          </ul>
        </>
      )}
    </div>
  );
}

export function Updates() {
  const { data, error, reload } = useLoad('/updates');
  return (
    <div className="container section">
      <header className="page-head"><div><h1>Updates</h1><p>News from the administrator about what has been done.</p></div></header>
      {error && <Failed error={error} retry={reload} />}
      {!data && !error && <Loading />}
      {data?.updates.length === 0 && <Empty title="No updates yet">Reports on distributions will be posted here.</Empty>}
      <ul className="cards">
        {data?.updates.map((u, i) => (
          <Reveal as="li" key={u.id} className="card" delay={i * 60}>
            {u.image && <img src={`/api/updates/${u.id}/image`} alt="" loading="lazy" />}
            <span className="muted">{day(u.createdAt)}{u.district ? `, ${u.district}` : ''}</span>
            <h3>{u.title}</h3>
            <p className="pre">{u.body}</p>
          </Reveal>
        ))}
      </ul>
    </div>
  );
}

export function Stories() {
  const { data, error, reload } = useLoad('/stories');
  return (
    <div className="container section">
      <header className="page-head"><div><h1>Feedback</h1><p>Written by account holders and shown after a reviewer approves it.</p></div>
        <div className="page-actions"><Link to="/app/feedback" className="btn primary">Write feedback</Link></div></header>
      {error && <Failed error={error} retry={reload} />}
      {!data && !error && <Loading />}
      {data?.stories.length === 0 && <Empty title="No feedback published yet" />}
      <div className="quotes">
        {data?.stories.map((s) => <figure key={s.id}><blockquote>{s.message}</blockquote><figcaption>{s.name}, rated {s.rating} out of 5, {day(s.createdAt)}</figcaption></figure>)}
      </div>
    </div>
  );
}
