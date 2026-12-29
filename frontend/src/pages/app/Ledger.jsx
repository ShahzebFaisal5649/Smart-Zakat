import { useState } from 'react';
import { Link } from 'react-router-dom';
import { Download, Printer, Trash2 } from 'lucide-react';
import { api } from '../../lib/api';
import { useLoad, useAction } from '../../lib/hooks';
import { pkr, day } from '../../lib/format';
import { downloadCsv } from '../../lib/csv';
import { RECIPIENTS } from '../../../../shared/rules';
import { Confirm, Empty, Failed, Field, Loading, PageHead } from '../../components/ui';

const today = () => new Date(Date.now() - new Date().getTimezoneOffset() * 60000).toISOString().slice(0, 10);
const blank = () => ({ paidOn: today(), amount: '', recipient: '', category: 'fuqara', note: '' });

export default function Ledger() {
  const { data, error, reload } = useLoad('/ledger');
  const [picked, setPicked] = useState(null);
  const [form, setForm] = useState(blank);
  const action = useAction();
  const bind = (k) => ({ value: form[k], onChange: (e) => setForm((f) => ({ ...f, [k]: e.target.value })) });
  const year = data?.years.find((y) => y.id === picked) || data?.years[0];
  const rows = data?.payments.filter((p) => p.calculationId === year?.id) || [];
  const submit = async (e) => {
    e.preventDefault();
    if (await action.run(() => api('/ledger', { method: 'POST', body: { ...form, calculationId: year.id } }), 'Payment recorded')) { setForm(blank()); reload(); }
  };
  const exportCsv = () => downloadCsv('zakat-ledger.csv', [
    ['Zakat year', 'Paid on', 'Amount (PKR)', 'Paid to', 'Recipient group', 'Note'],
    ...data.payments.map((p) => [data.years.find((y) => y.id === p.calculationId)?.label || '', p.paidOn, p.amount, p.recipient, RECIPIENTS[p.category], p.note]),
  ]);

  return (
    <>
      <PageHead title="Zakat ledger" actions={year && <>
        <button type="button" className="btn no-print" onClick={() => window.print()}><Printer size={16} /> Print</button>
        <button type="button" className="btn no-print" disabled={!data.payments.length} onClick={exportCsv}><Download size={16} /> Export CSV</button>
      </>}>
        Record what you have paid, inside this site or anywhere else, and see what is still due for each year. Only you can see it.
      </PageHead>
      {error && <Failed error={error} retry={reload} />}
      {!data && !error && <Loading />}
      {data && !year && <Empty title="No Zakat year yet" action={<Link className="btn primary" to="/calculator">Open the calculator</Link>}>Work out your Zakat and choose “Save to my account”. Each saved calculation with Zakat due becomes a year here.</Empty>}
      {year && (
        <>
          <div className="year-tabs no-print" role="group" aria-label="Zakat year">
            {data.years.map((y) => <button key={y.id} type="button" aria-pressed={y.id === year.id} onClick={() => setPicked(y.id)}><strong>{y.label}</strong><span>{y.remaining ? `${pkr(y.remaining)} left` : 'Paid in full'}</span></button>)}
          </div>
          <section className="panel ledger-sum">
            <h2>{year.label}</h2>
            <dl className="ledger-figures">
              <div><dt>Due</dt><dd>{pkr(year.zakat)}</dd></div>
              <div><dt>Paid</dt><dd>{pkr(year.paid)}</dd></div>
              <div><dt>Still to pay</dt><dd>{pkr(year.remaining)}</dd></div>
            </dl>
            <div className="meter" role="img" aria-label={`${Math.round(Math.min(1, year.paid / year.zakat) * 100)}% paid`}><i style={{ width: `${Math.min(1, year.paid / year.zakat) * 100}%` }} /></div>
          </section>
          <div className="ledger">
            <section className="panel">
              <h2>Payments</h2>
              {!rows.length && <p className="muted">Nothing recorded for this year.</p>}
              {rows.length > 0 && (
                <div className="ledger-scroll">
                  <table>
                    <thead><tr><th>Date</th><th>Paid to</th><th>Amount</th><th className="no-print"><span className="sr-only">Remove</span></th></tr></thead>
                    <tbody>
                      {rows.map((p) => (
                        <tr key={p.id}>
                          <td>{day(`${p.paidOn}T12:00:00`)}</td>
                          <td><strong>{p.recipient}</strong><small>{RECIPIENTS[p.category]}{p.note ? `. ${p.note}` : ''}</small></td>
                          <td className="num">{pkr(p.amount)}</td>
                          <td className="no-print"><Confirm className="btn small quiet" label={<Trash2 size={15} aria-label={`Remove payment to ${p.recipient}`} />} question="Remove?" onYes={async () => { await action.run(() => api(`/ledger/${p.id}`, { method: 'DELETE' }), 'Removed'); reload(); }} /></td>
                        </tr>
                      ))}
                    </tbody>
                  </table>
                </div>
              )}
            </section>
            <form className="panel no-print" onSubmit={submit}>
              <h2>Record a payment</h2>
              <div className="two">
                <Field label="Amount (PKR)">{(id) => <input id={id} type="number" min="1" step="any" required inputMode="decimal" {...bind('amount')} />}</Field>
                <Field label="Paid on">{(id) => <input id={id} type="date" required max={today()} {...bind('paidOn')} />}</Field>
              </div>
              <Field label="Paid to">{(id) => <input id={id} required minLength="2" maxLength="120" {...bind('recipient')} />}</Field>
              <Field label="Recipient group">{(id) => <select id={id} {...bind('category')}>{Object.entries(RECIPIENTS).map(([k, l]) => <option key={k} value={k}>{l}</option>)}</select>}</Field>
              <Field label="Note (optional)">{(id) => <input id={id} maxLength="300" {...bind('note')} />}</Field>
              {action.error && <p className="note error" role="alert">{action.error}</p>}
              <button className="btn primary block" disabled={action.busy}>Record payment</button>
            </form>
          </div>
        </>
      )}
    </>
  );
}
