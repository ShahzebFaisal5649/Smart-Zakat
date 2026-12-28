import React, { useState, useEffect, useRef } from 'react';
import { useNavigate } from 'react-router-dom';
import {
  LayoutDashboard, FileText, Heart, CheckCircle, XCircle, Clock,
  TrendingUp, ExternalLink, Building2, BarChart2, Image, Ticket,
  MessageSquare, Upload, Trash2, Star, Check, X
} from 'lucide-react';
import axios from 'axios';
import { API, authConfig, formatDate, openPrivateFile } from '../lib/api';
import { nextStage } from '../lib/stages';


const StatusBadge = ({ status }) => {
  const colors = {
    approved:    { bg: '#e8f5e9', text: '#2e7d32' },
    rejected:    { bg: '#ffebee', text: '#c62828' },
    pending:     { bg: '#fff3e0', text: '#ef6c00' },
    open:        { bg: '#e3f2fd', text: '#1565c0' },
    'in-progress': { bg: '#f3e5f5', text: '#6a1b9a' },
    resolved:    { bg: '#e8f5e9', text: '#2e7d32' },
    closed:      { bg: '#f5f5f5', text: '#616161' },
    completed:   { bg: '#e8f5e9', text: '#2e7d32' },
  };
  const c = colors[status] || colors.pending;
  return (
    <span style={{ padding: '0.3rem 0.8rem', borderRadius: '20px', fontSize: '0.75rem', fontWeight: 600, backgroundColor: c.bg, color: c.text }}>
      {status?.toUpperCase()}
    </span>
  );
};

const AdminDashboard = () => {
  const navigate  = useNavigate();
  const [activeTab, setActiveTab] = useState('applications');

  const [applications,  setApplications]  = useState([]);
  const [donations,     setDonations]     = useState([]);
  const [ngos,          setNgos]          = useState([]);
  const [media,         setMedia]         = useState([]);
  const [tickets,       setTickets]       = useState([]);
  const [testimonials,  setTestimonials]  = useState([]);
  const [loading,       setLoading]       = useState(true);
  const [stats,         setStats]         = useState({ totalZakat: 0, pendingApps: 0, openTickets: 0 });

  // Media upload state
  const [showUploadForm,   setShowUploadForm]   = useState(false);
  const [mediaUploadData,  setMediaUploadData]  = useState({ title: '', description: '' });
  const [mediaFile,        setMediaFile]        = useState(null);
  const [uploadLoading,    setUploadLoading]    = useState(false);
  const fileInputRef = useRef(null);

  const getAuthConfig = authConfig;

  const fetchData = async () => {
    try {
      const cfg = getAuthConfig();
      const [appsRes, donRes, ngoRes, mediaRes, ticketsRes, testimonialsRes, statsRes] = await Promise.all([
        axios.get(`${API}/api/applications`, cfg),
        axios.get(`${API}/api/donations`,    cfg),
        axios.get(`${API}/api/ngos`,         cfg),
        axios.get(`${API}/api/media`),
        axios.get(`${API}/api/tickets`,      cfg),
        axios.get(`${API}/api/testimonials/admin`, cfg),
        axios.get(`${API}/api/stats`, cfg)
      ]);

      // Handle paginated responses
      const apps  = appsRes.data.applications  || appsRes.data;
      const dons  = donRes.data.donations      || donRes.data;

      setApplications(apps);
      setDonations(dons);
      setNgos(ngoRes.data);
      setMedia(mediaRes.data);
      setTickets(ticketsRes.data);
      setTestimonials(testimonialsRes.data);

      const { totalAmount, applicationStatus, openTickets } = statsRes.data;
      const pending = applicationStatus.find(s => s.name === 'pending')?.count || 0;
      setStats({ totalZakat: totalAmount, pendingApps: pending, openTickets });
    } catch (err) {
      console.error('Admin fetch error:', err);
      if (err.response?.status === 401 || err.response?.status === 403) {
        alert('Session expired. Please log in again.');
        localStorage.removeItem('user');
        window.location.href = '/login';
      }
    } finally {
      setLoading(false);
    }
  };

  useEffect(() => {
    fetchData();
    // Initial load only; actions call fetchData again themselves.
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, []);

  // ── Donation actions ──
  const advanceDonation = async (don) => {
    const next = nextStage(don.timeline);
    const note = window.prompt(`Mark as ${next.label.toLowerCase()}. Add a note for the donor (optional):`);
    if (note === null) return;
    try {
      await axios.post(`${API}/api/donations/${don._id}/timeline`, { stage: next.key, note }, getAuthConfig());
      fetchData();
    } catch (err) { alert(err.response?.data?.message || 'Failed to update the donation.'); }
  };

  // ── Application actions ──────────────────────────────────────────────────
  const updateAppStatus = async (id, status, comment = '') => {
    try {
      const payload = { status, ...(comment && { adminComment: comment }) };
      await axios.put(`${API}/api/applications/${id}`, payload, getAuthConfig());
      fetchData();
    } catch { alert('Failed to update application status.'); }
  };

  const handleAppReject = (id) => {
    const reason = window.prompt('Enter rejection reason (will be emailed to applicant):');
    if (reason !== null) updateAppStatus(id, 'rejected', reason);
  };

  // ── NGO actions ──────────────────────────────────────────────────────────
  const updateNGOStatus = async (id, status, comment = '') => {
    try {
      const payload = { status, ...(comment && { adminComment: comment }) };
      await axios.put(`${API}/api/ngos/${id}`, payload, getAuthConfig());
      fetchData();
    } catch { alert('Failed to update NGO status.'); }
  };

  const handleNGOReject = (id) => {
    const reason = window.prompt('Enter rejection reason for NGO (will be emailed to them):');
    if (reason !== null) updateNGOStatus(id, 'rejected', reason);
  };

  // ── Media upload ─────────────────────────────────────────────────────────
  const handleMediaUpload = async (e) => {
    e.preventDefault();
    if (!mediaFile) return alert('Please select a file to upload.');
    if (!mediaUploadData.title.trim()) return alert('Please enter a title.');

    setUploadLoading(true);
    try {
      const formData = new FormData();
      formData.append('media', mediaFile);
      formData.append('title', mediaUploadData.title);
      formData.append('description', mediaUploadData.description);

      const cfg = authConfig();
      await axios.post(`${API}/api/media`, formData, cfg);
      setShowUploadForm(false);
      setMediaUploadData({ title: '', description: '' });
      setMediaFile(null);
      fetchData();
    } catch (err) {
      alert(err.response?.data?.message || 'Upload failed. Please try again.');
    } finally {
      setUploadLoading(false);
    }
  };

  const handleDeleteMedia = async (id) => {
    if (!window.confirm('Delete this media item?')) return;
    try {
      await axios.delete(`${API}/api/media/${id}`, getAuthConfig());
      fetchData();
    } catch { alert('Failed to delete media.'); }
  };

  // ── Ticket actions ───────────────────────────────────────────────────────
  const updateTicketStatus = async (id, status) => {
    try {
      await axios.put(`${API}/api/tickets/${id}`, { status }, getAuthConfig());
      fetchData();
    } catch { alert('Failed to update ticket.'); }
  };

  const addTicketResponse = async (id) => {
    const message = window.prompt('Enter your response to this ticket:');
    if (!message) return;
    try {
      await axios.post(`${API}/api/tickets/${id}/response`, { message }, getAuthConfig());
      fetchData();
    } catch { alert('Failed to add response.'); }
  };

  // ── Testimonial actions ──────────────────────────────────────────────────
  const approveTestimonial = async (id) => {
    try {
      await axios.put(`${API}/api/testimonials/${id}/approve`, {}, getAuthConfig());
      fetchData();
    } catch { alert('Failed to approve testimonial.'); }
  };

  const deleteTestimonial = async (id) => {
    if (!window.confirm('Delete this testimonial?')) return;
    try {
      await axios.delete(`${API}/api/testimonials/${id}`, getAuthConfig());
      fetchData();
    } catch { alert('Failed to delete testimonial.'); }
  };

  const tabs = [
    { key: 'applications', label: `Applications (${applications.length})`, icon: <FileText size={15}/> },
    { key: 'donations',    label: `Donations (${donations.length})`,       icon: <Heart size={15}/> },
    { key: 'ngos',         label: `NGOs (${ngos.length})`,                 icon: <Building2 size={15}/> },
    { key: 'media',        label: `Media (${media.length})`,               icon: <Image size={15}/> },
    { key: 'tickets',      label: `Tickets (${tickets.length})`,           icon: <Ticket size={15}/> },
    { key: 'testimonials', label: `Testimonials (${testimonials.length})`, icon: <MessageSquare size={15}/> },
  ];

  if (loading) {
    return <div className="container" style={{ padding: '4rem', textAlign: 'center', color: 'var(--text-muted)' }}>Loading Admin Console...</div>;
  }

  return (
    <div className="animate-fade" style={{ backgroundColor: 'var(--bg-secondary)', minHeight: '100vh', padding: '2rem 0' }}>
      <div className="container">

        {/* Header */}
        <div style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'center', marginBottom: '2rem', flexWrap: 'wrap', gap: '1rem' }}>
          <div>
            <h1 style={{ color: 'var(--primary)', display: 'flex', alignItems: 'center', gap: '0.8rem' }}>
              <LayoutDashboard size={32} /> Admin Control Center
            </h1>
            <p style={{ color: 'var(--text-muted)' }}>Manage Zakat flows, applications, and platform content.</p>
          </div>
          <div style={{ display: 'flex', gap: '0.5rem' }}>
            <button onClick={() => navigate('/analytics')} className="btn" style={{ background: 'var(--primary)', color: 'white', display: 'flex', alignItems: 'center', gap: '0.4rem' }}>
              <BarChart2 size={16} /> Analytics
            </button>
            <button onClick={fetchData} className="btn" style={{ background: 'white', border: '1px solid var(--border-light)' }}>
              Refresh
            </button>
          </div>
        </div>

        {/* Stats */}
        <div style={{ display: 'grid', gridTemplateColumns: 'repeat(auto-fit, minmax(220px, 1fr))', gap: '1.5rem', marginBottom: '3rem' }}>
          {[
            { icon: <TrendingUp size={24}/>, bg: '#e0f2f1', color: 'var(--primary)', label: 'Total Zakat Pool', value: `PKR ${stats.totalZakat.toLocaleString()}` },
            { icon: <Clock size={24}/>,      bg: '#fff3e0', color: '#ef6c00',        label: 'Pending Applications', value: stats.pendingApps },
            { icon: <Ticket size={24}/>,     bg: '#e3f2fd', color: '#1565c0',        label: 'Open Tickets',        value: stats.openTickets },
          ].map(s => (
            <div key={s.label} className="card" style={{ display: 'flex', alignItems: 'center', gap: '1.5rem' }}>
              <div style={{ backgroundColor: s.bg, color: s.color, padding: '1rem', borderRadius: '12px' }}>{s.icon}</div>
              <div>
                <p style={{ fontSize: '0.9rem', color: 'var(--text-muted)', marginBottom: '0.2rem' }}>{s.label}</p>
                <h3 style={{ fontSize: '1.4rem' }}>{s.value}</h3>
              </div>
            </div>
          ))}
        </div>

        {/* Tabs */}
        <div style={{ display: 'flex', borderBottom: '1px solid #e2e8f0', marginBottom: '2rem', overflowX: 'auto', gap: '0' }}>
          {tabs.map(tab => (
            <button
              key={tab.key}
              onClick={() => setActiveTab(tab.key)}
              style={{
                padding: '0.8rem 1.4rem',
                borderBottom: activeTab === tab.key ? '3px solid var(--primary)' : '3px solid transparent',
                color: activeTab === tab.key ? 'var(--primary)' : 'var(--text-muted)',
                fontWeight: 600, background: 'none', cursor: 'pointer',
                whiteSpace: 'nowrap',
                display: 'flex', alignItems: 'center', gap: '0.4rem',
                fontSize: '0.88rem'
              }}
            >
              {tab.icon} {tab.label}
            </button>
          ))}
        </div>

        {/* Content */}
        <div className="card" style={{ padding: 0, overflow: 'hidden' }}>

          {/* ── Applications ── */}
          {activeTab === 'applications' && (
            <div style={{ overflowX: 'auto' }}>
              <table style={{ width: '100%', borderCollapse: 'collapse', textAlign: 'left' }}>
                <thead style={{ backgroundColor: 'var(--bg-tertiary)' }}>
                  <tr>
                    {['Applicant', 'Scheme', 'District', 'Proof', 'Status', 'Action'].map(h => (
                      <th key={h} style={{ padding: '1rem', fontSize: '0.85rem', color: 'var(--text-muted)', fontWeight: 600 }}>{h}</th>
                    ))}
                  </tr>
                </thead>
                <tbody>
                  {applications.length === 0 ? (
                    <tr><td colSpan={6} style={{ padding: '2rem', textAlign: 'center', color: 'var(--text-muted)' }}>No applications yet.</td></tr>
                  ) : applications.map(app => (
                    <tr key={app._id} style={{ borderBottom: '1px solid #f1f5f9' }}>
                      <td style={{ padding: '1rem' }}>
                        <div style={{ fontWeight: 600 }}>{app.name}</div>
                        <div style={{ fontSize: '0.8rem', color: 'var(--text-muted)' }}>{app.cnic}</div>
                        <div style={{ fontSize: '0.75rem', color: 'var(--text-muted)' }}>{app.email}</div>
                      </td>
                      <td style={{ padding: '1rem' }}>{app.scheme}</td>
                      <td style={{ padding: '1rem' }}>{app.district}</td>
                      <td style={{ padding: '1rem' }}>
                        {[app.cnicProof, ...(app.supportingDocs || [])].filter(Boolean).map((doc, i) => (
                          <button key={doc} type="button" className="btn btn-ghost btn-sm"
                            onClick={() => openPrivateFile(`/api/applications/${app._id}/documents/${doc.split('/').pop()}`)
                              .catch(() => alert('Document not found.'))}>
                            {app.cnicProof && i === 0 ? 'CNIC' : `Document ${app.cnicProof ? i : i + 1}`} <ExternalLink size={13}/>
                          </button>
                        ))}
                        {!app.cnicProof && !app.supportingDocs?.length && <span style={{ color: '#9ca3af', fontSize: '0.8rem' }}>None</span>}
                      </td>
                      <td style={{ padding: '1rem' }}><StatusBadge status={app.status}/></td>
                      <td style={{ padding: '1rem' }}>
                        <div style={{ display: 'flex', gap: '0.5rem' }}>
                          <button onClick={() => updateAppStatus(app._id, 'approved')} title="Approve"
                            style={{ color: '#2ecc71', background: 'none', padding: '0.3rem', borderRadius: '50%', cursor: 'pointer' }}>
                            <CheckCircle size={20}/>
                          </button>
                          <button onClick={() => handleAppReject(app._id)} title="Reject"
                            style={{ color: '#e74c3c', background: 'none', padding: '0.3rem', borderRadius: '50%', cursor: 'pointer' }}>
                            <XCircle size={20}/>
                          </button>
                        </div>
                      </td>
                    </tr>
                  ))}
                </tbody>
              </table>
            </div>
          )}

          {/* ── Donations ── */}
          {activeTab === 'donations' && (
            <div style={{ overflowX: 'auto' }}>
              <table style={{ width: '100%', borderCollapse: 'collapse', textAlign: 'left' }}>
                <thead style={{ backgroundColor: 'var(--bg-tertiary)' }}>
                  <tr>
                    {['Reference', 'Donor', 'Cause', 'Amount (PKR)', 'Date', 'Stage'].map(h => (
                      <th key={h} style={{ padding: '1rem', fontSize: '0.85rem', color: 'var(--text-muted)', fontWeight: 600 }}>{h}</th>
                    ))}
                  </tr>
                </thead>
                <tbody>
                  {donations.length === 0 ? (
                    <tr><td colSpan={6} style={{ padding: '2rem', textAlign: 'center', color: 'var(--text-muted)' }}>No donations yet.</td></tr>
                  ) : donations.map(don => (
                    <tr key={don._id} style={{ borderBottom: '1px solid #f1f5f9' }}>
                      <td style={{ padding: '1rem', fontFamily: 'monospace', fontSize: '0.8rem' }} title={don.transactionId}>{String(don.transactionId || don._id).slice(0, 13)}</td>
                      <td style={{ padding: '1rem' }}>
                        {don.isAnonymous
                          ? <span style={{ color:'var(--text-muted)', fontStyle:'italic' }}>Anonymous</span>
                          : (don.displayName || don.donor?.name || don.donorName || 'Anonymous')}
                      </td>
                      <td style={{ padding: '1rem' }}>{don.cause}</td>
                      <td style={{ padding: '1rem', fontWeight: 700, color: 'var(--primary)' }}>
                        {Number(don.amount).toLocaleString()}
                      </td>
                      <td style={{ padding: '1rem', whiteSpace: 'nowrap' }}>{formatDate(don.createdAt)}</td>
                      <td style={{ padding: '1rem', whiteSpace: 'nowrap' }}>
                        <span className="badge badge-primary">{don.timeline?.at(-1)?.stage || 'received'}</span>
                        {nextStage(don.timeline) && (
                          <button type="button" className="btn btn-outline btn-sm" style={{ marginLeft: '.5rem' }} onClick={() => advanceDonation(don)}>
                            Mark {nextStage(don.timeline).label.toLowerCase()}
                          </button>
                        )}
                      </td>
                    </tr>
                  ))}
                </tbody>
              </table>
            </div>
          )}

          {/* ── NGOs ── */}
          {activeTab === 'ngos' && (
            <div style={{ overflowX: 'auto' }}>
              <table style={{ width: '100%', borderCollapse: 'collapse', textAlign: 'left' }}>
                <thead style={{ backgroundColor: 'var(--bg-tertiary)' }}>
                  <tr>
                    {['NGO Name', 'Focus Area', 'Contact', 'Required (PKR)', 'Status', 'Action'].map(h => (
                      <th key={h} style={{ padding: '1rem', fontSize: '0.85rem', color: 'var(--text-muted)', fontWeight: 600 }}>{h}</th>
                    ))}
                  </tr>
                </thead>
                <tbody>
                  {ngos.length === 0 ? (
                    <tr><td colSpan={6} style={{ padding: '2rem', textAlign: 'center', color: 'var(--text-muted)' }}>No NGO registrations yet.</td></tr>
                  ) : ngos.map(ngo => (
                    <tr key={ngo._id} style={{ borderBottom: '1px solid #f1f5f9' }}>
                      <td style={{ padding: '1rem' }}>
                        <div style={{ fontWeight: 600 }}>{ngo.name}</div>
                        <div style={{ fontSize: '0.8rem', color: 'var(--text-muted)' }}>{ngo.registrationNumber}</div>
                      </td>
                      <td style={{ padding: '1rem' }}>{ngo.focusArea}</td>
                      <td style={{ padding: '1rem' }}>
                        <div style={{ fontSize: '0.85rem' }}>{ngo.email}</div>
                        <div style={{ fontSize: '0.8rem', color: 'var(--text-muted)' }}>{ngo.phone}</div>
                      </td>
                      <td style={{ padding: '1rem', fontWeight: 700, color: 'var(--primary)' }}>
                        {Number(ngo.requiredAmount).toLocaleString()}
                      </td>
                      <td style={{ padding: '1rem' }}><StatusBadge status={ngo.status}/></td>
                      <td style={{ padding: '1rem' }}>
                        <div style={{ display: 'flex', gap: '0.5rem' }}>
                          <button onClick={() => updateNGOStatus(ngo._id, 'approved')} title="Approve"
                            style={{ color: '#2ecc71', background: 'none', padding: '0.3rem', borderRadius: '50%', cursor: 'pointer' }}>
                            <CheckCircle size={20}/>
                          </button>
                          <button onClick={() => handleNGOReject(ngo._id)} title="Reject"
                            style={{ color: '#e74c3c', background: 'none', padding: '0.3rem', borderRadius: '50%', cursor: 'pointer' }}>
                            <XCircle size={20}/>
                          </button>
                        </div>
                      </td>
                    </tr>
                  ))}
                </tbody>
              </table>
            </div>
          )}

          {/* ── Media ── */}
          {activeTab === 'media' && (
            <div style={{ padding: '2rem' }}>
              <div style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'center', marginBottom: '1.5rem' }}>
                <h3 style={{ margin: 0 }}>Impact Media Gallery</h3>
                <button
                  onClick={() => setShowUploadForm(!showUploadForm)}
                  className="btn btn-primary"
                  style={{ display: 'flex', alignItems: 'center', gap: '0.5rem' }}
                >
                  <Upload size={16}/> {showUploadForm ? 'Cancel' : 'Upload Media'}
                </button>
              </div>

              {/* Upload Form */}
              {showUploadForm && (
                <div className="card" style={{ padding: '1.5rem', marginBottom: '2rem', border: '2px dashed var(--primary)', backgroundColor: '#f0fdf4' }}>
                  <h4 style={{ marginBottom: '1rem', color: 'var(--primary)' }}>Upload New Media</h4>
                  <form onSubmit={handleMediaUpload}>
                    <div style={{ display: 'grid', gridTemplateColumns: '1fr 1fr', gap: '1rem', marginBottom: '1rem' }}>
                      <div>
                        <label style={{ display: 'block', marginBottom: '0.4rem', fontWeight: 500, fontSize: '0.9rem' }}>Title *</label>
                        <input
                          type="text" required
                          value={mediaUploadData.title}
                          onChange={e => setMediaUploadData(p => ({ ...p, title: e.target.value }))}
                          placeholder="e.g. Eid Distribution 2025"
                          style={{ width: '100%', padding: '0.7rem', border: '1px solid #ddd', borderRadius: '6px' }}
                        />
                      </div>
                      <div>
                        <label style={{ display: 'block', marginBottom: '0.4rem', fontWeight: 500, fontSize: '0.9rem' }}>Description</label>
                        <input
                          type="text"
                          value={mediaUploadData.description}
                          onChange={e => setMediaUploadData(p => ({ ...p, description: e.target.value }))}
                          placeholder="Optional description"
                          style={{ width: '100%', padding: '0.7rem', border: '1px solid #ddd', borderRadius: '6px' }}
                        />
                      </div>
                    </div>
                    <div style={{ marginBottom: '1rem' }}>
                      <label style={{ display: 'block', marginBottom: '0.4rem', fontWeight: 500, fontSize: '0.9rem' }}>Media File * (Image or Video, max 50MB)</label>
                      <input
                        ref={fileInputRef}
                        type="file"
                        accept="image/*,video/mp4,video/webm"
                        onChange={e => setMediaFile(e.target.files[0])}
                        style={{ display: 'block', padding: '0.5rem' }}
                      />
                      {mediaFile && (
                        <p style={{ fontSize: '0.8rem', color: 'var(--primary)', marginTop: '0.3rem' }}>
                          Selected: {mediaFile.name} ({(mediaFile.size / 1024 / 1024).toFixed(2)} MB)
                        </p>
                      )}
                    </div>
                    <button
                      type="submit" disabled={uploadLoading}
                      className="btn btn-primary"
                      style={{ opacity: uploadLoading ? 0.7 : 1 }}
                    >
                      {uploadLoading ? 'Uploading...' : 'Upload'}
                    </button>
                  </form>
                </div>
              )}

              {/* Media Grid */}
              <div style={{ display: 'grid', gridTemplateColumns: 'repeat(auto-fill, minmax(240px, 1fr))', gap: '1rem' }}>
                {media.length === 0 ? (
                  <p style={{ gridColumn: '1/-1', textAlign: 'center', color: 'var(--text-muted)', padding: '3rem' }}>
                    No media uploaded yet. Use the "Upload Media" button above to add impact photos and videos.
                  </p>
                ) : media.map(item => (
                  <div key={item._id} className="card" style={{ padding: '1rem', position: 'relative' }}>
                    {item.type === 'image' ? (
                      <img src={`${API}${item.url}`} alt={item.title}
                        style={{ width: '100%', height: '160px', objectFit: 'cover', borderRadius: '6px' }} />
                    ) : (
                      <video src={`${API}${item.url}`} controls
                        style={{ width: '100%', height: '160px', objectFit: 'cover', borderRadius: '6px' }} />
                    )}
                    <h4 style={{ marginTop: '0.7rem', fontSize: '0.9rem', fontWeight: 600 }}>{item.title}</h4>
                    {item.description && (
                      <p style={{ fontSize: '0.78rem', color: 'var(--text-muted)', marginTop: '0.2rem' }}>{item.description}</p>
                    )}
                    <div style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'center', marginTop: '0.7rem' }}>
                      <span style={{ fontSize: '0.75rem', color: 'var(--text-muted)' }}>
                        {new Date(item.createdAt).toLocaleDateString()}
                      </span>
                      <button onClick={() => handleDeleteMedia(item._id)}
                        style={{ color: '#e74c3c', background: 'none', border: 'none', cursor: 'pointer', display: 'flex', alignItems: 'center', gap: '0.3rem', fontSize: '0.8rem' }}>
                        <Trash2 size={14}/> Delete
                      </button>
                    </div>
                  </div>
                ))}
              </div>
            </div>
          )}

          {/* ── Tickets ── */}
          {activeTab === 'tickets' && (
            <div style={{ overflowX: 'auto' }}>
              <table style={{ width: '100%', borderCollapse: 'collapse', textAlign: 'left' }}>
                <thead style={{ backgroundColor: 'var(--bg-tertiary)' }}>
                  <tr>
                    {['Subject', 'Category', 'Priority', 'Submitted By', 'Status', 'Actions'].map(h => (
                      <th key={h} style={{ padding: '1rem', fontSize: '0.85rem', color: 'var(--text-muted)', fontWeight: 600 }}>{h}</th>
                    ))}
                  </tr>
                </thead>
                <tbody>
                  {tickets.length === 0 ? (
                    <tr><td colSpan={6} style={{ padding: '2rem', textAlign: 'center', color: 'var(--text-muted)' }}>No support tickets.</td></tr>
                  ) : tickets.map(t => (
                    <tr key={t._id} style={{ borderBottom: '1px solid #f1f5f9' }}>
                      <td style={{ padding: '1rem' }}>
                        <div style={{ fontWeight: 600, fontSize: '0.9rem' }}>{t.subject}</div>
                        <div style={{ fontSize: '0.78rem', color: 'var(--text-muted)', maxWidth: '200px', whiteSpace: 'nowrap', overflow: 'hidden', textOverflow: 'ellipsis' }}>
                          {t.description}
                        </div>
                        {t.responses?.length > 0 && (
                          <span style={{ fontSize: '0.72rem', color: 'var(--primary)' }}>{t.responses.length} response(s)</span>
                        )}
                      </td>
                      <td style={{ padding: '1rem', textTransform: 'capitalize' }}>{t.category}</td>
                      <td style={{ padding: '1rem' }}>
                        <span style={{
                          padding: '0.2rem 0.6rem', borderRadius: '12px', fontSize: '0.75rem', fontWeight: 600,
                          backgroundColor: t.priority === 'urgent' ? '#fee2e2' : t.priority === 'high' ? '#fef3c7' : '#f1f5f9',
                          color:           t.priority === 'urgent' ? '#991b1b' : t.priority === 'high' ? '#92400e' : '#475569'
                        }}>
                          {t.priority?.toUpperCase()}
                        </span>
                      </td>
                      <td style={{ padding: '1rem' }}>
                        <div style={{ fontSize: '0.85rem' }}>{t.submittedBy?.name || '—'}</div>
                        <div style={{ fontSize: '0.75rem', color: 'var(--text-muted)' }}>{t.submittedBy?.email}</div>
                      </td>
                      <td style={{ padding: '1rem' }}><StatusBadge status={t.status}/></td>
                      <td style={{ padding: '1rem' }}>
                        <div style={{ display: 'flex', gap: '0.4rem', flexWrap: 'wrap' }}>
                          {t.status !== 'resolved' && (
                            <button onClick={() => updateTicketStatus(t._id, 'resolved')}
                              style={{ fontSize: '0.75rem', color: '#2e7d32', background: '#e8f5e9', border: 'none', padding: '0.3rem 0.6rem', borderRadius: '6px', cursor: 'pointer' }}>
                              Resolve
                            </button>
                          )}
                          {t.status === 'open' && (
                            <button onClick={() => updateTicketStatus(t._id, 'in-progress')}
                              style={{ fontSize: '0.75rem', color: '#6a1b9a', background: '#f3e5f5', border: 'none', padding: '0.3rem 0.6rem', borderRadius: '6px', cursor: 'pointer' }}>
                              In Progress
                            </button>
                          )}
                          <button onClick={() => addTicketResponse(t._id)}
                            style={{ fontSize: '0.75rem', color: '#1565c0', background: '#e3f2fd', border: 'none', padding: '0.3rem 0.6rem', borderRadius: '6px', cursor: 'pointer' }}>
                            Respond
                          </button>
                        </div>
                      </td>
                    </tr>
                  ))}
                </tbody>
              </table>
            </div>
          )}

          {/* ── Testimonials ── */}
          {activeTab === 'testimonials' && (
            <div style={{ padding: '2rem' }}>
              <h3 style={{ marginBottom: '1.5rem' }}>Testimonial Moderation</h3>
              <div style={{ display: 'grid', gap: '1rem' }}>
                {testimonials.length === 0 ? (
                  <p style={{ textAlign: 'center', color: 'var(--text-muted)', padding: '2rem' }}>No testimonials submitted yet.</p>
                ) : testimonials.map(t => (
                  <div key={t._id} className="card" style={{ padding: '1.2rem', display: 'flex', justifyContent: 'space-between', alignItems: 'flex-start', gap: '1rem', flexWrap: 'wrap' }}>
                    <div style={{ flex: 1 }}>
                      <div style={{ display: 'flex', alignItems: 'center', gap: '0.8rem', marginBottom: '0.5rem' }}>
                        <strong>{t.name}</strong>
                        <span style={{ display: 'flex', gap: '2px' }}>
                          {[1,2,3,4,5].map(s => (
                            <Star key={s} size={14} fill={s <= t.rating ? '#f59e0b' : 'none'} color={s <= t.rating ? '#f59e0b' : '#d1d5db'}/>
                          ))}
                        </span>
                        <StatusBadge status={t.isApproved ? 'approved' : 'pending'}/>
                      </div>
                      <p style={{ color: 'var(--text-muted)', fontSize: '0.9rem', margin: 0 }}>{t.message}</p>
                      <p style={{ fontSize: '0.75rem', color: '#94a3b8', marginTop: '0.4rem' }}>
                        {t.submittedBy?.email} · {new Date(t.createdAt).toLocaleDateString()}
                      </p>
                    </div>
                    <div style={{ display: 'flex', gap: '0.5rem', flexShrink: 0 }}>
                      {!t.isApproved && (
                        <button onClick={() => approveTestimonial(t._id)}
                          style={{ color: '#2e7d32', background: '#e8f5e9', border: 'none', padding: '0.4rem 0.8rem', borderRadius: '6px', cursor: 'pointer', display: 'flex', alignItems: 'center', gap: '0.3rem', fontSize: '0.8rem' }}>
                          <Check size={14}/> Approve
                        </button>
                      )}
                      <button onClick={() => deleteTestimonial(t._id)}
                        style={{ color: '#c62828', background: '#ffebee', border: 'none', padding: '0.4rem 0.8rem', borderRadius: '6px', cursor: 'pointer', display: 'flex', alignItems: 'center', gap: '0.3rem', fontSize: '0.8rem' }}>
                        <X size={14}/> Delete
                      </button>
                    </div>
                  </div>
                ))}
              </div>
            </div>
          )}

        </div>
      </div>
    </div>
  );
};

export default AdminDashboard;
