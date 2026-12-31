import { fail, v, rateLimit, notify, staffIds, needStaff, needAdmin, readFile, safeName } from '../lib.js';
import { writeSetting } from '../nisab.js';
import { SCHEMES, DOC_KINDS, DOC_MIMES, LIMITS, EDITABLE_APPLICATION, APPLICATION_STATUS, isStaff, CLOSED_APPLICATION, RETENTION_DAYS, DEFAULT_RETENTION_DAYS, DOCS_REMOVABLE } from '../../shared/rules.js';
import { coordsFor } from '../../shared/districts.js';

const shape = (a) => ({
  id: a.id, reference: `REQ-${String(a.id).padStart(5, '0')}`, name: a.name, cnic: a.cnic, email: a.email, phone: a.phone,
  address: a.address, district: a.district, scheme: a.scheme, description: a.description, amount: a.amount,
  household: a.household, monthlyIncome: a.monthly_income, status: a.status, comment: a.comment,
  createdAt: a.created_at, updatedAt: a.updated_at, documents: a.documents,
});

async function retentionDays(db) {
  const [row] = await db.query("select value from zakat.settings where key = 'documents.retention'");
  if (!row) return DEFAULT_RETENTION_DAYS;
  return RETENTION_DAYS.includes(row.value?.days) ? row.value.days : 0;
}

// There is no scheduled job, so overdue files are removed before requests or documents are next read.
async function purge(db) {
  const days = await retentionDays(db);
  if (!days) return;
  await db.query(
    `with gone as (
       delete from zakat.documents d using zakat.applications a
       where a.id = d.application_id and a.status = any($2::text[]) and a.updated_at < now() - make_interval(days => $1)
       returning d.application_id)
     insert into zakat.application_events (application_id, kind, text)
     select application_id, 'removed', count(*) || ' file(s) deleted after the retention period' from gone group by application_id`,
    [days, CLOSED_APPLICATION]);
}

const fields = (body) => {
  const cnic = v.str(body.cnic, 'CNIC', { max: 20 });
  if (!/^\d{5}-\d{7}-\d$/.test(cnic)) fail(400, 'CNIC must look like 12345-1234567-1.');
  const phone = v.str(body.phone, 'Phone', { min: 7, max: 30 });
  if (!/^[+\d][\d\s-]+$/.test(phone)) fail(400, 'Enter a valid phone number.');
  return [
    v.str(body.name, 'Full name', { min: 2, max: 80 }), cnic, v.email(body.email), phone,
    v.str(body.address, 'Address', { min: 5, max: 200 }), v.str(body.district, 'District', { min: 2, max: 60 }),
    v.oneOf(body.scheme, SCHEMES, 'Type of help'), v.str(body.description, 'Your situation', { min: 30, max: 2000 }),
    v.num(body.amount, 'Amount needed', 1, 10_000_000), Math.round(v.num(body.household || 1, 'People in the household', 1, 40)),
    v.num(body.monthlyIncome || 0, 'Monthly income', 0, 10_000_000),
  ];
};

async function load(db, me, id) {
  const [a] = await db.query('select * from zakat.applications where id=$1', [v.id(id, 'Request')]);
  if (!a || (a.user_id !== me.id && !isStaff(me.role))) fail(404, 'Request was not found.');
  return a;
}

const event = (q, app, me, kind, text = '', internal = false) =>
  q('insert into zakat.application_events (application_id, actor_id, kind, text, internal) values ($1,$2,$3,$4,$5)', [app, me.id, kind, text, internal]);

export default [
  // Public: area, type and amounts only. Never names or stories.
  ['GET', '/appeals', async ({ db }) => {
    const rows = await db.query(
      `select a.id, a.district, a.scheme, a.amount, a.updated_at,
         coalesce((select sum(amount) from zakat.pledges p where p.application_id = a.id and p.status <> 'cancelled'), 0) as pledged
       from zakat.applications a where a.status = 'approved' order by a.updated_at desc limit 200`);
    return { appeals: rows.map((a) => ({ id: a.id, district: a.district, scheme: a.scheme, amount: a.amount, pledged: a.pledged, approvedAt: a.updated_at, ...coordsFor(a.district) })) };
  }, { public: true }],

  ['GET', '/retention', async ({ db }) => ({ days: await retentionDays(db) })],

  ['PUT', '/retention', async ({ db, me, body }) => {
    needAdmin(me);
    const days = v.oneOf(body.days, RETENTION_DAYS, 'Retention period');
    await writeSetting(db, 'documents.retention', { days });
    await purge(db);
    return { days };
  }],

  ['GET', '/applications', async ({ db, me, query }) => {
    await purge(db);
    const all = query.scope === 'all' && isStaff(me.role);
    const rows = await db.query(
      `select a.*, (select count(*) from zakat.documents d where d.application_id = a.id) as documents
       from zakat.applications a ${all ? '' : 'where a.user_id = $1'} order by a.id desc limit 500`, all ? [] : [me.id]);
    return { applications: rows.map(shape) };
  }],

  ['POST', '/applications', async ({ db, me, body }) => {
    await rateLimit(db, `apply:${me.id}`, 10, 3600);
    const values = fields(body);
    const id = await db.tx(async (q) => {
      await q('select id from zakat.users where id=$1 for update', [me.id]);
      const [open] = await q("select count(*) as n from zakat.applications where user_id=$1 and status in ('pending','in_review','needs_info')", [me.id]);
      if (Number(open.n) >= LIMITS.openApplications) fail(409, `You can have ${LIMITS.openApplications} open requests at a time.`);
      const [row] = await q(
        `insert into zakat.applications (name, cnic, email, phone, address, district, scheme, description, amount, household, monthly_income, user_id)
         values ($1,$2,$3,$4,$5,$6,$7,$8,$9,$10,$11,$12) returning id`, [...values, me.id]);
      await event(q, row.id, me, 'submitted');
      await notify(q, await staffIds(q), 'New request for help', `${values[6]} in ${values[5]}`, `/app/requests/${row.id}`);
      return row.id;
    });
    return { id };
  }],

  ['GET', '/applications/:id', async ({ db, me, params }) => {
    await purge(db);
    const a = await load(db, me, params.id);
    const staff = isStaff(me.role);
    const documents = await db.query('select id, kind, filename, mime, size, created_at as at from zakat.documents where application_id=$1 order by id', [a.id]);
    const history = await db.query(
      `select e.kind, e.text, e.internal, e.created_at as at, u.name as actor, u.id = $2 as applicant
       from zakat.application_events e left join zakat.users u on u.id = e.actor_id
       where e.application_id = $1 ${staff ? '' : 'and not e.internal'} order by e.id`, [a.id, a.user_id]);
    // Applicants see "Reviewer", not the member of staff's name.
    if (!staff) for (const e of history) if (!e.applicant) e.actor = 'Reviewer';
    for (const e of history) if (e.kind === 'removed') e.actor = 'Automatic';
    return { application: shape(a), documents, history, mine: a.user_id === me.id };
  }],

  ['POST', '/applications/:id/documents', async ({ db, me, params, body }) => {
    await rateLimit(db, `upload:${me.id}`, 30, 3600);
    const a = await load(db, me, params.id);
    if (a.user_id !== me.id) fail(403, 'Only the applicant can add documents.');
    if (!EDITABLE_APPLICATION.includes(a.status)) fail(409, 'This request is closed, so documents cannot be added.');
    const kind = v.oneOf(body.kind || 'other', Object.keys(DOC_KINDS), 'Document type');
    const { buffer, mime } = readFile(body.data, LIMITS.docBytes, DOC_MIMES);
    return db.tx(async (q) => {
      await q('select id from zakat.users where id=$1 for update', [me.id]);
      const [use] = await q(
        `select count(*) filter (where application_id = $1) as here, coalesce(sum(size), 0) as total
         from zakat.documents where user_id = $2`, [a.id, me.id]);
      if (Number(use.here) >= LIMITS.docsPerApplication) fail(409, `A request can hold ${LIMITS.docsPerApplication} documents.`);
      if (Number(use.total) + buffer.length > LIMITS.docBytesPerUser) fail(413, 'You have reached your 20 MB document allowance. Remove a file first.');
      const [doc] = await q(
        'insert into zakat.documents (application_id, user_id, kind, filename, mime, size, data) values ($1,$2,$3,$4,$5,$6,$7) returning id',
        [a.id, me.id, kind, safeName(body.filename), mime, buffer.length, buffer]);
      await event(q, a.id, me, 'document', `Added ${DOC_KINDS[kind]}`);
      return { id: doc.id };
    });
  }],

  // Identity documents are readable only by the applicant and staff.
  ['GET', '/documents/:id', async ({ db, me, params }) => {
    await purge(db);
    const [d] = await db.query('select * from zakat.documents where id=$1', [v.id(params.id, 'Document')]);
    if (!d || (d.user_id !== me.id && !isStaff(me.role))) fail(404, 'Document was not found.');
    return {
      raw: Buffer.from(d.data),
      headers: {
        'Content-Type': d.mime,
        'Content-Disposition': `inline; filename="${d.filename}"`,
        'X-Content-Type-Options': 'nosniff',
        // Images never need to run anything. PDFs are left to the browser's viewer, which a CSP can block.
        ...(d.mime.startsWith('image/') ? { 'Content-Security-Policy': "default-src 'none'; img-src 'self'; style-src 'unsafe-inline'; frame-ancestors 'none'" } : {}),
      },
    };
  }],

  ['DELETE', '/documents/:id', async ({ db, me, params }) => {
    const [d] = await db.query(
      `select d.id, d.application_id, d.user_id, d.kind, a.status from zakat.documents d
       join zakat.applications a on a.id = d.application_id where d.id=$1`, [v.id(params.id, 'Document')]);
    if (!d || d.user_id !== me.id) fail(404, 'Document was not found.');
    if (!DOCS_REMOVABLE.includes(d.status)) fail(409, 'Documents cannot be removed while a request is being reviewed or after it is approved.');
    await db.query('delete from zakat.documents where id=$1', [d.id]);
    await event(db.query, d.application_id, me, 'document', `Removed ${DOC_KINDS[d.kind]}`);
    return { ok: true };
  }],

  ['POST', '/applications/:id/review', async ({ db, me, params, body }) => {
    needStaff(me);
    const a = await load(db, me, params.id);
    if (a.user_id === me.id) fail(403, 'You cannot review your own request.');
    if (a.status === 'withdrawn') fail(409, 'The applicant withdrew this request.');
    const note = v.opt(body.note, 'Internal note', 1000);
    if (body.status === undefined) {
      if (!note) fail(400, 'Write a note first.');
      await event(db.query, a.id, me, 'note', note, true);
      return { ok: true };
    }
    const status = v.oneOf(body.status, ['in_review', 'needs_info', 'approved', 'rejected'], 'Decision');
    const comment = v.opt(body.comment, 'Message to the applicant', 1000);
    if ((status === 'needs_info' || status === 'rejected') && !comment) fail(400, 'Tell the applicant why, in the message field.');
    await db.tx(async (q) => {
      await q('update zakat.applications set status=$1, comment=$2, updated_at=now() where id=$3', [status, comment, a.id]);
      await event(q, a.id, me, status, comment);
      if (note) await event(q, a.id, me, 'note', note, true);
      await notify(q, [a.user_id], `Your request is now: ${APPLICATION_STATUS[status].toLowerCase()}`, comment, `/app/requests/${a.id}`);
    });
    return { ok: true };
  }],

  ['POST', '/applications/:id/reply', async ({ db, me, params, body }) => {
    await rateLimit(db, `reply:${me.id}`, 40, 3600);
    const a = await load(db, me, params.id);
    if (a.user_id !== me.id) fail(403, 'Only the applicant can reply here.');
    if (!EDITABLE_APPLICATION.includes(a.status)) fail(409, 'This request is closed.');
    const message = v.str(body.message, 'Message', { max: 1000 });
    await db.tx(async (q) => {
      if (a.status === 'needs_info') await q("update zakat.applications set status='in_review', comment='', updated_at=now() where id=$1", [a.id]);
      await event(q, a.id, me, 'reply', message);
      await notify(q, await staffIds(q), 'An applicant replied', message, `/app/requests/${a.id}`);
    });
    return { ok: true };
  }],

  ['POST', '/applications/:id/withdraw', async ({ db, me, params }) => {
    const a = await load(db, me, params.id);
    if (a.user_id !== me.id) fail(403, 'Only the applicant can withdraw a request.');
    if (a.status === 'withdrawn' || a.status === 'rejected') fail(409, 'This request is already closed.');
    await db.tx(async (q) => {
      await q("update zakat.applications set status='withdrawn', updated_at=now() where id=$1", [a.id]);
      await event(q, a.id, me, 'withdrawn');
    });
    return { ok: true };
  }],
];
