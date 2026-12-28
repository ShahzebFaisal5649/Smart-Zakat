import { useState } from 'react';
import { CalendarPlus } from 'lucide-react';
import { formatDate, formatPKR } from '../lib/api';
import { hawlDueDate, reminderIcs } from '../lib/hawl';

const KEY = 'smart-zakat:hawl-start';

/** Remembers when wealth first passed nisab and offers a calendar reminder a lunar year on. */
const HawlReminder = ({ zakat }) => {
  const [start, setStart] = useState(() => localStorage.getItem(KEY) || '');
  const due = start ? hawlDueDate(start) : null;

  const download = () => {
    const url = URL.createObjectURL(new Blob([reminderIcs(due, formatPKR(zakat))], { type: 'text/calendar' }));
    const link = document.createElement('a');
    link.href = url;
    link.download = 'zakat-reminder.ics';
    link.click();
    URL.revokeObjectURL(url);
  };

  return (
    <section className="card hawl">
      <h2>Your Zakat date</h2>
      <p>Enter the day your wealth first reached nisab. It is saved only in this browser.</p>
      <label htmlFor="hawl-start">Wealth reached nisab on</label>
      <input id="hawl-start" type="date" value={start}
        onChange={(e) => { setStart(e.target.value); localStorage.setItem(KEY, e.target.value); }} />
      {due && (
        <div className="hawl-due">
          <span>One lunar year later (about)</span>
          <strong>{formatDate(due)}</strong>
          <button type="button" className="btn btn-outline btn-sm" onClick={download}>
            <CalendarPlus size={14} /> Add to calendar
          </button>
        </div>
      )}
    </section>
  );
};

export default HawlReminder;
