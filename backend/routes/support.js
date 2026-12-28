import { fail, v, rateLimit, notify, staffIds, needStaff } from '../lib.js';
import { TICKET_CATEGORIES, TICKET_PRIORITIES, TICKET_STATUS, isStaff } from '../../shared/rules.js';

const shape = (t) => ({
  id: t.id, subject: t.subject, description: t.description, category: t.category, priority: t.priority,
  status: t.status, createdAt: t.created_at, updatedAt: t.updated_at, from: t.from_name,
});
const SELECT = 'select t.*, u.name as from_name from zakat.tickets t join zakat.users u on u.id = t.user_id';

async function load(db, me, id) {
  const [t] = await db.query(`${SELECT} where t.id=$1`, [v.id(id, 'Ticket')]);
  if (!t || (t.user_id !== me.id && !isStaff(me.role))) fail(404, 'Ticket was not found.');
  return t;
}

export default [
  ['GET', '/tickets', async ({ db, me, query }) => {
    const all = query.scope === 'all' && isStaff(me.role);
    const rows = await db.query(`${SELECT} ${all ? '' : 'where t.user_id=$1'} order by t.updated_at desc limit 500`, all ? [] : [me.id]);
    return { tickets: rows.map(shape) };
  }],

  ['POST', '/tickets', async ({ db, me, body }) => {
    await rateLimit(db, `ticket:${me.id}`, 10, 3600);
    const subject = v.str(body.subject, 'Subject', { min: 3, max: 120 });
    const description = v.str(body.description, 'Description', { min: 10, max: 2000 });
    const category = v.oneOf(body.category || 'general', TICKET_CATEGORIES, 'Category');
    const priority = v.oneOf(body.priority || 'medium', TICKET_PRIORITIES, 'Priority');
    const id = await db.tx(async (q) => {
      const [t] = await q('insert into zakat.tickets (user_id, subject, description, category, priority) values ($1,$2,$3,$4,$5) returning id',
        [me.id, subject, description, category, priority]);
      await notify(q, await staffIds(q), 'New support ticket', subject, `/app/support/${t.id}`);
      return t.id;
    });
    return { id };
  }],

  ['GET', '/tickets/:id', async ({ db, me, params }) => {
    const t = await load(db, me, params.id);
    const replies = await db.query(
      `select r.message, r.created_at as at, coalesce(u.name, 'Former member') as name, r.user_id is distinct from $2 as staff
       from zakat.ticket_replies r left join zakat.users u on u.id=r.user_id where r.ticket_id=$1 order by r.id`, [t.id, t.user_id]);
    return { ticket: shape(t), replies, mine: t.user_id === me.id };
  }],

  ['POST', '/tickets/:id/replies', async ({ db, me, params, body }) => {
    await rateLimit(db, `ticket-reply:${me.id}`, 60, 3600);
    const t = await load(db, me, params.id);
    if (t.status === 'closed') fail(409, 'This ticket is closed.');
    const message = v.str(body.message, 'Reply', { max: 2000 });
    await db.tx(async (q) => {
      await q('insert into zakat.ticket_replies (ticket_id, user_id, message) values ($1,$2,$3)', [t.id, me.id, message]);
      const mine = t.user_id === me.id;
      await q('update zakat.tickets set status=$1, updated_at=now() where id=$2', [mine ? (t.status === 'resolved' ? 'open' : t.status) : 'in_progress', t.id]);
      await notify(q, mine ? await staffIds(q) : [t.user_id], mine ? 'New reply on a ticket' : 'Support replied to your ticket', message, `/app/support/${t.id}`);
    });
    return { ok: true };
  }],

  ['PATCH', '/tickets/:id', async ({ db, me, params, body }) => {
    const t = await load(db, me, params.id);
    const status = body.status === undefined ? t.status : v.oneOf(body.status, Object.keys(TICKET_STATUS), 'Status');
    const priority = body.priority === undefined ? t.priority : v.oneOf(body.priority, TICKET_PRIORITIES, 'Priority');
    // The person who raised it may only close it.
    if (!isStaff(me.role) && (status !== 'closed' || priority !== t.priority)) needStaff(me);
    await db.query('update zakat.tickets set status=$1, priority=$2, updated_at=now() where id=$3', [status, priority, t.id]);
    if (t.user_id !== me.id && status !== t.status) {
      await notify(db.query, [t.user_id], `Ticket ${TICKET_STATUS[status].toLowerCase()}: ${t.subject}`, '', `/app/support/${t.id}`);
    }
    return { ok: true };
  }],
];
