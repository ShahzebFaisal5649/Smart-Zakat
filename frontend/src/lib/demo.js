// The demo: every /api call is answered in the browser from invented sample data, so
// the site can be tried without a database, payments or email. Nothing leaves the browser.
import axios, { AxiosError } from 'axios';
import { STAGES } from './stages.js';

const env = import.meta.env || {};
export const isDemo = env.VITE_DEMO === 'true'
  || (!env.VITE_API_URL && env.PROD === true);

const KEY = 'smart-zakat:demo';
export const DEMO_PASSWORD = 'DemoPass123';

const daysAgo = (n) => new Date(Date.now() - n * 86_400_000).toISOString();
const newId = () => Math.random().toString(36).slice(2, 12);

function seed() {
  const donor = { _id: 'u-donor', name: 'Demo Donor', email: 'donor@example.com', role: 'donor' };
  const admin = { _id: 'u-admin', name: 'Demo Admin', email: 'admin@example.com', role: 'admin' };
  const donation = (i, amount, cause, age, stages, donorId = null, isAnonymous = false) => ({
    _id: `don-${i}`, amount, cause, donor: donorId, donorName: donorId ? donor.name : 'Guest',
    isAnonymous, transactionId: `DEMO-SAMPLE-${i}`, createdAt: daysAgo(age), status: 'completed',
    timeline: STAGES.slice(0, stages).map((s, n) => ({ stage: s.key, note: '', at: daysAgo(Math.max(age - n * 4, 0)) })),
  });
  const application = (i, district, lat, lng, scheme, amountNeeded, status, age) => ({
    _id: `app-${i}`, applicant: i === 1 ? donor._id : `sample-${i}`, name: `Sample Applicant ${i}`,
    cnic: '00000-0000000-0', email: `applicant${i}@example.com`, phone: '0000 0000000',
    address: 'Sample address', district, lat, lng, scheme, amountNeeded, status, adminComment: '',
    description: 'Invented example request.', cnicProof: '', supportingDocs: [], createdAt: daysAgo(age),
  });
  return {
    users: [donor, admin],
    donations: [
      donation(1, 25000, 'Education Endowment', 120, 3, donor._id),
      donation(2, 10000, 'Health Compassion', 75, 3),
      donation(3, 50000, 'General Pool (Smart Zakat)', 48, 2, donor._id),
      donation(4, 5000, 'Clean Water Initiative', 20, 2, null, true),
      donation(5, 15000, 'Orphan Welfare', 6, 1, donor._id),
    ],
    applications: [
      application(1, 'Lahore', 31.5204, 74.3587, 'Education Support', 40000, 'approved', 40),
      application(2, 'Karachi', 24.8607, 67.0011, 'Medical Assistance', 90000, 'approved', 33),
      application(3, 'Peshawar', 34.0151, 71.5249, 'Sustenance Support (Guzara)', 25000, 'approved', 21),
      application(4, 'Quetta', 30.1798, 66.975, 'Sustenance Support (Guzara)', 30000, 'approved', 12),
      application(5, 'Multan', 30.1575, 71.5249, 'Medical Assistance', 60000, 'pending', 3),
    ],
    ngos: [{
      _id: 'ngo-1', name: 'Sample Welfare Trust', registrationNumber: 'SAMPLE-001', email: 'ngo@example.com',
      phone: '0000 0000000', address: 'Sample address', focusArea: 'Education', description: 'Invented organisation.',
      requiredAmount: 200000, status: 'pending', adminComment: '', createdAt: daysAgo(9),
    }],
    tickets: [{
      _id: 'tic-1', subject: 'Where is my receipt?', description: 'Invented example ticket.', category: 'donation',
      priority: 'medium', status: 'open', submittedBy: donor._id, responses: [], createdAt: daysAgo(2),
    }],
    testimonials: [{
      _id: 'tes-1', name: 'Demo Donor', message: 'Sample feedback waiting for the admin to review.', rating: 4,
      isApproved: false, submittedBy: donor._id, createdAt: daysAgo(4),
    }],
  };
}

function load() {
  try {
    const saved = JSON.parse(localStorage.getItem(KEY));
    if (saved?.donations) return saved;
  } catch { /* unreadable data is replaced with a fresh sample */ }
  return seed();
}

export function resetDemo() {
  localStorage.removeItem(KEY);
  localStorage.removeItem('user');
}

class Problem extends Error {
  constructor(status, message) { super(message); this.status = status; }
}
const need = (ok, message, status = 400) => { if (!ok) throw new Problem(status, message); };
const find = (list, id) => {
  const item = list.find((x) => x._id === id);
  need(item, 'Not found', 404);
  return item;
};

// A minimal one page PDF, so receipts can be downloaded in the demo too.
export function receiptPdf(lines) {
  const safe = (s) => String(s).replace(/[^\x20-\x7e]/g, '?').replace(/[\\()]/g, '\\$&');
  const text = lines.map((line, i) => `BT /F1 ${i ? 12 : 20} Tf 56 ${780 - i * 28} Td (${safe(line)}) Tj ET`).join('\n');
  const objects = [
    '<< /Type /Catalog /Pages 2 0 R >>',
    '<< /Type /Pages /Kids [3 0 R] /Count 1 >>',
    '<< /Type /Page /Parent 2 0 R /MediaBox [0 0 595 842] /Resources << /Font << /F1 4 0 R >> >> /Contents 5 0 R >>',
    '<< /Type /Font /Subtype /Type1 /BaseFont /Helvetica >>',
    `<< /Length ${text.length} >>\nstream\n${text}\nendstream`,
  ];
  let pdf = '%PDF-1.4\n';
  const offsets = objects.map((body, i) => {
    const at = pdf.length;
    pdf += `${i + 1} 0 obj\n${body}\nendobj\n`;
    return at;
  });
  const xref = pdf.length;
  pdf += `xref\n0 ${objects.length + 1}\n0000000000 65535 f \n`;
  pdf += offsets.map((o) => `${String(o).padStart(10, '0')} 00000 n \n`).join('');
  return `${pdf}trailer\n<< /Size ${objects.length + 1} /Root 1 0 R >>\nstartxref\n${xref}\n%%EOF`;
}

const receiptFor = (d) => new Blob([receiptPdf([
  'Smart Zakat demo receipt', 'No money was charged. This is sample data.',
  `Amount: PKR ${Number(d.amount).toLocaleString('en-US')}`, `Cause: ${d.cause}`,
  `Date: ${d.createdAt.slice(0, 10)}`, `Reference: ${d.transactionId}`,
])], { type: 'application/pdf' });

const ANSWERS = [
  [/nisab/i, 'Nisab is the value of 87.48 g of gold or 612.36 g of silver. Zakat is due when your net zakatable wealth reaches it and has been held for one lunar year.'],
  [/jewel/i, 'Scholars differ. The Hanafi school counts gold and silver jewellery even if worn; other schools often exempt jewellery in ordinary use. Ask a scholar which view applies to you.'],
  [/business|stock/i, 'Stock held for sale, business cash and money you expect to receive are counted. Fixed assets such as machinery and premises are not. Debts due now are deducted.'],
  [/eligib|receive|who/i, 'The Quran (9:60) names eight categories, including the poor, the needy, those in debt and travellers in need.'],
];

const publicUser = (u) => ({ _id: u._id, name: u.name, email: u.email, role: u.role });
const session = (u) => ({ ...publicUser(u), token: `demo.${u._id}` });
const tally = (rows, field) => Object.entries(rows.reduce((acc, r) => {
  acc[r[field] || 'Other'] = (acc[r[field] || 'Other'] || 0) + 1;
  return acc;
}, {})).map(([name, count]) => ({ name, count })).sort((a, b) => b.count - a.count);

function stats(db) {
  const now = new Date();
  const months = Array.from({ length: 6 }, (_, i) =>
    new Date(Date.UTC(now.getUTCFullYear(), now.getUTCMonth() - (5 - i), 1)).toISOString().slice(0, 7));
  const sum = (list) => list.reduce((total, d) => total + d.amount, 0);
  const causes = [...new Set(db.donations.map((d) => d.cause))];
  return {
    totalAmount: sum(db.donations),
    donationCount: db.donations.length,
    monthly: months.map((month) => ({ month, amount: sum(db.donations.filter((d) => d.createdAt.startsWith(month))) })),
    byCause: causes.map((name) => ({ name, amount: sum(db.donations.filter((d) => d.cause === name)) }))
      .sort((a, b) => b.amount - a.amount),
    byStage: STAGES.map(({ key }) => ({ name: key, amount: sum(db.donations.filter((d) => d.timeline.at(-1).stage === key)) })),
    applicationStatus: tally(db.applications, 'status'),
    schemes: tally(db.applications, 'scheme'),
    ngoFocus: tally(db.ngos, 'focusArea'),
    users: tally(db.users, 'role'),
    openTickets: db.tickets.filter((t) => t.status === 'open' || t.status === 'in-progress').length,
  };
}

/** Answers one API request against `db`, changing it in place. */
export function handle(db, method, path, body = {}, token = '') {
  const user = db.users.find((u) => token === `demo.${u._id}`);
  const signedIn = () => { need(user, 'Please log in to continue.', 401); return user; };
  const admin = () => { need(signedIn().role === 'admin', 'Not authorized as an admin', 403); };
  const route = `${method} ${path}`;
  const now = new Date().toISOString();
  let m;
  const match = (pattern) => (m = route.match(pattern));

  if (route === 'GET /api/nisab') {
    return { goldPricePerGram: 29500, silverPricePerGram: 310, goldNisabThreshold: Math.round(29500 * 87.48), silverNisabThreshold: Math.round(310 * 612.36), estimated: true };
  }
  if (route === 'POST /api/auth/login') {
    const found = db.users.find((u) => u.email === String(body.email).toLowerCase().trim());
    need(found && body.password === (found.password || DEMO_PASSWORD), 'Invalid email or password.', 401);
    return session(found);
  }
  if (route === 'POST /api/auth/register') {
    need(body.name && body.email && String(body.password).length >= 6, 'Name, email and a password of 6 or more characters are required.');
    const email = String(body.email).toLowerCase().trim();
    need(!db.users.some((u) => u.email === email), 'An account with this email already exists.');
    // Demo passwords stay in this browser; the form warns against reusing a real one.
    const created = { _id: newId(), name: String(body.name).trim(), email, password: body.password, role: body.role === 'ngo' ? 'ngo' : 'donor' };
    db.users.push(created);
    return session(created);
  }
  if (route === 'GET /api/auth/admin/exists') return { exists: true };

  if (route === 'GET /api/donations/config') return { mode: 'demo' };
  if (route === 'POST /api/donations/create-checkout-session') {
    const amount = Number(body.amount);
    need(amount >= 100 && amount <= 100_000_000, 'Donation amount must be between PKR 100 and 100,000,000.');
    const donation = {
      _id: newId(), amount, cause: String(body.cause), isAnonymous: Boolean(body.isAnonymous),
      donor: user?._id || null, donorName: user?.name || '', transactionId: `DEMO-${newId()}`,
      createdAt: now, status: 'completed', timeline: [{ stage: 'received', note: '', at: now }],
    };
    db.donations.unshift(donation);
    return { url: `${window.location.origin}/donation/success?session_id=${donation.transactionId}`, demo: true };
  }
  if (match(/^GET \/api\/donations\/by-session\/([^/]+)(\/receipt)?$/)) {
    const donation = db.donations.find((d) => d.transactionId === decodeURIComponent(m[1]));
    need(donation, 'Donation not found.', 404);
    return m[2] ? receiptFor(donation) : { ...donation, status: 'paid', recorded: true };
  }
  if (route === 'GET /api/donations/my') return db.donations.filter((d) => d.donor === signedIn()._id);
  if (match(/^GET \/api\/donations\/([^/]+)\/receipt$/)) { signedIn(); return receiptFor(find(db.donations, m[1])); }
  if (match(/^POST \/api\/donations\/([^/]+)\/timeline$/)) {
    admin();
    const donation = find(db.donations, m[1]);
    const next = STAGES[STAGES.findIndex((s) => s.key === donation.timeline.at(-1).stage) + 1];
    need(next && body.stage === next.key, 'That is not the next stage.');
    donation.timeline.push({ stage: body.stage, note: String(body.note || '').slice(0, 300), at: now });
    return donation;
  }
  if (route === 'GET /api/donations') {
    admin();
    const donations = db.donations.map((d) => ({ ...d, displayName: d.isAnonymous ? 'Anonymous' : d.donorName || 'Guest' }));
    return { donations, total: donations.length, page: 1, pages: 1 };
  }

  if (route === 'GET /api/applications/public') {
    return db.applications.filter((a) => a.status === 'approved' && a.lat)
      .map(({ _id, district, scheme, amountNeeded, lat, lng }) => ({ _id, district, scheme, amountNeeded, lat, lng }));
  }
  if (route === 'GET /api/applications/my') return db.applications.filter((a) => a.applicant === signedIn()._id);
  if (route === 'POST /api/applications') {
    const created = {
      ...body, _id: newId(), applicant: signedIn()._id, status: 'pending', adminComment: '', createdAt: now,
      amountNeeded: Math.max(Number(body.amountNeeded) || 0, 0), cnicProof: '', supportingDocs: [], lat: null, lng: null,
    };
    need(/^\d{5}-\d{7}-\d$/.test(created.cnic), 'CNIC must be in the format 12345-1234567-1.');
    // The demo keeps no identity numbers, even made up ones typed by a visitor.
    created.cnic = '00000-0000000-0';
    db.applications.unshift(created);
    return created;
  }
  if (route === 'GET /api/applications') { admin(); return { applications: db.applications, total: db.applications.length, page: 1, pages: 1 }; }
  if (match(/^PUT \/api\/(applications|ngos)\/([^/]+)$/)) {
    admin();
    const item = find(db[m[1]], m[2]);
    if (body.status) item.status = body.status;
    if (body.adminComment !== undefined) item.adminComment = String(body.adminComment);
    return item;
  }
  if (route === 'GET /api/ngos') { admin(); return db.ngos; }
  if (route === 'POST /api/ngos') {
    need(!db.ngos.some((n) => n.registrationNumber === body.registrationNumber), 'An NGO with this registration number already exists.');
    const created = { ...body, _id: newId(), status: 'pending', adminComment: '', createdAt: now };
    db.ngos.unshift(created);
    return created;
  }

  if (route === 'GET /api/media') return [];
  if (route === 'GET /api/tickets/my') return db.tickets.filter((t) => t.submittedBy === signedIn()._id);
  if (route === 'GET /api/tickets') {
    admin();
    return db.tickets.map((t) => ({ ...t, submittedBy: publicUser(db.users.find((u) => u._id === t.submittedBy) || {}) }));
  }
  if (route === 'POST /api/tickets') {
    const created = { ...body, _id: newId(), submittedBy: signedIn()._id, status: 'open', responses: [], createdAt: now };
    db.tickets.unshift(created);
    return created;
  }
  if (match(/^PUT \/api\/tickets\/([^/]+)$/)) { admin(); return Object.assign(find(db.tickets, m[1]), { status: body.status }); }
  if (match(/^POST \/api\/tickets\/([^/]+)\/response$/)) {
    admin();
    const ticket = find(db.tickets, m[1]);
    ticket.responses.push({ _id: newId(), message: String(body.message), respondedAt: now });
    return ticket;
  }

  if (route === 'GET /api/testimonials') return db.testimonials.filter((t) => t.isApproved);
  if (route === 'GET /api/testimonials/admin') { admin(); return db.testimonials; }
  if (route === 'POST /api/testimonials') {
    const created = { _id: newId(), name: signedIn().name, message: String(body.message), rating: Number(body.rating) || 5, isApproved: false, createdAt: now };
    db.testimonials.unshift(created);
    return created;
  }
  if (match(/^PUT \/api\/testimonials\/([^/]+)\/approve$/)) { admin(); return Object.assign(find(db.testimonials, m[1]), { isApproved: true }); }
  if (match(/^DELETE \/api\/testimonials\/([^/]+)$/)) {
    admin();
    db.testimonials = db.testimonials.filter((t) => t._id !== m[1]);
    return { message: 'Deleted' };
  }

  if (route === 'GET /api/stats') { admin(); return stats(db); }
  if (route === 'POST /api/chatbot') {
    const answer = ANSWERS.find(([pattern]) => pattern.test(body.message))?.[1]
      || 'The demo has no AI service. It can answer questions about nisab, jewellery, business assets and who may receive Zakat.';
    return { response: `Prepared demo answer, not AI: ${answer}` };
  }
  throw new Problem(501, 'This action is not part of the demo.');
}

const readBody = (data) => {
  if (typeof FormData !== 'undefined' && data instanceof FormData) {
    // Files are not stored: only the text fields are kept.
    return Object.fromEntries([...data.entries()].filter(([, v]) => typeof v === 'string'));
  }
  return typeof data === 'string' ? JSON.parse(data) : data || {};
};

export function installDemo() {
  axios.defaults.adapter = async (config) => {
    const path = new URL(config.url, window.location.origin).pathname.replace(/(.)\/$/, '$1');
    const token = String(config.headers?.Authorization || '').replace('Bearer ', '');
    const db = load();
    const respond = (status, data) => ({ data, status, statusText: String(status), headers: {}, config, request: {} });
    try {
      const data = handle(db, config.method.toUpperCase(), path, readBody(config.data), token);
      localStorage.setItem(KEY, JSON.stringify(db));
      return respond(200, data);
    } catch (error) {
      if (!(error instanceof Problem)) throw error;
      const response = respond(error.status, { message: error.message });
      throw new AxiosError(error.message, AxiosError.ERR_BAD_REQUEST, config, {}, response);
    }
  };
}
