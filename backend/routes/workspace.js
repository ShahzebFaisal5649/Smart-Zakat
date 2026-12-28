import { fail, v, rateLimit, needAdmin, needStaff } from '../lib.js';
import { currentNisab, writeSetting } from '../nisab.js';
import { answer } from '../assistant.js';
import { isStaff, PLEDGE_STAGES } from '../../shared/rules.js';

const count = async (db, sql, params = []) => Number((await db.query(sql, params))[0].n);

export default [
  ['GET', '/nisab', async ({ db }) => currentNisab(db), { public: true }],

  ['PUT', '/prices', async ({ db, me, body }) => {
    needAdmin(me);
    if (body.gold === null || body.gold === undefined) {
      await db.query("delete from zakat.settings where key='prices.manual'");
    } else {
      await writeSetting(db, 'prices.manual', { gold: v.num(body.gold, 'Gold price per gram', 100, 1_000_000), silver: v.num(body.silver, 'Silver price per gram', 1, 100_000) });
    }
    return currentNisab(db);
  }],

  ['POST', '/assistant', async ({ db, body, ip }) => {
    await rateLimit(db, `assistant:${ip}`, 12, 60);
    return answer(v.str(body.message, 'Question', { max: 800 }));
  }, { public: true }],

  // Real totals from the database, for the front page.
  ['GET', '/stats', async ({ db }) => {
    const [p] = await db.query(
      `select count(*) as n, coalesce(sum(amount),0) as pledged,
         coalesce(sum(amount) filter (where status in ('received','allocated','distributed')),0) as received
       from zakat.pledges where status <> 'cancelled'`);
    return {
      pledges: Number(p.n), pledged: p.pledged, received: p.received,
      appeals: await count(db, "select count(*) as n from zakat.applications where status='approved'"),
      organisations: await count(db, "select count(*) as n from zakat.ngos where status='approved'"),
    };
  }, { public: true }],

  ['GET', '/overview', async ({ db, me }) => {
    const staff = isStaff(me.role);
    const [mine] = await db.query(
      `select coalesce(sum(amount) filter (where status <> 'cancelled'),0) as pledged,
         coalesce(sum(amount) filter (where status in ('received','allocated','distributed')),0) as received,
         count(*) filter (where status <> 'cancelled') as n from zakat.pledges where user_id=$1`, [me.id]);
    const recent = await db.query('select id, reference, amount, cause, status, created_at as "createdAt" from zakat.pledges where user_id=$1 order by id desc limit 5', [me.id]);
    const requests = await db.query('select id, scheme, status, updated_at as "updatedAt" from zakat.applications where user_id=$1 order by id desc limit 5', [me.id]);
    const queue = !staff ? null : {
      requests: await count(db, "select count(*) as n from zakat.applications where status in ('pending','in_review') and user_id <> $1", [me.id]),
      organisations: await count(db, "select count(*) as n from zakat.ngos where status='pending'"),
      tickets: await count(db, "select count(*) as n from zakat.tickets where status in ('open','in_progress')"),
      feedback: await count(db, 'select count(*) as n from zakat.stories where not approved'),
      pledges: await count(db, "select count(*) as n from zakat.pledges where status='pledged'"),
    };
    return { pledged: mine.pledged, received: mine.received, pledgeCount: Number(mine.n), recent, requests, queue };
  }],

  ['GET', '/analytics', async ({ db, me }) => {
    needStaff(me);
    const monthly = await db.query(
      `select to_char(m, 'YYYY-MM') as month, coalesce(sum(p.amount),0) as pledged,
         coalesce(sum(p.amount) filter (where p.status in ('received','allocated','distributed')),0) as received
       from generate_series(date_trunc('month', now() at time zone 'utc') - interval '5 months', date_trunc('month', now() at time zone 'utc'), interval '1 month') m
       left join zakat.pledges p on date_trunc('month', p.created_at at time zone 'utc') = m and p.status <> 'cancelled'
       group by m order by m`);
    const causes = await db.query("select cause as name, sum(amount) as value from zakat.pledges where status <> 'cancelled' group by cause order by value desc");
    const stages = await db.query('select status as name, sum(amount) as value from zakat.pledges group by status');
    const amounts = new Map(stages.map((s) => [s.name, s.value]));
    const requests = await db.query('select status as name, count(*) as value from zakat.applications group by status order by value desc');
    const schemes = await db.query('select scheme as name, count(*) as value from zakat.applications group by scheme order by value desc');
    const members = await db.query('select role as name, count(*) as value from zakat.users group by role order by value desc');
    return { monthly, causes, stages: PLEDGE_STAGES.map((s) => ({ name: s.label, value: amounts.get(s.key) || 0 })), requests, schemes, members };
  }],

  ['GET', '/notifications', async ({ db, me }) => ({
    notifications: await db.query('select id, title, body, link, read, created_at as at from zakat.notifications where user_id=$1 order by id desc limit 100', [me.id]),
    unread: await count(db, 'select count(*) as n from zakat.notifications where user_id=$1 and not read', [me.id]),
  })],

  ['POST', '/notifications/read', async ({ db, me, body }) => {
    if (body.id) await db.query('update zakat.notifications set read=true where user_id=$1 and id=$2', [me.id, v.id(body.id, 'Notification')]);
    else await db.query('update zakat.notifications set read=true where user_id=$1', [me.id]);
    return { ok: true };
  }],

  ['GET', '/calculations', async ({ db, me }) => ({
    calculations: await db.query('select id, label, net_wealth as "netWealth", nisab, zakat, standard, created_at as at from zakat.calculations where user_id=$1 order by id desc limit 50', [me.id]),
  })],

  ['POST', '/calculations', async ({ db, me, body }) => {
    await rateLimit(db, `calc:${me.id}`, 40, 3600);
    if (await count(db, 'select count(*) as n from zakat.calculations where user_id=$1', [me.id]) >= 50) fail(409, 'You have 50 saved calculations. Delete one first.');
    await db.query('insert into zakat.calculations (user_id, label, net_wealth, nisab, zakat, standard) values ($1,$2,$3,$4,$5,$6)', [
      me.id, v.str(body.label, 'Name', { max: 60 }), v.num(body.netWealth, 'Net wealth', -1e12, 1e12), v.num(body.nisab, 'Nisab', 0, 1e12),
      v.num(body.zakat, 'Zakat', 0, 1e12), v.oneOf(body.standard, ['gold', 'silver'], 'Standard'),
    ]);
    return { ok: true };
  }],

  ['DELETE', '/calculations/:id', async ({ db, me, params }) => {
    await db.query('delete from zakat.calculations where id=$1 and user_id=$2', [v.id(params.id, 'Calculation'), me.id]);
    return { ok: true };
  }],

  // Command palette search, limited to what the caller may open.
  ['GET', '/search', async ({ db, me, query }) => {
    const term = String(query.q || '').trim().slice(0, 60);
    if (term.length < 2) return { results: [] };
    const like = `%${term.replace(/[\\%_]/g, '\\$&')}%`;
    const staff = isStaff(me.role);
    const pledges = await db.query(
      `select id, reference, cause, amount from zakat.pledges where (user_id=$1 or ($3 and not anonymous)) and (reference ilike $2 or cause ilike $2) order by id desc limit 5`, [me.id, like, staff]);
    const requests = await db.query(
      `select id, scheme, district, name from zakat.applications where (user_id=$1 or $3) and (scheme ilike $2 or district ilike $2 or name ilike $2) order by id desc limit 5`, [me.id, like, staff]);
    const tickets = await db.query(
      `select id, subject from zakat.tickets where (user_id=$1 or $3) and subject ilike $2 order by id desc limit 5`, [me.id, like, staff]);
    return {
      results: [
        ...pledges.map((p) => ({ group: 'Pledges', label: `${p.reference}: ${p.cause}`, hint: `PKR ${p.amount.toLocaleString('en-US')}`, to: `/app/pledges/${p.id}` })),
        ...requests.map((r) => ({ group: 'Requests', label: `${r.scheme}, ${r.district}`, hint: r.name, to: `/app/requests/${r.id}` })),
        ...tickets.map((t) => ({ group: 'Support', label: t.subject, hint: 'Ticket', to: `/app/support/${t.id}` })),
      ],
    };
  }],
];
