import React, { useState, useEffect } from 'react';
import { Star, MessageSquare, Send, Loader, AlertCircle, CheckCircle2 } from 'lucide-react';
import { Link } from 'react-router-dom';
import axios from 'axios';

const API = import.meta.env.VITE_API_URL;

const StarPicker = ({ rating, interactive, onChange }) => (
  <div style={{ display:'flex', gap:3 }}>
    {[1,2,3,4,5].map(s => (
      <button key={s} type="button" onClick={() => interactive && onChange?.(s)}
        style={{ background:'none', border:'none', padding:0, cursor: interactive ? 'pointer' : 'default', display:'flex' }}>
        <Star size={interactive ? 22 : 15}
          style={{ fill: s <= rating ? '#f59e0b' : '#e5e7eb', color: s <= rating ? '#f59e0b' : '#d1d5db', transition:'all .1s' }}/>
      </button>
    ))}
  </div>
);

const Testimonials = () => {
  const [testimonials, setTestimonials] = useState([]);
  const [loading,      setLoading]      = useState(true);
  const [submitting,   setSubmitting]   = useState(false);
  const [error,        setError]        = useState('');
  const [success,      setSuccess]      = useState('');
  const [form,         setForm]         = useState({ message:'', rating:5 });

  const user = (() => { try { return JSON.parse(localStorage.getItem('user')); } catch { return null; } })();

  useEffect(() => { fetchTestimonials(); }, []);

  const fetchTestimonials = () => {
    setLoading(true);
    axios.get(`${API}/api/testimonials`)
      .then(r => setTestimonials(r.data))
      .catch(() => setError('Failed to load testimonials.'))
      .finally(() => setLoading(false));
  };

  const handleSubmit = async (e) => {
    e.preventDefault();
    if (!user)             { setError('Please log in to submit a testimonial.'); return; }
    if (!form.message.trim()) { setError('Please enter a message.'); return; }
    setSubmitting(true); setError('');
    try {
      await axios.post(`${API}/api/testimonials`, form, {
        headers:{ Authorization:`Bearer ${user.token}` }
      });
      setSuccess('Submitted! It will appear after admin review.');
      setForm({ message:'', rating:5 });
      setTimeout(() => setSuccess(''), 5000);
    } catch (err) {
      setError(err.response?.data?.message || 'Submission failed.');
    } finally { setSubmitting(false); }
  };

  const avgRating = testimonials.length
    ? (testimonials.reduce((s, t) => s + t.rating, 0) / testimonials.length).toFixed(1)
    : '—';

  return (
    <div className="animate-fade">

      {/* Header */}
      <section style={{ background:'var(--primary)', padding:'3.5rem 0' }}>
        <div className="container" style={{ maxWidth:640, textAlign:'center' }}>
          <div style={{ display:'inline-flex', alignItems:'center', gap:'.5rem', background:'rgba(201,162,39,.12)', border:'1px solid rgba(201,162,39,.25)', borderRadius:6, padding:'.3rem .9rem', marginBottom:'1rem' }}>
            <span style={{ fontSize:'.72rem', fontWeight:700, textTransform:'uppercase', letterSpacing:'1.5px', color:'#D4A827' }}>Community Voices</span>
          </div>
          <h1 style={{ color:'#fff', margin:'0 0 .75rem', fontSize:'clamp(1.75rem,4vw,2.4rem)' }}>Donor Stories</h1>
          <p style={{ color:'rgba(255,255,255,.7)', fontSize:'.95rem', lineHeight:1.8 }}>
            Hear from donors who fulfilled their Zakat obligation through Smart Zakat.
          </p>
        </div>
      </section>

      {/* Stats strip */}
      <div style={{ background:'#fff', borderBottom:'1px solid var(--border)', padding:'.9rem 0' }}>
        <div className="container">
          <div style={{ display:'flex', justifyContent:'center', gap:'3rem', flexWrap:'wrap' }}>
            <div style={{ textAlign:'center' }}>
              <div style={{ fontSize:'1.5rem', fontWeight:800, color:'var(--primary)' }}>{testimonials.length}</div>
              <div style={{ fontSize:'.75rem', color:'var(--text-muted)' }}>Reviews</div>
            </div>
            <div style={{ textAlign:'center' }}>
              <div style={{ fontSize:'1.5rem', fontWeight:800, color:'#f59e0b' }}>{avgRating} ★</div>
              <div style={{ fontSize:'.75rem', color:'var(--text-muted)' }}>Average Rating</div>
            </div>
          </div>
        </div>
      </div>

      {/* Content */}
      <section className="section" style={{ background:'var(--bg)' }}>
        <div className="container" style={{ maxWidth:1060 }}>
          <div style={{ display:'grid', gridTemplateColumns:'1fr 380px', gap:'2rem', alignItems:'start' }}>

            {/* Testimonials list */}
            <div>
              <div style={{ display:'flex', alignItems:'center', gap:'.6rem', marginBottom:'1.25rem' }}>
                <MessageSquare size={18} color="var(--primary)"/>
                <h3 style={{ margin:0, fontSize:'1rem' }}>Recent Testimonials</h3>
              </div>

              {loading ? (
                <div style={{ textAlign:'center', padding:'4rem' }}>
                  <Loader size={28} style={{ animation:'spin 1s linear infinite', color:'var(--primary)' }}/>
                </div>
              ) : testimonials.length === 0 ? (
                <div className="card" style={{ padding:'3rem', textAlign:'center' }}>
                  <MessageSquare size={40} style={{ color:'var(--text-light)', marginBottom:'1rem' }}/>
                  <p style={{ color:'var(--text-muted)', fontSize:'.875rem' }}>No testimonials yet. Be the first to share your story!</p>
                </div>
              ) : (
                <div style={{ display:'flex', flexDirection:'column', gap:'1rem' }}>
                  {testimonials.map(t => (
                    <div key={t._id} className="card" style={{ padding:'1.5rem', borderLeft:'4px solid #D4A827' }}>
                      <div style={{ display:'flex', justifyContent:'space-between', alignItems:'flex-start', marginBottom:'.75rem' }}>
                        <div style={{ display:'flex', alignItems:'center', gap:'.75rem' }}>
                          <div style={{ width:38, height:38, background:'var(--primary)', borderRadius:'50%', display:'flex', alignItems:'center', justifyContent:'center', color:'#D4A827', fontWeight:800, fontSize:'1rem', flexShrink:0 }}>
                            {(t.name || 'U')[0].toUpperCase()}
                          </div>
                          <div>
                            <p style={{ margin:0, fontWeight:700, fontSize:'.875rem', color:'var(--text)' }}>{t.name}</p>
                            <p style={{ margin:0, fontSize:'.73rem', color:'var(--text-muted)' }}>
                              {new Date(t.createdAt).toLocaleDateString('en-PK', { day:'numeric', month:'short', year:'numeric' })}
                            </p>
                          </div>
                        </div>
                        <StarPicker rating={t.rating}/>
                      </div>
                      <p style={{ margin:0, fontSize:'.875rem', color:'var(--text-secondary)', lineHeight:1.75, fontStyle:'italic' }}>
                        &ldquo;{t.message}&rdquo;
                      </p>
                    </div>
                  ))}
                </div>
              )}
            </div>

            {/* Submit form */}
            <div style={{ position:'sticky', top:'88px' }}>
              <div style={{ display:'flex', alignItems:'center', gap:'.6rem', marginBottom:'1.25rem' }}>
                <Send size={18} color="var(--primary)"/>
                <h3 style={{ margin:0, fontSize:'1rem' }}>Share Your Story</h3>
              </div>

              <div className="card" style={{ padding:'1.75rem' }}>
                {!user ? (
                  <div style={{ textAlign:'center', padding:'1.5rem' }}>
                    <AlertCircle size={32} color="#D4A827" style={{ marginBottom:'1rem' }}/>
                    <p style={{ color:'var(--text-muted)', fontSize:'.875rem', marginBottom:'1.25rem' }}>Log in to share your testimonial.</p>
                    <Link to="/login" className="btn btn-primary" style={{ textDecoration:'none' }}>Sign In</Link>
                  </div>
                ) : (
                  <form onSubmit={handleSubmit}>
                    {error && (
                      <div className="alert alert-error" style={{ marginBottom:'1rem' }}>
                        <AlertCircle size={14} style={{ flexShrink:0 }}/> {error}
                      </div>
                    )}
                    {success && (
                      <div style={{ background:'#f0fdf4', border:'1px solid #86efac', borderRadius:8, padding:'.75rem 1rem', marginBottom:'1rem', display:'flex', gap:'.5rem', alignItems:'center' }}>
                        <CheckCircle2 size={14} color="#15803d" style={{ flexShrink:0 }}/>
                        <span style={{ fontSize:'.82rem', color:'#15803d' }}>{success}</span>
                      </div>
                    )}

                    <div className="form-group">
                      <label>Your Rating</label>
                      <StarPicker rating={form.rating} interactive onChange={r => setForm(p => ({ ...p, rating:r }))}/>
                    </div>

                    <div className="form-group" style={{ marginBottom:0 }}>
                      <label>Message</label>
                      <textarea
                        value={form.message} onChange={e => setForm(p => ({ ...p, message:e.target.value }))}
                        placeholder="Share your experience with Smart Zakat…"
                        rows={5} required style={{ resize:'vertical' }}
                      />
                    </div>

                    <button type="submit" disabled={submitting} className="btn btn-primary btn-block" style={{ marginTop:'1.25rem' }}>
                      {submitting ? <><Loader size={14} style={{ animation:'spin 1s linear infinite' }}/> Submitting…</> : <><Send size={14}/> Submit Testimonial</>}
                    </button>
                    <p style={{ fontSize:'.72rem', color:'var(--text-muted)', textAlign:'center', marginTop:'.6rem' }}>
                      Published after admin review.
                    </p>
                  </form>
                )}
              </div>
            </div>
          </div>
        </div>
      </section>
    </div>
  );
};

export default Testimonials;
