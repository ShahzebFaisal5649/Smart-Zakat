import { useState } from 'react';
import { Link, useNavigate } from 'react-router-dom';
import { ArrowRight, CalendarPlus, Info, Printer, Save } from 'lucide-react';
import { useLoad, useAction } from '../../lib/hooks';
import { api } from '../../lib/api';
import { useSession } from '../../lib/session';
import { pkr, day } from '../../lib/format';
import { GOLD_NISAB_GRAMS, GRAMS_PER_TOLA, SILVER_NISAB_GRAMS, calculateZakat, metalValue, nisabThreshold } from '../../../../shared/zakat';
import { hawlDueDate, reminderIcs } from '../../lib/hawl';
import { Scale, Stacks } from '../../three/lazy';
import { Failed, Loading, CountUp, Masthead } from '../../components/ui';

const MONEY = [['cash', 'Cash in hand'], ['bank', 'Bank and wallet balances'], ['inventory', 'Business stock for sale'], ['investments', 'Shares and funds (zakatable value)'], ['receivables', 'Money owed to you that you expect back'], ['other', 'Other zakatable wealth']];
const OWED = [['debts', 'Debts and instalments due now'], ['expenses', 'Unpaid bills, rent and wages']];

const Amount = ({ id, label, value, onChange, unit = 'PKR' }) => (
  <div className="field">
    <label htmlFor={id}>{label}</label>
    <div className="affix"><span>{unit}</span><input id={id} type="number" min="0" inputMode="decimal" placeholder="0" value={value || ''} onChange={(e) => onChange(id, e.target.value)} /></div>
  </div>
);

function Reminder({ zakat }) {
  const [start, setStart] = useState(() => localStorage.getItem('hawl-start') || '');
  const due = start && hawlDueDate(start);
  const download = () => {
    const url = URL.createObjectURL(new Blob([reminderIcs(due, pkr(zakat))], { type: 'text/calendar' }));
    Object.assign(document.createElement('a'), { href: url, download: 'zakat-date.ics' }).click();
    setTimeout(() => URL.revokeObjectURL(url), 1000);
  };
  return (
    <div className="panel reminder">
      <div>
        <h2>Your Zakat date</h2>
        <p className="muted">Enter the day your wealth first reached nisab. One lunar year (354 days) later is when to calculate again. Saved on this device.</p>
      </div>
      <div className="field">
        <label htmlFor="hawl-start">Date reached nisab</label>
        <input id="hawl-start" type="date" value={start} onChange={(e) => { setStart(e.target.value); localStorage.setItem('hawl-start', e.target.value); }} />
      </div>
      {due && <p><strong>{day(due)}</strong><br /><span className="muted">Moon sighting can differ by a day or two.</span></p>}
      <button type="button" className="btn" disabled={!due} onClick={download}><CalendarPlus size={16} /> Add to calendar</button>
    </div>
  );
}

export default function Calculator() {
  const navigate = useNavigate();
  const { user } = useSession();
  const { data: prices, error, reload } = useLoad('/nisab');
  const [values, setValues] = useState({});
  const [standard, setStandard] = useState('silver');
  const [hawl, setHawl] = useState(true);
  const save = useAction();

  const set = (key, value) => setValues((v) => ({ ...v, [key]: value }));
  const assets = { ...values, gold: metalValue(values.goldGrams, prices?.goldPricePerGram), silver: metalValue(values.silverGrams, prices?.silverPricePerGram) };
  const r = calculateZakat({ assets, liabilities: values, nisab: prices ? nisabThreshold(standard, prices) : 0, hawlCompleted: hawl });
  const status = r.netWealth <= 0 ? 'Enter your assets to begin.' : !r.meetsNisab ? 'Below nisab: Zakat is not due.' : !hawl ? 'Above nisab. Zakat falls due after one lunar year.' : 'Zakat is due on your wealth.';
  const SOURCE = { live: 'Live market prices', admin: `Prices set by the administrator on ${prices ? day(prices.updatedAt) : ''}`, estimate: 'Estimated prices, so check today’s price before paying' };

  return (
    <>
    <Masthead title="Zakat calculator"
      actions={<button type="button" className="btn ghost no-print" onClick={() => window.print()}><Printer size={16} /> Print</button>}
      aside={prices && (
        <div className="board">
          <div><span>Gold per gram</span><strong>{pkr(prices.goldPricePerGram)}</strong></div>
          <div><span>Silver per gram</span><strong>{pkr(prices.silverPricePerGram)}</strong></div>
          <p><Info size={14} /> {SOURCE[prices.source]}</p>
        </div>
      )}>
      Enter what you own and what you owe. The scale moves as you type.
    </Masthead>
    <div className="container section">
      {error && <Failed error={error} retry={reload} />}
      {!prices && !error && <Loading />}
      {prices && (
        <>
          <div className="calc">
            <div className="sheets">
              <fieldset>
                <legend>Nisab standard</legend>
                <div className="segmented">
                  {[['silver', 'Silver', SILVER_NISAB_GRAMS], ['gold', 'Gold', GOLD_NISAB_GRAMS]].map(([key, label, grams]) => (
                    <button key={key} type="button" aria-pressed={standard === key} onClick={() => setStandard(key)}><strong>{label}</strong><span>{grams} g = {pkr(nisabThreshold(key, prices))}</span></button>
                  ))}
                </div>
              </fieldset>
              <fieldset><legend>Gold and silver you own</legend>
                <div className="two"><Amount id="goldGrams" label="Gold weight" unit="g" value={values.goldGrams} onChange={set} /><Amount id="silverGrams" label="Silver weight" unit="g" value={values.silverGrams} onChange={set} /></div>
                <small className="muted">1 tola = {GRAMS_PER_TOLA} g</small>
              </fieldset>
              <fieldset><legend>Money and trade assets</legend><div className="two">{MONEY.map(([k, l]) => <Amount key={k} id={k} label={l} value={values[k]} onChange={set} />)}</div></fieldset>
              <fieldset><legend>Deductions</legend><div className="two">{OWED.map(([k, l]) => <Amount key={k} id={k} label={l} value={values[k]} onChange={set} />)}</div></fieldset>
              <label className="check"><input type="checkbox" checked={hawl} onChange={(e) => setHawl(e.target.checked)} /> I have held wealth above nisab for one lunar year (hawl)</label>
              <p className="muted small-text">Personal-use items and your home are not included. Scholars differ on jewellery in regular use and on long-term debts. Crops and livestock follow separate rules and are not calculated here.</p>
            </div>
            <aside className="summary" aria-live="polite">
              <Scale wealth={r.netWealth} nisab={r.nisab} standard={standard} compact />
              <div className="result">
                <span>Zakat due</span>
                <output className={r.zakat ? 'due' : ''}><CountUp value={r.zakat} format={pkr} /></output>
                <p>{status}</p>
              </div>
              <div className="meter" role="img" aria-label={`Net wealth is ${Math.round(r.progress * 100)}% of nisab`}><i style={{ width: `${r.progress * 100}%` }} /></div>
              <button type="button" className="btn primary block large no-print" disabled={r.zakat < 100} onClick={() => navigate('/give', { state: { amount: r.zakat } })}>Pledge this amount <ArrowRight size={16} /></button>
              {user ? (
                <button type="button" className="btn block no-print" disabled={!r.totalAssets || save.busy}
                  onClick={() => save.run(() => api('/calculations', { method: 'POST', body: { label: `Calculation of ${day(Date.now())}`, netWealth: r.netWealth, nisab: r.nisab, zakat: r.zakat, standard } }), 'Calculation saved to your account')}>
                  <Save size={16} /> Save to my account
                </button>
              ) : <p className="muted small-text no-print"><Link to="/register">Create an account</Link> to keep your calculations year by year.</p>}
              <dl>
                <div><dt>Gold value</dt><dd>{pkr(assets.gold)}</dd></div>
                <div><dt>Silver value</dt><dd>{pkr(assets.silver)}</dd></div>
                <div><dt>Total assets</dt><dd>{pkr(r.totalAssets)}</dd></div>
                <div><dt>Deductions</dt><dd>- {pkr(r.totalLiabilities)}</dd></div>
                <div className="strong"><dt>Net wealth</dt><dd>{pkr(r.netWealth)}</dd></div>
                <div><dt>Nisab ({standard})</dt><dd>{pkr(r.nisab)}</dd></div>
              </dl>
            </aside>
          </div>
          <section className="panel forty">
            <div>
              <h2>One part in forty</h2>
              <p className="muted">Your net wealth laid out as forty equal stacks. When Zakat is due, one of them is set apart: that is the 2.5%.</p>
              <p className="forty-sum"><span>{pkr(r.netWealth)}</span> ÷ 40 = <strong>{pkr(r.zakat)}</strong></p>
            </div>
            <Stacks wealth={r.netWealth} nisab={r.nisab} />
          </section>
          <Reminder zakat={r.zakat} />
          <div className="due-bar no-print" aria-hidden="true"><span>Zakat due</span><strong>{pkr(r.zakat)}</strong></div>
        </>
      )}
    </div>
    </>
  );
}
