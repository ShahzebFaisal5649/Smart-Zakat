import React, { useState } from 'react';
import { Mail, Lock, LogIn, Eye, EyeOff, AlertCircle } from 'lucide-react';
import { Link, useNavigate } from 'react-router-dom';
import axios from 'axios';

const API = import.meta.env.VITE_API_URL;

const Login = () => {
  const navigate = useNavigate();
  const [form,    setForm]    = useState({ email:'', password:'' });
  const [showPwd, setShowPwd] = useState(false);
  const [loading, setLoading] = useState(false);
  const [error,   setError]   = useState('');

  const handleSubmit = async (e) => {
    e.preventDefault();
    if (!form.email || !form.password) { setError('Please fill in all fields.'); return; }
    setLoading(true); setError('');
    try {
      const res = await axios.post(`${API}/api/auth/login`, form);
      localStorage.setItem('user', JSON.stringify(res.data));
      const role = res.data.role;
      if (role === 'admin')  navigate('/admin');
      else if (role === 'ngo') navigate('/ngo-register');
      else navigate('/');
    } catch (err) {
      setError(err.response?.data?.message || 'Login failed. Please check your credentials.');
    } finally { setLoading(false); }
  };

  return (
    <div style={{ minHeight:'calc(100vh - 68px)', display:'flex', alignItems:'center', justifyContent:'center', background:'var(--bg)', padding:'2rem 1rem' }}>
      <div style={{ width:'100%', maxWidth:420 }}>

        {/* Header */}
        <div style={{ textAlign:'center', marginBottom:'2rem' }}>
          <div style={{ width:56,height:56,background:'var(--primary)',borderRadius:16,display:'flex',alignItems:'center',justifyContent:'center',margin:'0 auto 1rem' }}>
            <LogIn size={26} color="#D4A827"/>
          </div>
          <h2 style={{ marginBottom:'.35rem' }}>Welcome Back</h2>
          <p style={{ color:'var(--text-muted)', fontSize:'.875rem' }}>Sign in to your Smart Zakat account</p>
        </div>

        <div className="card" style={{ padding:'2rem' }}>
          <form onSubmit={handleSubmit}>
            {error && (
              <div className="alert alert-error" style={{ marginBottom:'1.25rem' }}>
                <AlertCircle size={16} style={{ flexShrink:0, marginTop:1 }}/>
                <span>{error}</span>
              </div>
            )}

            <div className="form-group">
              <label>Email Address</label>
              <div style={{ position:'relative' }}>
                <Mail size={16} style={{ position:'absolute', left:'.9rem', top:'50%', transform:'translateY(-50%)', color:'var(--text-light)', pointerEvents:'none' }}/>
                <input
                  type="email" required
                  value={form.email}
                  onChange={e => setForm(p => ({...p, email:e.target.value}))}
                  placeholder="you@example.com"
                  style={{ paddingLeft:'2.5rem' }}
                />
              </div>
            </div>

            <div className="form-group">
              <label>Password</label>
              <div style={{ position:'relative' }}>
                <Lock size={16} style={{ position:'absolute', left:'.9rem', top:'50%', transform:'translateY(-50%)', color:'var(--text-light)', pointerEvents:'none' }}/>
                <input
                  type={showPwd ? 'text' : 'password'} required
                  value={form.password}
                  onChange={e => setForm(p => ({...p, password:e.target.value}))}
                  placeholder="Enter your password"
                  style={{ paddingLeft:'2.5rem', paddingRight:'2.75rem' }}
                />
                <button type="button" onClick={() => setShowPwd(p => !p)} style={{ position:'absolute', right:'.9rem', top:'50%', transform:'translateY(-50%)', background:'none', border:'none', color:'var(--text-light)', cursor:'pointer', display:'flex' }}>
                  {showPwd ? <EyeOff size={16}/> : <Eye size={16}/>}
                </button>
              </div>
            </div>

            <button type="submit" disabled={loading} className="btn btn-primary btn-block btn-lg" style={{ marginTop:'.5rem' }}>
              {loading ? 'Signing In…' : <><LogIn size={17}/> Sign In</>}
            </button>
          </form>

          <div style={{ marginTop:'1.5rem', textAlign:'center', fontSize:'.875rem', color:'var(--text-muted)' }}>
            Don't have an account?{' '}
            <Link to="/register" style={{ color:'var(--primary)', fontWeight:600 }}>Create one</Link>
          </div>
        </div>

        {/* Demo credentials */}
        <div style={{ marginTop:'1.25rem', background:'rgba(11,61,46,.04)', border:'1px solid rgba(11,61,46,.1)', borderRadius:10, padding:'1rem', fontSize:'.78rem' }}>
          <p style={{ fontWeight:700, color:'var(--primary)', marginBottom:'.4rem' }}>Demo Credentials</p>
          <p style={{ color:'var(--text-muted)', margin:0 }}>Role is set during registration. Use Admin role for full dashboard access.</p>
        </div>
      </div>
    </div>
  );
};

export default Login;
