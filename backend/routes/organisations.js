import { fail, v, rateLimit, notify, staffIds, needStaff } from '../lib.js';
import { FOCUS_AREAS, isStaff } from '../../shared/rules.js';

const shape = (n) => ({
  id: n.id, name: n.name, registrationNumber: n.registration_number, email: n.email, phone: n.phone, address: n.address,
  focusArea: n.focus_area, description: n.description, requiredAmount: n.required_amount, status: n.status,
  comment: n.comment, createdAt: n.created_at, checkNote: n.check_note, checkedAt: n.checked_at,
});

const fields = (b) => [
  v.str(b.name, 'Organisation name', { min: 3, max: 120 }),
  v.str(b.registrationNumber, 'Registration number', { min: 3, max: 40 }).toUpperCase(),
  v.email(b.email), v.str(b.phone, 'Phone', { min: 7, max: 30 }), v.str(b.address, 'Address', { min: 5, max: 200 }),
  v.oneOf(b.focusArea, FOCUS_AREAS, 'Focus area'), v.str(b.description, 'About your work', { min: 30, max: 1500 }),
  v.num(b.requiredAmount || 0, 'Amount sought', 0, 1e9),
];

export default [
  // Public directory: approved organisations only, without phone numbers or review comments.
  ['GET', '/organisations', async ({ db }) => {
    const rows = await db.query(
      `select n.*, coalesce((select sum(amount) from zakat.pledges p where p.ngo_id = n.id and p.status <> 'cancelled'), 0) as pledged
       from zakat.ngos n where n.status = 'approved' order by n.name limit 200`);
    return {
      organisations: rows.map((n) => ({
        id: n.id, name: n.name, registrationNumber: n.registration_number, email: n.email, address: n.address,
        focusArea: n.focus_area, description: n.description, requiredAmount: n.required_amount, pledged: n.pledged,
        checkedAt: n.checked_at,
      })),
    };
  }, { public: true }],

  ['GET', '/organisation', async ({ db, me }) => {
    const [n] = await db.query('select * from zakat.ngos where owner_id=$1', [me.id]);
    return { organisation: n ? shape(n) : null };
  }],

  // Creates the signed-in person's organisation, or resubmits it for review after changes.
  ['PUT', '/organisation', async ({ db, me, body }) => {
    await rateLimit(db, `ngo:${me.id}`, 10, 3600);
    const values = fields(body);
    await db.tx(async (q) => {
      const [clash] = await q('select 1 as x from zakat.ngos where registration_number=$1 and owner_id <> $2', [values[1], me.id]);
      if (clash) fail(409, 'An organisation with this registration number is already on file.');
      await q(
        `insert into zakat.ngos (name, registration_number, email, phone, address, focus_area, description, required_amount, owner_id)
         values ($1,$2,$3,$4,$5,$6,$7,$8,$9)
         on conflict (owner_id) do update set name=excluded.name, registration_number=excluded.registration_number,
           email=excluded.email, phone=excluded.phone, address=excluded.address, focus_area=excluded.focus_area,
           description=excluded.description, required_amount=excluded.required_amount, status='pending', comment='', check_note='', checked_by=null, checked_at=null`,
        [...values, me.id]);
      await notify(q, await staffIds(q), 'Organisation to review', values[0], '/app/organisations');
    });
    return { ok: true };
  }],

  ['GET', '/organisations/review', async ({ db, me }) => {
    needStaff(me);
    const rows = await db.query('select * from zakat.ngos order by id desc limit 500');
    return { organisations: rows.map(shape) };
  }],

  ['POST', '/organisations/:id/review', async ({ db, me, params, body }) => {
    if (!isStaff(me.role)) needStaff(me);
    const [n] = await db.query('select * from zakat.ngos where id=$1', [v.id(params.id, 'Organisation')]);
    if (!n) fail(404, 'Organisation was not found.');
    if (n.owner_id === me.id) fail(403, 'You cannot review your own organisation.');
    const status = v.oneOf(body.status, ['approved', 'rejected'], 'Decision');
    const comment = v.opt(body.comment, 'Message', 1000);
    if (status === 'rejected' && !comment) fail(400, 'Tell the organisation why it was not approved.');
    // Approval records how the reviewer checked the registration number; only the date is shown in public.
    const check = status === 'approved' ? v.str(body.check, 'How you checked the registration number', { min: 8, max: 300 }) : '';
    await db.tx(async (q) => {
      await q(
        `update zakat.ngos set status=$1, comment=$2, check_note=$4,
           checked_by=case when $1='approved' then $5::int else null end, checked_at=case when $1='approved' then now() else null end
         where id=$3`, [status, comment, n.id, check, me.id]);
      await notify(q, [n.owner_id], `${n.name} was ${status === 'approved' ? 'approved' : 'not approved'}`, comment, '/app/organisation');
    });
    return { ok: true };
  }],
];
