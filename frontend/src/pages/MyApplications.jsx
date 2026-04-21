import React, { useState, useEffect } from 'react';
import { useNavigate } from 'react-router-dom';
import axios from 'axios';
import {
  ClipboardList, CheckCircle2, XCircle, Clock,
  AlertCircle, FileText, ArrowRight, User, Calendar,
  MapPin, CreditCard, Plus
} from 'lucide-react';

const API = import.meta.env.VITE_API_URL;

const STATUS = {
  approved: { label:'Approved',      color:'#15803d', bg:'#dcfce7', border:'#86efac', icon:<CheckCircle2 size={14}/> },
  rejected: { label:'Rejected',      color:'#b91c1c', bg:'#fee2e2', border:'#fca5a5', icon:<XCircle size={14}/> },
  pending:  { label:'Pending Review', color:'#92400e', bg:'#fef3c7', border:'#fcd34d', icon:<Clock size={14}/> },
};

const MyApplications = () => {
  const navigate  = useNavigate();
  const [apps,    setApps]    = useState([]);
  const [loading, setLoading] = useState(true);
  const [error,   setError]   = useState('');

  const user = JSON.parse(localStorage.getItem('user'));

  useEffect(() => {
    if (!user) { navigate('/login'); return; }
    axios.get(`${API}/api/applications/my`, { headers:{ Authorization:`Bearer ${user.token}` } })
      .then(r => setApps(r.data))
      .catch(() => setError('Failed to load applications.'))
      .finally(() => setLoading(false));
  }, []);

  const cfg = (status) => STATUS[status] || STATUS.pending;

  /* ---- Loading skeleton ---- */
  if (loading) return (
    <div style={{ background:'var(--bg)', minHeight:'calc(100vh - 68px)', display:'flex', alignItems:'center', justifyContent:'center' }}>
      <div style={{ textAlign:'center' }}>
        <div style={{ width:48, height:48, border:'3px solid var(--border)', borderTopColor:'var(--primary)', borderRadius:'50%', animation:'spin 1s linear infinite', margin:'0 auto 1rem' }}/>
        <p style={{ color:'var(--text-muted)', fontSize:'.875rem' }}>Loading your applications…</p>
      </div>
    </div>
  );

  return (
    <div className="animate-fade">

      {/* Page Header */}
      <section style={{ background:'var(--primary)', padding:'3.5rem 0' }}>
        <div className="container" style={{ display:'flex', alignItems:'center', justifyContent:'space-between', flexWrap:'wrap', gap:'1rem' }}>
          <div style={{ display:'flex', alignItems:'center', gap:'1.25rem' }}>
            <div style={{ width:52, height:52, background:'rgba(201,162,39,.15)', borderRadius:14, display:'flex', alignItems:'center', justifyContent:'center' }}>
              <ClipboardList size={26} color="#D4A827"/>
            </div>
            <div>
              <h1 style={{ color:'#fff', margin:0, fontSize:'clamp(1.4rem,3vw,2rem)' }}>My Applications</h1>
              <p style={{ color:'rgba(255,255,255,.65)', margin:0, fontSize:'.875rem' }}>
                {user?.name?.split(' ')[0] ? `Welcome, ${user.name.split(' ')[0]}` : 'Track your Zakat aid requests'}
              </p>
            </div>
          </div>
          <button onClick={() => navigate('/application')} className="btn btn-gold">
            <Plus size={16}/> New Application
          </button>
        </div>
      </section>

      {/* Stats bar */}
      {apps.length > 0 && (
        <div style={{ background:'#fff', borderBottom:'1px solid var(--border)', padding:'.75rem 0' }}>
          <div className="container" style={{ display:'flex', gap:'2rem', flexWrap:'wrap' }}>
            {[
              { label:'Total', count: apps.length, color:'var(--text)' },
              { label:'Approved', count: apps.filter(a=>a.status==='approved').length, color:'#15803d' },
              { label:'Pending',  count: apps.filter(a=>!a.status||a.status==='pending').length, color:'#92400e' },
              { label:'Rejected', count: apps.filter(a=>a.status==='rejected').length, color:'#b91c1c' },
            ].map(s => (
              <div key={s.label} style={{ display:'flex', alignItems:'center', gap:'.5rem' }}>
                <span style={{ fontSize:'1.1rem', fontWeight:800, color:s.color }}>{s.count}</span>
                <span style={{ fontSize:'.8rem', color:'var(--text-muted)' }}>{s.label}</span>
              </div>
            ))}
          </div>
        </div>
      )}

      {/* Content */}
      <section className="section" style={{ background:'var(--bg)', minHeight:'50vh' }}>
        <div className="container" style={{ maxWidth:900 }}>

          {error && (
            <div className="alert alert-error" style={{ marginBottom:'1.5rem' }}>
              <AlertCircle size={15} style={{ flexShrink:0 }}/> {error}
            </div>
          )}

          {apps.length === 0 ? (
            <div className="card" style={{ textAlign:'center', padding:'4rem 2rem' }}>
              <div style={{ width:72, height:72, background:'var(--bg)', border:'2px solid var(--border)', borderRadius:20, display:'flex', alignItems:'center', justifyContent:'center', margin:'0 auto 1.5rem' }}>
                <ClipboardList size={32} color="var(--text-light)"/>
              </div>
              <h3 style={{ color:'var(--text)', marginBottom:'.6rem' }}>No Applications Yet</h3>
              <p style={{ color:'var(--text-muted)', maxWidth:380, margin:'0 auto 2rem', fontSize:'.875rem', lineHeight:1.7 }}>
                You haven't submitted any Zakat aid applications. Apply now to be considered for our support programs.
              </p>
              <button onClick={() => navigate('/application')} className="btn btn-primary btn-lg">
                Apply for Aid <ArrowRight size={16}/>
              </button>
            </div>
          ) : (
            <div style={{ display:'flex', flexDirection:'column', gap:'1rem' }}>
              {apps.map((app) => {
                const s = cfg(app.status);
                return (
                  <div key={app._id} className="card" style={{ padding:'1.5rem', borderLeft:`4px solid ${s.color}` }}>
                    <div style={{ display:'flex', justifyContent:'space-between', alignItems:'flex-start', gap:'1rem', flexWrap:'wrap' }}>

                      {/* Left info */}
                      <div style={{ flex:1, minWidth:240 }}>
                        <div style={{ display:'flex', alignItems:'center', gap:'.6rem', marginBottom:'.75rem' }}>
                          <FileText size={16} color="var(--primary)"/>
                          <h4 style={{ fontSize:'.95rem', color:'var(--text)', margin:0 }}>{app.scheme}</h4>
                        </div>

                        <div style={{ display:'flex', flexWrap:'wrap', gap:'1.25rem', marginBottom:'.75rem' }}>
                          <span style={{ display:'flex', alignItems:'center', gap:'.35rem', fontSize:'.8rem', color:'var(--text-muted)' }}>
                            <User size={13}/> {app.name}
                          </span>
                          <span style={{ display:'flex', alignItems:'center', gap:'.35rem', fontSize:'.8rem', color:'var(--text-muted)' }}>
                            <Calendar size={13}/> {new Date(app.createdAt).toLocaleDateString('en-PK', { day:'numeric', month:'short', year:'numeric' })}
                          </span>
                          <span style={{ display:'flex', alignItems:'center', gap:'.35rem', fontSize:'.8rem', color:'var(--text-muted)' }}>
                            <MapPin size={13}/> {app.district}
                          </span>
                          <span style={{ display:'flex', alignItems:'center', gap:'.35rem', fontSize:'.8rem', color:'var(--text-muted)' }}>
                            <CreditCard size={13}/> CNIC: {app.cnic}
                          </span>
                        </div>

                        {/* Status messages */}
                        {app.status === 'approved' && (
                          <div style={{ background:'#f0fdf4', border:'1px solid #86efac', borderRadius:8, padding:'.65rem 1rem', fontSize:'.82rem', color:'#15803d' }}>
                            Your application has been approved. Our team will contact you shortly.
                          </div>
                        )}
                        {app.status === 'rejected' && app.adminComment && (
                          <div style={{ background:'#fef2f2', border:'1px solid #fca5a5', borderRadius:8, padding:'.65rem 1rem', fontSize:'.82rem', color:'#b91c1c' }}>
                            <strong>Feedback:</strong> {app.adminComment}
                          </div>
                        )}
                      </div>

                      {/* Status badge */}
                      <div style={{
                        display:'inline-flex', alignItems:'center', gap:'.4rem',
                        background:s.bg, color:s.color, border:`1px solid ${s.border}`,
                        padding:'.35rem .85rem', borderRadius:20, fontSize:'.78rem', fontWeight:700,
                        whiteSpace:'nowrap', alignSelf:'flex-start',
                      }}>
                        {s.icon} {s.label}
                      </div>
                    </div>
                  </div>
                );
              })}
            </div>
          )}
        </div>
      </section>
    </div>
  );
};

export default MyApplications;
