import React from 'react';
import { GraduationCap, HeartPulse, Home, Coins, Briefcase, Users, Droplets, Wheat } from 'lucide-react';

const PROGRAMS = [
  {
    icon: <GraduationCap size={22}/>,
    title: 'Education Endowment',
    category: 'Education',
    desc: 'Sponsoring school and university fees, uniforms, books, and digital learning tools for underprivileged students across Pakistan.',
    beneficiaries: '2,400+',
    coverage: 'Nationwide',
    img: 'https://images.unsplash.com/photo-1427504494785-3a9ca7044f45?w=600&q=75&fit=crop',
  },
  {
    icon: <HeartPulse size={22}/>,
    title: 'Health Compassion',
    category: 'Healthcare',
    desc: 'Subsidised medical treatments, surgical procedures, and life-saving medications for families who cannot afford essential healthcare.',
    beneficiaries: '1,800+',
    coverage: 'Punjab · KPK',
    img: 'https://images.unsplash.com/photo-1576091160399-112ba8d25d1d?w=600&q=75&fit=crop',
  },
  {
    icon: <Home size={22}/>,
    title: 'Shelter & Rehabilitation',
    category: 'Housing',
    desc: 'Emergency shelter support, flood-relief housing reconstruction, and home repairs for earthquake and disaster-affected families.',
    beneficiaries: '900+',
    coverage: 'Flood Zones',
    img: 'https://images.unsplash.com/photo-1558618666-fcd25c85cd64?w=600&q=75&fit=crop',
  },
  {
    icon: <Coins size={22}/>,
    title: 'Economic Spark',
    category: 'Livelihood',
    desc: 'Interest-free micro-loan disbursement to enable small businesses, handicraft enterprises, and agricultural ventures in rural areas.',
    beneficiaries: '1,200+',
    coverage: 'Rural Districts',
    img: 'https://images.unsplash.com/photo-1556742049-0cfed4f6a45d?w=600&q=75&fit=crop',
  },
  {
    icon: <Briefcase size={22}/>,
    title: 'Vocational Training',
    category: 'Skills',
    desc: 'Short-course technical and vocational training in IT, tailoring, welding, and plumbing to improve long-term employability.',
    beneficiaries: '600+',
    coverage: 'Urban Centres',
    img: 'https://images.unsplash.com/photo-1504384308090-c894fdcc538d?w=600&q=75&fit=crop',
  },
  {
    icon: <Droplets size={22}/>,
    title: 'Clean Water Initiative',
    category: 'Infrastructure',
    desc: 'Installation of hand pumps, water filtration plants, and sanitation facilities in drought-affected and underserved communities.',
    beneficiaries: '3,000+',
    coverage: 'Sindh · Balochistan',
    img: 'https://images.unsplash.com/photo-1544551763-46a013bb70d5?w=600&q=75&fit=crop',
  },
  {
    icon: <Wheat size={22}/>,
    title: 'Food Security',
    category: 'Nutrition',
    desc: 'Monthly ration distribution, Ramadan food packages, and agricultural support for subsistence farmers and daily-wage workers.',
    beneficiaries: '5,000+',
    coverage: 'All Provinces',
    img: 'https://images.unsplash.com/photo-1490645935967-10de6ba17061?w=600&q=75&fit=crop',
  },
  {
    icon: <Users size={22}/>,
    title: 'Orphan Welfare',
    category: 'Child Support',
    desc: 'Comprehensive care packages for orphaned children including education, healthcare, clothing, and supervised foster arrangements.',
    beneficiaries: '450+',
    coverage: 'Nationwide',
    img: 'https://images.unsplash.com/photo-1488521787991-ed7bbaae773c?w=600&q=75&fit=crop',
  },
];

const Programs = () => (
  <div className="animate-fade">

    {/* Page Header */}
    <section style={{ background:'var(--primary)', padding:'4rem 0 3.5rem' }}>
      <div className="container" style={{ maxWidth:620, textAlign:'center' }}>
        <div style={{ display:'inline-flex', alignItems:'center', gap:'.5rem', background:'rgba(201,162,39,.12)', border:'1px solid rgba(201,162,39,.25)', borderRadius:6, padding:'.3rem .9rem', marginBottom:'1rem' }}>
          <span style={{ fontSize:'.72rem', fontWeight:700, textTransform:'uppercase', letterSpacing:'1.5px', color:'#D4A827' }}>Zakat Distribution</span>
        </div>
        <h1 style={{ color:'#fff', marginBottom:'1rem', fontSize:'clamp(1.75rem,4vw,2.5rem)' }}>Our Programs</h1>
        <p style={{ color:'rgba(255,255,255,.7)', fontSize:'1rem', lineHeight:1.8 }}>
          Zakat funds are channelled into eight carefully verified programs covering education, healthcare, livelihood, and emergency relief.
        </p>
      </div>
    </section>

    {/* Programs Grid */}
    <section className="section" style={{ background:'var(--bg)' }}>
      <div className="container">
        <div className="grid grid-4" style={{ gap:'1.25rem' }}>
          {PROGRAMS.map((p, i) => (
            <div key={i} className="card animate-fade" style={{ padding:0, overflow:'hidden', display:'flex', flexDirection:'column', animationDelay:`${i*0.06}s` }}>
              {/* Card image */}
              <div style={{ position:'relative', height:160, flexShrink:0 }}>
                <img src={p.img} alt={p.title} loading="lazy"
                  style={{ width:'100%', height:'100%', objectFit:'cover', objectPosition:'center' }}/>
                {/* Dark overlay */}
                <div style={{ position:'absolute', inset:0, background:'rgba(11,26,20,.45)' }}/>
                {/* Category + icon overlay */}
                <div style={{ position:'absolute', bottom:'.75rem', left:'.9rem', display:'flex', alignItems:'center', gap:'.5rem' }}>
                  <div style={{ width:36, height:36, background:'rgba(11,61,46,.85)', borderRadius:9, display:'flex', alignItems:'center', justifyContent:'center', color:'#D4A827', border:'1.5px solid rgba(201,162,39,.3)' }}>
                    {p.icon}
                  </div>
                  <span style={{ fontSize:'.68rem', fontWeight:700, textTransform:'uppercase', letterSpacing:'.8px', color:'#D4A827', background:'rgba(11,26,20,.7)', padding:'.15rem .55rem', borderRadius:5 }}>
                    {p.category}
                  </span>
                </div>
              </div>

              {/* Card body */}
              <div style={{ padding:'1.25rem', flex:1, display:'flex', flexDirection:'column' }}>
                <h4 style={{ fontSize:'.95rem', marginBottom:'.5rem', color:'var(--text)' }}>{p.title}</h4>
                <p style={{ fontSize:'.8rem', color:'var(--text-secondary)', lineHeight:1.75, marginBottom:'1rem', flex:1 }}>{p.desc}</p>

                {/* Stats */}
                <div style={{ display:'flex', justifyContent:'space-between', paddingTop:'.85rem', borderTop:'1px solid var(--border)' }}>
                  <div>
                    <div style={{ fontSize:'.68rem', color:'var(--text-muted)', marginBottom:2 }}>Beneficiaries</div>
                    <div style={{ fontWeight:700, fontSize:'.85rem', color:'var(--primary)' }}>{p.beneficiaries}</div>
                  </div>
                  <div style={{ textAlign:'right' }}>
                    <div style={{ fontSize:'.68rem', color:'var(--text-muted)', marginBottom:2 }}>Coverage</div>
                    <div style={{ fontWeight:600, fontSize:'.78rem', color:'var(--text-secondary)' }}>{p.coverage}</div>
                  </div>
                </div>
              </div>
            </div>
          ))}
        </div>
      </div>
    </section>

    {/* Bottom note */}
    <section style={{ background:'#fff', borderTop:'1px solid var(--border)', padding:'3rem 0', textAlign:'center' }}>
      <div className="container" style={{ maxWidth:560 }}>
        <span className="gold-bar" style={{ margin:'0 auto 1.25rem' }}/>
        <h3 style={{ marginBottom:'.75rem' }}>100% Zakat-Compliant Distribution</h3>
        <p style={{ color:'var(--text-secondary)', fontSize:'.875rem', lineHeight:1.8 }}>
          All programs are reviewed by our Shari'ah compliance board to ensure distributions align with the eight eligible Zakat categories defined in the Quran (Surah At-Tawbah 9:60).
        </p>
      </div>
    </section>
  </div>
);

export default Programs;
