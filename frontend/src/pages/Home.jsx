import React, { useState, useEffect, useRef } from 'react';
import { Link } from 'react-router-dom';
import axios from 'axios';
import {
  ArrowRight, Heart, FileText, Calculator, Shield, Zap,
  Globe, Star, CheckCircle2, Users, TrendingUp, MessageSquare,
  MapPin, Building2, BookOpen
} from 'lucide-react';

const API = import.meta.env.VITE_API_URL;

/* ─────────────────────────────────────────────────────────────────────────────
   Charity image slider — Unsplash CDN (stable, royalty-free)
   Each slide: { url, caption (Ayat/Hadith), sub }
───────────────────────────────────────────────────────────────────────────── */
const SLIDES = [
  {
    url:     'https://images.unsplash.com/photo-1532629345422-7515f3d16bb6?w=1400&q=80&fit=crop',
    ayat:    '"And establish prayer and give Zakat, and whatever good you put forward for yourselves — you will find it with Allah."',
    source:  '— Surah Al-Baqarah 2:110',
  },
  {
    url:     'https://images.unsplash.com/photo-1488521787991-ed7bbaae773c?w=1400&q=80&fit=crop',
    ayat:    '"The example of those who spend their wealth in the way of Allah is like a seed which grows seven spikes."',
    source:  '— Surah Al-Baqarah 2:261',
  },
  {
    url:     'https://images.unsplash.com/photo-1559027615-cd4628902d4a?w=1400&q=80&fit=crop',
    ayat:    '"Zakat expenditures are only for the poor and the needy… as an obligation imposed by Allah."',
    source:  '— Surah At-Tawbah 9:60',
  },
  {
    url:     'https://images.unsplash.com/photo-1469571486292-0ba58a3f068b?w=1400&q=80&fit=crop',
    ayat:    '"Take from their wealth a charity by which you purify them and cause them increase."',
    source:  '— Surah At-Tawbah 9:103',
  },
];

const ImageSlider = () => {
  const [current, setCurrent] = useState(0);
  const [paused,  setPaused]  = useState(false);
  const timerRef = useRef(null);

  useEffect(() => {
    if (paused) return;
    timerRef.current = setInterval(() => setCurrent(c => (c + 1) % SLIDES.length), 5000);
    return () => clearInterval(timerRef.current);
  }, [paused]);

  return (
    <section
      onMouseEnter={() => setPaused(true)}
      onMouseLeave={() => setPaused(false)}
      style={{ position:'relative', height:420, overflow:'hidden' }}
    >
      {/* Images */}
      {SLIDES.map((s, i) => (
        <div key={i} style={{
          position:'absolute', inset:0,
          transition:'opacity .9s ease',
          opacity: i === current ? 1 : 0,
        }}>
          <img src={s.url} alt="" loading="lazy"
            style={{ width:'100%', height:'100%', objectFit:'cover', objectPosition:'center' }}/>
          {/* Dark overlay */}
          <div style={{ position:'absolute', inset:0, background:'rgba(11,26,20,.68)' }}/>
        </div>
      ))}

      {/* Ayat text overlay */}
      <div style={{ position:'relative', zIndex:2, height:'100%', display:'flex', flexDirection:'column', alignItems:'center', justifyContent:'center', padding:'0 1.5rem', textAlign:'center' }}>
        <div style={{ maxWidth:680 }}>
          <div style={{ width:40, height:3, background:'#D4A827', margin:'0 auto 1.5rem', borderRadius:2 }}/>
          <p style={{ color:'rgba(255,255,255,.95)', fontSize:'clamp(1rem,2.5vw,1.3rem)', lineHeight:1.8, fontStyle:'italic', marginBottom:'1rem', fontWeight:400 }}>
            {SLIDES[current].ayat}
          </p>
          <p style={{ color:'#D4A827', fontSize:'.85rem', fontWeight:700, letterSpacing:'.5px' }}>
            {SLIDES[current].source}
          </p>
        </div>
      </div>

      {/* Dot indicators */}
      <div style={{ position:'absolute', bottom:'1.25rem', left:'50%', transform:'translateX(-50%)', display:'flex', gap:'.45rem', zIndex:3 }}>
        {SLIDES.map((_, i) => (
          <button key={i} onClick={() => setCurrent(i)}
            style={{ width: i === current ? 20 : 8, height:8, borderRadius:4, background: i === current ? '#D4A827' : 'rgba(255,255,255,.4)', border:'none', cursor:'pointer', padding:0, transition:'all .3s' }}/>
        ))}
      </div>
    </section>
  );
};

/* ── Animated counter hook ── */
function useCounter(end, duration = 1500, start = false) {
  const [val, setVal] = useState(0);
  useEffect(() => {
    if (!start) return;
    let startTs = null;
    const step = (ts) => {
      if (!startTs) startTs = ts;
      const progress = Math.min((ts - startTs) / duration, 1);
      setVal(Math.floor(progress * end));
      if (progress < 1) requestAnimationFrame(step);
    };
    requestAnimationFrame(step);
  }, [end, duration, start]);
  return val;
}

/* ── Intersection observer hook ── */
function useInView(threshold = 0.2) {
  const ref = useRef(null);
  const [inView, setInView] = useState(false);
  useEffect(() => {
    const obs = new IntersectionObserver(([e]) => { if (e.isIntersecting) setInView(true); }, { threshold });
    if (ref.current) obs.observe(ref.current);
    return () => obs.disconnect();
  }, [threshold]);
  return [ref, inView];
}

const StatItem = ({ value, suffix='', label, delay=0 }) => {
  const [ref, inView] = useInView();
  const count = useCounter(value, 1400, inView);
  return (
    <div ref={ref} style={{ textAlign:'center', animation: inView ? `fadeIn .6s ease ${delay}s both` : 'none' }}>
      <div className="stat-value">{typeof value === 'number' ? count + suffix : value}</div>
      <div className="stat-label">{label}</div>
    </div>
  );
};

const Home = () => {
  const [testimonials, setTestimonials] = useState([]);

  useEffect(() => {
    axios.get(`${API}/api/testimonials`)
      .then(r => setTestimonials(r.data.slice(0, 3)))
      .catch(() => {});
  }, []);

  const features = [
    { icon: <Calculator size={24}/>, title:'Smart Calculator', desc:'Live nisab data from real-time gold & silver prices. Precise 2.5% calculation across cash, assets, and livestock.' },
    { icon: <Shield size={24}/>, title:'Secure & Transparent', desc:'Every Zakat transaction is tracked end-to-end. Blockchain-level accountability for every rupee donated.' },
    { icon: <MessageSquare size={24}/>, title:'AI Fiqh Assistant', desc:'Powered by Google Gemini. Ask any Zakat question and receive answers grounded in Quran and authentic Hadith.' },
    { icon: <MapPin size={24}/>, title:'Geospatial Appeals', desc:'Approved aid applications plotted on a live map. See exactly where Zakat is going in your community.' },
    { icon: <Building2 size={24}/>, title:'NGO Portal', desc:'Verified organizations submit appeals, track funding, and receive direct disbursements — fully digitized.' },
    { icon: <Zap size={24}/>, title:'Instant Processing', desc:'Stripe-powered donations, PDF receipts, and email confirmations — processed in seconds, not days.' },
  ];

  const howItWorks = [
    { step:'01', title:'Calculate', desc:'Use our live calculator to determine your exact Zakat liability based on current nisab thresholds.' },
    { step:'02', title:'Donate',    desc:'Pay securely via credit/debit card through Stripe. Receive an instant receipt by email.' },
    { step:'03', title:'Track',     desc:'Follow your contribution on the live map and see the real-world impact of your generosity.' },
  ];

  return (
    <div>

      {/* ── HERO ─────────────────────────────────────────────────────────── */}
      <section className="hero-section">
        <div className="container hero-content">
          <div className="hero-copy animate-slide-left">
            <div style={{ display:'inline-flex', alignItems:'center', gap:'.5rem', background:'rgba(201,162,39,.12)', border:'1px solid rgba(201,162,39,.25)', borderRadius:6, padding:'.3rem .9rem', marginBottom:'1.25rem' }}>
              <span style={{ fontSize:'.72rem', fontWeight:700, textTransform:'uppercase', letterSpacing:'1.5px', color:'#D4A827' }}>Trusted · Transparent · Digital</span>
            </div>
            <h1>Smart Zakat Management for the Modern Ummah</h1>
            <p>Calculate, donate, and track your Zakat obligation with precision. Our AI-driven system ensures every rupee reaches the right hands.</p>
            <div className="hero-actions">
              <Link to="/donation" className="btn btn-gold btn-lg">
                <Heart size={18}/> Donate Zakat <ArrowRight size={18}/>
              </Link>
              <Link to="/application" className="btn btn-lg" style={{ background:'rgba(255,255,255,.08)', color:'rgba(255,255,255,.9)', border:'1.5px solid rgba(255,255,255,.2)' }}>
                <FileText size={18}/> Apply for Aid
              </Link>
            </div>
          </div>

          <div className="hero-visual animate-slide-right">
            <div className="hero-panel" style={{ animation:'float 5s ease-in-out infinite', width:'100%', maxWidth:400 }}>
              <div style={{ display:'flex', alignItems:'center', gap:'.75rem', marginBottom:'1.25rem' }}>
                <div style={{ width:44, height:44, background:'rgba(11,61,46,.08)', borderRadius:12, display:'flex', alignItems:'center', justifyContent:'center' }}>
                  <CheckCircle2 size={22} color="var(--primary)"/>
                </div>
                <div>
                  <div style={{ fontWeight:700, fontSize:'.95rem', color:'var(--primary)' }}>Zakat Confirmed</div>
                  <div style={{ fontSize:'.8rem', color:'var(--text-muted)' }}>Your obligation is fulfilled</div>
                </div>
              </div>

              {[
                { label:'Nisab Threshold',  val:'PKR 1,59,213' },
                { label:'Your Assets',      val:'PKR 5,00,000' },
                { label:'Zakat Due (2.5%)', val:'PKR 8,520', highlight:true },
              ].map(row => (
                <div key={row.label} style={{
                  display:'flex', justifyContent:'space-between',
                  padding:'.65rem 0',
                  borderBottom:'1px solid var(--border)',
                }}>
                  <span style={{ fontSize:'.85rem', color:'var(--text-muted)' }}>{row.label}</span>
                  <span style={{ fontSize:'.9rem', fontWeight:700, color: row.highlight ? 'var(--gold-dark)' : 'var(--primary)' }}>{row.val}</span>
                </div>
              ))}

              <Link to="/calculator" className="btn btn-primary btn-block" style={{ marginTop:'1.25rem' }}>
                <Calculator size={16}/> Calculate My Zakat
              </Link>
            </div>
          </div>
        </div>
      </section>

      {/* ── CHARITY IMAGE SLIDER ─────────────────────────────────────────── */}
      <ImageSlider/>

      {/* ── STATS ────────────────────────────────────────────────────────── */}
      <section style={{ background:'#fff', borderBottom:'1px solid var(--border)', padding:'3rem 0' }}>
        <div className="container">
          <div style={{ display:'grid', gridTemplateColumns:'repeat(auto-fit, minmax(200px, 1fr))', gap:'2rem' }}>
            <StatItem value={2.5}  suffix="%"  label="Obligatory Purification" delay={0}   />
            <StatItem value={50}   suffix="k+" label="Lives Impacted"           delay={0.1} />
            <StatItem value={100}  suffix="%"  label="Transparent & Tracked"    delay={0.2} />
            <StatItem value={24}   suffix="/7" label="Automated System"         delay={0.3} />
          </div>
        </div>
      </section>

      {/* ── FEATURES ─────────────────────────────────────────────────────── */}
      <section className="section" style={{ background:'var(--bg)' }}>
        <div className="container">
          <div style={{ textAlign:'center', marginBottom:'3rem' }}>
            <div className="section-eyebrow">Platform Features</div>
            <h2 style={{ marginBottom:'.75rem' }}>Everything You Need, Nothing You Don't</h2>
            <p style={{ maxWidth:540, margin:'0 auto' }}>A complete Zakat management ecosystem built on modern technology and Islamic principles.</p>
          </div>
          <div className="grid grid-3">
            {features.map((f, i) => (
              <div key={i} className="feature-card animate-fade" style={{ animationDelay:`${i*0.08}s` }}>
                <div className="feature-card-icon">{f.icon}</div>
                <h4 style={{ fontSize:'1.05rem', marginBottom:'.6rem', color:'var(--text)' }}>{f.title}</h4>
                <p style={{ fontSize:'.875rem', lineHeight:1.7, color:'var(--text-secondary)', margin:0 }}>{f.desc}</p>
              </div>
            ))}
          </div>
        </div>
      </section>

      {/* ── HOW IT WORKS ─────────────────────────────────────────────────── */}
      <section className="section" style={{ background:'var(--primary)' }}>
        <div className="container">
          <div style={{ textAlign:'center', marginBottom:'3rem' }}>
            <div style={{ display:'inline-flex', alignItems:'center', gap:'.5rem', background:'rgba(201,162,39,.12)', border:'1px solid rgba(201,162,39,.25)', borderRadius:6, padding:'.3rem .9rem', marginBottom:'.75rem' }}>
              <span style={{ fontSize:'.72rem', fontWeight:700, textTransform:'uppercase', letterSpacing:'1.5px', color:'#D4A827' }}>Simple Process</span>
            </div>
            <h2 style={{ color:'#fff', marginBottom:'.75rem' }}>How Smart Zakat Works</h2>
            <p style={{ color:'rgba(255,255,255,.65)', maxWidth:480, margin:'0 auto' }}>Three simple steps to fulfil your Zakat obligation the right way.</p>
          </div>
          <div className="grid grid-3">
            {howItWorks.map((step, i) => (
              <div key={i} style={{
                background:'rgba(255,255,255,.05)',
                border:'1px solid rgba(255,255,255,.1)',
                borderRadius:16, padding:'2rem',
                textAlign:'center',
                animation:`fadeIn .6s ease ${i*0.15}s both`
              }}>
                <div style={{ fontSize:'3.5rem', fontWeight:800, color:'rgba(201,162,39,.25)', fontFamily:'Poppins,sans-serif', lineHeight:1, marginBottom:'.75rem' }}>{step.step}</div>
                <h4 style={{ color:'#fff', fontSize:'1.15rem', marginBottom:'.6rem' }}>{step.title}</h4>
                <p style={{ color:'rgba(255,255,255,.6)', fontSize:'.875rem', lineHeight:1.7, margin:0 }}>{step.desc}</p>
              </div>
            ))}
          </div>
          <div style={{ textAlign:'center', marginTop:'2.5rem', display:'flex', justifyContent:'center', gap:'1rem', flexWrap:'wrap' }}>
            <Link to="/calculator" className="btn btn-gold btn-lg"><Calculator size={18}/> Start Calculating</Link>
            <Link to="/about" className="btn btn-lg" style={{ background:'rgba(255,255,255,.08)', color:'rgba(255,255,255,.85)', border:'1.5px solid rgba(255,255,255,.2)' }}>Learn More</Link>
          </div>
        </div>
      </section>

      {/* ── TESTIMONIALS ─────────────────────────────────────────────────── */}
      {testimonials.length > 0 && (
        <section className="section" style={{ background:'#fff' }}>
          <div className="container">
            <div style={{ textAlign:'center', marginBottom:'3rem' }}>
              <div className="section-eyebrow">Community</div>
              <h2>What Our Community Says</h2>
            </div>
            <div className="grid grid-3">
              {testimonials.map((t, i) => (
                <div key={t._id} className="card animate-fade" style={{ animationDelay:`${i*0.1}s` }}>
                  <div style={{ display:'flex', gap:'.2rem', marginBottom:'.75rem' }}>
                    {[1,2,3,4,5].map(s => (
                      <Star key={s} size={16} fill={s<=t.rating?'#D4A827':'none'} color={s<=t.rating?'#D4A827':'#d1d5db'}/>
                    ))}
                  </div>
                  <p style={{ fontSize:'.9rem', fontStyle:'italic', marginBottom:'1rem', color:'var(--text-secondary)' }}>"{t.message}"</p>
                  <div style={{ display:'flex', alignItems:'center', gap:'.6rem' }}>
                    <div style={{ width:36, height:36, background:'var(--primary)', borderRadius:'50%', display:'flex', alignItems:'center', justifyContent:'center', color:'#fff', fontWeight:700, fontSize:'.9rem' }}>
                      {t.name?.charAt(0).toUpperCase()}
                    </div>
                    <span style={{ fontWeight:600, fontSize:'.875rem', color:'var(--text)' }}>{t.name}</span>
                  </div>
                </div>
              ))}
            </div>
            <div style={{ textAlign:'center', marginTop:'2rem' }}>
              <Link to="/testimonials" className="btn btn-outline">View All Testimonials</Link>
            </div>
          </div>
        </section>
      )}

      {/* ── CTA ──────────────────────────────────────────────────────────── */}
      <section style={{ background:'var(--bg)', borderTop:'1px solid var(--border)', padding:'4rem 0' }}>
        <div className="container" style={{ textAlign:'center' }}>
          <span className="gold-bar" style={{ margin:'0 auto 1.25rem' }}/>
          <h2 style={{ marginBottom:'1rem' }}>Ready to Fulfil Your Zakat?</h2>
          <p style={{ maxWidth:480, margin:'0 auto 2rem', color:'var(--text-secondary)' }}>
            Join thousands of donors who trust Smart Zakat for transparent, verifiable, and impactful Zakat management.
          </p>
          <div style={{ display:'flex', justifyContent:'center', gap:'1rem', flexWrap:'wrap' }}>
            <Link to="/donation"   className="btn btn-primary btn-lg"><Heart size={18}/> Donate Now</Link>
            <Link to="/calculator" className="btn btn-outline btn-lg"><Calculator size={18}/> Calculate Zakat</Link>
          </div>
        </div>
      </section>
    </div>
  );
};

export default Home;
