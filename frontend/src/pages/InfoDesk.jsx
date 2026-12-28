import React, { useState } from 'react';
import {
  HelpCircle, Download, ChevronDown, ChevronUp,
  BookOpen, Search
} from 'lucide-react';

const FAQS = [
  {
    q: 'How is Zakat calculated on the platform?',
    a: "We use current gold and silver prices when a price service is configured (estimates otherwise) to determine the Nisab threshold. You enter your total zakatable assets (cash, gold, silver, business inventory) minus liabilities. If your net worth exceeds the Nisab, 2.5% is your Zakat due. The calculation updates in real-time as you type.",
  },
  {
    q: 'What is the Nisab threshold and how is it set?',
    a: 'Nisab is the minimum wealth a Muslim must possess before Zakat becomes obligatory. It equals the value of 612.36 grams of silver (approx.) or 87.48 grams of gold. The calculator defaults to the silver standard, which is more commonly used in Pakistan.',
  },
  {
    q: 'Is my personal and financial data secure?',
    a: "Passwords are stored as bcrypt hashes, identity documents are visible only to you and the admin, and card details are handled by Stripe, so they are never stored here. This is a student project: use it with care.",
  },
  {
    q: 'How can I track my donation after payment?',
    a: "Log in before you donate, then open My Donations. Each donation shows when it was received, allocated and distributed, and has a PDF receipt.",
  },
  {
    q: 'What documents are required to apply for Zakat aid?',
    a: 'Required: CNIC (front and back scan). Supporting documents vary by scheme — medical records for Health Compassion, school enrolment letters for Education Endowment, and business registration for Economic Spark. Upload PDF, JPEG, or PNG files up to 5 MB each.',
  },
  {
    q: 'How long does application verification take?',
    a: "The admin reviews applications manually, so there is no fixed time. My Applications shows whether yours is pending, approved or rejected.",
  },
  {
    q: 'How do I register as an NGO partner?',
    a: 'Create an account with the "NGO" role. After login, fill in the NGO registration form with your organisation name, registration number, address, and mission description. The admin reviews each submission and approves or rejects it.',
  },
  {
    q: 'Which Zakat categories (asnaf) does the platform support?',
    a: 'We currently cover four of the eight Quranic asnaf: Al-Fuqara (the poor), Al-Masakin (the needy), Al-Gharimin (those in debt), and Fi Sabilillah (in the way of Allah — education & healthcare).',
  },
];

const DOCS = [
  {
    title: 'Zakat Eligibility Guide',
    desc: 'Nisab thresholds, zakatable assets, the calculation method and who can receive Zakat.',
    category: 'Guidelines',
    pages: '2 pages',
    icon: <BookOpen size={22}/>,
    color: '#062B1B',
    filename: 'zakat-eligibility-guide.pdf',
  },
];

const CATEGORIES = ['All', 'Guidelines'];

const InfoDesk = () => {
  const [openFaq,   setOpenFaq]   = useState(null);
  const [search,    setSearch]    = useState('');
  const [docFilter, setDocFilter] = useState('All');

  const filteredFaqs = FAQS.filter(f =>
    !search || f.q.toLowerCase().includes(search.toLowerCase()) || f.a.toLowerCase().includes(search.toLowerCase())
  );

  const filteredDocs = DOCS.filter(d =>
    docFilter === 'All' || d.category === docFilter
  );

  return (
    <div className="animate-fade">

      {/* Header */}
      <section style={{ background:'var(--primary)', padding:'4rem 0 3.5rem' }}>
        <div className="container" style={{ maxWidth:680, textAlign:'center' }}>
          <div style={{ display:'inline-flex', alignItems:'center', gap:'.5rem', background:'rgba(201,162,39,.12)', border:'1px solid rgba(201,162,39,.25)', borderRadius:6, padding:'.3rem .9rem', marginBottom:'1rem' }}>
            <span style={{ fontSize:'.72rem', fontWeight:700, textTransform:'uppercase', letterSpacing:'1.5px', color:'#D4A827' }}>Help Centre</span>
          </div>
          <h1 style={{ color:'#fff', marginBottom:'1rem', fontSize:'clamp(1.75rem,4vw,2.5rem)' }}>Information Desk</h1>
          <p style={{ color:'rgba(255,255,255,.7)', fontSize:'1rem', lineHeight:1.8, marginBottom:'1.75rem' }}>
            A guide and answers for every stage of your Zakat journey.
          </p>
          {/* Search */}
          <div style={{ position:'relative', maxWidth:520, margin:'0 auto' }}>
            <Search size={16} style={{ position:'absolute', left:'1rem', top:'50%', transform:'translateY(-50%)', color:'#9ca3af', pointerEvents:'none' }}/>
            <input
              type="text"
              value={search}
              onChange={e => setSearch(e.target.value)}
              placeholder="Search FAQs…"
              style={{ width:'100%', padding:'.8rem 1rem .8rem 2.75rem', borderRadius:8, border:'1.5px solid rgba(255,255,255,.15)', background:'rgba(255,255,255,.08)', color:'#fff', fontSize:'.9rem', outline:'none' }}
            />
          </div>
        </div>
      </section>

      {/* Documents Section */}
      <section className="section" style={{ background:'var(--bg)' }}>
        <div className="container">
          <div style={{ display:'flex', alignItems:'center', justifyContent:'space-between', marginBottom:'1.75rem', flexWrap:'wrap', gap:'1rem' }}>
            <div>
              <div className="section-eyebrow" style={{ marginBottom:'.4rem' }}>Downloads</div>
              <h2 style={{ margin:0 }}>Official Documents &amp; Forms</h2>
            </div>
            {/* Category filter */}
            <div style={{ display:'flex', gap:'.4rem', flexWrap:'wrap' }}>
              {CATEGORIES.map(c => (
                <button key={c} onClick={() => setDocFilter(c)}
                  style={{
                    padding:'.35rem .85rem', borderRadius:20, fontSize:'.78rem', fontWeight:600, cursor:'pointer', border:'1.5px solid',
                    borderColor: docFilter===c ? 'var(--primary)' : 'var(--border)',
                    background:  docFilter===c ? 'var(--primary)' : '#fff',
                    color:       docFilter===c ? '#fff' : 'var(--text-secondary)',
                    transition:'all .15s',
                  }}>{c}</button>
              ))}
            </div>
          </div>

          <div style={{ display:'grid', gridTemplateColumns:'repeat(auto-fill,minmax(300px,1fr))', gap:'1.25rem' }}>
            {filteredDocs.map((doc, i) => (
              <div key={i} className="card animate-fade" style={{ padding:0, overflow:'hidden', animationDelay:`${i*0.05}s` }}>
                {/* Top accent bar */}
                <div style={{ height:4, background:doc.color }}/>
                <div style={{ padding:'1.5rem' }}>
                  {/* Category + icon row */}
                  <div style={{ display:'flex', alignItems:'center', justifyContent:'space-between', marginBottom:'1rem' }}>
                    <span style={{ fontSize:'.7rem', fontWeight:700, textTransform:'uppercase', letterSpacing:'.8px', color:doc.color, background:`${doc.color}15`, padding:'.2rem .65rem', borderRadius:6 }}>{doc.category}</span>
                    <div style={{ width:40, height:40, background:`${doc.color}12`, borderRadius:10, display:'flex', alignItems:'center', justifyContent:'center', color:doc.color }}>{doc.icon}</div>
                  </div>

                  <h4 style={{ fontSize:'.95rem', marginBottom:'.5rem', color:'var(--text)' }}>{doc.title}</h4>
                  <p style={{ fontSize:'.82rem', color:'var(--text-secondary)', lineHeight:1.7, marginBottom:'1.25rem' }}>{doc.desc}</p>

                  {/* Footer */}
                  <div style={{ display:'flex', alignItems:'center', justifyContent:'space-between', paddingTop:'1rem', borderTop:'1px solid var(--border)' }}>
                    <div style={{ display:'flex', alignItems:'center', gap:'.5rem' }}>
                      <span style={{ fontSize:'.7rem', fontWeight:700, textTransform:'uppercase', letterSpacing:'.5px', color:'var(--text-muted)', background:'var(--bg)', border:'1px solid var(--border)', padding:'.15rem .5rem', borderRadius:4 }}>PDF</span>
                      <span style={{ fontSize:'.75rem', color:'var(--text-muted)' }}>{doc.pages}</span>
                    </div>
                    <a
                      href={`/documents/${doc.filename}`}
                      download={doc.title}
                      style={{
                        display:'inline-flex', alignItems:'center', gap:'.4rem',
                        padding:'.4rem .9rem', borderRadius:7, fontSize:'.78rem', fontWeight:700,
                        background:'var(--primary)', color:'#fff', border:'none', cursor:'pointer', textDecoration:'none',
                        transition:'opacity .15s',
                      }}
                      onMouseOver={e=>e.currentTarget.style.opacity='.85'}
                      onMouseOut={e=>e.currentTarget.style.opacity='1'}
                    >
                      <Download size={13}/> Download
                    </a>
                  </div>
                </div>
              </div>
            ))}
          </div>
        </div>
      </section>

      {/* FAQ Section */}
      <section className="section" style={{ background:'#fff' }}>
        <div className="container" style={{ maxWidth:780 }}>
          <div style={{ textAlign:'center', marginBottom:'2.5rem' }}>
            <div className="section-eyebrow">Support</div>
            <h2>Frequently Asked Questions</h2>
            {search && (
              <p style={{ fontSize:'.875rem', color:'var(--text-muted)', marginTop:'.5rem' }}>
                Showing {filteredFaqs.length} result{filteredFaqs.length !== 1 ? 's' : ''} for "<strong>{search}</strong>"
              </p>
            )}
          </div>

          <div style={{ display:'flex', flexDirection:'column', gap:'.75rem' }}>
            {filteredFaqs.length === 0 ? (
              <div style={{ textAlign:'center', padding:'3rem', color:'var(--text-muted)' }}>
                <HelpCircle size={40} style={{ marginBottom:'1rem', opacity:.4 }}/>
                <p>No FAQs match your search. Try different keywords.</p>
              </div>
            ) : filteredFaqs.map((faq, i) => {
              const isOpen = openFaq === i;
              return (
                <div key={i} style={{ border:'1.5px solid', borderColor: isOpen ? 'var(--primary)' : 'var(--border)', borderRadius:12, overflow:'hidden', transition:'border-color .2s' }}>
                  <button
                    onClick={() => setOpenFaq(isOpen ? null : i)}
                    style={{
                      width:'100%', display:'flex', alignItems:'center', justifyContent:'space-between',
                      padding:'1.1rem 1.25rem', background: isOpen ? 'rgba(11,61,46,.04)' : '#fff',
                      border:'none', cursor:'pointer', textAlign:'left', gap:'1rem',
                      transition:'background .2s',
                    }}
                  >
                    <span style={{ fontSize:'.9rem', fontWeight:600, color: isOpen ? 'var(--primary)' : 'var(--text)', lineHeight:1.5 }}>{faq.q}</span>
                    <span style={{ color:'var(--primary)', flexShrink:0 }}>{isOpen ? <ChevronUp size={18}/> : <ChevronDown size={18}/>}</span>
                  </button>
                  {isOpen && (
                    <div style={{ padding:'0 1.25rem 1.25rem', borderTop:'1px solid var(--border)' }}>
                      <p style={{ fontSize:'.875rem', color:'var(--text-secondary)', lineHeight:1.8, margin:0, marginTop:'1rem' }}>{faq.a}</p>
                    </div>
                  )}
                </div>
              );
            })}
          </div>
        </div>
      </section>

      {/* Contact strip */}
      <section style={{ background:'var(--primary)', padding:'3rem 0', textAlign:'center' }}>
        <div className="container" style={{ maxWidth:520 }}>
          <h3 style={{ color:'#fff', marginBottom:'.6rem' }}>Still have questions?</h3>
          <p style={{ color:'rgba(255,255,255,.65)', marginBottom:'1.5rem', fontSize:'.9rem' }}>Send a support ticket and follow the reply on the Support page.</p>
          <a href="/support" className="btn btn-gold btn-lg" style={{ textDecoration:'none' }}>Contact Support</a>
        </div>
      </section>
    </div>
  );
};

export default InfoDesk;
