import React, { useState, useEffect } from 'react';
import {
  Heart, CreditCard, Calculator, ArrowRight, CheckCircle2,
  AlertCircle, Shield, Eye, BarChart2, UserX
} from 'lucide-react';
import { Link, useLocation, useNavigate } from 'react-router-dom';
import axios from 'axios';
import { authConfig, getUser } from '../lib/api';

const API = import.meta.env.VITE_API_URL || '';

const CAUSES = [
  'General Pool (Smart Zakat)',
  'Education Endowment',
  'Health Compassion',
  'Economic Spark (Micro-loans)',
  'Emergency Relief',
  'Clean Water Initiative',
  'Orphan Welfare',
];

const QUICK_AMOUNTS = [5000, 10000, 25000, 50000];

const WHY = [
  { icon:<Shield size={18}/>,   text:'Card details are handled by Stripe' },
  { icon:<Eye size={18}/>,      text:'A timeline for every donation' },
  { icon:<BarChart2 size={18}/>,text:'PDF receipt you can download' },
  { icon:<UserX size={18}/>,    text:'Option to give anonymously' },
];

const Donation = () => {
  const location = useLocation();
  const navigate  = useNavigate();

  const [step,        setStep]        = useState(1);
  const [amount,      setAmount]      = useState(() => String(location.state?.calculatedAmount || ''));
  const [cause,       setCause]       = useState(CAUSES[0]);
  const [source,      setSource]      = useState('');
  const [isAnonymous, setIsAnonymous] = useState(false);
  const [loading,     setLoading]     = useState(false);
  const [error,       setError]       = useState('');

  const [mode, setMode] = useState(null);
  const user = getUser();

  useEffect(() => {
    axios.get(`${API}/api/donations/config`).then(r => setMode(r.data.mode)).catch(() => {});
  }, []);

  const handleCheckout = async () => {
    if (!amount || Number(amount) < 100) { setError('Minimum donation is PKR 100.'); return; }
    setLoading(true); setError('');
    try {
      const res = await axios.post(`${API}/api/donations/create-checkout-session`, {
        amount:      Number(amount),
        cause,
        sourceOfIncome: source,
        isAnonymous,
      }, user ? authConfig() : undefined);
      window.location.href = res.data.url;
    } catch (err) {
      setError(err.response?.data?.message || 'Payment initiation failed. Please try again.');
    } finally { setLoading(false); }
  };

  return (
    <div className="animate-fade">

      {/* Header */}
      <section style={{ background:'var(--primary)', padding:'3.5rem 0' }}>
        <div className="container" style={{ maxWidth:640, textAlign:'center' }}>
          <div style={{ display:'inline-flex', alignItems:'center', gap:'.5rem', background:'rgba(201,162,39,.12)', border:'1px solid rgba(201,162,39,.25)', borderRadius:6, padding:'.3rem .9rem', marginBottom:'1rem' }}>
            <span style={{ fontSize:'.72rem', fontWeight:700, textTransform:'uppercase', letterSpacing:'1.5px', color:'#D4A827' }}>Secure Checkout</span>
          </div>
          <h1 style={{ color:'#fff', margin:'0 0 .75rem', fontSize:'clamp(1.75rem,4vw,2.4rem)' }}>Fulfil Your Zakat Obligation</h1>
          <p style={{ color:'rgba(255,255,255,.7)', fontSize:'.95rem', lineHeight:1.8 }}>
            Choose a cause and an amount. Log in first if you want to track the donation.
          </p>
        </div>
      </section>

      {/* Body */}
      <section className="section" style={{ background:'var(--bg)' }}>
        <div className="container" style={{ maxWidth:960 }}>
          <div className="split-layout">

            {/* ---- Form card ---- */}
            <div className="card" style={{ padding:'2rem' }}>

              {/* Step indicator */}
              <div style={{ display:'flex', alignItems:'center', gap:'.75rem', marginBottom:'2rem' }}>
                {['Donation Details','Payment'].map((label, idx) => {
                  const active = step === idx + 1;
                  const done   = step > idx + 1;
                  return (
                    <React.Fragment key={label}>
                      <div style={{ display:'flex', alignItems:'center', gap:'.5rem' }}>
                        <div style={{ width:28, height:28, borderRadius:'50%', background: (active||done) ? 'var(--primary)' : 'var(--border)', color: (active||done) ? '#fff' : 'var(--text-muted)', display:'flex', alignItems:'center', justifyContent:'center', fontSize:'.75rem', fontWeight:700, transition:'all .2s' }}>
                          {done ? <CheckCircle2 size={14}/> : idx+1}
                        </div>
                        <span style={{ fontSize:'.82rem', fontWeight: active ? 700 : 400, color: active ? 'var(--text)' : 'var(--text-muted)' }}>{label}</span>
                      </div>
                      {idx === 0 && <div style={{ flex:1, height:2, background:'var(--border)' }}/>}
                    </React.Fragment>
                  );
                })}
              </div>

              {mode === 'demo' && <div className="alert alert-warning"><AlertCircle size={16}/> Demo mode: no card is charged and no money moves.</div>}
              {mode === 'disabled' && <div className="alert alert-warning"><AlertCircle size={16}/> Online payments are not configured on this server.</div>}
              {!user && <div className="alert alert-info"><AlertCircle size={16}/> <span>You are donating as a guest. <Link to="/login">Log in</Link> to keep it in your donation history.</span></div>}

              {/* Step 1 */}
              {step === 1 && (
                <div>
                  <div className="form-group">
                    <label>Select Cause</label>
                    <select value={cause} onChange={e => setCause(e.target.value)}>
                      {CAUSES.map(c => <option key={c} value={c}>{c}</option>)}
                    </select>
                  </div>

                  <div className="form-group">
                    <label>Amount (PKR)</label>
                    <div style={{ display:'flex', gap:'.5rem', flexWrap:'wrap', marginBottom:'.6rem' }}>
                      {QUICK_AMOUNTS.map(a => (
                        <button key={a} type="button" onClick={() => setAmount(String(a))}
                          style={{
                            padding:'.35rem .85rem', borderRadius:20, fontSize:'.78rem', fontWeight:600, cursor:'pointer', border:'1.5px solid',
                            borderColor: amount===String(a) ? 'var(--primary)' : 'var(--border)',
                            background:  amount===String(a) ? 'rgba(11,61,46,.06)' : '#fff',
                            color:       amount===String(a) ? 'var(--primary)' : 'var(--text-secondary)',
                            transition:'all .15s',
                          }}>
                          {a.toLocaleString()}
                        </button>
                      ))}
                    </div>
                    <div style={{ position:'relative' }}>
                      <span style={{ position:'absolute', left:'.9rem', top:'50%', transform:'translateY(-50%)', fontSize:'.8rem', fontWeight:700, color:'var(--text-muted)', pointerEvents:'none' }}>PKR</span>
                      <input type="number" min="100" value={amount} onChange={e => setAmount(e.target.value)} placeholder="Enter custom amount" style={{ paddingLeft:'3.2rem' }}/>
                    </div>
                  </div>

                  <button
                    onClick={() => {
                      if (!amount || Number(amount) < 100) { setError('Minimum donation is PKR 100.'); return; }
                      setError(''); setStep(2);
                    }}
                    className="btn btn-primary btn-block btn-lg"
                    style={{ marginTop:'.5rem' }}
                  >
                    Continue to Payment <ArrowRight size={17}/>
                  </button>
                  {error && <p style={{ color:'var(--error)', fontSize:'.82rem', marginTop:'.75rem', textAlign:'center' }}>{error}</p>}
                </div>
              )}

              {/* Step 2 */}
              {step === 2 && (
                <div>
                  <div className="form-group">
                    <label>Source of Funds</label>
                    <input
                      type="text" value={source} onChange={e => setSource(e.target.value)}
                      placeholder="e.g. Salary, Business, Savings"
                    />
                    <p style={{ fontSize:'.75rem', color:'var(--text-muted)', marginTop:'.35rem' }}>Optional, for your own records.</p>
                  </div>

                  {/* Anonymous toggle */}
                  <div style={{ display:'flex', alignItems:'center', gap:'.75rem', padding:'.85rem 1rem', background: isAnonymous ? 'rgba(201,162,39,.08)' : 'var(--bg)', border:`1.5px solid ${isAnonymous ? '#D4A827' : 'var(--border)'}`, borderRadius:10, marginBottom:'1.25rem', cursor:'pointer', transition:'all .15s' }}
                    onClick={() => setIsAnonymous(p => !p)}>
                    <div style={{ width:20, height:20, borderRadius:5, border:`2px solid ${isAnonymous ? '#D4A827' : 'var(--border)'}`, background: isAnonymous ? '#D4A827' : '#fff', display:'flex', alignItems:'center', justifyContent:'center', flexShrink:0, transition:'all .15s' }}>
                      {isAnonymous && <CheckCircle2 size={13} color="#fff" strokeWidth={3}/>}
                    </div>
                    <div>
                      <p style={{ margin:0, fontSize:'.85rem', fontWeight:600, color: isAnonymous ? '#92400e' : 'var(--text)' }}>Donate Anonymously</p>
                      <p style={{ margin:0, fontSize:'.75rem', color:'var(--text-muted)' }}>Your name will appear as "Anonymous" in public records</p>
                    </div>
                  </div>

                  {/* Order summary */}
                  <div style={{ background:'var(--bg)', border:'1.5px solid var(--border)', borderRadius:12, padding:'1.25rem', marginBottom:'1.5rem' }}>
                    <p style={{ fontSize:'.75rem', fontWeight:700, textTransform:'uppercase', letterSpacing:'.8px', color:'var(--text-muted)', marginBottom:'.75rem' }}>Order Summary</p>
                    <div style={{ display:'flex', justifyContent:'space-between', marginBottom:'.5rem', fontSize:'.875rem' }}>
                      <span style={{ color:'var(--text-secondary)' }}>Cause</span>
                      <span style={{ fontWeight:600, color:'var(--text)' }}>{cause}</span>
                    </div>
                    <div style={{ display:'flex', justifyContent:'space-between', paddingTop:'.65rem', borderTop:'1px solid var(--border)' }}>
                      <span style={{ fontWeight:700 }}>Total</span>
                      <span style={{ fontWeight:800, color:'var(--primary)', fontSize:'1.1rem' }}>PKR {Number(amount).toLocaleString()}</span>
                    </div>
                  </div>

                  {/* Payment method badge */}
                  <div style={{ display:'flex', alignItems:'center', gap:'.75rem', padding:'.85rem 1rem', background:'rgba(11,61,46,.04)', border:'1.5px solid var(--primary)', borderRadius:10, marginBottom:'1.5rem' }}>
                    <CreditCard size={18} color="var(--primary)"/>
                    <div>
                      <p style={{ margin:0, fontSize:'.82rem', fontWeight:700, color:'var(--primary)' }}>Stripe Secure Checkout</p>
                      <p style={{ margin:0, fontSize:'.75rem', color:'var(--text-muted)' }}>Debit and credit cards</p>
                    </div>
                  </div>

                  {error && (
                    <div className="alert alert-error" style={{ marginBottom:'1rem' }}>
                      <AlertCircle size={14} style={{ flexShrink:0 }}/> {error}
                    </div>
                  )}

                  <button onClick={handleCheckout} disabled={loading || mode === 'disabled'} className="btn btn-gold btn-block btn-lg">
                    {loading ? 'Please wait…' : <><Heart size={16}/> Complete Donation</>}
                  </button>
                  <button onClick={() => setStep(1)} style={{ width:'100%', marginTop:'.75rem', background:'none', border:'none', cursor:'pointer', color:'var(--text-muted)', fontSize:'.875rem' }}>
                    ← Go Back
                  </button>
                </div>
              )}
            </div>

            {/* ---- Sidebar ---- */}
            <div style={{ display:'flex', flexDirection:'column', gap:'1rem' }}>

              {/* Calculator CTA */}
              <div className="card" style={{ padding:'1.5rem', borderLeft:'4px solid #D4A827' }}>
                <div style={{ display:'flex', alignItems:'center', gap:'.65rem', marginBottom:'.75rem' }}>
                  <Calculator size={18} color="var(--primary)"/>
                  <h4 style={{ margin:0, fontSize:'.9rem' }}>Not sure how much?</h4>
                </div>
                <p style={{ color:'var(--text-muted)', fontSize:'.82rem', lineHeight:1.6, marginBottom:'1rem' }}>
                  Use our Zakat calculator to find your exact obligation against the nisab threshold.
                </p>
                <button onClick={() => navigate('/calculator')} className="btn btn-primary" style={{ width:'100%', justifyContent:'center' }}>
                  Open Calculator
                </button>
              </div>

              {/* Why donate */}
              <div className="card" style={{ padding:'1.5rem' }}>
                <h4 style={{ fontSize:'.9rem', marginBottom:'1rem' }}>Why donate with us?</h4>
                <div style={{ display:'flex', flexDirection:'column', gap:'.75rem' }}>
                  {WHY.map((w, i) => (
                    <div key={i} style={{ display:'flex', alignItems:'center', gap:'.65rem' }}>
                      <div style={{ width:32, height:32, background:'rgba(11,61,46,.08)', borderRadius:8, display:'flex', alignItems:'center', justifyContent:'center', color:'var(--primary)', flexShrink:0 }}>{w.icon}</div>
                      <span style={{ fontSize:'.82rem', color:'var(--text-secondary)' }}>{w.text}</span>
                    </div>
                  ))}
                </div>
              </div>

            </div>
          </div>
        </div>
      </section>
    </div>
  );
};

export default Donation;
