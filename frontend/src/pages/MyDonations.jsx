import { useEffect, useState } from 'react';
import { Link } from 'react-router-dom';
import axios from 'axios';
import { Download, Heart, AlertCircle } from 'lucide-react';
import PageHero from '../components/PageHero';
import Timeline from '../components/Timeline';
import { API, authConfig, downloadPdf, formatDate, formatPKR } from '../lib/api';

const MyDonations = () => {
  const [donations, setDonations] = useState(null);
  const [error, setError] = useState('');

  useEffect(() => {
    axios.get(`${API}/api/donations/my`, authConfig())
      .then((r) => setDonations(r.data))
      .catch(() => setError('Failed to load your donations.'));
  }, []);

  const receipt = (d) =>
    downloadPdf(`/api/donations/${d._id}/receipt`, `smart-zakat-receipt-${d._id.slice(-8)}.pdf`, authConfig())
      .catch(() => setError('Could not download the receipt.'));

  const total = donations?.reduce((sum, d) => sum + d.amount, 0) || 0;
  const distributed = donations?.filter((d) => d.timeline?.some((t) => t.stage === 'distributed'))
    .reduce((sum, d) => sum + d.amount, 0) || 0;

  return (
    <div className="animate-fade">
      <PageHero eyebrow="Your giving" title="My Donations" maxWidth={860}>
        Follow each donation from the day it is received until it is distributed.
      </PageHero>
      <section className="section">
        <div className="container" style={{ maxWidth: 860 }}>
          {error && <div className="alert alert-error"><AlertCircle size={16} /> {error}</div>}
          {!donations && !error && <p className="text-muted text-center">Loading your donations...</p>}
          {donations?.length === 0 && (
            <div className="card text-center">
              <h3>No donations yet</h3>
              <p style={{ margin: '.5rem 0 1.25rem' }}>Your donations and their receipts will appear here.</p>
              <Link to="/donation" className="btn btn-primary"><Heart size={16} /> Make a donation</Link>
            </div>
          )}
          {donations?.length > 0 && (
            <div className="stat-row">
              <div className="stat-tile"><span>Total given</span><strong>{formatPKR(total)}</strong></div>
              <div className="stat-tile"><span>Distributed</span><strong>{formatPKR(distributed)}</strong></div>
              <div className="stat-tile"><span>Donations</span><strong>{donations.length}</strong></div>
            </div>
          )}
          <div className="stack">
            {donations?.map((d) => (
              <article key={d._id} className="card">
                <header className="donation-head">
                  <div>
                    <strong className="donation-amount">{formatPKR(d.amount)}</strong>
                    <p>{d.cause} &middot; {formatDate(d.createdAt)}{d.isAnonymous ? ' · anonymous' : ''}</p>
                  </div>
                  <button type="button" className="btn btn-outline btn-sm" onClick={() => receipt(d)}>
                    <Download size={14} /> PDF receipt
                  </button>
                </header>
                <Timeline entries={d.timeline?.length ? d.timeline : [{ stage: 'received', at: d.createdAt }]} />
              </article>
            ))}
          </div>
        </div>
      </section>
    </div>
  );
};

export default MyDonations;
