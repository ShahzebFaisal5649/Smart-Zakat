import React, { useState, useEffect } from 'react';
import { useNavigate } from 'react-router-dom';
import axios from 'axios';
import {
  BarChart, Bar, PieChart, Pie, Cell, LineChart, Line,
  XAxis, YAxis, CartesianGrid, Tooltip, Legend, ResponsiveContainer
} from 'recharts';
import {
  Users, FileText, Building2, Clock,
  DollarSign, BarChart2, AlertCircle, RefreshCw, Heart
} from 'lucide-react';

const API = import.meta.env.VITE_API_URL;
const COLORS = ['#D4A827', '#062B1B', '#dc2626', '#7c3aed', '#0284c7', '#16a34a'];

const PIE_STATUS_COLORS = { Pending:'#D4A827', Approved:'#062B1B', Rejected:'#dc2626' };

const StatCard = ({ icon, label, value, sub, color = 'var(--primary)' }) => (
  <div className="card" style={{ display:'flex', alignItems:'center', gap:'1.25rem', padding:'1.5rem' }}>
    <div style={{ background:`${color}18`, color, padding:'.9rem', borderRadius:12, flexShrink:0 }}>{icon}</div>
    <div>
      <p style={{ fontSize:'.82rem', color:'var(--text-muted)', marginBottom:'.2rem' }}>{label}</p>
      <h3 style={{ fontSize:'1.5rem', color:'var(--text)', margin:0 }}>{value}</h3>
      {sub && <p style={{ fontSize:'.78rem', color, marginTop:'.2rem', margin:0 }}>{sub}</p>}
    </div>
  </div>
);

const Analytics = () => {
  const navigate  = useNavigate();
  const [data,    setData]    = useState(null);
  const [loading, setLoading] = useState(true);
  const [error,   setError]   = useState('');

  const user = (() => { try { return JSON.parse(localStorage.getItem('user')); } catch { return null; } })();

  useEffect(() => {
    if (!user || user.role !== 'admin') { navigate('/login'); return; }
    fetchAll();
  }, []);

  const fetchAll = async () => {
    setLoading(true); setError('');
    try {
      const cfg = { headers: { Authorization: `Bearer ${user.token}` } };
      const [appsRes, donRes, ngoRes, usersRes] = await Promise.all([
        axios.get(`${API}/api/applications`, cfg),
        axios.get(`${API}/api/donations`,    cfg),
        axios.get(`${API}/api/ngos`,         cfg),
        axios.get(`${API}/api/auth/users`,   cfg),
      ]);

      // Handle paginated or plain array responses
      const applications = appsRes.data.applications || appsRes.data || [];
      const donations    = donRes.data.donations     || donRes.data  || [];
      const ngos         = Array.isArray(ngoRes.data) ? ngoRes.data  : [];
      const userCounts   = usersRes.data;

      setData({ applications, donations, ngos, userCounts });
    } catch (err) {
      console.error('Analytics fetch error:', err);
      setError(err.response?.data?.message || 'Failed to load analytics data.');
    } finally {
      setLoading(false);
    }
  };

  /* ── Loading ── */
  if (loading) return (
    <div style={{ background:'var(--bg)', minHeight:'calc(100vh - 68px)', display:'flex', alignItems:'center', justifyContent:'center' }}>
      <div style={{ textAlign:'center' }}>
        <div style={{ width:48, height:48, border:'3px solid var(--border)', borderTopColor:'var(--primary)', borderRadius:'50%', animation:'spin 1s linear infinite', margin:'0 auto 1rem' }}/>
        <p style={{ color:'var(--text-muted)', fontSize:'.875rem' }}>Loading analytics…</p>
      </div>
    </div>
  );

  /* ── Error ── */
  if (error) return (
    <div style={{ background:'var(--bg)', minHeight:'calc(100vh - 68px)', display:'flex', alignItems:'center', justifyContent:'center', flexDirection:'column', gap:'1rem' }}>
      <AlertCircle size={40} color="var(--error)"/>
      <p style={{ color:'var(--text-muted)' }}>{error}</p>
      <button onClick={fetchAll} className="btn btn-primary"><RefreshCw size={15}/> Retry</button>
    </div>
  );

  if (!data) return null;

  const { applications, donations, ngos, userCounts } = data;

  /* ── Derived stats ── */
  const totalZakat    = donations.reduce((s, d) => s + (d.amount || 0), 0);
  const approvedApps  = applications.filter(a => a.status === 'approved').length;
  const rejectedApps  = applications.filter(a => a.status === 'rejected').length;
  const pendingApps   = applications.filter(a => !a.status || a.status === 'pending').length;
  const approvedNGOs  = ngos.filter(n => n.status === 'approved').length;

  /* ── Chart data ── */
  const appStatusData = [
    { name:'Pending',  value: pendingApps  },
    { name:'Approved', value: approvedApps },
    { name:'Rejected', value: rejectedApps },
  ].filter(d => d.value > 0);

  const schemeData = Object.entries(
    applications.reduce((acc, app) => {
      const key = (app.scheme || 'Other').split('(')[0].trim();
      acc[key] = (acc[key] || 0) + 1;
      return acc;
    }, {})
  ).map(([name, count]) => ({ name, count }));

  const donationTrend = (() => {
    const byMonth = donations.reduce((acc, d) => {
      const m = new Date(d.createdAt).toLocaleString('default', { month:'short', year:'2-digit' });
      acc[m] = (acc[m] || 0) + (d.amount || 0);
      return acc;
    }, {});
    return Object.entries(byMonth).map(([month, amount]) => ({ month, amount })).slice(-6);
  })();

  const causeData = Object.entries(
    donations.reduce((acc, d) => {
      const k = (d.cause || 'Other').split('(')[0].trim();
      acc[k] = (acc[k] || 0) + (d.amount || 0);
      return acc;
    }, {})
  ).map(([cause, amount]) => ({ cause, amount }));

  const ngoFocusData = Object.entries(
    ngos.reduce((acc, n) => { acc[n.focusArea || 'Other'] = (acc[n.focusArea || 'Other'] || 0) + 1; return acc; }, {})
  ).map(([name, value]) => ({ name, value }));

  return (
    <div className="animate-fade">

      {/* Header */}
      <section style={{ background:'var(--primary)', padding:'3rem 0' }}>
        <div className="container" style={{ display:'flex', alignItems:'center', gap:'1.25rem' }}>
          <div style={{ width:52, height:52, background:'rgba(201,162,39,.15)', borderRadius:14, display:'flex', alignItems:'center', justifyContent:'center' }}>
            <BarChart2 size={26} color="#D4A827"/>
          </div>
          <div>
            <h1 style={{ color:'#fff', margin:0, fontSize:'clamp(1.4rem,3vw,2rem)' }}>Reports &amp; Analytics</h1>
            <p style={{ color:'rgba(255,255,255,.65)', margin:0, fontSize:'.875rem' }}>Real-time overview of Smart Zakat platform activity</p>
          </div>
          <button onClick={fetchAll} className="btn btn-sm" style={{ marginLeft:'auto', background:'rgba(255,255,255,.1)', color:'rgba(255,255,255,.85)', border:'1px solid rgba(255,255,255,.2)' }}>
            <RefreshCw size={13}/> Refresh
          </button>
        </div>
      </section>

      <section className="section" style={{ background:'var(--bg)' }}>
        <div className="container">

          {/* ── Stat Cards ── */}
          <div style={{ display:'grid', gridTemplateColumns:'repeat(auto-fit,minmax(220px,1fr))', gap:'1.25rem', marginBottom:'2rem' }}>
            <StatCard icon={<DollarSign size={22}/>} label="Total Zakat Collected"
              value={`PKR ${totalZakat.toLocaleString()}`} color="#062B1B"/>
            <StatCard icon={<FileText size={22}/>}   label="Total Applications"
              value={applications.length}
              sub={`${approvedApps} approved · ${pendingApps} pending`} color="#7c3aed"/>
            <StatCard icon={<Users size={22}/>}       label="Registered Users"
              value={userCounts?.total || 0}
              sub={`${userCounts?.donors || 0} donors · ${userCounts?.ngos || 0} NGOs`} color="#0284c7"/>
            <StatCard icon={<Building2 size={22}/>}  label="NGO Partners"
              value={ngos.length}
              sub={`${approvedNGOs} approved`} color="#b45309"/>
            <StatCard icon={<Heart size={22}/>}       label="Total Donations"
              value={donations.length}
              sub="completed transactions" color="#dc2626"/>
            <StatCard icon={<Clock size={22}/>}       label="Pending Review"
              value={pendingApps}
              sub="applications" color="#D4A827"/>
          </div>

          {/* ── Charts row 1 ── */}
          <div style={{ display:'grid', gridTemplateColumns:'1fr 1fr', gap:'1.5rem', marginBottom:'1.5rem' }}>

            {/* Application Status Pie */}
            <div className="card" style={{ padding:'2rem' }}>
              <h3 style={{ fontSize:'1rem', fontWeight:700, marginBottom:'1.5rem', color:'var(--text)' }}>Application Status</h3>
              {appStatusData.length > 0 ? (
                <ResponsiveContainer width="100%" height={260}>
                  <PieChart>
                    <Pie data={appStatusData} cx="50%" cy="50%" innerRadius={55} outerRadius={95}
                      dataKey="value"
                      label={({ name, percent }) => `${name} ${(percent*100).toFixed(0)}%`}
                      labelLine={false}>
                      {appStatusData.map((d, i) => (
                        <Cell key={i} fill={PIE_STATUS_COLORS[d.name] || COLORS[i]}/>
                      ))}
                    </Pie>
                    <Tooltip formatter={v => [`${v} applications`]}/>
                    <Legend/>
                  </PieChart>
                </ResponsiveContainer>
              ) : <p style={{ color:'var(--text-muted)', textAlign:'center', padding:'4rem 0', fontSize:'.875rem' }}>No application data yet.</p>}
            </div>

            {/* Applications by Scheme */}
            <div className="card" style={{ padding:'2rem' }}>
              <h3 style={{ fontSize:'1rem', fontWeight:700, marginBottom:'1.5rem', color:'var(--text)' }}>Applications by Scheme</h3>
              {schemeData.length > 0 ? (
                <ResponsiveContainer width="100%" height={260}>
                  <BarChart data={schemeData} margin={{ top:5, right:10, left:0, bottom:50 }}>
                    <CartesianGrid strokeDasharray="3 3" stroke="#f1f5f9"/>
                    <XAxis dataKey="name" tick={{ fontSize:10 }} angle={-25} textAnchor="end"/>
                    <YAxis allowDecimals={false} tick={{ fontSize:11 }}/>
                    <Tooltip/>
                    <Bar dataKey="count" name="Applications" fill="var(--primary)" radius={[5,5,0,0]}/>
                  </BarChart>
                </ResponsiveContainer>
              ) : <p style={{ color:'var(--text-muted)', textAlign:'center', padding:'4rem 0', fontSize:'.875rem' }}>No scheme data yet.</p>}
            </div>
          </div>

          {/* ── Charts row 2 ── */}
          <div style={{ display:'grid', gridTemplateColumns:'2fr 1fr', gap:'1.5rem', marginBottom:'1.5rem' }}>

            {/* Donation Trend */}
            <div className="card" style={{ padding:'2rem' }}>
              <h3 style={{ fontSize:'1rem', fontWeight:700, marginBottom:'1.5rem', color:'var(--text)' }}>Donation Trend (Last 6 Months)</h3>
              {donationTrend.length > 0 ? (
                <ResponsiveContainer width="100%" height={260}>
                  <LineChart data={donationTrend}>
                    <CartesianGrid strokeDasharray="3 3" stroke="#f1f5f9"/>
                    <XAxis dataKey="month" tick={{ fontSize:12 }}/>
                    <YAxis tick={{ fontSize:11 }} tickFormatter={v => `${(v/1000).toFixed(0)}k`}/>
                    <Tooltip formatter={v => [`PKR ${v.toLocaleString()}`]}/>
                    <Line type="monotone" dataKey="amount" name="Donations (PKR)"
                      stroke="var(--primary)" strokeWidth={3}
                      dot={{ fill:'var(--primary)', r:5 }} activeDot={{ r:7 }}/>
                  </LineChart>
                </ResponsiveContainer>
              ) : <p style={{ color:'var(--text-muted)', textAlign:'center', padding:'4rem 0', fontSize:'.875rem' }}>No donation data yet.</p>}
            </div>

            {/* NGO Focus Area */}
            <div className="card" style={{ padding:'2rem' }}>
              <h3 style={{ fontSize:'1rem', fontWeight:700, marginBottom:'1.5rem', color:'var(--text)' }}>NGOs by Focus Area</h3>
              {ngoFocusData.length > 0 ? (
                <ResponsiveContainer width="100%" height={260}>
                  <PieChart>
                    <Pie data={ngoFocusData} cx="50%" cy="50%" outerRadius={85}
                      dataKey="value" label={({ name }) => name} labelLine>
                      {ngoFocusData.map((_, i) => <Cell key={i} fill={COLORS[i % COLORS.length]}/>)}
                    </Pie>
                    <Tooltip/>
                  </PieChart>
                </ResponsiveContainer>
              ) : <p style={{ color:'var(--text-muted)', textAlign:'center', padding:'3rem 0', fontSize:'.875rem' }}>No NGO data yet.</p>}
            </div>
          </div>

          {/* ── Donations by Cause ── */}
          {causeData.length > 0 && (
            <div className="card" style={{ padding:'2rem' }}>
              <h3 style={{ fontSize:'1rem', fontWeight:700, marginBottom:'1.5rem', color:'var(--text)' }}>Donations by Cause (PKR)</h3>
              <ResponsiveContainer width="100%" height={220}>
                <BarChart data={causeData} layout="vertical" margin={{ top:5, right:30, left:40, bottom:5 }}>
                  <CartesianGrid strokeDasharray="3 3" stroke="#f1f5f9" horizontal={false}/>
                  <XAxis type="number" tick={{ fontSize:11 }} tickFormatter={v => `${(v/1000).toFixed(0)}k`}/>
                  <YAxis type="category" dataKey="cause" tick={{ fontSize:11 }} width={120}/>
                  <Tooltip formatter={v => [`PKR ${v.toLocaleString()}`]}/>
                  <Bar dataKey="amount" name="Amount (PKR)" fill="#D4A827" radius={[0,5,5,0]}/>
                </BarChart>
              </ResponsiveContainer>
            </div>
          )}

        </div>
      </section>
    </div>
  );
};

export default Analytics;
