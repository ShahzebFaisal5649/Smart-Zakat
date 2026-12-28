import PageHero from '../components/PageHero';
import React, { useState, useEffect } from 'react';
import { MapPin, Loader, RefreshCw } from 'lucide-react';
import axios from 'axios';
import { MapContainer, TileLayer, Marker, Popup, Circle } from 'react-leaflet';
import L from 'leaflet';
import 'leaflet/dist/leaflet.css';

// Inline marker so the map does not depend on third party image hosts.
const greenIcon = L.divIcon({ className: 'map-pin', iconSize: [20, 20], iconAnchor: [10, 10], popupAnchor: [0, -10] });

const API = import.meta.env.VITE_API_URL || '';

const AppealMap = () => {
  const [applications, setApplications] = useState([]);
  const [loading, setLoading]           = useState(true);
  const [error, setError]               = useState('');
  const [scheme, setScheme]             = useState('');
  const shown = scheme ? applications.filter((a) => a.scheme === scheme) : applications;
  const districts = Object.entries(shown.reduce((acc, a) => {
    acc[a.district] = acc[a.district] || { count: 0, amount: 0 };
    acc[a.district].count += 1;
    acc[a.district].amount += a.amountNeeded || 0;
    return acc;
  }, {})).sort((a, b) => b[1].amount - a[1].amount);

  const fetchApplications = async () => {
    setLoading(true);
    setError('');
    try {
      // Public endpoint — no auth required
      const res = await axios.get(`${API}/api/applications/public`);
      setApplications(res.data);
    } catch (err) {
      console.error('Map fetch error:', err);
      setError('Failed to load map data. Please refresh the page.');
    } finally {
      setLoading(false);
    }
  };

  useEffect(() => {
    fetchApplications();
  }, []);

  if (loading) {
    return (
      <div className="animate-fade">
        <section className="section" style={{ backgroundColor: 'var(--bg-secondary)', minHeight: '80vh', display: 'flex', alignItems: 'center', justifyContent: 'center' }}>
          <div style={{ textAlign: 'center' }}>
            <Loader size={48} color="var(--primary)" style={{ animation: 'spin 1s linear infinite' }} />
            <p style={{ marginTop: '1rem', color: 'var(--text-muted)' }}>Loading map data...</p>
          </div>
        </section>
      </div>
    );
  }

  return (
    <div className="animate-fade">
      <PageHero eyebrow="Approved requests" title="Appeal map" maxWidth={1200}>
        Each pin is an approved request. Names are not shown, to protect the people asking.
      </PageHero>
      <section className="section">
        <div className="container">

          {error && (
            <div style={{ backgroundColor: '#fee2e2', color: '#991b1b', padding: '1rem', borderRadius:4, marginBottom: '1rem', display: 'flex', alignItems: 'center', justifyContent: 'space-between' }}>
              <span>{error}</span>
              <button onClick={fetchApplications} style={{ background: 'none', border: 'none', cursor: 'pointer', color: '#991b1b' }}>
                <RefreshCw size={16} />
              </button>
            </div>
          )}

          {applications.length > 0 && (
            <div className="map-filter">
              <label htmlFor="scheme">Show</label>
              <select id="scheme" value={scheme} onChange={(e) => setScheme(e.target.value)}>
                <option value="">All schemes</option>
                {[...new Set(applications.map((a) => a.scheme))].sort().map((s) => <option key={s}>{s}</option>)}
              </select>
              <span>{shown.length} {shown.length === 1 ? 'appeal' : 'appeals'}</span>
            </div>
          )}

          <div className="card map-frame">
            {applications.length > 0 ? (
              <MapContainer
                center={[30.3753, 69.3451]}
                zoom={5}
                style={{ height: '100%', width: '100%' }}
              >
                <TileLayer
                  url="https://{s}.tile.openstreetmap.org/{z}/{x}/{y}.png"
                  attribution='&copy; <a href="https://www.openstreetmap.org/copyright">OpenStreetMap</a> contributors'
                />
                {shown.map(app => (
                  <Marker
                    key={app._id}
                    position={[app.lat, app.lng]}
                    icon={greenIcon}
                  >
                    <Popup maxWidth={260}>
                      <div style={{ fontFamily: 'Arial, sans-serif' }}>
                        <p style={{ margin: '3px 0', fontSize: '0.82rem', color: '#555' }}>
                          <strong>District:</strong> {app.district}
                        </p>
                        <p style={{ margin: '3px 0', fontSize: '0.82rem', color: '#555' }}>
                          <strong>Scheme:</strong> {app.scheme}
                        </p>
                        {app.amountNeeded > 0 && (
                          <p style={{ margin: '6px 0 3px 0', fontSize: '0.9rem', fontWeight: 700, color: '#0f766e' }}>
                            Needs: PKR {app.amountNeeded.toLocaleString()}
                          </p>
                        )}
                        <span style={{ display: 'inline-block', backgroundColor: '#dcfce7', color: '#166534', padding: '2px 8px', borderRadius:4, fontSize: '0.75rem', fontWeight: 600, marginTop: '4px' }}>
                          ✓ Approved
                        </span>
                      </div>
                    </Popup>
                  </Marker>
                ))}
              </MapContainer>
            ) : (
              <div style={{
                width: '100%', height: '100%',
                backgroundColor: 'var(--bg-tertiary)',
                display: 'flex', alignItems: 'center', justifyContent: 'center',
                flexDirection: 'column', color: 'var(--text-muted)'
              }}>
                <MapContainer
                  center={[30.3753, 69.3451]}
                  zoom={5}
                  style={{ height: '100%', width: '100%' }}
                >
                  <TileLayer
                    url="https://{s}.tile.openstreetmap.org/{z}/{x}/{y}.png"
                    attribution='&copy; <a href="https://www.openstreetmap.org/copyright">OpenStreetMap</a> contributors'
                  />
                </MapContainer>
              </div>
            )}
          </div>

          {districts.length > 0 && (
            <div className="table-scroll">
              <table className="table">
                <caption>Need by district</caption>
                <thead><tr><th>District</th><th>Appeals</th><th>Amount needed</th></tr></thead>
                <tbody>
                  {districts.map(([name, d]) => (
                    <tr key={name}><td>{name}</td><td>{d.count}</td><td>PKR {d.amount.toLocaleString('en-US')}</td></tr>
                  ))}
                </tbody>
              </table>
            </div>
          )}

          {applications.length === 0 && !error && (
            <p style={{ textAlign: 'center', marginTop: '1rem', color: 'var(--text-muted)', fontSize: '0.9rem' }}>
              No approved appeals with location data yet. Approved applications will appear as map pins.
            </p>
          )}

          {/* Legend */}
          <div style={{ display: 'flex', gap: '1.5rem', justifyContent: 'center', marginTop: '1.5rem', flexWrap: 'wrap' }}>
            <div style={{ display: 'flex', alignItems: 'center', gap: '0.4rem', fontSize: '0.85rem', color: 'var(--text-muted)' }}>
              <div style={{ width: 14, height: 14, backgroundColor: '#22c55e', borderRadius: '50%' }}></div>
              Approved request
            </div>
            <div style={{ display: 'flex', alignItems: 'center', gap: '0.4rem', fontSize: '0.85rem', color: 'var(--text-muted)' }}>
              <MapPin size={14} /> Click a pin for details
            </div>
          </div>
        </div>
      </section>
    </div>
  );
};

export default AppealMap;
