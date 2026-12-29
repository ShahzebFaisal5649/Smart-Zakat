import { useEffect, useRef, useState } from 'react';
import { Link } from 'react-router-dom';
import L from 'leaflet';
import 'leaflet/dist/leaflet.css';
import { useLoad } from '../../lib/hooks';
import { pkr, day } from '../../lib/format';
import { Country } from '../../three/lazy';
import { Empty, Failed, Loading, Masthead, Reveal, Stats } from '../../components/ui';

function FlatMap({ appeals }) {
  const host = useRef(null);
  useEffect(() => {
    const map = L.map(host.current, { scrollWheelZoom: false }).setView([30.3, 69.4], 5);
    L.tileLayer('https://{s}.tile.openstreetmap.org/{z}/{x}/{y}.png', { attribution: '&copy; OpenStreetMap contributors' }).addTo(map);
    const icon = L.divIcon({ className: 'map-pin', iconSize: [18, 18], iconAnchor: [9, 9] });
    for (const a of appeals.filter((x) => x.lat)) {
      const text = document.createElement('div');
      text.textContent = `${a.scheme}, ${a.district}: ${pkr(a.amount)}`;
      L.marker([a.lat, a.lng], { icon, title: a.district }).bindPopup(text).addTo(map);
    }
    return () => map.remove();
  }, [appeals]);
  return <div ref={host} className="flat-map" />;
}

export default function Appeals() {
  const { data, error, reload } = useLoad('/appeals');
  const [scheme, setScheme] = useState('');
  const [view, setView] = useState('3d');
  const all = data?.appeals;
  const shown = all && (scheme ? all.filter((a) => a.scheme === scheme) : all);
  return (
    <>
    <Masthead title="Appeals"
      aside={all?.length > 0 && <Stats items={[
        ['Approved requests', all.length],
        ['Asked for', pkr(all.reduce((t, a) => t + a.amount, 0))],
        ['Pledged so far', pkr(all.reduce((t, a) => t + a.pledged, 0))],
      ]} />}>
      Requests a reviewer has approved. Names, addresses and documents are never shown.
    </Masthead>
    <div className="container section">
      {error && <Failed error={error} retry={reload} />}
      {!all && !error && <Loading />}
      {all && (
        <>
          <div className="toolbar">
            <div className="tabs" role="group" aria-label="Map view">
              <button type="button" aria-pressed={view === '3d'} onClick={() => setView('3d')}>3D view</button>
              <button type="button" aria-pressed={view === 'flat'} onClick={() => setView('flat')}>Street map</button>
            </div>
            {all.length > 0 && (
              <select aria-label="Type of help" value={scheme} onChange={(e) => setScheme(e.target.value)}>
                <option value="">All types of help</option>
                {[...new Set(all.map((a) => a.scheme))].map((s) => <option key={s}>{s}</option>)}
              </select>
            )}
          </div>
          <div className="map-band">{view === '3d' ? <Country appeals={shown} /> : <FlatMap appeals={shown} />}</div>
          {shown.length === 0 ? (
            <Empty title="No approved requests yet" action={<Link to="/app/requests/new" className="btn primary">Apply for assistance</Link>}>
              When a request is approved it is listed here and donors can pledge to it.
            </Empty>
          ) : (
            <ul className="cards">
              {shown.map((a, i) => (
                <Reveal as="li" key={a.id} className="card appeal-card" delay={(i % 3) * 80}>
                  <span className="muted">{a.district}, approved {day(a.approvedAt)}</span>
                  <h3>{a.scheme}</h3>
                  <div className="meter"><i style={{ width: `${Math.min(100, (a.pledged / a.amount) * 100 || 0)}%` }} /></div>
                  <p><strong>{pkr(a.pledged)}</strong> pledged of {pkr(a.amount)}</p>
                  <Link className="btn" to={`/give?appeal=${a.id}`}>Pledge to this request</Link>
                </Reveal>
              ))}
            </ul>
          )}
        </>
      )}
    </div>
    </>
  );
}
