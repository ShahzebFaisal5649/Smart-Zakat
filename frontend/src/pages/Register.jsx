import React, { useState } from 'react';
import { User, Mail, Lock, UserPlus, MapPin, Building2, Heart, Eye, EyeOff, AlertCircle, CheckCircle2 } from 'lucide-react';
import { Link, useNavigate } from 'react-router-dom';
import axios from 'axios';
import { isDemo } from '../lib/demo';

const API = import.meta.env.VITE_API_URL || '';

const ROLES = [
  { value:'donor', label:'Donor', desc:'I want to donate Zakat',      icon:<Heart size={18}/> },
  { value:'ngo',   label:'NGO',   desc:'I represent an organization', icon:<Building2 size={18}/> },
];

const Register = () => {
  const navigate = useNavigate();
  const [form, setForm] = useState({ name:'', email:'', password:'', confirmPwd:'', role:'donor', phone:'', location:'' });
  const [showPwd,  setShowPwd]  = useState(false);
  const [loading,  setLoading]  = useState(false);
  const [error,    setError]    = useState('');
  const [success,  setSuccess]  = useState(false);

  const set = (k, v) => setForm(p => ({...p, [k]:v}));

  const handleSubmit = async (e) => {
    e.preventDefault();
    if (!form.name || !form.email || !form.password) { setError('Name, email, and password are required.'); return; }
    if (form.password.length < 6) { setError('Password must be at least 6 characters.'); return; }
    if (form.password !== form.confirmPwd) { setError('Passwords do not match.'); return; }
    setLoading(true); setError('');
    try {
      const res = await axios.post(`${API}/api/auth/register`, {
        name:form.name, email:form.email, password:form.password,
        role:form.role, phone:form.phone, location:form.location
      });
      localStorage.setItem('user', JSON.stringify(res.data));
      setSuccess(true);
      setTimeout(() => {
        if (form.role === 'ngo') navigate('/ngo-register');
        else navigate('/');
      }, 1500);
    } catch (err) {
      setError(err.response?.data?.message || 'Registration failed. Please try again.');
    } finally { setLoading(false); }
  };

  if (success) return (
    <div style={{ minHeight:'calc(100vh - 68px)', display:'flex', alignItems:'center', justifyContent:'center', background:'var(--bg)' }}>
      <div style={{ textAlign:'center' }}>
        <CheckCircle2 size={64} color="var(--success)" style={{ marginBottom:'1rem' }}/>
        <h2 style={{ color:'var(--success)' }}>Account Created!</h2>
        <p style={{ color:'var(--text-muted)' }}>Redirecting you now…</p>
      </div>
    </div>
  );

  return (
    <div style={{ minHeight:'calc(100vh - 68px)', background:'var(--bg)', padding:'2rem 1rem' }}>
      <div style={{ maxWidth:480, margin:'0 auto' }}>

        <div style={{ textAlign:'center', marginBottom:'1.75rem' }}>
          <div style={{ width:52,height:52,background:'var(--primary)',borderRadius:4,display:'flex',alignItems:'center',justifyContent:'center',margin:'0 auto .9rem' }}>
            <UserPlus size={24} color="var(--gold)"/>
          </div>
          <h2 style={{ marginBottom:'.3rem' }}>Create Account</h2>
          <p style={{ color:'var(--text-muted)', fontSize:'.875rem' }}>Join the Smart Zakat platform</p>
        </div>

        {isDemo && <div className="alert alert-warning">Demo: the account exists only in this browser. Do not type a real password.</div>}

        <div className="card" style={{ padding:'2rem' }}>
          <form onSubmit={handleSubmit}>
            {error && (
              <div className="alert alert-error" style={{ marginBottom:'1.25rem' }}>
                <AlertCircle size={15} style={{ flexShrink:0 }}/> {error}
              </div>
            )}

            {/* Role selector */}
            <div className="form-group">
              <label>Account Type</label>
              <div style={{ display:'grid', gridTemplateColumns:'repeat(2,1fr)', gap:'.5rem' }}>
                {ROLES.map(r => (
                  <button key={r.value} type="button" onClick={() => set('role', r.value)}
                    style={{
                      padding:'.65rem .5rem', borderRadius:4, border:'1.5px solid',
                      borderColor: form.role===r.value ? 'var(--primary)' : 'var(--border)',
                      background: form.role===r.value ? 'rgba(11,61,46,.06)' : '#fff',
                      cursor:'pointer', textAlign:'center', transition:'all .15s',
                    }}>
                    <div style={{ color: form.role===r.value ? 'var(--primary)' : 'var(--text-muted)', marginBottom:'.3rem', display:'flex', justifyContent:'center' }}>{r.icon}</div>
                    <div style={{ fontSize:'.8rem', fontWeight:700, color: form.role===r.value ? 'var(--primary)' : 'var(--text)' }}>{r.label}</div>
                    <div style={{ fontSize:'.68rem', color:'var(--text-muted)', marginTop:2 }}>{r.desc}</div>
                  </button>
                ))}
              </div>
            </div>

            {/* Name */}
            <div className="form-group">
              <label>Full Name</label>
              <div style={{ position:'relative' }}>
                <User size={15} style={{ position:'absolute', left:'.9rem', top:'50%', transform:'translateY(-50%)', color:'var(--text-light)', pointerEvents:'none' }}/>
                <input type="text" required value={form.name} onChange={e=>set('name',e.target.value)} placeholder="Muhammad Ali Khan" style={{ paddingLeft:'2.4rem' }}/>
              </div>
            </div>

            {/* Email */}
            <div className="form-group">
              <label>Email Address</label>
              <div style={{ position:'relative' }}>
                <Mail size={15} style={{ position:'absolute', left:'.9rem', top:'50%', transform:'translateY(-50%)', color:'var(--text-light)', pointerEvents:'none' }}/>
                <input type="email" required value={form.email} onChange={e=>set('email',e.target.value)} placeholder="you@example.com" style={{ paddingLeft:'2.4rem' }}/>
              </div>
            </div>

            {/* Phone + Location */}
            <div style={{ display:'grid', gridTemplateColumns:'1fr 1fr', gap:'1rem' }}>
              <div className="form-group" style={{ marginBottom:0 }}>
                <label>Phone (optional)</label>
                <input type="tel" value={form.phone} onChange={e=>set('phone',e.target.value)} placeholder="+92 300 0000000"/>
              </div>
              <div className="form-group" style={{ marginBottom:0 }}>
                <label>City (optional)</label>
                <div style={{ position:'relative' }}>
                  <MapPin size={15} style={{ position:'absolute', left:'.9rem', top:'50%', transform:'translateY(-50%)', color:'var(--text-light)', pointerEvents:'none' }}/>
                  <input type="text" value={form.location} onChange={e=>set('location',e.target.value)} placeholder="Lahore" style={{ paddingLeft:'2.4rem' }}/>
                </div>
              </div>
            </div>

            {/* Password */}
            <div className="form-group" style={{ marginTop:'1rem' }}>
              <label>Password</label>
              <div style={{ position:'relative' }}>
                <Lock size={15} style={{ position:'absolute', left:'.9rem', top:'50%', transform:'translateY(-50%)', color:'var(--text-light)', pointerEvents:'none' }}/>
                <input type={showPwd?'text':'password'} required value={form.password} onChange={e=>set('password',e.target.value)} placeholder="Min. 6 characters" style={{ paddingLeft:'2.4rem', paddingRight:'2.6rem' }}/>
                <button type="button" onClick={()=>setShowPwd(p=>!p)} style={{ position:'absolute', right:'.9rem', top:'50%', transform:'translateY(-50%)', background:'none', border:'none', color:'var(--text-light)', cursor:'pointer', display:'flex' }}>
                  {showPwd?<EyeOff size={15}/>:<Eye size={15}/>}
                </button>
              </div>
            </div>

            <div className="form-group">
              <label>Confirm Password</label>
              <div style={{ position:'relative' }}>
                <Lock size={15} style={{ position:'absolute', left:'.9rem', top:'50%', transform:'translateY(-50%)', color:'var(--text-light)', pointerEvents:'none' }}/>
                <input type={showPwd?'text':'password'} required value={form.confirmPwd} onChange={e=>set('confirmPwd',e.target.value)} placeholder="Re-enter password" style={{ paddingLeft:'2.4rem' }}/>
              </div>
            </div>

            <button type="submit" disabled={loading} className="btn btn-primary btn-block btn-lg">
              {loading ? 'Creating Account…' : <><UserPlus size={17}/> Create Account</>}
            </button>
          </form>

          <div style={{ marginTop:'1.5rem', textAlign:'center', fontSize:'.875rem', color:'var(--text-muted)' }}>
            Already have an account?{' '}
            <Link to="/login" style={{ color:'var(--primary)', fontWeight:600 }}>Sign in</Link>
          </div>
        </div>
      </div>
    </div>
  );
};

export default Register;
