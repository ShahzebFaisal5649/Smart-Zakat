import { Link } from 'react-router-dom';
import { useState } from 'react';
import { useLoad } from '../../lib/hooks';
import { pkr, day, initials } from '../../lib/format';
import { tilt } from '../../lib/tilt';
import { Star, ShieldCheck } from 'lucide-react';
import { Empty, Failed, Loading, Reveal, Masthead, Stats } from '../../components/ui';

export function Organisations() {
  const { data, error, reload } = useLoad('/organisations');
  const [term, setTerm] = useState('');
  const shown = data?.organisations.filter((o) => `${o.name} ${o.focusArea} ${o.address}`.toLowerCase().includes(term.toLowerCase()));
  return (
    <>
    <Masthead title="Organisations"
      actions={<Link to="/app/organisation" className="btn gold">List your organisation</Link>}
      aside={data?.organisations.length > 0 && <Stats items={[['Listed after review', data.organisations.length], ['Pledged to them here', pkr(data.organisations.reduce((t, o) => t + o.pledged, 0))]]} />}>
      Each has sent its registration details and been approved by a reviewer. Check the registration yourself before giving large sums.
    </Masthead>
    <div className="container section">
      {error && <Failed error={error} retry={reload} />}
      {!data && !error && <Loading />}
      {data && data.organisations.length === 0 && <Empty title="No organisations listed yet">Charities can register an account and send their details for review.</Empty>}
      {data?.organisations.length > 0 && (
        <>
          <input type="search" className="search" aria-label="Search organisations" placeholder="Search by name, focus or place" value={term} onChange={(e) => setTerm(e.target.value)} />
          {shown.length === 0 && <p className="muted">No organisation matches “{term}”.</p>}
          <ul className="cards">
            {shown.map((o) => (
              <li key={o.id} className="card certificate tilt3d" {...tilt}>
                <div className="certificate-head"><span className="seal" aria-hidden="true">{initials(o.name)}</span><span className="muted">{o.focusArea}</span><ShieldCheck size={20} aria-label="Reviewed" /></div>
                <h3>{o.name}</h3>
                <p>{o.description}</p>
                <small className="muted">Registration {o.registrationNumber}<br />{o.checkedAt && <>Number checked by a reviewer on {day(o.checkedAt)}<br /></>}{o.address}<br /><a href={`mailto:${o.email}`}>{o.email}</a></small>
                <p><strong>{pkr(o.pledged)}</strong> pledged{o.requiredAmount ? ` of ${pkr(o.requiredAmount)} sought` : ''}</p>
                <Link className="btn" to={`/give?organisation=${o.id}`}>Pledge to them</Link>
              </li>
            ))}
          </ul>
        </>
      )}
    </div>
    </>
  );
}

export function Updates() {
  const { data, error, reload } = useLoad('/updates');
  return (
    <>
    <Masthead title="Updates">News from the administrator about what has been done.</Masthead>
    <div className="container section">
      {error && <Failed error={error} retry={reload} />}
      {!data && !error && <Loading />}
      {data?.updates.length === 0 && <Empty title="No updates yet">Reports on distributions will be posted here.</Empty>}
      <ol className="news">
        {data?.updates.map((u, i) => (
          <Reveal as="li" key={u.id} className="card" delay={i * 60}>
            {u.image && <img src={`/api/updates/${u.id}/image`} alt="" loading="lazy" />}
            <div>
              <span className="muted">{day(u.createdAt)}{u.district ? `, ${u.district}` : ''}</span>
              <h3>{u.title}</h3>
              <p className="pre">{u.body}</p>
            </div>
          </Reveal>
        ))}
      </ol>
    </div>
    </>
  );
}

export function Stories() {
  const { data, error, reload } = useLoad('/stories');
  return (
    <>
    <Masthead title="Feedback"
      actions={<Link to="/app/feedback" className="btn gold">Write feedback</Link>}
      aside={data?.stories.length > 0 && <Stats items={[['Published', data.stories.length], ['Average rating', `${(data.stories.reduce((t, x) => t + x.rating, 0) / data.stories.length).toFixed(1)} of 5`]]} />}>
      Written by account holders and shown after a reviewer approves it.
    </Masthead>
    <div className="container section">
      {error && <Failed error={error} retry={reload} />}
      {!data && !error && <Loading />}
      {data?.stories.length === 0 && <Empty title="No feedback published yet" />}
      <div className="quotes">
        {data?.stories.map((s, i) => (
          <Reveal as="figure" key={s.id} delay={(i % 3) * 80}>
            <span className="rating" aria-hidden="true">{[1, 2, 3, 4, 5].map((n) => <Star key={n} size={16} fill={n <= s.rating ? 'currentColor' : 'none'} />)}</span>
            <blockquote>{s.message}</blockquote>
            <figcaption><span className="avatar">{initials(s.name)}</span>{s.name}, rated {s.rating} out of 5, {day(s.createdAt)}</figcaption>
          </Reveal>
        ))}
      </div>
    </div>
    </>
  );
}
