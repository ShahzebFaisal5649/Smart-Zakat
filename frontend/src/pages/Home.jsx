import { useState, useEffect } from 'react';
import { Link } from 'react-router-dom';
import axios from 'axios';
import { formatPKR } from '../lib/api';
import { calculateZakat } from '../lib/zakat';
import LazyStacks from '../components/LazyStacks';

const API = import.meta.env.VITE_API_URL || '';

// A photograph beside each verse.
const SLIDES = [
  {
    url:     'https://images.unsplash.com/photo-1532629345422-7515f3d16bb6?w=1200&q=75&fit=crop',
    alt:     'Cupped hands holding coins and a note reading make a change',
    ayat:    '"And establish prayer and give Zakat, and whatever good you put forward for yourselves — you will find it with Allah."',
    source:  'Surah Al-Baqarah 2:110',
  },
  {
    url:     'https://images.unsplash.com/photo-1488521787991-ed7bbaae773c?w=1200&q=75&fit=crop',
    alt:     'Children smiling and waving',
    ayat:    '"The example of those who spend their wealth in the way of Allah is like a seed which grows seven spikes."',
    source:  'Surah Al-Baqarah 2:261',
  },
  {
    url:     'https://images.unsplash.com/photo-1559027615-cd4628902d4a?w=1200&q=75&fit=crop',
    alt:     'A volunteer at a community event',
    ayat:    '"Zakat expenditures are only for the poor and the needy… as an obligation imposed by Allah."',
    source:  'Surah At-Tawbah 9:60',
  },
  {
    url:     'https://images.unsplash.com/photo-1469571486292-0ba58a3f068b?w=1200&q=75&fit=crop',
    alt:     'Many hands held together',
    ayat:    '"Take from their wealth a charity by which you purify them and cause them increase."',
    source:  'Surah At-Tawbah 9:103',
  },
];

const Verses = () => {
  const [current, setCurrent] = useState(0);
  const [paused, setPaused] = useState(false);

  useEffect(() => {
    if (paused || window.matchMedia('(prefers-reduced-motion: reduce)').matches) return undefined;
    const timer = setInterval(() => setCurrent((c) => (c + 1) % SLIDES.length), 6000);
    return () => clearInterval(timer);
  }, [paused]);

  return (
    <section className="verse" aria-label="Verses on Zakat"
      onMouseEnter={() => setPaused(true)} onMouseLeave={() => setPaused(false)}
      onFocus={() => setPaused(true)} onBlur={() => setPaused(false)}>
      <div className="verse-photo">
        {SLIDES.map((s, i) => (
          <img key={s.url} src={s.url} loading="lazy" className={i === current ? 'on' : ''}
            alt={i === current ? s.alt : ''} />
        ))}
      </div>
      <div className="verse-text">
        <blockquote>
          <p>{SLIDES[current].ayat}</p>
          <cite>{SLIDES[current].source}</cite>
        </blockquote>
        <div className="verse-dots">
          {SLIDES.map((s, i) => (
            <button key={s.source} type="button" aria-label={`Show ${s.source}`}
              aria-current={i === current} onClick={() => setCurrent(i)} />
          ))}
        </div>
      </div>
    </section>
  );
};

const SERVICES = [
  { title: 'Calculator', to: '/calculator', desc: 'Gold or silver nisab, metals by weight, cash, stock, investments, receivables and deductions.' },
  { title: 'Donation timeline', to: '/my-donations', desc: 'Each donation shows when it was received, allocated and distributed, with a PDF receipt.' },
  { title: 'Appeal map', to: '/map', desc: 'Approved requests for help plotted by district, without names or contact details.' },
  { title: 'Apply for aid', to: '/application', desc: 'Send a request with supporting documents. An admin reviews it and you can follow its status.' },
  { title: 'NGO registration', to: '/ngo-register', desc: 'Organisations send their details and the admin reviews each one.' },
  { title: 'Assistant', to: '/chatbot', desc: 'An optional AI assistant for general questions. Confirm rulings with a scholar.' },
];

const STEPS = [
  { title: 'Calculate', desc: 'Estimate your Zakat against the current nisab threshold.' },
  { title: 'Donate', desc: 'Choose a cause and pay by card through Stripe Checkout.' },
  { title: 'Track', desc: 'Follow the donation on its timeline and download the receipt.' },
];

const Home = () => {
  const [testimonials, setTestimonials] = useState([]);
  const [nisab, setNisab] = useState(null);
  const [wealth, setWealth] = useState(800000);

  useEffect(() => {
    axios.get(`${API}/api/nisab`).then((r) => setNisab(r.data)).catch(() => {});
    axios.get(`${API}/api/testimonials`).then((r) => setTestimonials(r.data.slice(0, 3))).catch(() => {});
  }, []);

  const threshold = nisab?.silverNisabThreshold || 0;
  const zakat = threshold ? calculateZakat({ assets: { cash: wealth }, nisab: threshold }).zakat : 0;

  return (
    <div>
      <section className="hero">
        <div className="container hero-grid">
          <div>
            <h1>Know what you owe. See where it goes.</h1>
            <p className="lede">Work out your Zakat, give it to a cause and follow the donation until it is distributed.</p>
            <div className="hero-actions">
              <Link to="/calculator" className="btn btn-primary btn-lg">Calculate my Zakat</Link>
              <Link to="/donation" className="btn btn-outline btn-lg">Donate</Link>
              <Link to="/application" className="btn btn-ghost btn-lg">Apply for aid</Link>
            </div>
          </div>

          <div className="hero-tool">
            <label htmlFor="try-wealth">Try an amount of net wealth <output htmlFor="try-wealth">{formatPKR(wealth)}</output></label>
            <input id="try-wealth" type="range" min="0" max="3000000" step="10000" value={wealth}
              onChange={(e) => setWealth(Number(e.target.value))} />
            <LazyStacks wealth={wealth} nisab={threshold} />
            <dl>
              <div>
                <dt>{nisab?.estimated ? 'Silver nisab (estimate)' : 'Silver nisab today'}</dt>
                <dd>{nisab ? formatPKR(threshold) : 'Not available'}</dd>
              </div>
              <div>
                <dt>Zakat due (2.5%)</dt>
                <dd>{formatPKR(zakat)}</dd>
              </div>
            </dl>
          </div>
        </div>
      </section>

      <Verses />

      <div className="container">
        <div className="figures">
          {[['2.5%', 'Zakat rate on net wealth'], ['87.48 g', 'Gold nisab (7.5 tola)'], ['612.36 g', 'Silver nisab (52.5 tola)'], ['1 lunar year', 'How long wealth is held first']].map(([value, label]) => (
            <div key={label}><strong>{value}</strong><span>{label}</span></div>
          ))}
        </div>
      </div>

      <section className="section">
        <div className="container section-split">
          <div>
            <h2>What you can do here</h2>
          </div>
          <dl className="ruled-list">
            {SERVICES.map((s) => (
              <div key={s.title}><dt><Link to={s.to}>{s.title}</Link></dt><dd>{s.desc}</dd></div>
            ))}
          </dl>
        </div>
      </section>

      <section className="band">
        <div className="container">
          <h2>How a donation moves</h2>
          <ol className="steps">
            {STEPS.map((s) => <li key={s.title}><h3>{s.title}</h3><p>{s.desc}</p></li>)}
          </ol>
        </div>
      </section>

      {testimonials.length > 0 && (
        <section className="section">
          <div className="container">
            <h2 style={{ marginBottom: '2rem' }}>From people who use it</h2>
            <div className="quotes">
              {testimonials.map((t) => (
                <figure key={t._id}>
                  <blockquote>{t.message}</blockquote>
                  <figcaption>{t.name}, rated {t.rating} out of 5</figcaption>
                </figure>
              ))}
            </div>
            <Link to="/testimonials" className="btn btn-outline" style={{ marginTop: '2rem' }}>All feedback</Link>
          </div>
        </section>
      )}
    </div>
  );
};

export default Home;
