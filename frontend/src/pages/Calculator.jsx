import React, { useState, useEffect } from 'react';
import {
  ArrowRight, Coins, Scale,
  Building2, TrendingDown, Banknote, RefreshCw, AlertCircle, Info
} from 'lucide-react';
import { useNavigate } from 'react-router-dom';
import axios from 'axios';

const API = import.meta.env.VITE_API_URL;

const FieldRow = ({ label, icon, name, value, onChange, placeholder }) => (
  <div className="form-group" style={{ marginBottom:'1.25rem' }}>
    <label style={{ display:'flex', alignItems:'center', gap:'.45rem', marginBottom:'.45rem', fontSize:'.83rem', fontWeight:600, color:'var(--text)' }}>
      {icon} {label}
    </label>
    <div style={{ position:'relative' }}>
      <span style={{ position:'absolute', left:'.9rem', top:'50%', transform:'translateY(-50%)', fontSize:'.8rem', fontWeight:700, color:'var(--text-muted)', pointerEvents:'none' }}>PKR</span>
      <input
        type="number" min="0" name={name} value={value} onChange={onChange}
        placeholder={placeholder}
        style={{ paddingLeft:'3.2rem' }}
      />
    </div>
  </div>
);

const Calculator = () => {
  const navigate = useNavigate();

  // ✅ Start as true — no need to call setLoading(true) inside the effect
  const [loading,    setLoading]    = useState(true);
  const [nisabData,  setNisabData]  = useState(null);
  const [error,      setError]      = useState('');
  const [retryCount, setRetryCount] = useState(0);

  const [assets, setAssets] = useState({ cash:'', gold:'', silver:'', inventory:'' });
  const [debts,  setDebts]  = useState('');

  // ✅ No synchronous setState here — only async .then/.catch/.finally callbacks
  useEffect(() => {
    axios.get(`${API}/api/nisab`)
      .then(r => {
        setNisabData(r.data);
        setError('');
      })
      .catch(() => {
        setError('Live Nisab unavailable — using PKR 150,000 fallback.');
        setNisabData({ silverNisabThreshold:150000, goldPricePerGram:0, silverPricePerGram:0 });
      })
      .finally(() => setLoading(false));
  }, [retryCount]);

  // ✅ setLoading(true) is in an event handler — always allowed
  const handleRetry = () => {
    setLoading(true);
    setRetryCount(c => c + 1);
  };

  const onAsset = e => setAssets(p => ({ ...p, [e.target.name]: e.target.value }));

  const totalAssets      = Object.values(assets).reduce((a, v) => a + (Number(v) || 0), 0);
  const totalLiabilities = Number(debts) || 0;
  const netWorth         = totalAssets - totalLiabilities;
  const nisab            = nisabData?.silverNisabThreshold || 150000;
  const isEligible       = netWorth >= nisab;
  const zakatDue         = isEligible ? Math.floor(netWorth * 0.025) : 0;
  const pct              = nisab > 0 ? Math.min((netWorth / nisab) * 100, 100) : 0;

  return (
    <div className="animate-fade">

      {/* Header */}
      <section style={{ background:'var(--primary)', padding:'3.5rem 0' }}>
        <div className="container" style={{ maxWidth:700, textAlign:'center' }}>
          <div style={{ display:'inline-flex', alignItems:'center', gap:'.5rem', background:'rgba(201,162,39,.12)', border:'1px solid rgba(201,162,39,.25)', borderRadius:6, padding:'.3rem .9rem', marginBottom:'1rem' }}>
            <span style={{ fontSize:'.72rem', fontWeight:700, textTransform:'uppercase', letterSpacing:'1.5px', color:'#D4A827' }}>Shari&apos;ah Compliant</span>
          </div>
          <h1 style={{ color:'#fff', margin:'0 0 .75rem', fontSize:'clamp(1.75rem,4vw,2.4rem)' }}>Zakat Calculator</h1>
          <p style={{ color:'rgba(255,255,255,.7)', fontSize:'.95rem', lineHeight:1.8 }}>
            Enter your zakatable assets and liabilities. We use live Nisab rates to determine your obligation.
          </p>
          {nisabData && !loading && (
            <div style={{ display:'inline-flex', gap:'1.5rem', marginTop:'1.25rem', background:'rgba(255,255,255,.08)', border:'1px solid rgba(255,255,255,.12)', borderRadius:10, padding:'.6rem 1.25rem', fontSize:'.78rem', color:'rgba(255,255,255,.75)' }}>
              <span>Gold/g: <strong style={{ color:'#D4A827' }}>PKR {nisabData.goldPricePerGram?.toLocaleString()}</strong></span>
              <span>Silver/g: <strong style={{ color:'#D4A827' }}>PKR {nisabData.silverPricePerGram?.toLocaleString()}</strong></span>
              <span>Nisab: <strong style={{ color:'#D4A827' }}>PKR {nisab?.toLocaleString()}</strong></span>
            </div>
          )}
        </div>
      </section>

      {/* Main */}
      <section className="section" style={{ background:'var(--bg)' }}>
        <div className="container" style={{ maxWidth:1000 }}>

          {error && (
            <div className="alert alert-error" style={{ marginBottom:'1.5rem', maxWidth:700, margin:'0 auto 1.5rem' }}>
              <AlertCircle size={15} style={{ flexShrink:0 }}/> {error}
              <button onClick={handleRetry} style={{ marginLeft:'auto', background:'none', border:'none', cursor:'pointer', color:'inherit', display:'flex', alignItems:'center', gap:'.3rem', fontSize:'.8rem', fontWeight:600 }}>
                <RefreshCw size={13}/> Retry
              </button>
            </div>
          )}

          {loading ? (
            <div style={{ textAlign:'center', padding:'4rem' }}>
              <div style={{ width:44, height:44, border:'3px solid var(--border)', borderTopColor:'var(--primary)', borderRadius:'50%', animation:'spin 1s linear infinite', margin:'0 auto 1rem' }}/>
              <p style={{ color:'var(--text-muted)', fontSize:'.875rem' }}>Fetching live Nisab rates…</p>
            </div>
          ) : (
            <div style={{ display:'grid', gridTemplateColumns:'1fr 320px', gap:'1.75rem', alignItems:'start' }}>

              {/* ---- Input form ---- */}
              <div className="card" style={{ padding:'2rem' }}>
                <h3 style={{ fontSize:'1rem', fontWeight:700, color:'var(--text)', marginBottom:'1.5rem', paddingBottom:'.75rem', borderBottom:'2px solid var(--border)' }}>
                  Zakatable Assets
                </h3>

                <FieldRow label="Cash &amp; Bank Balances" icon={<Banknote size={14} color="var(--primary)"/>}  name="cash"      value={assets.cash}      onChange={onAsset} placeholder="500,000"/>
                <div style={{ display:'grid', gridTemplateColumns:'1fr 1fr', gap:'1rem' }}>
                  <FieldRow label="Gold Value"            icon={<Scale size={14} color="#b45309"/>}              name="gold"      value={assets.gold}      onChange={onAsset} placeholder="150,000"/>
                  <FieldRow label="Silver Value"          icon={<Coins size={14} color="#6b7280"/>}             name="silver"    value={assets.silver}    onChange={onAsset} placeholder="50,000"/>
                </div>
                <FieldRow label="Business Inventory"      icon={<Building2 size={14} color="var(--primary)"/>}  name="inventory" value={assets.inventory} onChange={onAsset} placeholder="200,000"/>

                <h3 style={{ fontSize:'1rem', fontWeight:700, color:'var(--text)', margin:'1.5rem 0 1rem', paddingBottom:'.75rem', borderBottom:'2px solid var(--border)' }}>
                  Deductible Liabilities
                </h3>
                <div className="form-group" style={{ marginBottom:0 }}>
                  <label style={{ display:'flex', alignItems:'center', gap:'.45rem', marginBottom:'.45rem', fontSize:'.83rem', fontWeight:600, color:'var(--text)' }}>
                    <TrendingDown size={14} color="#b91c1c"/> Outstanding Debts &amp; Loans
                  </label>
                  <div style={{ position:'relative' }}>
                    <span style={{ position:'absolute', left:'.9rem', top:'50%', transform:'translateY(-50%)', fontSize:'.8rem', fontWeight:700, color:'var(--text-muted)', pointerEvents:'none' }}>PKR</span>
                    <input type="number" min="0" value={debts} onChange={e => setDebts(e.target.value)} placeholder="50,000" style={{ paddingLeft:'3.2rem' }}/>
                  </div>
                </div>

                {/* Info note */}
                <div style={{ display:'flex', gap:'.6rem', alignItems:'flex-start', marginTop:'1.5rem', background:'rgba(201,162,39,.08)', border:'1px solid rgba(201,162,39,.2)', borderRadius:8, padding:'.75rem 1rem' }}>
                  <Info size={14} color="#D4A827" style={{ flexShrink:0, marginTop:2 }}/>
                  <p style={{ margin:0, fontSize:'.78rem', color:'var(--text-secondary)', lineHeight:1.6 }}>
                    Zakat applies to wealth held for a full lunar year (hawl). Zakatable gold includes savings — personal jewellery above personal use may also be zakatable per many scholars.
                  </p>
                </div>
              </div>

              {/* ---- Summary panel ---- */}
              <div style={{ position:'sticky', top:'88px' }}>
                <div style={{ background:'var(--primary)', borderRadius:16, padding:'1.75rem', color:'#fff' }}>
                  <h3 style={{ fontSize:'.95rem', fontWeight:700, color:'rgba(255,255,255,.75)', marginBottom:'1.25rem', textTransform:'uppercase', letterSpacing:'1px' }}>Summary</h3>

                  {/* Progress bar */}
                  <div style={{ marginBottom:'1.5rem' }}>
                    <div style={{ display:'flex', justifyContent:'space-between', fontSize:'.75rem', color:'rgba(255,255,255,.6)', marginBottom:'.4rem' }}>
                      <span>Net Worth vs Nisab</span>
                      <span>{Math.round(pct)}%</span>
                    </div>
                    <div style={{ background:'rgba(255,255,255,.15)', borderRadius:99, height:7, overflow:'hidden' }}>
                      <div style={{ width:`${pct}%`, height:'100%', background: isEligible ? '#D4A827' : 'rgba(255,255,255,.4)', borderRadius:99, transition:'width .4s ease' }}/>
                    </div>
                  </div>

                  {[
                    { label:'Total Assets',      val:`PKR ${totalAssets.toLocaleString()}` },
                    { label:'Less Liabilities',  val:`− PKR ${totalLiabilities.toLocaleString()}` },
                  ].map(r => (
                    <div key={r.label} style={{ display:'flex', justifyContent:'space-between', padding:'.6rem 0', borderBottom:'1px solid rgba(255,255,255,.1)', fontSize:'.85rem' }}>
                      <span style={{ color:'rgba(255,255,255,.65)' }}>{r.label}</span>
                      <span style={{ fontWeight:600 }}>{r.val}</span>
                    </div>
                  ))}

                  <div style={{ display:'flex', justifyContent:'space-between', padding:'.75rem 0', fontSize:'.9rem', fontWeight:700 }}>
                    <span style={{ color:'rgba(255,255,255,.8)' }}>Net Worth</span>
                    <span>PKR {netWorth.toLocaleString()}</span>
                  </div>

                  <div style={{ background:'rgba(0,0,0,.2)', borderRadius:10, padding:'1rem', margin:'1rem 0 1.5rem' }}>
                    <p style={{ margin:'0 0 .35rem', fontSize:'.75rem', color:'rgba(255,255,255,.55)' }}>Nisab Threshold (Silver Standard)</p>
                    <p style={{ margin:0, fontWeight:700, fontSize:'.95rem' }}>PKR {nisab.toLocaleString()}</p>
                  </div>

                  <div style={{ textAlign:'center', marginBottom:'1.5rem' }}>
                    <p style={{ margin:'0 0 .3rem', fontSize:'.75rem', color:'rgba(255,255,255,.55)', textTransform:'uppercase', letterSpacing:'.8px' }}>Your Zakat Due (2.5%)</p>
                    <div style={{ fontSize:'2.25rem', fontWeight:800, color: zakatDue > 0 ? '#D4A827' : 'rgba(255,255,255,.3)', lineHeight:1.2 }}>
                      PKR {zakatDue.toLocaleString()}
                    </div>
                    {!isEligible && netWorth > 0 && (
                      <p style={{ fontSize:'.75rem', color:'rgba(255,255,255,.45)', marginTop:'.4rem' }}>Below Nisab — Zakat not yet obligatory</p>
                    )}
                    {isEligible && (
                      <p style={{ fontSize:'.75rem', color:'rgba(201,162,39,.8)', marginTop:'.4rem' }}>Zakat is obligatory on your wealth</p>
                    )}
                  </div>

                  <button
                    onClick={() => navigate('/donation', { state:{ calculatedAmount: zakatDue } })}
                    disabled={zakatDue <= 0}
                    style={{
                      width:'100%', padding:'.85rem', borderRadius:10, border:'none', cursor: zakatDue > 0 ? 'pointer' : 'not-allowed',
                      background: zakatDue > 0 ? '#D4A827' : 'rgba(255,255,255,.15)',
                      color: zakatDue > 0 ? '#062B1B' : 'rgba(255,255,255,.35)',
                      fontWeight:700, fontSize:'.9rem', display:'flex', alignItems:'center', justifyContent:'center', gap:'.5rem',
                      transition:'opacity .15s', opacity: zakatDue > 0 ? 1 : .7,
                    }}
                  >
                    Proceed to Donate <ArrowRight size={16}/>
                  </button>
                </div>
              </div>

            </div>
          )}
        </div>
      </section>
    </div>
  );
};

export default Calculator;