import { useEffect, useState } from 'react';
import { Link } from 'react-router-dom';
import { ArrowRight, Building2, Calculator, HandHeart, MapPinned, MessageCircleQuestion, Route } from 'lucide-react';
import { useLoad, reducedMotion } from '../../lib/hooks';
import { pkr, compact } from '../../lib/format';
import { calculateZakat } from '../../../../shared/zakat';
import { Stacks, Country, Path } from '../../three/lazy';
import { Reveal, CountUp } from '../../components/ui';

// A photograph beside each verse.
const SLIDES = [
  { url: 'https://images.unsplash.com/photo-1532629345422-7515f3d16bb6?w=1200&q=75&fit=crop', alt: 'Cupped hands holding coins and a note reading make a change', ayat: '"And establish prayer and give Zakat, and whatever good you put forward for yourselves, you will find it with Allah."', source: 'Surah Al-Baqarah 2:110' },
  { url: 'https://images.unsplash.com/photo-1488521787991-ed7bbaae773c?w=1200&q=75&fit=crop', alt: 'Children smiling and waving', ayat: '"The example of those who spend their wealth in the way of Allah is like a seed which grows seven spikes."', source: 'Surah Al-Baqarah 2:261' },
  { url: 'https://images.unsplash.com/photo-1559027615-cd4628902d4a?w=1200&q=75&fit=crop', alt: 'A volunteer at a community event', ayat: '"Zakat expenditures are only for the poor and the needy... as an obligation imposed by Allah."', source: 'Surah At-Tawbah 9:60' },
  { url: 'https://images.unsplash.com/photo-1469571486292-0ba58a3f068b?w=1200&q=75&fit=crop', alt: 'Many hands held together', ayat: '"Take from their wealth a charity by which you purify them and cause them increase."', source: 'Surah At-Tawbah 9:103' },
];

function Verses() {
  const [current, setCurrent] = useState(0);
  const [paused, setPaused] = useState(false);
  useEffect(() => {
    if (paused || reducedMotion()) return undefined;
    const timer = setInterval(() => setCurrent((c) => (c + 1) % SLIDES.length), 6000);
    return () => clearInterval(timer);
  }, [paused]);
  return (
    <section className="verse" aria-label="Verses on Zakat" onMouseEnter={() => setPaused(true)} onMouseLeave={() => setPaused(false)} onFocus={() => setPaused(true)} onBlur={() => setPaused(false)}>
      <div className="verse-photo">
        {SLIDES.map((s, i) => <img key={s.url} src={s.url} loading="lazy" className={i === current ? 'on' : ''} alt={i === current ? s.alt : ''} />)}
      </div>
      <div className="verse-text">
        <blockquote key={current}><p>{SLIDES[current].ayat}</p><cite>{SLIDES[current].source}</cite></blockquote>
        <div className="verse-dots">
          {SLIDES.map((s, i) => <button key={s.source} type="button" aria-label={`Show ${s.source}`} aria-current={i === current} onClick={() => setCurrent(i)} />)}
        </div>
      </div>
    </section>
  );
}

// Cards lean toward the pointer. Skipped for touch and for people who ask for less motion.
const tilt = {
  onPointerMove: (e) => {
    if (e.pointerType !== 'mouse' || reducedMotion()) return;
    const box = e.currentTarget.getBoundingClientRect();
    e.currentTarget.style.setProperty('--ry', `${((e.clientX - box.left) / box.width - 0.5) * 12}deg`);
    e.currentTarget.style.setProperty('--rx', `${(0.5 - (e.clientY - box.top) / box.height) * 12}deg`);
  },
  onPointerLeave: (e) => { e.currentTarget.style.removeProperty('--rx'); e.currentTarget.style.removeProperty('--ry'); },
};

const SERVICES = [
  ['Zakat calculator', '/calculator', 'Gold or silver nisab, metals by weight, cash, trade stock, investments, money owed to you and deductions.', Calculator],
  ['Pledges you can follow', '/give', 'Record what you intend to give, then see when it is received, allocated and distributed.', Route],
  ['Requests for help', '/app/requests/new', 'Apply with your documents, answer the reviewer’s questions and watch the status.', HandHeart],
  ['Organisations', '/organisations', 'Charities submit their registration details and are reviewed before they are listed.', Building2],
  ['Appeal map', '/appeals', 'Approved requests by district, without names, addresses or contact details.', MapPinned],
  ['Questions', '/assistant', 'Plain answers on nisab, zakatable wealth and who may receive Zakat.', MessageCircleQuestion],
];

export default function Home() {
  const nisab = useLoad('/nisab').data;
  const stats = useLoad('/stats').data;
  const appeals = useLoad('/appeals').data;
  const stories = useLoad('/stories').data;
  const [wealth, setWealth] = useState(800000);
  const threshold = nisab?.silverNisabThreshold || 0;
  const zakat = threshold ? calculateZakat({ assets: { cash: wealth }, nisab: threshold }).zakat : 0;
  const hasActivity = stats && (stats.pledges || stats.appeals || stats.organisations);

  return (
    <>
      <section className="hero">
        <div className="container hero-grid">
          <div className="hero-copy">
            <h1>Know what you owe.<br />See where it goes.</h1>
            <p className="lede">Work out your Zakat, pledge it to a cause or a family, and follow the pledge until it is distributed.</p>
            <div className="row">
              <Link to="/calculator" className="btn primary large">Calculate my Zakat <ArrowRight size={17} /></Link>
              <Link to="/app/requests/new" className="btn large">Apply for assistance</Link>
            </div>
          </div>
          <div className="hero-tool">
            <label htmlFor="try-wealth">Move to try an amount of net wealth <output htmlFor="try-wealth">{pkr(wealth)}</output></label>
            <input id="try-wealth" type="range" min="0" max="3000000" step="10000" value={wealth} onChange={(e) => setWealth(Number(e.target.value))} />
            <Stacks wealth={wealth} nisab={threshold} />
            <dl>
              <div><dt>{nisab?.estimated ? 'Silver nisab (estimate)' : 'Silver nisab'}</dt><dd>{nisab ? pkr(threshold) : 'Not available'}</dd></div>
              <div><dt>Zakat due (2.5%)</dt><dd className="accent"><CountUp value={zakat} format={pkr} /></dd></div>
            </dl>
          </div>
        </div>
      </section>

      <div className="container">
        <div className="figures">
          {(hasActivity
            ? [[`PKR ${compact(stats.pledged)}`, 'Pledged here'], [`PKR ${compact(stats.received)}`, 'Confirmed as received'], [stats.appeals, 'Approved requests'], [stats.organisations, 'Listed organisations']]
            : [['2.5%', 'Zakat rate on net wealth'], ['87.48 g', 'Gold nisab (7.5 tola)'], ['612.36 g', 'Silver nisab (52.5 tola)'], ['354 days', 'One lunar year of holding']]
          ).map(([value, label], i) => <Reveal key={label} delay={i * 80}><strong>{value}</strong><span>{label}</span></Reveal>)}
        </div>
      </div>

      <Path />

      <section className="section band">
        <div className="container">
          <Reveal className="band-head">
            <div>
              <h2>Where help has been asked for</h2>
              <p>When a reviewer approves a request, its district and amount appear here so donors can pledge to it. Names and documents stay private.</p>
            </div>
            <Link to="/appeals" className="btn light">Open the appeal map</Link>
          </Reveal>
          <Country appeals={appeals?.appeals || []} />
        </div>
      </section>

      <Verses />

      <section className="section">
        <div className="container split">
          <Reveal><h2>What you can do here</h2><p className="muted">One account for giving, asking for help and registering an organisation.</p></Reveal>
          <ul className="services">
            {SERVICES.map(([title, to, text, Icon], i) => (
              <Reveal as="li" key={title} delay={i * 60}>
                <Link to={to} className="tilt" {...tilt}>
                  <span className="tilt-icon"><Icon size={22} /></span>
                  <strong>{title}</strong>
                  <span>{text}</span>
                  <em>Open <ArrowRight size={14} /></em>
                </Link>
              </Reveal>
            ))}
          </ul>
        </div>
      </section>

      {stories?.stories.length > 0 && (
        <section className="section">
          <div className="container">
            <h2>From people who use it</h2>
            <div className="quotes">
              {stories.stories.slice(0, 3).map((s) => <figure key={s.id}><blockquote>{s.message}</blockquote><figcaption>{s.name}, rated {s.rating} out of 5</figcaption></figure>)}
            </div>
          </div>
        </section>
      )}
    </>
  );
}
