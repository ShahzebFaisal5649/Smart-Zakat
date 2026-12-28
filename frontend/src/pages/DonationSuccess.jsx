import { useEffect, useState } from 'react';
import { CheckCircle2, Clock, Download, Home, AlertCircle } from 'lucide-react';
import { Link, useSearchParams } from 'react-router-dom';
import axios from 'axios';
import { API, downloadPdf, formatDate, formatPKR, getUser } from '../lib/api';

const MAX_TRIES = 5;

const DonationSuccess = () => {
  const sessionId = useSearchParams()[0].get('session_id');
  const [donation, setDonation] = useState(null);
  const [error, setError] = useState(sessionId ? '' : 'No payment reference was found in this link.');

  // The Stripe webhook can arrive after the redirect, so poll briefly until it is recorded.
  useEffect(() => {
    if (!sessionId) return undefined;
    let timer;
    let tries = 0;
    let cancelled = false;
    const load = () => {
      tries += 1;
      axios.get(`${API}/api/donations/by-session/${encodeURIComponent(sessionId)}`)
        .then(({ data }) => {
          if (cancelled) return;
          setDonation(data);
          if (!data.recorded && tries < MAX_TRIES) timer = setTimeout(load, 2000);
        })
        .catch(() => !cancelled && setError('We could not find this payment.'));
    };
    load();
    return () => { cancelled = true; clearTimeout(timer); };
  }, [sessionId]);

  const receipt = () =>
    downloadPdf(`/api/donations/by-session/${encodeURIComponent(sessionId)}/receipt`, 'smart-zakat-receipt.pdf')
      .catch(() => setError('Could not download the receipt yet.'));

  const paid = donation?.status === 'paid';

  return (
    <section className="section">
      <div className="container text-center" style={{ maxWidth: 560 }}>
        {donation && (
          <>
            {paid
              ? <CheckCircle2 size={72} color="var(--success)" />
              : <Clock size={72} color="var(--warning)" />}
            <h1 style={{ margin: '1rem 0 .5rem' }}>{paid ? 'JazakAllah Khair' : 'Payment pending'}</h1>
            <p>{paid ? 'Your donation has been received.' : 'Your payment has not been confirmed yet.'}</p>
            {sessionId.startsWith('DEMO-') && (
              <p className="badge badge-warning" style={{ marginTop: '.75rem' }}>Demo mode: no money was charged</p>
            )}
            <dl className="card summary-list">
              <div><dt>Amount</dt><dd>{formatPKR(donation.amount)}</dd></div>
              <div><dt>Cause</dt><dd>{donation.cause}</dd></div>
              <div><dt>Date</dt><dd>{formatDate(donation.createdAt)}</dd></div>
              <div><dt>Reference</dt><dd className="mono">{donation.transactionId}</dd></div>
            </dl>
          </>
        )}
        {!donation && !error && <p className="text-muted">Confirming your donation...</p>}
        {error && <div className="alert alert-warning"><AlertCircle size={16} /> {error}</div>}
        <div className="button-row">
          {donation?.recorded && (
            <button type="button" className="btn btn-primary" onClick={receipt}><Download size={16} /> PDF receipt</button>
          )}
          {getUser() && <Link to="/my-donations" className="btn btn-outline">Track my donations</Link>}
          <Link to="/" className="btn btn-secondary"><Home size={16} /> Home</Link>
        </div>
      </div>
    </section>
  );
};

export default DonationSuccess;
