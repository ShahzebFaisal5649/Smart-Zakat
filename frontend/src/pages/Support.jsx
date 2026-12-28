import React, { useState, useEffect } from 'react';
import {
  MessageSquare, Send, CheckCircle2, AlertCircle,
  HelpCircle, Clock, Headphones
} from 'lucide-react';
import { Link } from 'react-router-dom';
import axios from 'axios';
import { authConfig, getUser } from '../lib/api';

const API = import.meta.env.VITE_API_URL || '';

const CATEGORIES = ['general', 'technical', 'donation', 'application'];
const PRIORITIES  = ['low', 'medium', 'high', 'urgent'];

const PRIORITY_COLORS = {
  low:    { color:'#15803d', bg:'#dcfce7' },
  medium: { color:'#92400e', bg:'#fef3c7' },
  high:   { color:'#b45309', bg:'#ffedd5' },
  urgent: { color:'#b91c1c', bg:'#fee2e2' },
};

const INFO_TILES = [
  { icon:<Clock size={20}/>,      title:'Track replies',  desc:'Admin responses appear below your tickets' },
  { icon:<Headphones size={20}/>, title:'Login required', desc:'So replies reach the right person' },
];

const Support = () => {
  const [form,    setForm]    = useState({ subject:'', description:'', category:'general', priority:'medium' });
  const [loading, setLoading] = useState(false);
  const [success, setSuccess] = useState(false);
  const [error,   setError]   = useState('');

  const set = (k, v) => setForm(p => ({ ...p, [k]:v }));
  const [tickets, setTickets] = useState([]);

  useEffect(() => {
    if (!getUser() || success) return;
    axios.get(`${API}/api/tickets/my`, authConfig()).then(r => setTickets(r.data)).catch(() => {});
  }, [success]);

  const handleSubmit = async (e) => {
    e.preventDefault();
    if (!form.subject.trim() || !form.description.trim()) { setError('Subject and description are required.'); return; }
    setLoading(true); setError('');
    try {
      const user = JSON.parse(localStorage.getItem('user'));
      if (!user) { setError('Please log in to submit a support ticket.'); setLoading(false); return; }
      await axios.post(`${API}/api/tickets`, form, { headers:{ Authorization:`Bearer ${user.token}` } });
      setSuccess(true);
      setForm({ subject:'', description:'', category:'general', priority:'medium' });
    } catch (err) {
      setError(err.response?.data?.message || 'Failed to submit. Please try again.');
    } finally { setLoading(false); }
  };

  if (success) return (
    <div style={{ background:'var(--bg)', minHeight:'calc(100vh - 68px)', display:'flex', alignItems:'center', justifyContent:'center', padding:'2rem' }}>
      <div style={{ textAlign:'center', maxWidth:440 }}>
        <div style={{ width:72, height:72, background:'#dcfce7', borderRadius:'50%', display:'flex', alignItems:'center', justifyContent:'center', margin:'0 auto 1.5rem' }}>
          <CheckCircle2 size={36} color="#15803d"/>
        </div>
        <h2 style={{ color:'var(--text)', marginBottom:'.6rem' }}>Ticket Submitted!</h2>
        <p style={{ color:'var(--text-muted)', lineHeight:1.7, marginBottom:'2rem', fontSize:'.9rem' }}>
          Your support ticket has been received. You can follow the replies on this page.
        </p>
        <div style={{ display:'flex', gap:'1rem', justifyContent:'center', flexWrap:'wrap' }}>
          <button onClick={() => setSuccess(false)} className="btn btn-primary">New Ticket</button>
          <Link to="/" className="btn btn-secondary" style={{ textDecoration:'none' }}>Go Home</Link>
        </div>
      </div>
    </div>
  );

  return (
    <div className="animate-fade">

      {/* Header */}
      <section style={{ background:'var(--primary)', padding:'3.5rem 0' }}>
        <div className="container" style={{ maxWidth:680, textAlign:'center' }}>
          <div style={{ display:'inline-flex', alignItems:'center', gap:'.5rem', background:'rgba(201,162,39,.12)', border:'1px solid rgba(201,162,39,.25)', borderRadius:6, padding:'.3rem .9rem', marginBottom:'1rem' }}>
            <span style={{ fontSize:'.72rem', fontWeight:700, textTransform:'uppercase', letterSpacing:'1.5px', color:'#D4A827' }}>Help &amp; Support</span>
          </div>
          <h1 style={{ color:'#fff', margin:'0 0 .75rem', fontSize:'clamp(1.75rem,4vw,2.4rem)' }}>Support Centre</h1>
          <p style={{ color:'rgba(255,255,255,.7)', fontSize:'.95rem', lineHeight:1.8 }}>
            Submit a ticket and follow the admin&apos;s replies here.
          </p>
        </div>
      </section>

      {/* Info tiles */}
      <div style={{ background:'#fff', borderBottom:'1px solid var(--border)' }}>
        <div className="container">
          <div style={{ display:'flex', justifyContent:'center', gap:'0', flexWrap:'wrap' }}>
            {INFO_TILES.map((t, i) => (
              <div key={i} style={{ display:'flex', alignItems:'center', gap:'.75rem', padding:'1rem 1.75rem', borderRight: i < INFO_TILES.length - 1 ? '1px solid var(--border)' : 'none' }}>
                <div style={{ width:38, height:38, background:'rgba(11,61,46,.08)', borderRadius:10, display:'flex', alignItems:'center', justifyContent:'center', color:'var(--primary)', flexShrink:0 }}>{t.icon}</div>
                <div>
                  <p style={{ margin:0, fontSize:'.78rem', fontWeight:700, color:'var(--text)' }}>{t.title}</p>
                  <p style={{ margin:0, fontSize:'.75rem', color:'var(--text-muted)' }}>{t.desc}</p>
                </div>
              </div>
            ))}
          </div>
        </div>
      </div>

      {/* Form */}
      <section className="section" style={{ background:'var(--bg)' }}>
        <div className="container" style={{ maxWidth:680 }}>

          {error && (
            <div className="alert alert-error" style={{ marginBottom:'1.25rem' }}>
              <AlertCircle size={15} style={{ flexShrink:0 }}/> {error}
            </div>
          )}

          <div className="card" style={{ padding:'2rem' }}>
            <div style={{ display:'flex', alignItems:'center', gap:'.75rem', marginBottom:'1.75rem', paddingBottom:'1rem', borderBottom:'1px solid var(--border)' }}>
              <MessageSquare size={20} color="var(--primary)"/>
              <h3 style={{ margin:0, fontSize:'1rem' }}>New Support Ticket</h3>
            </div>

            <form onSubmit={handleSubmit}>

              {/* Subject */}
              <div className="form-group">
                <label>Subject</label>
                <input type="text" value={form.subject} onChange={e => set('subject', e.target.value)} placeholder="Brief summary of your issue" required/>
              </div>

              {/* Category + Priority */}
              <div style={{ display:'grid', gridTemplateColumns:'1fr 1fr', gap:'1rem' }}>
                <div className="form-group" style={{ marginBottom:0 }}>
                  <label>Category</label>
                  <select value={form.category} onChange={e => set('category', e.target.value)}>
                    {CATEGORIES.map(c => <option key={c} value={c}>{c.charAt(0).toUpperCase()+c.slice(1)}</option>)}
                  </select>
                </div>
                <div className="form-group" style={{ marginBottom:0 }}>
                  <label>Priority</label>
                  <select value={form.priority} onChange={e => set('priority', e.target.value)}>
                    {PRIORITIES.map(p => <option key={p} value={p}>{p.charAt(0).toUpperCase()+p.slice(1)}</option>)}
                  </select>
                </div>
              </div>

              {/* Priority badge preview */}
              {form.priority && (
                <div style={{ margin:'1rem 0 0', display:'inline-flex', alignItems:'center', gap:'.4rem' }}>
                  <span style={{ fontSize:'.75rem', color:'var(--text-muted)' }}>Priority:</span>
                  <span style={{ fontSize:'.75rem', fontWeight:700, padding:'.2rem .6rem', borderRadius:20, ...PRIORITY_COLORS[form.priority] }}>
                    {form.priority.charAt(0).toUpperCase()+form.priority.slice(1)}
                  </span>
                </div>
              )}

              {/* Description */}
              <div className="form-group" style={{ marginTop:'1.25rem' }}>
                <label>Description</label>
                <textarea
                  value={form.description}
                  onChange={e => set('description', e.target.value)}
                  required rows={6}
                  placeholder="Describe your issue in detail — steps to reproduce, error messages, etc."
                  style={{ resize:'vertical' }}
                />
              </div>

              <button type="submit" disabled={loading} className="btn btn-primary btn-block btn-lg">
                {loading ? 'Submitting…' : <><Send size={16}/> Submit Ticket</>}
              </button>
            </form>
          </div>

          {tickets.length > 0 && (
            <div className="stack" style={{ marginTop:'1.5rem' }}>
              <h3 style={{ fontSize:'1rem' }}>My tickets</h3>
              {tickets.map(t => (
                <article key={t._id} className="card">
                  <header className="donation-head">
                    <strong>{t.subject}</strong>
                    <span className="badge badge-primary">{t.status}</span>
                  </header>
                  <p>{t.description}</p>
                  {t.responses?.map(r => <blockquote key={r._id} className="reply">{r.message}</blockquote>)}
                </article>
              ))}
            </div>
          )}

          {/* Also check FAQ */}
          <div style={{ marginTop:'1.25rem', textAlign:'center', fontSize:'.82rem', color:'var(--text-muted)' }}>
            <HelpCircle size={14} style={{ verticalAlign:'middle', marginRight:'.3rem' }}/>
            Check the <Link to="/info-desk" style={{ color:'var(--primary)', fontWeight:600 }}>Information Desk</Link> — your question may already be answered.
          </div>
        </div>
      </section>
    </div>
  );
};

export default Support;
