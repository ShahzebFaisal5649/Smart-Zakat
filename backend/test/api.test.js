import { test, before, after } from 'node:test';
import assert from 'node:assert/strict';
import { connectPglite, migrate } from '../db.js';
import { handle } from '../app.js';

let db;
process.env.ADMIN_SECRET = 'test-secret-long-enough-123';
// Tests never call outside services, whatever keys the shell has.
for (const k of ['GEMINI_API_KEY', 'GROQ_API_KEY', 'GOLD_API_KEY', 'METAL_API_KEY', 'DATABASE_URL', 'POSTGRES_URL']) delete process.env[k];
before(async () => { db = await migrate(await connectPglite()); });
after(() => db.close());

let ip = 0;
const client = () => {
  let cookie = '';
  const address = `10.0.0.${++ip}`;
  const call = async (method, path, body, extra = {}) => {
    const [route, qs] = path.split('?');
    const out = await handle({ method, path: route, query: Object.fromEntries(new URLSearchParams(qs)), body, ip: address,
      headers: { cookie, 'x-requested-with': 'smart-zakat', ...extra } }, db);
    const set = out.headers['Set-Cookie'];
    if (set) cookie = set.split(';')[0];
    return { status: out.status, headers: out.headers, data: String(out.headers['Content-Type']).includes('json') ? JSON.parse(out.body) : out.body };
  };
  return call;
};

const register = async (email, role = 'donor') => {
  const c = client();
  const r = await c('POST', '/register', { name: email.split('@')[0] + ' Person', email, password: 'password-123', role });
  assert.equal(r.status, 200, JSON.stringify(r.data));
  c.id = r.data.user.id;
  return c;
};

const PDF = Buffer.from('%PDF-1.4\n% test file\n').toString('base64');
const request = {
  name: 'Amina Bibi', cnic: '12345-1234567-1', email: 'a@example.com', phone: '0300 1234567', address: 'House 1, Street 2',
  district: 'Multan', scheme: 'Medical treatment', description: 'Treatment costs for a family member over three months.',
  amount: 50000, household: 5, monthlyIncome: 20000,
};

test('every table is created in the zakat schema and none in public', async () => {
  const rows = await db.query("select table_schema, count(*) as n from information_schema.tables where table_schema in ('public','zakat') group by 1");
  assert.deepEqual(rows.map((r) => r.table_schema), ['zakat']);
  assert.ok(Number(rows[0].n) >= 16);
});

test('production without a database refuses instead of using local storage', async () => {
  const saved = { ...process.env };
  delete process.env.DATABASE_URL; delete process.env.POSTGRES_URL;
  process.env.VERCEL = '1';
  const out = await handle({ method: 'GET', path: '/stats', headers: {} });
  assert.equal(out.status, 503);
  process.env.VERCEL = saved.VERCEL ?? '';
  delete process.env.VERCEL;
});

test('writes without the request header are blocked', async () => {
  const out = await handle({ method: 'POST', path: '/register', headers: {}, body: {} }, db);
  assert.equal(out.status, 403);
});

let admin;
test('the first administrator needs the server secret, and only one can be created that way', async () => {
  const c = client();
  const body = { name: 'Admin Person', email: 'admin@example.com', password: 'password-123' };
  assert.equal((await c('POST', '/register', { ...body, email: 'x@example.com', role: 'admin' })).status, 400);
  assert.equal((await c('POST', '/setup', body)).status, 403);
  assert.equal((await c('POST', '/setup', { ...body, secret: 'wrong' })).status, 403);
  const saved = process.env.ADMIN_SECRET;
  delete process.env.ADMIN_SECRET;
  assert.equal((await c('POST', '/setup', { ...body, secret: '' })).status, 403);
  process.env.ADMIN_SECRET = saved;
  const ok = await c('POST', '/setup', { ...body, secret: saved });
  assert.equal(ok.data.user.role, 'admin');
  assert.equal((await client()('POST', '/setup', { ...body, email: 'b@example.com', secret: saved })).status, 409);
  admin = c;
});

test('sign in, session and rate limiting', async () => {
  const c = await register('login@example.com');
  assert.equal((await c('GET', '/me')).data.user.email, 'login@example.com');
  await c('POST', '/signout');
  assert.equal((await c('GET', '/pledges')).status, 401);
  for (let i = 0; i < 8; i += 1) assert.equal((await c('POST', '/signin', { email: 'login@example.com', password: 'nope-nope' })).status, 401);
  assert.equal((await c('POST', '/signin', { email: 'login@example.com', password: 'password-123' })).status, 429);
});

test('requests and documents are private, reviewed by staff, and listed without names', async () => {
  const a = await register('applicant@example.com');
  const other = await register('other@example.com');
  assert.equal((await a('POST', '/applications', { ...request, cnic: '1' })).status, 400);
  const { data: { id } } = await a('POST', '/applications', request);
  const up = await a('POST', `/applications/${id}/documents`, { kind: 'cnic', filename: '../x<y>.pdf', data: PDF });
  assert.equal(up.status, 200, JSON.stringify(up.data));
  assert.equal((await a('POST', `/applications/${id}/documents`, { data: Buffer.from('<html>').toString('base64') })).status, 400);
  assert.equal((await a('POST', `/applications/${id}/documents`, { data: Buffer.alloc(2.2 * 1024 * 1024, '%PDF-').toString('base64') })).status, 413);
  const file = await a('GET', `/documents/${up.data.id}`);
  assert.equal(file.headers['Content-Type'], 'application/pdf');
  assert.match(file.data.toString(), /^%PDF/);
  for (const path of [`/applications/${id}`, `/documents/${up.data.id}`]) assert.equal((await other('GET', path)).status, 404);
  assert.equal((await other('GET', '/applications?scope=all')).data.applications.length, 0);
  assert.equal((await other('POST', `/applications/${id}/review`, { status: 'approved' })).status, 403);
  assert.equal((await admin('POST', `/applications/${id}/review`, { status: 'needs_info' })).status, 400);
  await admin('POST', `/applications/${id}/review`, { status: 'needs_info', comment: 'Send a bill.', note: 'private note' });
  await a('POST', `/applications/${id}/reply`, { message: 'Attached now.' });
  const seen = (await a('GET', `/applications/${id}`)).data;
  assert.equal(seen.application.status, 'in_review');
  assert.ok(!JSON.stringify(seen).includes('private note'));
  await admin('POST', `/applications/${id}/review`, { status: 'approved' });
  const [appeal] = (await client()('GET', '/appeals')).data.appeals;
  assert.equal(appeal.district, 'Multan');
  assert.ok(appeal.lat && !('name' in appeal) && !('cnic' in appeal));
  assert.ok((await a('GET', '/notifications')).data.unread >= 2);
});

test('documents are deleted only after the retention period an administrator chooses', async () => {
  const applicant = await register('retain@example.com');
  const make = async () => {
    const { data: { id } } = await applicant('POST', '/applications', request);
    const up = await applicant('POST', `/applications/${id}/documents`, { kind: 'cnic', filename: 'id.pdf', data: PDF });
    return { id, doc: up.data.id };
  };
  const age = (id) => db.query("update zakat.applications set updated_at = now() - interval '40 days' where id=$1", [id]);
  const closed = await make(), recent = await make(), open = await make();
  await admin('POST', `/applications/${closed.id}/review`, { status: 'approved' });
  await admin('POST', `/applications/${recent.id}/review`, { status: 'approved' });
  await age(closed.id);
  await age(open.id);
  assert.equal((await applicant('GET', '/retention')).data.days, 180); // nothing saved yet
  assert.equal((await applicant('GET', `/documents/${closed.doc}`)).status, 200);
  assert.equal((await applicant('PUT', '/retention', { days: 30 })).status, 403);
  assert.equal((await admin('PUT', '/retention', { days: 7 })).status, 400);
  assert.equal((await applicant('DELETE', `/documents/${closed.doc}`)).status, 409);
  assert.equal((await admin('PUT', '/retention', { days: 30 })).status, 200);
  assert.equal((await applicant('GET', `/documents/${closed.doc}`)).status, 404);
  assert.equal((await applicant('GET', `/documents/${recent.doc}`)).status, 200);
  assert.equal((await applicant('GET', `/documents/${open.doc}`)).status, 200);
  const history = (await applicant('GET', `/applications/${closed.id}`)).data.history;
  assert.equal(history.at(-1).kind, 'removed');
  await applicant('POST', `/applications/${open.id}/withdraw`);
  assert.equal((await applicant('DELETE', `/documents/${open.doc}`)).status, 200);

  // With no saved choice, files go 180 days after closing. "Never" keeps them however old.
  const old = await make();
  await admin('POST', `/applications/${old.id}/review`, { status: 'approved' });
  await db.query("delete from zakat.settings where key = 'documents.retention'");
  await db.query("update zakat.applications set updated_at = now() - interval '170 days' where id=$1", [old.id]);
  assert.equal((await applicant('GET', `/documents/${old.doc}`)).status, 200);
  await admin('PUT', '/retention', { days: 0 });
  await db.query("update zakat.applications set updated_at = now() - interval '900 days' where id=$1", [old.id]);
  assert.equal((await applicant('GET', `/documents/${old.doc}`)).status, 200);
  assert.equal((await applicant('GET', '/retention')).data.days, 0);
  await db.query("delete from zakat.settings where key = 'documents.retention'");
  assert.equal((await applicant('GET', `/documents/${old.doc}`)).status, 404);
  await admin('PUT', '/retention', { days: 0 });
});

test('pledges: recorded, private, anonymous, and only an admin marks them received', async () => {
  const donor = await register('donor@example.com');
  const stranger = await register('stranger@example.com');
  assert.equal((await donor('POST', '/pledges', { amount: 50, cause: 'Education' })).status, 400);
  const p = (await donor('POST', '/pledges', { amount: 5000, cause: 'Education', anonymous: true })).data;
  assert.match(p.reference, /^SZ-/);
  assert.equal((await stranger('GET', `/pledges/${p.id}`)).status, 404);
  const staffView = (await admin('GET', '/pledges?scope=all')).data.pledges.find((x) => x.id === p.id);
  assert.equal(staffView.donor, 'Anonymous');
  assert.equal(staffView.contact, '');
  assert.equal((await donor('POST', `/pledges/${p.id}/stage`, { stage: 'received' })).status, 403);
  assert.equal((await admin('POST', `/pledges/${p.id}/stage`, { stage: 'distributed' })).status, 400);
  assert.equal((await admin('POST', `/pledges/${p.id}/stage`, { stage: 'received' })).status, 200);
  assert.equal((await donor('POST', `/pledges/${p.id}/cancel`)).status, 409);
  const guest = client();
  assert.equal((await guest('POST', '/pledges', { amount: 200, cause: 'Health' })).status, 400);
  const g = (await guest('POST', '/pledges', { amount: 200, cause: 'Health', contact: 'guest@example.com' })).data;
  const look = (await guest('GET', `/pledges/reference/${g.reference}`)).data;
  assert.equal(look.pledge.status, 'pledged');
  assert.ok(!JSON.stringify(look).includes('guest@example.com'));
});

test('organisations, tickets, feedback, updates, prices and roles', async () => {
  const org = await register('org@example.com', 'ngo');
  const body = { name: 'Helping Hands', registrationNumber: 'ab-12', email: 'o@example.com', phone: '0300 0000000', address: 'Main road, Lahore', focusArea: 'Health', description: 'We run a free clinic on two days of each week.', requiredAmount: 100000 };
  await org('PUT', '/organisation', body);
  assert.equal((await client()('GET', '/organisations')).data.organisations.length, 0);
  const id = (await org('GET', '/organisation')).data.organisation.id;
  assert.equal((await admin('POST', `/organisations/${id}/review`, { status: 'approved' })).status, 400, 'approval needs a record of the check');
  await admin('POST', `/organisations/${id}/review`, { status: 'approved', check: 'Matched the certificate with the registrar.' });
  const [listed] = (await client()('GET', '/organisations')).data.organisations;
  assert.equal(listed.name, 'Helping Hands');
  assert.ok(listed.checkedAt);
  assert.ok(!JSON.stringify(listed).includes('Matched the certificate'), 'the reviewer note stays private');

  const t = (await org('POST', '/tickets', { subject: 'Help', description: 'I need some help please.' })).data;
  await admin('POST', `/tickets/${t.id}/replies`, { message: 'Sure.' });
  assert.equal((await org('GET', `/tickets/${t.id}`)).data.ticket.status, 'in_progress');
  assert.equal((await org('PATCH', `/tickets/${t.id}`, { status: 'resolved' })).status, 403);
  assert.equal((await org('PATCH', `/tickets/${t.id}`, { status: 'closed' })).status, 200);

  await org('POST', '/stories', { message: 'Clear and simple to use.', rating: 5 });
  assert.equal((await client()('GET', '/stories')).data.stories.length, 0);
  const s = (await admin('GET', '/stories/review?scope=all')).data.stories[0];
  await admin('PATCH', `/stories/${s.id}`, { approved: true });
  assert.equal((await client()('GET', '/stories')).data.stories.length, 1);

  assert.equal((await org('POST', '/updates', { title: 'x'.repeat(5), body: 'y'.repeat(20) })).status, 403);
  const png = Buffer.from('89504e470d0a1a0a0000', 'hex').toString('base64');
  const u = (await admin('POST', '/updates', { title: 'Winter drive', body: 'Blankets were handed out this week.', image: png })).data;
  assert.equal((await client()('GET', `/updates/${u.id}/image`)).headers['Content-Type'], 'image/png');

  assert.equal((await org('PUT', '/prices', { gold: 30000, silver: 400 })).status, 403);
  assert.equal((await admin('PUT', '/prices', { gold: 30000, silver: 400 })).data.source, 'admin');
  assert.equal((await client()('GET', '/nisab')).data.silverPricePerGram, 400);
  assert.equal((await admin('PUT', '/prices', { gold: null })).data.source, 'estimate');

  await admin('PATCH', `/people/${org.id}`, { role: 'reviewer' });
  assert.equal((await org('GET', '/analytics')).status, 200);
  await admin('PATCH', `/people/${org.id}`, { disabled: true });
  assert.equal((await org('GET', '/analytics')).status, 401);
  assert.equal((await client()('POST', '/assistant', { message: 'What is nisab?' })).data.source, 'guides');
});

test('the ledger tracks what is paid against a saved year and stays private', async () => {
  const me = await register('ledger@example.com');
  const stranger = await register('ledger-other@example.com');
  await me('POST', '/calculations', { label: 'Ramadan', netWealth: 1000000, nisab: 100000, zakat: 25000, standard: 'silver' });
  const year = (await me('GET', '/ledger')).data.years[0].id;
  const payment = { calculationId: year, paidOn: '2026-03-01', amount: 10000, recipient: 'A neighbour', category: 'fuqara' };
  assert.equal((await stranger('POST', '/ledger', payment)).status, 404);
  assert.equal((await me('POST', '/ledger', { ...payment, paidOn: '2026-02-30' })).status, 400);
  assert.equal((await me('POST', '/ledger', { ...payment, paidOn: '2999-01-01' })).status, 400);
  assert.equal((await me('POST', '/ledger', { ...payment, category: 'anything' })).status, 400);
  assert.equal((await me('POST', '/ledger', payment)).status, 200);
  const after = (await me('GET', '/ledger')).data;
  assert.equal(after.years[0].remaining, 15000);
  assert.equal((await stranger('GET', '/ledger')).data.payments.length, 0);
  assert.equal((await stranger('DELETE', `/ledger/${after.payments[0].id}`)).status, 404);
  assert.equal((await me('DELETE', `/calculations/${year}`)).status, 409);
  assert.equal((await me('DELETE', `/ledger/${after.payments[0].id}`)).status, 200);
  assert.equal((await me('DELETE', `/calculations/${year}`)).status, 200);
});

test('a password reset code works once, only for its account, and ends old sessions', async () => {
  const boss = client();
  const signed = await boss('POST', '/signin', { email: 'boss-reset@example.com', password: 'password-123' });
  if (signed.status !== 200) {
    await register('boss-reset@example.com');
    await db.query("update zakat.users set role='admin' where email='boss-reset@example.com'");
    await boss('POST', '/signin', { email: 'boss-reset@example.com', password: 'password-123' });
  }
  const forgetful = await register('forgot@example.com');
  assert.equal((await forgetful('POST', `/people/${forgetful.id}/reset-code`)).status, 403);
  const { code } = (await boss('POST', `/people/${forgetful.id}/reset-code`)).data;
  const visitor = client();
  assert.equal((await visitor('POST', '/reset', { email: 'boss-reset@example.com', code, password: 'new-password-1' })).status, 400);
  assert.equal((await visitor('POST', '/reset', { email: 'forgot@example.com', code: 'wrong', password: 'new-password-1' })).status, 400);
  assert.equal((await visitor('POST', '/reset', { email: 'forgot@example.com', code, password: 'new-password-1' })).status, 200);
  assert.equal((await visitor('POST', '/reset', { email: 'forgot@example.com', code, password: 'new-password-2' })).status, 400);
  assert.equal((await forgetful('GET', '/pledges')).status, 401);
});
