const DAY = 86_400_000;
export const LUNAR_YEAR_DAYS = 354;

const iso = (ms) => new Date(ms).toISOString().slice(0, 10);
const compact = (date) => date.replaceAll('-', '');

/** The date one lunar year after wealth first passed nisab. An estimate: moon sighting varies. */
export function hawlDueDate(start) {
  const from = Date.parse(`${start}T00:00:00Z`);
  return Number.isNaN(from) ? null : iso(from + LUNAR_YEAR_DAYS * DAY);
}

export function reminderIcs(due, lastEstimate) {
  const next = iso(Date.parse(`${due}T00:00:00Z`) + DAY);
  return [
    'BEGIN:VCALENDAR', 'VERSION:2.0', 'PRODID:-//Smart Zakat//Hawl reminder//EN', 'BEGIN:VEVENT',
    `UID:hawl-${compact(due)}@smart-zakat`, `DTSTAMP:${compact(iso(Date.now()))}T000000Z`,
    `DTSTART;VALUE=DATE:${compact(due)}`, `DTEND;VALUE=DATE:${compact(next)}`,
    'SUMMARY:Zakat due (one lunar year)',
    `DESCRIPTION:Recalculate before paying. Last estimate: ${lastEstimate.replace(/[,;]/g, '\\$&')}`,
    'END:VEVENT', 'END:VCALENDAR',
  ].join('\r\n');
}
