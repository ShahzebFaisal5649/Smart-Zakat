import { useCallback, useEffect, useState } from 'react';
import axios from 'axios';
import { Link } from 'react-router-dom';
import { BarChart, Bar, XAxis, YAxis, CartesianGrid, Tooltip, ResponsiveContainer, LabelList } from 'recharts';
import { AlertCircle, RefreshCw } from 'lucide-react';
import PageHero from '../components/PageHero';
import { API, authConfig, formatPKR } from '../lib/api';

// Every chart shows one measure, so one hue is used and categories are named on the axis.
const INK = '#1a7f55';
const GRID = '#e5e7eb';
const TICK = { fontSize: 11, fill: '#4b5563' };

const compact = (v) => Intl.NumberFormat('en', { notation: 'compact', maximumFractionDigits: 1 }).format(v);
const titleCase = (s) => String(s).replace(/\s*\(.*\)$/, '').replace(/^\w/, (c) => c.toUpperCase());
const monthName = (ym) => new Date(`${ym}-15`).toLocaleDateString('en-GB', { month: 'short', year: '2-digit' });

const ChartCard = ({ title, data, valueKey, unit, horizontal, wide }) => {
  const format = unit === 'PKR' ? formatPKR : (v) => `${v} ${unit}`;
  const empty = !data.some((d) => d[valueKey] > 0);
  return (
    <figure className={`card chart-card${wide ? ' wide' : ''}`}>
      <figcaption>{title}</figcaption>
      {empty ? <p className="text-muted text-center chart-empty">No data yet.</p> : (
        <ResponsiveContainer width="100%" height={horizontal ? Math.max(data.length * 42 + 24, 180) : 240}>
          <BarChart data={data} layout={horizontal ? 'vertical' : 'horizontal'}
            margin={{ top: 20, right: horizontal ? 52 : 8, left: 0, bottom: 0 }}>
            <CartesianGrid stroke={GRID} vertical={horizontal} horizontal={!horizontal} />
            {horizontal ? (
              <>
                <XAxis type="number" tick={TICK} tickFormatter={compact} allowDecimals={false} axisLine={false} tickLine={false} />
                <YAxis type="category" dataKey="label" tick={TICK} width={130} tickLine={false} />
              </>
            ) : (
              <>
                <XAxis dataKey="label" tick={TICK} tickLine={false} />
                <YAxis tick={TICK} tickFormatter={compact} width={44} allowDecimals={false} axisLine={false} tickLine={false} />
              </>
            )}
            <Tooltip formatter={(v) => [format(v), title]} cursor={{ fill: 'rgba(6,43,27,.05)' }} />
            <Bar dataKey={valueKey} fill={INK} maxBarSize={28} radius={horizontal ? [0, 4, 4, 0] : [4, 4, 0, 0]}
              isAnimationActive={false}>
              <LabelList dataKey={valueKey} position={horizontal ? 'right' : 'top'} formatter={compact} style={TICK} />
            </Bar>
          </BarChart>
        </ResponsiveContainer>
      )}
    </figure>
  );
};

const Analytics = () => {
  const [data, setData] = useState(null);
  const [error, setError] = useState('');

  const load = useCallback(() => {
    axios.get(`${API}/api/stats`, authConfig())
      .then((r) => { setData(r.data); setError(''); })
      .catch((err) => setError(err.response?.data?.message || 'Failed to load analytics.'));
  }, []);
  useEffect(() => { load(); }, [load]);

  const named = (rows) => rows.map((r) => ({ ...r, label: titleCase(r.name) }));
  const count = (rows, name) => rows.find((r) => r.name === name)?.count || 0;

  return (
    <div className="animate-fade">
      <PageHero eyebrow="Admin" title="Reports and Analytics" maxWidth={1200}
        actions={<><Link to="/admin" className="btn btn-gold btn-sm">Dashboard</Link>
          <button type="button" onClick={load} className="btn btn-sm btn-on-dark"><RefreshCw size={13} /> Refresh</button></>}>
        Totals across every record on the platform.
      </PageHero>
      <section className="section">
        <div className="container">
          {error && <div className="alert alert-error"><AlertCircle size={16} /> {error}</div>}
          {!data && !error && <p className="text-muted text-center">Loading analytics...</p>}
          {data && (
            <>
              <div className="stat-row">
                <div className="stat-tile"><span>Total collected</span><strong>{formatPKR(data.totalAmount)}</strong></div>
                <div className="stat-tile"><span>Donations</span><strong>{data.donationCount}</strong></div>
                <div className="stat-tile"><span>Applications pending</span><strong>{count(data.applicationStatus, 'pending')}</strong></div>
                <div className="stat-tile"><span>Donors</span><strong>{count(data.users, 'donor')}</strong></div>
                <div className="stat-tile"><span>Open tickets</span><strong>{data.openTickets}</strong></div>
              </div>
              <div className="chart-grid">
                <ChartCard title="Donations per month (PKR)" unit="PKR" valueKey="amount" wide
                  data={data.monthly.map((m) => ({ ...m, label: monthName(m.month) }))} />
                <ChartCard title="Amount by cause (PKR)" unit="PKR" valueKey="amount" horizontal data={named(data.byCause)} />
                <ChartCard title="Amount by current stage (PKR)" unit="PKR" valueKey="amount" horizontal data={named(data.byStage)} />
                <ChartCard title="Applications by status" unit="applications" valueKey="count" horizontal data={named(data.applicationStatus)} />
                <ChartCard title="Applications by scheme" unit="applications" valueKey="count" horizontal data={named(data.schemes)} />
              </div>
              <details className="card">
                <summary>Monthly totals as a table</summary>
                <table className="table">
                  <thead><tr><th>Month</th><th>Amount</th></tr></thead>
                  <tbody>
                    {data.monthly.map((m) => <tr key={m.month}><td>{monthName(m.month)}</td><td>{formatPKR(m.amount)}</td></tr>)}
                  </tbody>
                </table>
              </details>
            </>
          )}
        </div>
      </section>
    </div>
  );
};

export default Analytics;
