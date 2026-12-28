import React, { useState, useEffect } from 'react';
import { MapPin, Loader, RefreshCw, Users } from 'lucide-react';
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
      <section className="section" style={{ backgroundColor: 'var(--bg-secondary)', minHeight: '80vh' }}>
        <div className="container" style={{ maxWidth: '1200px', margin: '0 auto' }}>

          {/* Header */}
          <div style={{ textAlign: 'center', marginBottom: '2rem' }}>
            <h1 style={{ color: 'var(--primary)', fontSize: '2.5rem', marginBottom: '1rem', display: 'flex', alignItems: 'center', justifyContent: 'center', gap: '0.8rem' }}>
              <MapPin size={36} /> Geospatial Appeal Map
            </h1>
            <p style={{ color: 'var(--text-muted)', marginBottom: '0.5rem' }}>
              Approved Zakat appeals visualized across Pakistan. Each pin is an approved request. Names are not shown, to protect recipients&apos; privacy.
            </p>
            {applications.length > 0 && (
              <span style={{ display: 'inline-flex', alignItems: 'center', gap: '0.4rem', backgroundColor: '#dcfce7', color: '#166534', padding: '0.3rem 0.8rem', borderRadius: '20px', fontSize: '0.85rem', fontWeight: 600 }}>
                <Users size={14} /> {applications.length} approved appeal{applications.length !== 1 ? 's' : ''} on map
              </span>
            )}
          </div>

          {error && (
            <div style={{ backgroundColor: '#fee2e2', color: '#991b1b', padding: '1rem', borderRadius: '8px', marginBottom: '1rem', display: 'flex', alignItems: 'center', justifyContent: 'space-between' }}>
              <span>{error}</span>
              <button onClick={fetchApplications} style={{ background: 'none', border: 'none', cursor: 'pointer', color: '#991b1b' }}>
                <RefreshCw size={16} />
              </button>
            </div>
          )}

          <div className="card" style={{ padding: '0', overflow: 'hidden', height: '600px' }}>
            {applications.length > 0 ? (
              <MapContainer
                center={[30.3753, 69.3451]}
                zoom={6}
                style={{ height: '100%', width: '100%' }}
              >
                <TileLayer
                  url="https://{s}.tile.openstreetmap.org/{z}/{x}/{y}.png"
                  attribution='&copy; <a href="https://www.openstreetmap.org/copyright">OpenStreetMap</a> contributors'
                />
                {applications.map(app => (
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
                        <span style={{ display: 'inline-block', backgroundColor: '#dcfce7', color: '#166534', padding: '2px 8px', borderRadius: '12px', fontSize: '0.75rem', fontWeight: 600, marginTop: '4px' }}>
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
