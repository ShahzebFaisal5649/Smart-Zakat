const test = require('node:test');
const assert = require('node:assert');
const fs = require('fs');
const path = require('path');
const pdfParse = require('pdf-parse/lib/pdf-parse.js');
const { startTestApp } = require('./helpers');
const { uploadRoot } = require('../utils/upload');

let api, login, stop, donor, other, adminUser;
const createdFiles = [];

test.before(async () => {
  ({ api, login, stop } = await startTestApp());
  donor = await login('donor@example.com');
  other = await login('other@example.com');
  adminUser = await login('admin@example.com', 'admin');
});
test.after(async () => {
  createdFiles.forEach((f) => fs.rmSync(path.join(uploadRoot, f), { force: true }));
  await stop();
});

const binary = (req) => req.buffer(true).parse((res, cb) => {
  const chunks = [];
  res.on('data', (c) => chunks.push(c));
  res.on('end', () => cb(null, Buffer.concat(chunks)));
});

test('profile can be updated without changing the password', async () => {
  const res = await api.put('/api/auth/profile').set(donor.auth).send({ location: 'Lahore' });
  assert.equal(res.status, 200);
  assert.equal(res.body.location, 'Lahore');
  const again = await api.post('/api/auth/login').send({ email: 'donor@example.com', password: 'secret123' });
  assert.equal(again.status, 200);
});

test('public registration cannot create an admin and rejects non string input', async () => {
  const asAdmin = await api.post('/api/auth/register').send({ name: 'x', email: 'x@example.com', password: 'secret123', role: 'admin' });
  assert.equal(asAdmin.status, 403);
  const injected = await api.post('/api/auth/login').send({ email: { $ne: null }, password: 'x' });
  assert.equal(injected.status, 400);
});

test('donations cannot be forged by the public', async () => {
  assert.equal((await api.post('/api/donations').send({ amount: 5000, cause: 'x' })).status, 401);
  assert.equal((await api.post('/api/donations').set(donor.auth).send({ amount: 5000, cause: 'x' })).status, 403);
  const event = { type: 'checkout.session.completed', data: { object: { id: 'cs_x', amount_total: 100 } } };
  assert.notEqual((await api.post('/api/donations/webhook').send(event)).status, 200);
});

test('checkout is disabled without Stripe unless demo payments are enabled', async () => {
  const off = await api.post('/api/donations/create-checkout-session').send({ amount: 5000, cause: 'Education' });
  assert.equal(off.status, 503);
  process.env.DEMO_PAYMENTS = 'true';
  process.env.NODE_ENV = 'production';
  assert.equal((await api.get('/api/donations/config')).body.mode, 'disabled');
  delete process.env.NODE_ENV;
});

test('donation journey: demo checkout, timeline and PDF receipt', async () => {
  process.env.DEMO_PAYMENTS = 'true';
  const tooSmall = await api.post('/api/donations/create-checkout-session').set(donor.auth).send({ amount: 50, cause: 'Education' });
  assert.equal(tooSmall.status, 400);

  const checkout = await api.post('/api/donations/create-checkout-session').set(donor.auth)
    .send({ amount: 7500, cause: 'Education', donorId: String(other.user._id) });
  assert.equal(checkout.status, 200);
  const mine = (await api.get('/api/donations/my').set(donor.auth)).body;
  assert.equal(mine.length, 1, 'donor comes from the token, not the body');
  assert.deepEqual(mine[0].timeline.map((t) => t.stage), ['received']);
  const { _id } = mine[0];

  const skip = await api.post(`/api/donations/${_id}/timeline`).set(adminUser.auth).send({ stage: 'distributed' });
  assert.equal(skip.status, 400);
  const forbidden = await api.post(`/api/donations/${_id}/timeline`).set(donor.auth).send({ stage: 'allocated' });
  assert.equal(forbidden.status, 403);
  const moved = await api.post(`/api/donations/${_id}/timeline`).set(adminUser.auth).send({ stage: 'allocated', note: 'School fees' });
  assert.equal(moved.status, 200);
  assert.equal(moved.body.timeline.length, 2);

  assert.equal((await api.get(`/api/donations/${_id}/receipt`).set(other.auth)).status, 404);
  const pdf = await binary(api.get(`/api/donations/${_id}/receipt`).set(donor.auth));
  assert.equal(pdf.status, 200);
  assert.equal(pdf.headers['content-type'], 'application/pdf');
  const { text, numpages } = await pdfParse(pdf.body);
  assert.equal(numpages, 1);
  assert.match(text, /PKR 7,500/);
  assert.match(text, /School fees/);
  assert.match(text, /DEMO RECEIPT/);
});

test('admin stats total every donation, grouped by month and stage', async () => {
  assert.equal((await api.get('/api/stats').set(donor.auth)).status, 403);
  const { body } = await api.get('/api/stats').set(adminUser.auth);
  assert.equal(body.totalAmount, 7500);
  assert.equal(body.monthly.length, 6);
  assert.equal(body.monthly.at(-1).amount, 7500);
  assert.equal(body.byStage.find((s) => s.name === 'allocated').amount, 7500);
});

test('applications keep identity documents private', async () => {
  const form = () => api.post('/api/applications').set(donor.auth)
    .field('name', 'Sample').field('cnic', '12345-1234567-1').field('email', 'other@example.com')
    .field('address', 'a').field('district', 'Lahore').field('phone', '1').field('scheme', 'Education');
  assert.equal((await api.post('/api/applications').send({})).status, 401);

  const res = await form()
    .attach('cnicProof', Buffer.from('%PDF-1.4'), { filename: 'id.pdf', contentType: 'application/pdf' })
    .attach('supportingDocs', Buffer.from('%PDF-1.4'), { filename: 'fees.pdf', contentType: 'application/pdf' });
  assert.equal(res.status, 201);
  assert.equal(res.body.supportingDocs.length, 1);
  createdFiles.push(res.body.cnicProof, ...res.body.supportingDocs);

  const url = `/api/applications/${res.body._id}/documents/${path.basename(res.body.cnicProof)}`;
  assert.equal((await api.get(`/uploads/${res.body.cnicProof}`)).status, 404);
  assert.equal((await api.get(url)).status, 401);
  assert.equal((await api.get(url).set(other.auth)).status, 404);
  assert.equal((await api.get(url).set(adminUser.auth)).status, 200);
  // Using someone else's email address must not reveal the application to them.
  assert.deepEqual((await api.get('/api/applications/my').set(other.auth)).body, []);

  await api.put(`/api/applications/${res.body._id}`).set(adminUser.auth).send({ status: 'approved' });
  const [pin] = (await api.get('/api/applications/public')).body;
  assert.equal(pin.district, 'Lahore');
  assert.equal(pin.name, undefined);
});

test('NGO registration accepts every focus area offered by the form', async () => {
  const res = await api.post('/api/ngos').send({
    name: 'n', registrationNumber: 'R1', email: 'n@example.com', phone: '1', address: 'a',
    focusArea: 'Orphan Welfare', description: 'd', requiredAmount: 10,
  });
  assert.equal(res.status, 201);
});

test('invalid input is a 400, not a server error', async () => {
  assert.equal((await api.post('/api/testimonials').set(donor.auth).send({ message: '' })).status, 400);
  assert.equal((await api.post('/api/tickets').set(donor.auth).send({})).status, 400);
  assert.equal((await api.post('/api/ngos').send({ registrationNumber: 'R2' })).status, 400);
  assert.equal((await api.put('/api/tickets/not-an-id').set(adminUser.auth).send({ status: 'closed' })).status >= 400, true);
});

test('nisab falls back to flagged estimates without price keys', async () => {
  const { body } = await api.get('/api/nisab');
  assert.equal(body.estimated, true);
  assert.equal(body.silverNisabThreshold, Math.round(body.silverPricePerGram * 612.36));
});

test('server faults do not leak database messages, and negative amounts are refused', async () => {
  const bad = await api.put('/api/testimonials/not-an-id/approve').set(adminUser.auth);
  assert.equal(bad.status >= 400, true);
  assert.doesNotMatch(bad.body.message, /Cast|ObjectId|model/);
  const ngo = await api.post('/api/ngos').send({
    name: 'n', registrationNumber: 'R9', email: 'n@example.com', phone: '1', address: 'a',
    focusArea: 'Orphan Welfare', description: 'd', requiredAmount: -5,
  });
  assert.equal(ngo.status, 400);
});
