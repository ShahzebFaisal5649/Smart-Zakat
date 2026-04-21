import React from 'react';
import { Target, Eye, Shield, Users, Zap, Heart, Globe, CheckCircle2 } from 'lucide-react';
import { Link } from 'react-router-dom';

const pillars = [
  { icon:<Target size={24}/>, title:'Our Mission', desc:'To digitise and democratise Zakat management in Pakistan — making it transparent, accessible, and Shari\'ah-compliant for every Muslim.' },
  { icon:<Eye size={24}/>,    title:'Our Vision',  desc:'A world where no eligible Muslim misses their Zakat obligation and no deserving recipient goes without support due to systemic inefficiency.' },
  { icon:<Shield size={24}/>, title:'Our Values',  desc:'Accountability, transparency, and Islamic integrity are the pillars on which every feature of Smart Zakat has been built.' },
];

const principles = [
  'Real-time nisab calculation using live gold & silver prices',
  'Stripe-secured donation processing with instant receipts',
  'AI-powered Fiqh guidance grounded in Quran and Hadith',
  'End-to-end application tracking for Zakat recipients',
  'Verified NGO registration with admin approval workflow',
  'Geospatial map showing approved aid distribution',
];

const platform = [
  { initial:'🛡', title:"Shari'ah Board",  desc:'Every distribution channel is reviewed by certified Islamic finance scholars to ensure full compliance with Quranic directives on Zakat.' },
  { initial:'⚡', title:'Technology',      desc:'MERN stack (MongoDB · Express · React · Node.js), Stripe payments, Google Gemini AI, and real-time precious metal price feeds.' },
  { initial:'🌍', title:'National Reach',  desc:'Operating across all four provinces of Pakistan with geospatial tracking of every approved aid disbursement on a live map.' },
];

const AboutUs = () => (
  <div className="animate-fade">

    {/* Hero */}
    <section style={{ background:'var(--primary)', padding:'4.5rem 0' }}>
      <div className="container" style={{ maxWidth:700, textAlign:'center' }}>
        <div className="section-eyebrow" style={{ justifyContent:'center', color:'rgba(201,162,39,.9)' }}>
          <span style={{ background:'none', borderBottom:'none' }}>&nbsp;</span>
          About Smart Zakat
          <span style={{ background:'none' }}>&nbsp;</span>
        </div>
        <h1 style={{ color:'#fff', marginBottom:'1rem', fontSize:'clamp(1.75rem,4vw,2.5rem)' }}>Modernising Zakat for the Digital Age</h1>
        <p style={{ color:'rgba(255,255,255,.7)', fontSize:'1.05rem', lineHeight:1.8 }}>
          Smart Zakat is a Final Year Project built to solve real challenges in Zakat collection and distribution using technology, AI, and Islamic principles.
        </p>
      </div>
    </section>

    {/* Mission / Vision / Values */}
    <section className="section" style={{ background:'var(--bg)' }}>
      <div className="container">
        <div className="grid grid-3">
          {pillars.map((p,i) => (
            <div key={i} className="card" style={{ textAlign:'center', padding:'2.25rem 1.75rem' }}>
              <div style={{ width:54,height:54,background:'var(--primary)',borderRadius:14,display:'flex',alignItems:'center',justifyContent:'center',margin:'0 auto 1.25rem', color:'#D4A827' }}>{p.icon}</div>
              <h4 style={{ marginBottom:'.65rem' }}>{p.title}</h4>
              <p style={{ fontSize:'.875rem', color:'var(--text-secondary)', lineHeight:1.75, margin:0 }}>{p.desc}</p>
            </div>
          ))}
        </div>
      </div>
    </section>

    {/* Core Principles */}
    <section className="section" style={{ background:'#fff' }}>
      <div className="container">
        <div style={{ display:'grid', gridTemplateColumns:'1fr 1fr', gap:'4rem', alignItems:'center' }}>
          <div>
            <div className="section-eyebrow">What We Built</div>
            <h2 style={{ marginBottom:'1rem' }}>A Complete Zakat Ecosystem</h2>
            <p style={{ color:'var(--text-secondary)', marginBottom:'1.75rem', lineHeight:1.8 }}>
              Smart Zakat is not just a calculator — it's a full-stack platform that handles the entire Zakat lifecycle from calculation to verified distribution.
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
          <div style={{ display:'flex', flexDirection:'column', gap:'1rem' }}>
            {[
              { icon:<Zap size={22}/>,   label:'Automated',   val:'Calculation & distribution fully automated' },
              { icon:<Shield size={22}/>,label:'Secure',      val:'Stripe payments + JWT authentication' },
              { icon:<Globe size={22}/>, label:'Transparent', val:'Every transaction tracked & visible' },
              { icon:<Heart size={22}/>, label:'Impactful',   val:'Direct connection between donor and recipient' },
            ].map((item,i) => (
              <div key={i} style={{ display:'flex', alignItems:'center', gap:'1rem', padding:'1.1rem 1.25rem', background:'var(--bg)', borderRadius:12, border:'1px solid var(--border)' }}>
                <div style={{ width:44,height:44,background:'var(--primary)',borderRadius:10,display:'flex',alignItems:'center',justifyContent:'center',color:'#D4A827',flexShrink:0 }}>{item.icon}</div>
                <div>
                  <div style={{ fontWeight:700, fontSize:'.9rem', color:'var(--text)' }}>{item.label}</div>
                  <div style={{ fontSize:'.8rem', color:'var(--text-muted)' }}>{item.val}</div>
                </div>
              </div>
            ))}
          </div>
        </div>
      </div>
    </section>

    {/* Platform pillars */}
    <section className="section" style={{ background:'var(--bg)' }}>
      <div className="container">
        <div style={{ textAlign:'center', marginBottom:'2.5rem' }}>
          <div className="section-eyebrow">Platform</div>
          <h2>Built for Pakistan's Muslims</h2>
          <p style={{ maxWidth:520, margin:'.75rem auto 0', color:'var(--text-secondary)', fontSize:'.9rem' }}>
            Smart Zakat is a Final Year Project that solves real problems in Zakat collection and distribution through modern technology and Islamic principles.
          </p>
        </div>
        <div className="grid grid-3">
          {platform.map((p,i) => (
            <div key={i} className="card" style={{ textAlign:'center', padding:'2rem 1.75rem' }}>
              <div style={{ fontSize:'2rem', marginBottom:'1rem' }}>{p.initial}</div>
              <h4 style={{ fontSize:'1rem', marginBottom:'.6rem' }}>{p.title}</h4>
              <p style={{ fontSize:'.85rem', color:'var(--text-secondary)', lineHeight:1.75, margin:0 }}>{p.desc}</p>
            </div>
          ))}
        </div>
      </div>
    </section>

    {/* CTA */}
    <section style={{ background:'var(--primary)', padding:'4rem 0', textAlign:'center' }}>
      <div className="container" style={{ maxWidth:520 }}>
        <h2 style={{ color:'#fff', marginBottom:'1rem' }}>Ready to Fulfil Your Obligation?</h2>
        <p style={{ color:'rgba(255,255,255,.65)', marginBottom:'2rem' }}>Calculate your Zakat today and ensure it reaches the right hands.</p>
        <div style={{ display:'flex', justifyContent:'center', gap:'1rem', flexWrap:'wrap' }}>
          <Link to="/calculator" className="btn btn-gold btn-lg">Calculate Zakat</Link>
          <Link to="/donation"   className="btn btn-lg" style={{ background:'rgba(255,255,255,.08)', color:'rgba(255,255,255,.85)', border:'1.5px solid rgba(255,255,255,.2)' }}>Donate Now</Link>
        </div>
      </div>
    </section>
  </div>
);

export default AboutUs;
