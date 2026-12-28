import React, { useState } from 'react';
import { ClipboardList, User, MapPin, Upload, Send, CheckCircle, X } from 'lucide-react';
import DocumentUpload from '../components/DocumentUpload';
import axios from 'axios';
import { Link } from 'react-router-dom';
import { authConfig } from '../lib/api';

const Application = () => {
  const [step, setStep] = useState(1);
  const [loading, setLoading] = useState(false);
  const [submitted, setSubmitted] = useState(false);
  const [error, setError] = useState('');
  const [supportingDocs, setSupportingDocs] = useState([]);
  const [formData, setFormData] = useState({
    name: '',
    cnic: '',
    email: '',
    address: '',
    district: '',
    phone: '',
    scheme: 'Sustenance Support (Guzara)',
    amountNeeded: '',
    description: '',
    cnicProof: null
  });

  const { name, cnic, email, address, district, phone, scheme, amountNeeded, description, cnicProof } = formData;

  const onChange = (e) => {
    if (e.target.name === 'cnicProof') {
      setFormData({ ...formData, [e.target.name]: e.target.files[0] });
    } else {
      setFormData({ ...formData, [e.target.name]: e.target.value });
    }
  };

  const clearFile = () => {
    setFormData({ ...formData, cnicProof: null });
    document.getElementById('file-upload').value = ""; // Reset input
  };

  // Validate the visible step before moving on.
  const nextStep = (e) => {
    const form = e?.currentTarget?.form || e?.currentTarget;
    if (form && !form.reportValidity()) return;
    setError('');
    setStep(prev => prev + 1);
  };
  const prevStep = () => setStep(prev => prev - 1);

  const handleSubmit = async (e) => {
    e.preventDefault();
    if (step < 3) return nextStep(e);

    setLoading(true);
    setError('');

    try {
      const uploadData = new FormData();
      const fields = { name, cnic, email, address, district, phone, scheme, amountNeeded, description };
      Object.entries(fields).forEach(([key, value]) => uploadData.append(key, value));
      if (cnicProof) uploadData.append('cnicProof', cnicProof);
      supportingDocs.forEach((file) => uploadData.append('supportingDocs', file));

      await axios.post(`${import.meta.env.VITE_API_URL || ''}/api/applications`, uploadData, authConfig());
      setSubmitted(true);
    } catch (err) {
      setError(err.response?.data?.message || 'Form submission failed. Please try again.');
    } finally {
      setLoading(false);
    }
  };

  if (submitted) {
    return (
      <div className="animate-fade container" style={{ padding: '8rem 2rem', textAlign: 'center' }}>
        <CheckCircle size={80} color="var(--success)" style={{ marginBottom: '2rem' }} />
        <h1 style={{ color: 'var(--primary)', marginBottom: '1rem' }}>Application Submitted!</h1>
        <p style={{ color: 'var(--text-muted)', maxWidth: '500px', margin: '0 auto 2.5rem auto' }}>
          Your Zakat application has been received and is waiting for review by the admin. You can follow its status under My Applications.
        </p>
        <div className="button-row">
          <Link to="/my-applications" className="btn btn-primary">View my applications</Link>
          <button onClick={() => { setSubmitted(false); setStep(1); setSupportingDocs([]); }} className="btn btn-secondary">Submit another</button>
        </div>
      </div>
    );
  }

  return (
    <div className="animate-fade">
      <section className="section" style={{ backgroundColor: 'var(--bg-secondary)', minHeight: '80vh' }}>
        <div className="container" style={{ maxWidth: '1000px', margin: '0 auto' }}>
          <div style={{ textAlign: 'center', marginBottom: '4rem' }}>
            <h1 style={{ color: 'var(--primary)', fontSize: '2.5rem', marginBottom: '1rem' }}>Zakat Assistance Application</h1>
            <p style={{ color: 'var(--text-muted)' }}>Complete the form below to apply for financial assistance under our various programs.</p>
          </div>

          <div className="card" style={{ padding: 'clamp(1.25rem, 4vw, 3rem)' }}>
            {/* Progress Bar */}
            <div style={{ display: 'flex', justifyContent: 'space-between', marginBottom: '3rem', position: 'relative' }}>
              <div style={{ position: 'absolute', top: '20px', left: 0, right: 0, height: '2px', backgroundColor: '#eee', zIndex: 0 }}></div>
              {[1, 2, 3].map(i => (
                <div key={i} style={{ 
                  width: '40px', height: '40px', borderRadius: '50%', 
                  backgroundColor: step >= i ? 'var(--primary)' : '#eee',
                  color: step >= i ? 'white' : 'var(--text-muted)',
                  display: 'flex', alignItems: 'center', justifyContent: 'center',
                  fontWeight: 600, zIndex: 1, position: 'relative',
                  border: '4px solid white',
                  transition: 'var(--transition)'
                }}>
                  {i === 1 && <User size={16} />}
                  {i === 2 && <MapPin size={16} />}
                  {i === 3 && <ClipboardList size={16} />}
                </div>
              ))}
            </div>

            <form onSubmit={handleSubmit}>
              {step === 1 && (
                <div className="animate-fade">
                  <h3 style={{ marginBottom: '2rem', color: 'var(--primary)' }}>Personal Information</h3>
                  <div style={{ display: 'grid', gridTemplateColumns: 'repeat(auto-fit, minmax(220px, 1fr))', gap: '1.5rem', marginBottom: '1.5rem' }}>
                    <div>
                      <label style={{ display: 'block', marginBottom: '0.5rem', fontWeight: 500 }}>Full Name</label>
                      <input 
                        type="text" 
                        name="name"
                        value={name}
                        onChange={onChange}
                        required
                        placeholder="Full name" 
                        style={{ width: '100%', padding: '0.8rem', borderRadius: '8px', border: '1px solid var(--border-light)' }} 
                      />
                    </div>
                    <div>
                      <label style={{ display: 'block', marginBottom: '0.5rem', fontWeight: 500 }}>CNIC / ID Number</label>
                      <input 
                        type="text" 
                        name="cnic"
                        value={cnic}
                        onChange={onChange}
                        required
                        placeholder="XXXXX-XXXXXXX-X" 
                        style={{ width: '100%', padding: '0.8rem', borderRadius: '8px', border: '1px solid var(--border-light)' }} 
                      />
                    </div>
                  </div>
                  <div style={{ marginBottom: '2rem' }}>
                    <label style={{ display: 'block', marginBottom: '0.5rem', fontWeight: 500 }}>Email Address</label>
                    <input 
                      type="email" 
                      name="email"
                      value={email}
                      onChange={onChange}
                      required
                      placeholder="example@gmail.com" 
                      style={{ width: '100%', padding: '0.8rem', borderRadius: '8px', border: '1px solid #ddd' }} 
                    />
                  </div>
                  <button type="button" onClick={nextStep} className="btn btn-primary" style={{ width: '100%', justifyContent: 'center' }}>Next Step</button>
                </div>
              )}

              {step === 2 && (
                <div className="animate-fade">
                  <h3 style={{ marginBottom: '2rem', color: 'var(--primary)' }}>Contact & Location</h3>
                  <div style={{ marginBottom: '1.5rem' }}>
                    <label style={{ display: 'block', marginBottom: '0.5rem', fontWeight: 500 }}>Permanent Address</label>
                    <textarea 
                      name="address"
                      value={address}
                      onChange={onChange}
                      required
                      placeholder="Enter your full home address" 
                      rows="3" 
                      style={{ width: '100%', padding: '0.8rem', borderRadius: '8px', border: '1px solid var(--border-light)', fontFamily: 'inherit' }}
                    ></textarea>
                  </div>
                  <div style={{ display: 'grid', gridTemplateColumns: 'repeat(auto-fit, minmax(220px, 1fr))', gap: '1.5rem', marginBottom: '2rem' }}>
                    <div>
                      <label style={{ display: 'block', marginBottom: '0.5rem', fontWeight: 500 }}>District</label>
                      <input 
                        type="text" 
                        name="district"
                        value={district}
                        onChange={onChange}
                        required
                        placeholder="e.g. Lahore" 
                        style={{ width: '100%', padding: '0.8rem', borderRadius: '8px', border: '1px solid #ddd' }} 
                      />
                    </div>
                    <div>
                      <label style={{ display: 'block', marginBottom: '0.5rem', fontWeight: 500 }}>Phone Number</label>
                      <input 
                        type="text" 
                        name="phone"
                        value={phone}
                        onChange={onChange}
                        required
                        placeholder="+92 XXX XXXXXXX" 
                        style={{ width: '100%', padding: '0.8rem', borderRadius: '8px', border: '1px solid #ddd' }} 
                      />
                    </div>
                  </div>
                  <div style={{ display: 'flex', gap: '1rem' }}>
                    <button type="button" onClick={prevStep} className="btn" style={{ flex: 1, border: '1px solid #ddd', justifyContent: 'center' }}>Back</button>
                    <button type="button" onClick={nextStep} className="btn btn-primary" style={{ flex: 2, justifyContent: 'center' }}>Next Step</button>
                  </div>
                </div>
              )}

              {step === 3 && (
                <div className="animate-fade">
                  <h3 style={{ marginBottom: '2rem', color: 'var(--primary)' }}>Program Selection & Verification</h3>
                  <div style={{ marginBottom: '1.5rem' }}>
                    <label style={{ display: 'block', marginBottom: '0.5rem', fontWeight: 500 }}>Select Welfare Scheme</label>
                    <select 
                      name="scheme"
                      value={scheme}
                      onChange={onChange}
                      style={{ width: '100%', padding: '0.8rem', borderRadius: '8px', border: '1px solid #ddd' }}
                    >
                      <option>Sustenance Support (Guzara)</option>
                      <option>Knowledge Endowment (Education)</option>
                      <option>Health Compassion (Medical)</option>
                      <option>Economic Spark (Business)</option>
                    </select>
                  </div>

                  <div className="form-group">
                    <label htmlFor="amountNeeded">Amount needed (PKR)</label>
                    <input id="amountNeeded" type="number" min="0" name="amountNeeded" value={amountNeeded} onChange={onChange} placeholder="e.g. 40000" />
                  </div>
                  <div className="form-group">
                    <label htmlFor="description">Your situation (optional, seen only by the admin)</label>
                    <textarea id="description" name="description" value={description} onChange={onChange} maxLength={2000} rows="3" />
                  </div>

                  {/* Supporting Documents Upload */}
                  <div style={{ marginBottom: '2rem' }}>
                    <h4 style={{ marginBottom: '1rem', color: 'var(--primary)' }}>Supporting Documents</h4>
                    <p style={{ fontSize: '0.9rem', color: 'var(--text-muted)', marginBottom: '1.5rem' }}>
                      Upload additional documents to support your application (medical records, income proof, education certificates, etc.)
                    </p>
                    <DocumentUpload 
                      files={supportingDocs} 
                      onFilesChange={setSupportingDocs}
                      maxFiles={5}
                      acceptedFormats=".pdf,.jpg,.jpeg,.png"
                    />
                  </div>

                  <div style={{ backgroundColor: 'rgba(217, 119, 6, 0.08)', padding: '1.5rem', borderRadius: '12px', border: '1px dashed rgba(217, 119, 6, 0.3)', textAlign: 'center', marginBottom: '1.5rem' }}>
                    <Upload size={40} color="#f57c00" style={{ marginBottom: '1rem' }} />
                    <p style={{ margin: 0, fontWeight: 500 }}>Upload Identity Document</p>
                    <p style={{ fontSize: '0.85rem', color: 'var(--text-muted)', marginBottom: '1.5rem' }}>Please upload a clear photo or PDF scan of your CNIC (Front & Back).</p>
                    <div style={{ display: 'flex', flexDirection: 'column', alignItems: 'center' }}>
                      <input 
                        type="file" 
                        name="cnicProof"
                        onChange={onChange}
                        id="file-upload"
                        accept=".pdf,.jpg,.jpeg,.png"
                        style={{ display: 'none' }} 
                      />
                      {cnicProof ? (
                        <div style={{ display: 'flex', alignItems: 'center', gap: '0.8rem', backgroundColor: '#fff', border: '1px solid #ffd54f', padding: '0.5rem 1rem', borderRadius: '30px' }}>
                          <span style={{ fontSize: '0.9rem', fontWeight: 500, color: '#f57c00' }}>Selected: {cnicProof.name}</span>
                          <button type="button" onClick={clearFile} style={{ background: 'none', border: 'none', cursor: 'pointer', color: '#d32f2f', display: 'flex', alignItems: 'center' }} title="Remove file">
                            <X size={18} />
                          </button>
                        </div>
                      ) : (
                        <label htmlFor="file-upload" className="btn btn-gold" style={{ cursor: 'pointer', padding: '0.8rem 2rem' }}>
                          Choose File
                        </label>
                      )}
                    </div>
                  </div>
                  {error && (
                    <p style={{ color: 'var(--error)', fontSize: '0.85rem', marginBottom: '1rem', textAlign: 'center' }}>{error}</p>
                  )}
                  <div style={{ display: 'flex', gap: '1rem' }}>
                    <button type="button" onClick={prevStep} className="btn" style={{ flex: 1, border: '1px solid #ddd', justifyContent: 'center' }}>Back</button>
                    <button type="submit" disabled={loading} className="btn btn-primary" style={{ flex: 2, justifyContent: 'center', opacity: loading ? 0.7 : 1 }}>
                      {loading ? 'Submitting...' : 'Submit Application'} <Send size={18} />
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

export default Application;
