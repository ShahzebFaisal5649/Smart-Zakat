import PageHero from '../components/PageHero';
import React from 'react';
import { CheckCircle2 } from 'lucide-react';
import { Link } from 'react-router-dom';

const pillars = [
  { title:'Mission', desc:'Make Zakat in Pakistan easier to work out, give and follow.' },
  { title:'Vision',  desc:'Donors can see where a gift is up to, and requests for help are reviewed in one place.' },
  { title:'Values',  desc:'Say plainly what the system does, protect the people who ask for help, and defer rulings to scholars.' },
];

const principles = [
  'Nisab from gold or silver prices, marked as estimates when no live price is available',
  'Card payments through Stripe, with a PDF receipt',
  'An optional AI assistant for general questions, not a source of rulings',
  'A received, allocated and distributed timeline for each donation',
  'NGO registrations reviewed by the admin',
  'A map of approved requests by district, without names',
];

const platform = [
  { title:'Scholar Guidance',  desc:'This is a student project. Rulings it shows should be confirmed with a qualified scholar.' },
  { title:'Technology',      desc:'MERN stack (MongoDB · Express · React · Node.js), Stripe payments, an optional AI assistant and precious metal price feeds.' },
  { title:'Appeal Map',      desc:'Approved aid requests are shown by district on a map, without names.' },
];

const AboutUs = () => (
  <div className="animate-fade">

    {/* Hero */}
      <PageHero eyebrow="About" title="Zakat, worked out and followed through" maxWidth={1200}>
        Smart Zakat is a Final Year Project: a calculator, donations with a visible timeline, and reviewed requests for help.
      </PageHero>

    {/* Mission / Vision / Values */}
    <section className="section">
      <div className="container">
        <dl className="ruled-list">
          {pillars.map((p) => (
            <div key={p.title}><dt>{p.title}</dt><dd>{p.desc}</dd></div>
          ))}
        </dl>
      </div>
    </section>

    {/* Core Principles */}
    <section className="section" style={{ background:'#fff' }}>
      <div className="container">
        <div style={{ display:'grid', gridTemplateColumns:'repeat(auto-fit, minmax(min(100%, 320px), 1fr))', gap:'3rem', alignItems:'center' }}>
          <div>
            <div className="section-eyebrow">What We Built</div>
            <h2 style={{ marginBottom:'1rem' }}>What the system does</h2>
            <p style={{ color:'var(--text-secondary)', marginBottom:'1.75rem', lineHeight:1.8 }}>
              From working out what is due to marking a donation as distributed.
            </p>
            <div style={{ display:'flex', flexDirection:'column', gap:'.7rem' }}>
              {principles.map((p,i) => (
                <div key={i} style={{ display:'flex', alignItems:'flex-start', gap:'.6rem' }}>
                  <CheckCircle2 size={16} color="var(--primary)" style={{ flexShrink:0, marginTop:3 }}/>
                  <span style={{ fontSize:'.875rem', color:'var(--text-secondary)' }}>{p}</span>
                </div>
              ))}
            </div>
          </div>
          <img className="framed-photo" loading="lazy" alt="Volunteers handing out boxes of supplies"
            src="https://images.unsplash.com/photo-1593113598332-cd288d649433?w=900&q=75&fit=crop" />
        </div>
      </div>
    </section>

    {/* Platform pillars */}
    <section className="section" style={{ background:'var(--bg)' }}>
      <div className="container">
        <div style={{ textAlign:'center', marginBottom:'2.5rem' }}>
          <div className="section-eyebrow">Platform</div>
          <h2>About this project</h2>
          <p style={{ maxWidth:520, margin:'.75rem auto 0', color:'var(--text-secondary)', fontSize:'.9rem' }}>
            A study project, not a registered charity or payment service.
          </p>
        </div>
        <dl className="ruled-list">
          {platform.map((p) => (
            <div key={p.title}><dt>{p.title}</dt><dd>{p.desc}</dd></div>
          ))}
        </dl>
      </div>
    </section>

    {/* CTA */}
    <section style={{ background:'var(--primary)', padding:'4rem 0', textAlign:'center' }}>
      <div className="container" style={{ maxWidth:520 }}>
        <h2 style={{ color:'#fff', marginBottom:'1rem' }}>Work out what is due</h2>
        <p style={{ color:'rgba(255,255,255,.65)', marginBottom:'2rem' }}>Start with the calculator, then give to a cause.</p>
        <div style={{ display:'flex', justifyContent:'center', gap:'1rem', flexWrap:'wrap' }}>
          <Link to="/calculator" className="btn btn-gold btn-lg">Calculate Zakat</Link>
          <Link to="/donation"   className="btn btn-lg" style={{ background:'rgba(255,255,255,.08)', color:'rgba(255,255,255,.85)', border:'1.5px solid rgba(255,255,255,.2)' }}>Donate Now</Link>
        </div>
      </div>
    </section>
  </div>
);

export default AboutUs;
