import { useState } from 'react';
import { Link, useNavigate, useParams } from 'react-router-dom';
import { Download, Search } from 'lucide-react';
import { useLoad } from '../../lib/hooks';
import { pkr, day } from '../../lib/format';
import { PLEDGE_STAGES } from '../../../../shared/rules';
import { Failed, Journey, Loading, Reveal, Status, Masthead } from '../../components/ui';
import { Track, NisabBars, Table } from '../../three/lazy';
import { tilt } from '../../lib/tilt';

export function PledgeLookup() {
  const { reference } = useParams();
  const navigate = useNavigate();
  const [value, setValue] = useState(reference || '');
  const { data, error } = useLoad(reference ? `/pledges/reference/${encodeURIComponent(reference)}` : null);
  return (
    <>
    <Masthead title="Check a pledge">Enter the reference you were given.</Masthead>
    <div className="container narrow section">
      <form className="lookup" onSubmit={(e) => { e.preventDefault(); if (value.trim()) navigate(`/pledge/${encodeURIComponent(value.trim().toUpperCase())}`); }}>
        <input aria-label="Pledge reference" placeholder="SZ-0123456789" value={value} onChange={(e) => setValue(e.target.value)} />
        <button className="btn primary"><Search size={16} /> Check</button>
      </form>
      {error && <Failed error={error} />}
      {reference && !data && !error && <Loading />}
      {!reference && <Table />}
      {data && (
        <div className="panel">
          <div className="row between"><h2>{pkr(data.pledge.amount)}</h2><Status value={data.pledge.status} /></div>
          <p className="muted">{data.pledge.reference}: {data.pledge.organisation?.name || (data.pledge.appeal ? `${data.pledge.appeal.scheme}, ${data.pledge.appeal.district}` : data.pledge.cause)}, pledged {day(data.pledge.createdAt)}</p>
          <Track status={data.pledge.status} />
          <Journey stages={PLEDGE_STAGES} status={data.pledge.status} events={data.events} />
        </div>
      )}
    </div>
    </>
  );
}

const photo = (id) => `https://images.unsplash.com/photo-${id}?w=700&q=75&fit=crop`;
const PROGRAMS = [
  ['Education', '1427504494785-3a9ca7044f45', 'School and university fees, uniforms, books and learning tools.'],
  ['Health', '1576091160399-112ba8d25d1d', 'Treatment, surgery and medicines for families who cannot afford them.'],
  ['Emergency relief', '1504307651254-35680f356dfd', 'Shelter and home repairs after floods, earthquakes and other disasters.'],
  ['Small business support', '1556742049-0cfed4f6a45d', 'Interest-free help to start or restart a small trade.'],
  ['Where it is needed most', '1469571486292-0ba58a3f068b', 'The administrator directs it to the most urgent approved need.'],
  ['Clean water', '1538300342682-cf57afb97285', 'Hand pumps, filtration and sanitation in underserved places.'],
  ['Food and household support', '1593113598332-cd288d649433', 'Monthly rations and Ramadan food packages.'],
  ['Orphan welfare', '1488521787991-ed7bbaae773c', 'School, food and clothing for children who have lost a parent.'],
];

export function Programs() {
  return (
    <>
    <Masthead title="Causes">Choose what your pledge is for. These are categories, not running programmes with their own staff.</Masthead>
    <div className="container section">
      <ul className="cards">
        {PROGRAMS.map(([title, img, text], i) => (
          <Reveal as="li" key={title} delay={(i % 4) * 70}>
            <article className="card photo-card tilt3d" {...tilt}>
              <div className="photo"><img src={photo(img)} alt="" loading="lazy" /></div>
              <h3>{title}</h3>
              <p>{text}</p>
              <Link to={`/give?cause=${encodeURIComponent(title)}`} className="btn">Pledge</Link>
            </article>
          </Reveal>
        ))}
      </ul>
    </div>
    </>
  );
}

const FAQS = [
  ['What is nisab?', 'The minimum net wealth before Zakat is due: 612.36 g of silver (52.5 tola) or 87.48 g of gold (7.5 tola). The calculator starts with silver, which is commonly used in Pakistan.'],
  ['How is Zakat worked out?', 'Add your zakatable wealth, subtract debts and bills due now, and if the result is at or above nisab after one lunar year, 2.5% is due.'],
  ['Who can receive Zakat?', 'The Quran (9:60) names eight groups, including the poor, the needy, people in debt and the stranded traveller. It is not given to your parents, children or spouse.'],
  ['Do you take payments?', 'No. A pledge records what you intend to give. An administrator marks it as received only after the money reaches them by another route.'],
  ['Who can see my documents?', 'You, and the reviewers and administrators of this site. They are never public. Passwords are stored as salted hashes.'],
  ['What documents do I need to apply?', 'A copy of your CNIC, and anything that supports the request such as a fee notice, medical papers or proof of income. PDF, JPG, PNG or WebP, up to 2 MB each. Large photos are resized before upload.'],
  ['How long does review take?', 'People review each request, so there is no fixed time. Your request page shows where it is, and you are notified in your account when it changes.'],
  ['How does an organisation get listed?', 'Create an organisation account, send your registration details and wait for a reviewer to approve them.'],
  ['Will I get emails?', 'No. This site sends no email. Changes appear in the notifications inside your account.'],
];

export function Learn() {
  const [term, setTerm] = useState('');
  const shown = FAQS.filter(([q, a]) => `${q} ${a}`.toLowerCase().includes(term.toLowerCase()));
  const prices = useLoad('/nisab').data;
  return (
    <>
    <Masthead title="Guides">Short answers about Zakat and about this site.</Masthead>
    <div className="container section">
      <div className="panel"><h2>The two nisab weights, side by side</h2><NisabBars prices={prices} /></div>
    </div>
    <div className="container narrow section tight">
      <div className="panel row between wrap">
        <div><h3>Zakat eligibility guide</h3><p className="muted">Nisab, zakatable assets, the method and who can receive. 2 pages, PDF.</p></div>
        <a className="btn" href="/documents/zakat-eligibility-guide.pdf" download><Download size={16} /> Download</a>
      </div>
      <input type="search" className="search" aria-label="Search the questions" placeholder="Search, for example: nisab" value={term} onChange={(e) => setTerm(e.target.value)} />
      {shown.length === 0 && <p className="muted">Nothing matches. <Link to="/assistant">Ask a question instead</Link>.</p>}
      <div className="faq">{shown.map(([q, a]) => <details key={q}><summary>{q}</summary><p>{a}</p></details>)}</div>
    </div>
    </>
  );
}

export function About() {
  return (
    <>
    <Masthead title="Zakat, worked out and followed through" aside={<Table />}>Smart Zakat brings the calculation, the pledge and the request for help into one place.</Masthead>
    <div className="container section">
      <div className="split">
        <img className="framed" loading="lazy" alt="Volunteers handing out boxes of supplies" src={photo('1593113598332-cd288d649433')} />
        <dl className="ruled">
          <div><dt>Mission</dt><dd>Make Zakat in Pakistan easier to work out, give and follow.</dd></div>
          <div><dt>Privacy</dt><dd>People asking for help are never named in public. Anonymous donors are hidden even from staff.</dd></div>
          <div><dt>Honesty</dt><dd>No payment is taken here and no email is sent. A pledge is “Received” only when a person has confirmed it.</dd></div>
          <div><dt>Scholarship</dt><dd>The site explains common rules. Please ask a qualified scholar about your own case.</dd></div>
          <div><dt>Status</dt><dd>Smart Zakat began as a final year university project. It is not a registered charity or a payment service.</dd></div>
        </dl>
      </div>
    </div>
    </>
  );
}

export const NotFound = () => (
  <>
    <Masthead title="Page not found" aside={<Table />} actions={<Link to="/" className="btn gold">Go to the home page</Link>}>The address may be mistyped, or the page has moved.</Masthead>
  </>
);
