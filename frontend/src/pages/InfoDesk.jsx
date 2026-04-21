import React, { useState } from 'react';
import {
  HelpCircle, FileText, Download, ChevronDown, ChevronUp,
  BookOpen, Shield, Users, Clipboard, Search
} from 'lucide-react';

const FAQS = [
  {
    q: 'How is Zakat calculated on the platform?',
    a: "We use live gold and silver market prices to determine the Nisab threshold. You enter your total zakatable assets (cash, gold, silver, business inventory) minus liabilities. If your net worth exceeds the Nisab, 2.5% is your Zakat due. The calculation updates in real-time as you type.",
  },
  {
    q: 'What is the Nisab threshold and how is it set?',
    a: 'Nisab is the minimum wealth a Muslim must possess before Zakat becomes obligatory. It equals the value of 612.36 grams of silver (approx.) or 87.48 grams of gold. Our system fetches live metal prices daily and automatically applies the silver standard, which is more commonly used in Pakistan.',
  },
  {
    q: 'Is my personal and financial data secure?',
    a: 'Yes. All communications are encrypted over HTTPS/TLS. Passwords are hashed using bcrypt. Payment processing is handled entirely by Stripe — we never store card numbers. Your financial data is only used for Zakat calculation and is never shared with third parties.',
  },
  {
    q: 'How can I track my donation after payment?',
    a: "After a successful Stripe payment, you're redirected to a receipt page showing donation amount, cause, transaction ID, and timestamp. You can also view all past donations on your account dashboard. A PDF receipt is downloadable directly from the success page.",
  },
  {
    q: 'What documents are required to apply for Zakat aid?',
    a: 'Required: CNIC (front and back scan). Supporting documents vary by scheme — medical records for Health Compassion, school enrolment letters for Education Endowment, and business registration for Economic Spark. Upload PDF, JPEG, or PNG files up to 5 MB each.',
  },
  {
    q: 'How long does application verification take?',
    a: 'Standard applications are reviewed within 3–5 business days. Complex cases (e.g. requiring field verification) may take up to 10 days. You receive email updates at each stage: Received, Under Review, Approved/Rejected. Login to your dashboard to track status in real-time.',
  },
  {
    q: 'How do I register as an NGO partner?',
    a: 'Create an account with the "NGO" role. After login, fill in the NGO registration form with your organisation name, registration number, address, and mission description. Our admin team reviews submissions within 2 business days and activates approved NGOs on the platform.',
  },
  {
    q: 'Which Zakat categories (asnaf) does the platform support?',
    a: 'We currently cover four of the eight Quranic asnaf: Al-Fuqara (the poor), Al-Masakin (the needy), Al-Gharimin (those in debt), and Fi Sabilillah (in the way of Allah — education & healthcare). All distributions are reviewed by our Shari\'ah compliance board.',
  },
];

const DOCS = [
  {
    title: 'Zakat Eligibility Guide',
    desc: 'Complete guide on nisab thresholds, asset categories, and Shari\'ah-compliant calculation methodology.',
    category: 'Guidelines',
    pages: '12 pages',
    icon: <BookOpen size={22}/>,
    color: 'var(--primary)',
    filename: 'zakat-eligibility-guide.pdf',
  },
  {
    title: 'Application Form — Education',
    desc: 'Printable form for Knowledge Endowment program. Attach with CNIC copy and school enrolment proof.',
    category: 'Forms',
    pages: '4 pages',
    icon: <Clipboard size={22}/>,
    color: '#1d4ed8',
    filename: 'application-form-education.pdf',
  },
  {
    title: 'Donation Tax Receipt Info',
    desc: 'Tax documentation guidance for Zakat donations. Includes FBR-compliant receipt format explanation.',
    category: 'Finance',
    pages: '3 pages',
    icon: <FileText size={22}/>,
    color: '#7c3aed',
    filename: 'donation-tax-receipt.pdf',
  },
  {
    title: 'NGO Partnership Guidelines',
    desc: 'Registration requirements, onboarding checklist, and compliance standards for NGO partner organisations.',
    category: 'NGO',
    pages: '8 pages',
    icon: <Users size={22}/>,
    color: '#b45309',
    filename: 'ngo-guidelines.pdf',
  },
  {
    title: "Donor's Rights Charter",
    desc: 'Your rights as a donor: transparency obligations, refund policy, and Shari\'ah audit access rights.',
    category: 'Guidelines',
    pages: '5 pages',
    icon: <Shield size={22}/>,
    color: '#0f766e',
    filename: 'donor-rights-charter.pdf',
  },
  {
    title: 'Application Form — Medical',
    desc: 'Health Compassion program form. Attach medical prescriptions, hospital invoices, and CNIC.',
    category: 'Forms',
    pages: '4 pages',
    icon: <Clipboard size={22}/>,
    color: '#b91c1c',
    filename: 'application-form-medical.pdf',
  },
];

const CATEGORIES = ['All', 'Guidelines', 'Forms', 'Finance', 'NGO'];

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
            Guides, forms, and answers for every stage of your Zakat journey.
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
                      <p style={{ fontSize:'.875rem', color:'var(--text-secondary)', lineHeight:1.8, marginTop:'1rem', margin:0, marginTop:'1rem' }}>{faq.a}</p>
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
          <p style={{ color:'rgba(255,255,255,.65)', marginBottom:'1.5rem', fontSize:'.9rem' }}>Our support team responds within one business day.</p>
          <a href="/support" className="btn btn-gold btn-lg" style={{ textDecoration:'none' }}>Contact Support</a>
        </div>
      </section>
    </div>
  );
};

export default InfoDesk;
