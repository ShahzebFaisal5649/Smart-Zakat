import { useEffect, useState } from 'react';
import { useNavigate } from 'react-router-dom';
import axios from 'axios';
import { ArrowRight, AlertCircle, Info, RefreshCw } from 'lucide-react';
import PageHero from '../components/PageHero';
import HawlReminder from '../components/HawlReminder';
import LazyStacks from '../components/LazyStacks';
import { API, formatPKR } from '../lib/api';
import {
  GOLD_NISAB_GRAMS, GRAMS_PER_TOLA, SILVER_NISAB_GRAMS,
  calculateZakat, metalValue, nisabThreshold,
} from '../lib/zakat';

const MONEY_FIELDS = [
  ['cash', 'Cash in hand'],
  ['bank', 'Bank and wallet balances'],
  ['inventory', 'Business stock for sale'],
  ['investments', 'Shares and funds (zakatable value)'],
  ['receivables', 'Money owed to you that you expect back'],
  ['other', 'Other zakatable wealth'],
];
const LIABILITY_FIELDS = [
  ['debts', 'Debts and instalments due now'],
  ['expenses', 'Unpaid bills, rent and wages'],
];

const AmountField = ({ id, label, value, onChange, unit = 'PKR' }) => (
  <div className="form-group">
    <label htmlFor={id}>{label}</label>
    <div className="input-affix">
      <span>{unit}</span>
      <input id={id} type="number" min="0" inputMode="decimal" placeholder="0" value={value || ''}
        onChange={(e) => onChange(id, e.target.value)} />
    </div>
  </div>
);

const Calculator = () => {
  const navigate = useNavigate();
  const [prices, setPrices] = useState(null);
  const [error, setError] = useState('');
  const [attempt, setAttempt] = useState(0);
  const [values, setValues] = useState({});
  const [standard, setStandard] = useState('silver');
  const [hawl, setHawl] = useState(true);

  useEffect(() => {
    axios.get(`${API}/api/nisab`)
      .then((r) => { setPrices(r.data); setError(''); })
      .catch(() => setError('Could not load nisab prices. Check that the server is running.'));
  }, [attempt]);

  const set = (key, value) => setValues((v) => ({ ...v, [key]: value }));

  const assets = {
    ...values,
    gold: metalValue(values.goldGrams, prices?.goldPricePerGram),
    silver: metalValue(values.silverGrams, prices?.silverPricePerGram),
  };
  const result = calculateZakat({
    assets,
    liabilities: values,
    nisab: prices ? nisabThreshold(standard, prices) : 0,
    hawlCompleted: hawl,
  });

  const status = result.netWealth <= 0 ? 'Enter your assets to begin.'
    : !result.meetsNisab ? 'Below nisab: zakat is not due.'
      : !hawl ? 'Above nisab. Zakat becomes due after one lunar year.'
        : 'Zakat is due on your wealth.';

  return (
    <div className="animate-fade">
      <PageHero eyebrow="2.5% of net zakatable wealth" title="Zakat Calculator" maxWidth={1040}>
        Enter what you own and what you owe. The result updates as you type.
      </PageHero>
      <section className="section">
        <div className="container" style={{ maxWidth: 1040 }}>
          {error && (
            <div className="alert alert-error">
              <AlertCircle size={16} /> {error}
              <button type="button" className="btn btn-sm btn-ghost" onClick={() => setAttempt((a) => a + 1)}>
                <RefreshCw size={13} /> Retry
              </button>
            </div>
          )}
          {!prices && !error && <p className="text-muted text-center">Loading nisab prices...</p>}
          {prices && (
            <>
              {prices.estimated && (
                <div className="alert alert-warning">
                  <AlertCircle size={16} /> Live metal prices are unavailable, so estimated rates are shown. Check today&apos;s price before paying.
                </div>
              )}
              <div className="card stacks-card">
                <LazyStacks wealth={result.netWealth} nisab={result.nisab} />
              </div>
              <div className="split-layout">
                <div className="card">
                  <fieldset>
                    <legend>Nisab standard</legend>
                    <div className="segmented">
                      {[['silver', 'Silver', SILVER_NISAB_GRAMS], ['gold', 'Gold', GOLD_NISAB_GRAMS]].map(([key, label, grams]) => (
                        <button key={key} type="button" aria-pressed={standard === key}
                          className={standard === key ? 'active' : ''} onClick={() => setStandard(key)}>
                          <strong>{label}</strong>
                          <span>{grams} g = {formatPKR(nisabThreshold(key, prices))}</span>
                        </button>
                      ))}
                    </div>
                  </fieldset>

                  <fieldset>
                    <legend>Gold and silver you own</legend>
                    <div className="two-col">
                      <AmountField id="goldGrams" label="Gold weight" unit="g" value={values.goldGrams} onChange={set} />
                      <AmountField id="silverGrams" label="Silver weight" unit="g" value={values.silverGrams} onChange={set} />
                    </div>
                    <p className="hint">
                      1 tola = {GRAMS_PER_TOLA} g. Gold {formatPKR(prices.goldPricePerGram)}/g, silver {formatPKR(prices.silverPricePerGram)}/g.
                    </p>
                  </fieldset>

                  <fieldset>
                    <legend>Money and trade assets</legend>
                    <div className="two-col">
                      {MONEY_FIELDS.map(([key, label]) => (
                        <AmountField key={key} id={key} label={label} value={values[key]} onChange={set} />
                      ))}
                    </div>
                  </fieldset>

                  <fieldset>
                    <legend>Deductions</legend>
                    <div className="two-col">
                      {LIABILITY_FIELDS.map(([key, label]) => (
                        <AmountField key={key} id={key} label={label} value={values[key]} onChange={set} />
                      ))}
                    </div>
                  </fieldset>

                  <label className="check">
                    <input type="checkbox" checked={hawl} onChange={(e) => setHawl(e.target.checked)} />
                    I have held wealth above nisab for one lunar year (hawl)
                  </label>

                  <p className="note">
                    <Info size={14} /> Personal use items and your home are not included. Scholars differ on jewellery
                    in regular use and on long term debts. Crops and livestock follow separate rules and are not
                    calculated here. Please ask a qualified scholar about your own case.
                  </p>
                </div>

                <aside className="summary-panel" aria-live="polite">
                  <h2>Summary</h2>
                  <dl>
                    <div><dt>Gold value</dt><dd>{formatPKR(assets.gold)}</dd></div>
                    <div><dt>Silver value</dt><dd>{formatPKR(assets.silver)}</dd></div>
                    <div><dt>Total assets</dt><dd>{formatPKR(result.totalAssets)}</dd></div>
                    <div><dt>Deductions</dt><dd>- {formatPKR(result.totalLiabilities)}</dd></div>
                    <div className="strong"><dt>Net wealth</dt><dd>{formatPKR(result.netWealth)}</dd></div>
                    <div><dt>Nisab ({standard})</dt><dd>{formatPKR(result.nisab)}</dd></div>
                  </dl>
                  <div className="meter" role="img" aria-label={`Net wealth is ${Math.round(result.progress * 100)}% of nisab`}>
                    <i style={{ width: `${result.progress * 100}%` }} />
                  </div>
                  <span className="summary-label">Zakat due</span>
                  <output className={result.zakat ? 'due' : ''}>{formatPKR(result.zakat)}</output>
                  <p>{status}</p>
                  <button type="button" className="btn btn-gold btn-block btn-lg" disabled={result.zakat < 100}
                    onClick={() => navigate('/donation', { state: { calculatedAmount: result.zakat } })}>
                    Donate this amount <ArrowRight size={16} />
                  </button>
                </aside>
              </div>
              <HawlReminder zakat={result.zakat} />
            </>
          )}
        </div>
      </section>
    </div>
  );
};

export default Calculator;
