import React, { useState } from 'react';
import {
  Building2, Mail, Phone, MapPin, FileText, Banknote,
  CheckCircle2, Send, ArrowRight, AlertCircle
} from 'lucide-react';
import axios from 'axios';

const API = import.meta.env.VITE_API_URL;

const STEPS = ['Organisation Info', 'Contact Details', 'Program Details'];

const FOCUS_AREAS = ['Education', 'Health', 'Poverty Relief', 'Disaster Relief', 'Orphan Welfare', 'Other'];

const NGORegister = () => {
  const [step,    setStep]    = useState(1);
  const [loading, setLoading] = useState(false);
  const [success, setSuccess] = useState(false);
  const [error,   setError]   = useState('');

  const [form, setForm] = useState({
    name:'', registrationNumber:'', email:'', phone:'',
    address:'', focusArea:'Education', description:'', requiredAmount:''
  });

  const set = (k, v) => setForm(p => ({ ...p, [k]:v }));

  const handleSubmit = async (e) => {
    e.preventDefault();
    setLoading(true); setError('');
    try {
      await axios.post(`${API}/api/ngos`, form);
      setSuccess(true);
    } catch (err) {
      setError(err.response?.data?.message || 'Registration failed. Please try again.');
    } finally { setLoading(false); }
  };

  const reset = () => {
    setSuccess(false); setStep(1);
    setForm({ name:'', registrationNumber:'', email:'', phone:'', address:'', focusArea:'Education', description:'', requiredAmount:'' });
  };

  if (success) return (
    <div style={{ background:'var(--bg)', minHeight:'calc(100vh - 68px)', display:'flex', alignItems:'center', justifyContent:'center', padding:'2rem' }}>
      <div style={{ textAlign:'center', maxWidth:480 }}>
        <div style={{ width:72, height:72, background:'#dcfce7', borderRadius:'50%', display:'flex', alignItems:'center', justifyContent:'center', margin:'0 auto 1.5rem' }}>
          <CheckCircle2 size={36} color="#15803d"/>
        </div>
        <h2 style={{ color:'var(--text)', marginBottom:'.6rem' }}>Registration Submitted!</h2>
        <p style={{ color:'var(--text-muted)', lineHeight:1.7, marginBottom:'2rem', fontSize:'.9rem' }}>
          Your NGO registration has been received. Our admin team will review it and notify you at <strong>{form.email || 'your email'}</strong> within 2 business days.
        </p>
        <button onClick={reset} className="btn btn-primary">Register Another NGO</button>
      </div>
    </div>
  );

  return (
    <div className="animate-fade">

      {/* Header */}
      <section style={{ background:'var(--primary)', padding:'3.5rem 0' }}>
        <div className="container" style={{ maxWidth:660, textAlign:'center' }}>
          <div style={{ display:'inline-flex', alignItems:'center', gap:'.5rem', background:'rgba(201,162,39,.12)', border:'1px solid rgba(201,162,39,.25)', borderRadius:6, padding:'.3rem .9rem', marginBottom:'1rem' }}>
            <span style={{ fontSize:'.72rem', fontWeight:700, textTransform:'uppercase', letterSpacing:'1.5px', color:'#D4A827' }}>Partner Portal</span>
          </div>
          <h1 style={{ color:'#fff', margin:'0 0 .75rem', fontSize:'clamp(1.75rem,4vw,2.4rem)' }}>NGO Registration</h1>
          <p style={{ color:'rgba(255,255,255,.7)', fontSize:'.95rem', lineHeight:1.8 }}>
            Register your organisation to become a verified partner and receive Zakat fund disbursements.
          </p>
        </div>
      </section>

      {/* Stepper */}
      <div style={{ background:'#fff', borderBottom:'1px solid var(--border)', padding:'1.25rem 0' }}>
        <div className="container" style={{ maxWidth:600 }}>
          <div style={{ display:'flex', alignItems:'center', justifyContent:'center' }}>
            {STEPS.map((s, i) => {
              const active = step === i + 1;
              const done   = step > i + 1;
              return (
                <React.Fragment key={s}>
                  <div style={{ display:'flex', flexDirection:'column', alignItems:'center', gap:'.35rem' }}>
                    <div style={{
                      width:34, height:34, borderRadius:'50%', display:'flex', alignItems:'center', justifyContent:'center',
                      fontWeight:700, fontSize:'.82rem',
                      background: done ? '#15803d' : active ? 'var(--primary)' : 'var(--border)',
                      color: (done||active) ? '#fff' : 'var(--text-muted)',
                      transition:'all .2s',
                    }}>
                      {done ? <CheckCircle2 size={16}/> : i + 1}
                    </div>
                    <span style={{ fontSize:'.72rem', fontWeight: active ? 700 : 400, color: active ? 'var(--primary)' : 'var(--text-muted)', whiteSpace:'nowrap' }}>{s}</span>
                  </div>
                  {i < STEPS.length - 1 && (
                    <div style={{ flex:1, height:2, background: step > i + 1 ? '#15803d' : 'var(--border)', maxWidth:80, margin:'0 .5rem .9rem' }}/>
                  )}
                </React.Fragment>
              );
            })}
          </div>
        </div>
      </div>

      {/* Form */}
      <section className="section" style={{ background:'var(--bg)' }}>
        <div className="container" style={{ maxWidth:700 }}>
          <div className="card" style={{ padding:'2rem' }}>

            {error && (
              <div className="alert alert-error" style={{ marginBottom:'1.5rem' }}>
                <AlertCircle size={15} style={{ flexShrink:0 }}/> {error}
              </div>
            )}

            <form onSubmit={handleSubmit}>

              {/* Step 1 */}
              {step === 1 && (
                <div className="animate-fade">
                  <h3 style={{ fontSize:'1rem', fontWeight:700, color:'var(--text)', marginBottom:'1.5rem' }}>Organisation Information</h3>

                  <div className="form-group">
                    <label style={{ display:'flex', alignItems:'center', gap:'.4rem' }}><Building2 size={14}/> Organisation Name</label>
                    <input type="text" value={form.name} onChange={e=>set('name',e.target.value)} placeholder="e.g. Edhi Foundation" required/>
                  </div>
                  <div className="form-group">
                    <label style={{ display:'flex', alignItems:'center', gap:'.4rem' }}><FileText size={14}/> Registration Number</label>
                    <input type="text" value={form.registrationNumber} onChange={e=>set('registrationNumber',e.target.value)} placeholder="e.g. NGO-2023-001" required/>
                  </div>
                  <div className="form-group" style={{ marginBottom:0 }}>
                    <label style={{ display:'flex', alignItems:'center', gap:'.4rem' }}><FileText size={14}/> Focus Area</label>
                    <select value={form.focusArea} onChange={e=>set('focusArea',e.target.value)}>
                      {FOCUS_AREAS.map(f => <option key={f} value={f}>{f}</option>)}
                    </select>
                  </div>

                  <div style={{ display:'flex', justifyContent:'flex-end', marginTop:'1.75rem' }}>
                    <button type="button" onClick={() => setStep(2)} disabled={!form.name||!form.registrationNumber} className="btn btn-primary" style={{ opacity:(!form.name||!form.registrationNumber)?.6:1 }}>
                      Next <ArrowRight size={16}/>
                    </button>
                  </div>
                </div>
              )}

              {/* Step 2 */}
              {step === 2 && (
                <div className="animate-fade">
                  <h3 style={{ fontSize:'1rem', fontWeight:700, color:'var(--text)', marginBottom:'1.5rem' }}>Contact Details</h3>

                  <div className="form-group">
                    <label style={{ display:'flex', alignItems:'center', gap:'.4rem' }}><Mail size={14}/> Email Address</label>
                    <input type="email" value={form.email} onChange={e=>set('email',e.target.value)} placeholder="ngo@example.com" required/>
                  </div>
                  <div className="form-group">
                    <label style={{ display:'flex', alignItems:'center', gap:'.4rem' }}><Phone size={14}/> Phone Number</label>
                    <input type="tel" value={form.phone} onChange={e=>set('phone',e.target.value)} placeholder="03xx-xxxxxxx" required/>
                  </div>
                  <div className="form-group" style={{ marginBottom:0 }}>
                    <label style={{ display:'flex', alignItems:'center', gap:'.4rem' }}><MapPin size={14}/> Physical Address</label>
                    <input type="text" value={form.address} onChange={e=>set('address',e.target.value)} placeholder="Street, City, Province" required/>
                  </div>

                  <div style={{ display:'flex', justifyContent:'space-between', marginTop:'1.75rem' }}>
                    <button type="button" onClick={() => setStep(1)} className="btn btn-secondary">Back</button>
                    <button type="button" onClick={() => setStep(3)} disabled={!form.email||!form.phone||!form.address} className="btn btn-primary" style={{ opacity:(!form.email||!form.phone||!form.address)?.6:1 }}>
                      Next <ArrowRight size={16}/>
                    </button>
                  </div>
                </div>
              )}

              {/* Step 3 */}
              {step === 3 && (
                <div className="animate-fade">
                  <h3 style={{ fontSize:'1rem', fontWeight:700, color:'var(--text)', marginBottom:'1.5rem' }}>Program Details</h3>

                  <div className="form-group">
                    <label style={{ display:'flex', alignItems:'center', gap:'.4rem' }}><FileText size={14}/> Mission &amp; Description</label>
                    <textarea
                      value={form.description} onChange={e=>set('description',e.target.value)}
                      placeholder="Describe your NGO's mission, ongoing programs, and expected impact…"
                      required rows={5} style={{ resize:'vertical' }}
                    />
                  </div>
                  <div className="form-group" style={{ marginBottom:0 }}>
                    <label style={{ display:'flex', alignItems:'center', gap:'.4rem' }}><Banknote size={14}/> Estimated Funds Required (PKR)</label>
                    <input type="number" min="0" value={form.requiredAmount} onChange={e=>set('requiredAmount',e.target.value)} placeholder="e.g. 500000" required/>
                  </div>

                  <div style={{ display:'flex', justifyContent:'space-between', marginTop:'1.75rem' }}>
                    <button type="button" onClick={() => setStep(2)} className="btn btn-secondary">Back</button>
                    <button type="submit" disabled={loading||!form.description||!form.requiredAmount} className="btn btn-primary"
                      style={{ opacity:(loading||!form.description||!form.requiredAmount)?.6:1 }}>
                      {loading ? 'Submitting…' : <><Send size={15}/> Submit Registration</>}
                    </button>
                  </div>
                </div>
              )}

            </form>
          </div>
        </div>
      </section>
    </div>
  );
};

export default NGORegister;
