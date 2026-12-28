import React, { useState, useEffect } from 'react';
import { useNavigate } from 'react-router-dom';
import axios from 'axios';
import { ShieldCheck, Trash2, UserPlus, Eye, EyeOff, AlertTriangle } from 'lucide-react';

const API = `${import.meta.env.VITE_API_URL || ''}/api/auth`;

const AdminSetup = () => {
  const navigate = useNavigate();
  const [adminExists, setAdminExists] = useState(null); // null = loading
  const [mode, setMode] = useState('register'); // 'register' | 'replace'

  // Register form
  const [form, setForm] = useState({ name: '', email: '', password: '', adminSecret: '' });
  const [showPw, setShowPw] = useState(false);
  const [loading, setLoading] = useState(false);
  const [error, setError] = useState('');
  const [success, setSuccess] = useState('');

  // Replace form
  const [replaceSecret, setReplaceSecret] = useState('');
  const [replaceLoading, setReplaceLoading] = useState(false);
  const [replaceError, setReplaceError] = useState('');

  useEffect(() => {
    axios.get(`${API}/admin/exists`)
      .then(r => setAdminExists(r.data.exists))
      .catch(() => setAdminExists(false));
  }, []);

  const handleRegister = async (e) => {
    e.preventDefault();
    setError(''); setSuccess(''); setLoading(true);
    try {
      await axios.post(`${API}/register/admin`, form);
      setSuccess('Admin account created! Redirecting to login…');
      setTimeout(() => navigate('/login'), 2000);
    } catch (err) {
      setError(err.response?.data?.message || 'Registration failed.');
    } finally {
      setLoading(false);
    }
  };

  const handleDelete = async (e) => {
    e.preventDefault();
    setReplaceError(''); setReplaceLoading(true);
    try {
      const res = await axios.delete(`${API}/admin`, { data: { adminSecret: replaceSecret } });
      setSuccess(res.data.message);
      setAdminExists(false);
      setMode('register');
      setReplaceSecret('');
    } catch (err) {
      setReplaceError(err.response?.data?.message || 'Failed to delete admin.');
    } finally {
      setReplaceLoading(false);
    }
  };

  const inputStyle = {
    width: '100%', padding: '.75rem 1rem', border: '1.5px solid var(--border)',
    borderRadius: 8, fontSize: '.9rem', background: 'var(--bg)',
    color: 'var(--text)', outline: 'none', boxSizing: 'border-box',
  };

  const btnPrimary = {
    width: '100%', padding: '.85rem', background: 'var(--primary)', color: '#fff',
    border: 'none', borderRadius: 8, fontSize: '.95rem', fontWeight: 600,
    cursor: loading ? 'not-allowed' : 'pointer', opacity: loading ? .7 : 1,
  };

  if (adminExists === null) {
    return (
      <div style={{ display: 'flex', alignItems: 'center', justifyContent: 'center', minHeight: '60vh' }}>
        <p style={{ color: 'var(--text-secondary)' }}>Checking admin status…</p>
      </div>
    );
  }

  return (
    <div className="animate-fade" style={{ minHeight: '70vh', display: 'flex', alignItems: 'center', justifyContent: 'center', padding: '2rem 1rem' }}>
      <div style={{ width: '100%', maxWidth: 460 }}>

        {/* Header */}
        <div style={{ textAlign: 'center', marginBottom: '2rem' }}>
          <div style={{ width: 60, height: 60, background: 'var(--primary)', borderRadius: 16, display: 'flex', alignItems: 'center', justifyContent: 'center', margin: '0 auto 1rem', color: '#D4A827' }}>
            <ShieldCheck size={28} />
          </div>
          <h2 style={{ marginBottom: '.4rem' }}>Admin Setup</h2>
          <p style={{ color: 'var(--text-secondary)', fontSize: '.875rem' }}>
            {adminExists
              ? 'An admin account already exists. Delete it first to register a new one.'
              : 'Create the admin account for Smart Zakat. This can only be done once.'}
          </p>
        </div>

        {/* Success banner */}
        {success && (
          <div style={{ background: '#e6f7ee', border: '1px solid #6fcf97', borderRadius: 8, padding: '.9rem 1rem', marginBottom: '1.25rem', color: '#1a7a42', fontSize: '.875rem' }}>
            {success}
          </div>
        )}

        {/* ── Admin Already Exists: show delete panel ── */}
        {adminExists && (
          <div className="card" style={{ marginBottom: '1.25rem' }}>
            <div style={{ display: 'flex', alignItems: 'center', gap: '.6rem', marginBottom: '1rem' }}>
              <AlertTriangle size={18} color="#D4A827" />
              <span style={{ fontWeight: 600, fontSize: '.9rem' }}>Admin account is active</span>
            </div>
            <p style={{ fontSize: '.8rem', color: 'var(--text-secondary)', marginBottom: '1.25rem', lineHeight: 1.7 }}>
              To register a different admin, you must first delete the existing account using the Admin Secret key.
            </p>

            {mode === 'register' ? (
              <button onClick={() => setMode('replace')} style={{ ...btnPrimary, background: 'transparent', color: '#b91c1c', border: '1.5px solid #b91c1c' }}>
                <Trash2 size={15} style={{ marginRight: 6, verticalAlign: 'middle' }} />
                Delete Existing Admin
              </button>
            ) : (
              <form onSubmit={handleDelete}>
                {replaceError && (
                  <div style={{ background: '#fef2f2', border: '1px solid #fca5a5', borderRadius: 7, padding: '.75rem', marginBottom: '1rem', color: '#b91c1c', fontSize: '.82rem' }}>
                    {replaceError}
                  </div>
                )}
                <label style={{ fontSize: '.8rem', fontWeight: 600, color: 'var(--text-secondary)', display: 'block', marginBottom: '.4rem' }}>Admin Secret Key</label>
                <input
                  type="password" value={replaceSecret}
                  onChange={e => setReplaceSecret(e.target.value)}
                  placeholder="Enter ADMIN_SECRET"
                  style={{ ...inputStyle, marginBottom: '.75rem' }}
                  required
                />
                <div style={{ display: 'flex', gap: '.75rem' }}>
                  <button type="button" onClick={() => { setMode('register'); setReplaceError(''); }}
                    style={{ flex: 1, padding: '.75rem', border: '1.5px solid var(--border)', borderRadius: 8, background: 'transparent', cursor: 'pointer', fontSize: '.875rem' }}>
                    Cancel
                  </button>
                  <button type="submit" disabled={replaceLoading}
                    style={{ flex: 1, padding: '.75rem', background: '#b91c1c', color: '#fff', border: 'none', borderRadius: 8, cursor: replaceLoading ? 'not-allowed' : 'pointer', fontSize: '.875rem', fontWeight: 600, opacity: replaceLoading ? .7 : 1 }}>
                    {replaceLoading ? 'Deleting…' : 'Confirm Delete'}
                  </button>
                </div>
              </form>
            )}
          </div>
        )}

        {/* ── Register Form (shown when no admin exists) ── */}
        {!adminExists && (
          <div className="card">
            <div style={{ display: 'flex', alignItems: 'center', gap: '.6rem', marginBottom: '1.25rem' }}>
              <UserPlus size={18} color="var(--primary)" />
              <span style={{ fontWeight: 600, fontSize: '.9rem' }}>Create Admin Account</span>
            </div>

            {error && (
              <div style={{ background: '#fef2f2', border: '1px solid #fca5a5', borderRadius: 7, padding: '.75rem', marginBottom: '1rem', color: '#b91c1c', fontSize: '.82rem' }}>
                {error}
              </div>
            )}

            <form onSubmit={handleRegister} style={{ display: 'flex', flexDirection: 'column', gap: '1rem' }}>
              <div>
                <label style={{ fontSize: '.8rem', fontWeight: 600, color: 'var(--text-secondary)', display: 'block', marginBottom: '.4rem' }}>Full Name</label>
                <input type="text" value={form.name} onChange={e => setForm(p => ({ ...p, name: e.target.value }))}
                  placeholder="Admin Name" style={inputStyle} required />
              </div>
              <div>
                <label style={{ fontSize: '.8rem', fontWeight: 600, color: 'var(--text-secondary)', display: 'block', marginBottom: '.4rem' }}>Email Address</label>
                <input type="email" value={form.email} onChange={e => setForm(p => ({ ...p, email: e.target.value }))}
                  placeholder="admin@smartzakat.pk" style={inputStyle} required />
              </div>
              <div>
                <label style={{ fontSize: '.8rem', fontWeight: 600, color: 'var(--text-secondary)', display: 'block', marginBottom: '.4rem' }}>Password <span style={{ color: 'var(--text-muted)', fontWeight: 400 }}>(min 8 chars)</span></label>
                <div style={{ position: 'relative' }}>
                  <input type={showPw ? 'text' : 'password'} value={form.password}
                    onChange={e => setForm(p => ({ ...p, password: e.target.value }))}
                    placeholder="••••••••" style={{ ...inputStyle, paddingRight: '2.8rem' }} required />
                  <button type="button" onClick={() => setShowPw(p => !p)}
                    style={{ position: 'absolute', right: '.75rem', top: '50%', transform: 'translateY(-50%)', background: 'none', border: 'none', cursor: 'pointer', color: 'var(--text-muted)' }}>
                    {showPw ? <EyeOff size={16} /> : <Eye size={16} />}
                  </button>
                </div>
              </div>
              <div>
                <label style={{ fontSize: '.8rem', fontWeight: 600, color: 'var(--text-secondary)', display: 'block', marginBottom: '.4rem' }}>Admin Secret Key</label>
                <input type="password" value={form.adminSecret}
                  onChange={e => setForm(p => ({ ...p, adminSecret: e.target.value }))}
                  placeholder="Enter ADMIN_SECRET from .env" style={inputStyle} required />
                <p style={{ fontSize: '.72rem', color: 'var(--text-muted)', marginTop: '.35rem' }}>
                  Found in <code style={{ background: 'var(--border)', padding: '.1rem .35rem', borderRadius: 4 }}>backend/.env</code> → <code style={{ background: 'var(--border)', padding: '.1rem .35rem', borderRadius: 4 }}>ADMIN_SECRET</code>
                </p>
              </div>

              <button type="submit" disabled={loading} style={btnPrimary}>
                {loading ? 'Creating Account…' : 'Create Admin Account'}
              </button>
            </form>
          </div>
        )}

        <p style={{ textAlign: 'center', fontSize: '.78rem', color: 'var(--text-muted)', marginTop: '1.25rem' }}>
          Already have an account? <a href="/login" style={{ color: 'var(--primary)', fontWeight: 600 }}>Sign In</a>
        </p>
      </div>
    </div>
  );
};

export default AdminSetup;
