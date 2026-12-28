import { fail, v, rateLimit, notify, staffIds, newReference, needAdmin } from '../lib.js';
import { CAUSES, LIMITS, nextPledgeStage, isStaff } from '../../shared/rules.js';

// An anonymous pledge never shows who made it, not even to staff.
const shape = (p, me) => {
  const own = me && p.user_id === me.id;
  const hide = p.anonymous && !own;
  return {
    id: p.id, reference: p.reference, amount: p.amount, cause: p.cause, status: p.status, anonymous: p.anonymous,
    note: hide ? '' : p.note, createdAt: p.created_at,
    donor: hide ? 'Anonymous' : p.donor_name || 'Guest',
    contact: hide ? '' : p.contact,
    appeal: p.application_id ? { id: p.application_id, district: p.district, scheme: p.scheme } : null,
    organisation: p.ngo_id ? { id: p.ngo_id, name: p.ngo_name } : null,
  };
};

const SELECT = `select p.*, a.district, a.scheme, n.name as ngo_name from zakat.pledges p
  left join zakat.applications a on a.id = p.application_id left join zakat.ngos n on n.id = p.ngo_id`;

const events = (db, id) => db.query('select stage, note, created_at as at from zakat.pledge_events where pledge_id=$1 order by id', [id]);

async function owned(db, me, id) {
  const [row] = await db.query(`${SELECT} where p.id = $1`, [v.id(id, 'Pledge')]);
  if (!row || (row.user_id !== me.id && !isStaff(me.role))) fail(404, 'Pledge was not found.');
  return row;
}

export default [
  // Records an intention to give. No money moves through this site.
  ['POST', '/pledges', async ({ db, me, body, ip }) => {
    await rateLimit(db, `pledge:${me ? me.id : ip}`, me ? 40 : 10, 3600);
    const amount = v.num(body.amount, 'Amount', LIMITS.pledgeMin, LIMITS.pledgeMax);
    const cause = v.oneOf(body.cause, CAUSES, 'Cause');
    const anonymous = body.anonymous === true;
    const note = v.opt(body.note, 'Note', 300);
    const name = me ? me.name : v.opt(body.name, 'Name', 80);
    const contact = me ? me.email : anonymous ? '' : v.str(body.contact, 'Email or phone', { min: 5, max: 120 });
    let applicationId = null, ngoId = null;
    if (body.appealId) {
      const [a] = await db.query("select id from zakat.applications where id=$1 and status='approved'", [v.id(body.appealId, 'Appeal')]);
      applicationId = a?.id ?? fail(404, 'That appeal is no longer listed.');
    }
    if (body.organisationId) {
      const [n] = await db.query("select id from zakat.ngos where id=$1 and status='approved'", [v.id(body.organisationId, 'Organisation')]);
      ngoId = n?.id ?? fail(404, 'That organisation is no longer listed.');
    }
    // A pledge to a request or an organisation is counted under that, not under a general cause.
    const purpose = applicationId ? 'Approved request' : ngoId ? 'Listed organisation' : cause;
    const pledge = await db.tx(async (q) => {
      const [p] = await q(
        `insert into zakat.pledges (reference, user_id, donor_name, contact, anonymous, amount, cause, application_id, ngo_id, note)
         values ($1,$2,$3,$4,$5,$6,$7,$8,$9,$10) returning *`,
        [newReference(), me?.id ?? null, name, contact, anonymous, amount, purpose, applicationId, ngoId, note]);
      await q("insert into zakat.pledge_events (pledge_id, stage) values ($1,'pledged')", [p.id]);
      await notify(q, await staffIds(q, true), 'New pledge', `PKR ${amount.toLocaleString('en-US')}: ${purpose}`, `/app/pledges/${p.id}`);
      return p;
    });
    return { id: pledge.id, reference: pledge.reference, amount, cause: purpose };
  }, { public: true }],

  // A guest follows a pledge with its reference, which is random and only shown to them.
  ['GET', '/pledges/reference/:reference', async ({ db, params, ip }) => {
    await rateLimit(db, `lookup:${ip}`, 30, 600);
    const [p] = await db.query(`${SELECT} where p.reference = $1`, [String(params.reference).toUpperCase().slice(0, 20)]);
    if (!p) fail(404, 'No pledge has that reference.');
    const { reference, amount, cause, status, createdAt, appeal, organisation } = shape(p, null);
    return { pledge: { reference, amount, cause, status, createdAt, appeal, organisation }, events: await events(db, p.id) };
  }, { public: true }],

  ['GET', '/pledges', async ({ db, me, query }) => {
    const all = query.scope === 'all' && isStaff(me.role);
    const rows = await db.query(`${SELECT} ${all ? '' : 'where p.user_id = $1'} order by p.id desc limit 500`, all ? [] : [me.id]);
    return { pledges: rows.map((p) => shape(p, me)) };
  }],

  ['GET', '/pledges/:id', async ({ db, me, params }) => {
    const p = await owned(db, me, params.id);
    return { pledge: shape(p, me), events: await events(db, p.id), mine: p.user_id === me.id };
  }],

  ['POST', '/pledges/:id/cancel', async ({ db, me, params }) => {
    const p = await owned(db, me, params.id);
    if (p.user_id !== me.id) fail(403, 'Only the person who made a pledge can cancel it.');
    await db.tx(async (q) => {
      const done = await q("update zakat.pledges set status='cancelled' where id=$1 and status='pledged' returning id", [p.id]);
      if (!done.length) fail(409, 'This pledge can no longer be cancelled.');
      await q("insert into zakat.pledge_events (pledge_id, stage) values ($1,'cancelled')", [p.id]);
    });
    return { ok: true };
  }],

  ['POST', '/pledges/:id/stage', async ({ db, me, params, body }) => {
    needAdmin(me);
    const p = await owned(db, me, params.id);
    const next = nextPledgeStage(p.status);
    if (!next || body.stage !== next.key) fail(400, next ? `The next step is "${next.label}".` : 'This pledge cannot move further.');
    const note = v.opt(body.note, 'Note', 300);
    await db.tx(async (q) => {
      const done = await q('update zakat.pledges set status=$1 where id=$2 and status=$3 returning id', [next.key, p.id, p.status]);
      if (!done.length) fail(409, 'This pledge was just updated. Reload and try again.');
      await q('insert into zakat.pledge_events (pledge_id, stage, note) values ($1,$2,$3)', [p.id, next.key, note]);
      await notify(q, [p.user_id], `Your pledge ${p.reference} is now ${next.label.toLowerCase()}`, note, `/app/pledges/${p.id}`);
    });
    return { ok: true };
  }],
];
