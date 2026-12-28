import assert from 'node:assert/strict';
import { test } from 'node:test';
import { DEMO_PASSWORD, handle, receiptPdf } from '../src/lib/demo.js';
import { hawlDueDate, reminderIcs } from '../src/lib/hawl.js';

test('a lunar year is 354 days', () => {
  assert.equal(hawlDueDate('2026-01-01'), '2026-12-21');
  assert.equal(hawlDueDate('not a date'), null);
});

test('the reminder is an all day calendar entry', () => {
  const ics = reminderIcs('2026-12-21', 'PKR 1,000');
  assert.match(ics, /DTSTART;VALUE=DATE:20261221/);
  assert.match(ics, /DTEND;VALUE=DATE:20261222/);
});

test('the demo answers like the API: sign in, give, advance the timeline', () => {
  const db = { users: [{ _id: 'a', name: 'Admin', email: 'admin@example.com', role: 'admin' }], donations: [], applications: [], ngos: [], tickets: [], testimonials: [] };
  const admin = handle(db, 'POST', '/api/auth/login', { email: 'admin@example.com', password: DEMO_PASSWORD });
  assert.throws(() => handle(db, 'GET', '/api/stats', {}, ''), /log in/);
  assert.throws(() => handle(db, 'POST', '/api/donations/create-checkout-session', { amount: 5, cause: 'x' }), /between/);
  globalThis.window = { location: { origin: 'http://demo.test' } };
  handle(db, 'POST', '/api/donations/create-checkout-session', { amount: 500, cause: 'Health' });
  const [donation] = db.donations;
  handle(db, 'POST', `/api/donations/${donation._id}/timeline`, { stage: 'allocated' }, admin.token);
  assert.equal(donation.timeline.at(-1).stage, 'allocated');
  assert.equal(handle(db, 'GET', '/api/stats', {}, admin.token).totalAmount, 500);
  assert.match(receiptPdf(['Receipt (demo)']), /^%PDF-1\.4[\s\S]*%%EOF$/);
});
