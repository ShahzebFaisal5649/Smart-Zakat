import React, { useEffect, useState } from 'react';
import { CheckCircle2, Download, Home, Loader, AlertCircle } from 'lucide-react';
import { Link, useSearchParams } from 'react-router-dom';
import axios from 'axios';

const API = import.meta.env.VITE_API_URL;

const DonationSuccess = () => {
  const [searchParams] = useSearchParams();
  const sessionId      = searchParams.get('session_id');
  const [donation, setDonation] = useState(null);
  const [loading, setLoading]   = useState(true);
  const [error, setError]       = useState('');

  useEffect(() => {
    if (!sessionId) {
      setError('No session ID found. If you just made a payment, please check your email for the receipt.');
      setLoading(false);
      return;
    }

    const fetchDonation = async () => {
      try {
        const res = await axios.get(`${API}/api/donations/by-session/${sessionId}`);
        setDonation(res.data);
      } catch (err) {
        console.error('Fetch donation error:', err);
        // Show success page anyway — payment was confirmed by Stripe redirect
        setDonation({ amount: null, cause: null, transactionId: sessionId });
        setError('Could not load full donation details. Your payment was received.');
      } finally {
        setLoading(false);
      }
    };

    // Small delay to allow webhook to process
    const timer = setTimeout(fetchDonation, 1500);
    return () => clearTimeout(timer);
  }, [sessionId]);

  const generateReceipt = () => {
    const lines = [
      '═══════════════════════════════════════════',
      '          ZAKATFLOW DONATION RECEIPT         ',
      '═══════════════════════════════════════════',
      '',
      `Amount:         PKR ${donation?.amount ? Number(donation.amount).toLocaleString() : 'N/A'}`,
      `Cause:          ${donation?.cause || 'N/A'}`,
      `Transaction ID: ${sessionId || 'N/A'}`,
      `Date:           ${new Date().toLocaleDateString('en-PK', { dateStyle: 'long' })}`,
      '',
      '───────────────────────────────────────────',
      'JazakAllah Khair for your generous donation.',
      'May Allah (SWT) accept your Zakat.',
      '',
      'ZakatFlow – Smart Zakat Management System',
      '═══════════════════════════════════════════',
    ];

    const blob = new Blob([lines.join('\n')], { type: 'text/plain' });
    const url  = URL.createObjectURL(blob);
    const a    = document.createElement('a');
    a.href     = url;
    a.download = `ZakatFlow-Receipt-${sessionId?.slice(-8) || Date.now()}.txt`;
    a.click();
    URL.revokeObjectURL(url);
  };

  if (loading) {
    return (
      <div className="animate-fade">
        <section className="section" style={{ backgroundColor: 'var(--bg-secondary)', minHeight: '80vh', display: 'flex', alignItems: 'center', justifyContent: 'center' }}>
          <div style={{ textAlign: 'center' }}>
            <Loader size={48} color="var(--primary)" style={{ animation: 'spin 1s linear infinite' }} />
            <p style={{ marginTop: '1rem', color: 'var(--text-muted)' }}>Confirming your donation...</p>
          </div>
        </section>
      </div>
    );
  }

  return (
    <div className="animate-fade">
      <section className="section" style={{ backgroundColor: 'var(--bg-secondary)', minHeight: '80vh', display: 'flex', alignItems: 'center', justifyContent: 'center' }}>
        <div className="container" style={{ maxWidth: '600px', textAlign: 'center' }}>

          <CheckCircle2 size={80} color="var(--success)" style={{ marginBottom: '1.5rem' }} />

          <h1 style={{ color: 'var(--primary)', fontSize: '2.5rem', marginBottom: '1rem' }}>
            Payment Successful!
          </h1>

          <p style={{ color: 'var(--text-muted)', marginBottom: '2rem' }}>
            JazakAllah Khair! Your donation has been processed successfully.
            A confirmation email has been sent to your registered email address.
          </p>

          {error && (
            <div style={{ backgroundColor: '#fef3c7', color: '#92400e', padding: '0.75rem 1rem', borderRadius: '8px', marginBottom: '1.5rem', display: 'flex', alignItems: 'center', gap: '0.5rem', textAlign: 'left', fontSize: '0.9rem' }}>
              <AlertCircle size={18} style={{ flexShrink: 0 }} />
              {error}
            </div>
          )}

          <div className="card" style={{ padding: '2rem', marginBottom: '2rem', textAlign: 'left' }}>
            <h3 style={{ marginBottom: '1.2rem', color: 'var(--primary)' }}>Donation Summary</h3>
            <div style={{ display: 'grid', gap: '0.7rem' }}>
              <div style={{ display: 'flex', justifyContent: 'space-between', borderBottom: '1px solid #f1f5f9', paddingBottom: '0.6rem' }}>
                <span style={{ color: 'var(--text-muted)' }}>Amount</span>
                <strong style={{ color: 'var(--primary)', fontSize: '1.1rem' }}>
                  {donation?.amount ? `PKR ${Number(donation.amount).toLocaleString()}` : '—'}
                </strong>
              </div>
              <div style={{ display: 'flex', justifyContent: 'space-between', borderBottom: '1px solid #f1f5f9', paddingBottom: '0.6rem' }}>
                <span style={{ color: 'var(--text-muted)' }}>Cause</span>
                <strong>{donation?.cause || '—'}</strong>
              </div>
              <div style={{ display: 'flex', justifyContent: 'space-between', borderBottom: '1px solid #f1f5f9', paddingBottom: '0.6rem' }}>
                <span style={{ color: 'var(--text-muted)' }}>Transaction ID</span>
                <span style={{ fontFamily: 'monospace', fontSize: '0.8rem', color: '#555', wordBreak: 'break-all', maxWidth: '250px', textAlign: 'right' }}>
                  {sessionId}
                </span>
              </div>
              <div style={{ display: 'flex', justifyContent: 'space-between' }}>
                <span style={{ color: 'var(--text-muted)' }}>Date</span>
                <strong>{new Date().toLocaleDateString('en-PK', { dateStyle: 'medium' })}</strong>
              </div>
            </div>
          </div>

          <div style={{ display: 'flex', gap: '1rem', justifyContent: 'center', flexWrap: 'wrap' }}>
            <button
              onClick={generateReceipt}
              className="btn btn-primary"
              style={{ display: 'flex', alignItems: 'center', gap: '0.5rem' }}
            >
              <Download size={18} /> Download Receipt
            </button>
            <Link
              to="/donation"
              className="btn"
              style={{ display: 'flex', alignItems: 'center', gap: '0.5rem', border: '1px solid var(--border-light)' }}
            >
              Donate Again
            </Link>
            <Link
              to="/"
              className="btn"
              style={{ display: 'flex', alignItems: 'center', gap: '0.5rem', border: '1px solid var(--border-light)' }}
            >
              <Home size={18} /> Back to Home
            </Link>
          </div>
        </div>
      </section>
    </div>
  );
};

export default DonationSuccess;
