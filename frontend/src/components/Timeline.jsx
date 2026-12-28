import { Check } from 'lucide-react';
import { formatDate } from '../lib/api';
import { STAGES } from '../lib/stages';

const Timeline = ({ entries = [] }) => (
  <ol className="timeline">
    {STAGES.map(({ key, label, pending }) => {
      const entry = entries.find((e) => e.stage === key);
      return (
        <li key={key} className={entry ? 'done' : ''}>
          <span className="timeline-dot">{entry && <Check size={12} strokeWidth={3} />}</span>
          <strong>{label}</strong>
          <span>{entry ? formatDate(entry.at) : pending}</span>
          {entry?.note && <em>{entry.note}</em>}
        </li>
      );
    })}
  </ol>
);

export default Timeline;
