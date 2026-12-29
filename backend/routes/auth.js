import { randomBytes } from 'node:crypto';
import { fail, v, hashPassword, verifyPassword, newToken, sha256, sameSecret, rateLimit, needAdmin } from '../lib.js';

const SESSION_DAYS = 14;
const DUMMY = 'scrypt$AAAAAAAAAAAAAAAAAAAAAA==$AAAA';

export const publicUser = (u) => u && { id: u.id, name: u.name, email: u.email, role: u.role, phone: u.phone, city: u.city, createdAt: u.created_at };

async function startSession(q, ctx, userId) {
  const token = newToken();
  await q('delete from zakat.sessions where expires_at < now()');
  await q('insert into zakat.sessions (token_hash, user_id, expires_at) values ($1,$2, now() + make_interval(days => $3))',
    [sha256(token), userId, SESSION_DAYS]);
  ctx.setCookie(token, SESSION_DAYS * 86400);
}

const configuredSecret = () => {
  const s = process.env.ADMIN_SECRET || '';
  return s.length >= 16 ? s : null;
};

async function checkSecret(ctx) {
  await rateLimit(ctx.db, `setup:${ctx.ip}`, 6, 3600);
  const secret = configuredSecret();
  if (!secret) fail(403, 'Administrator setup is switched off. The server needs an ADMIN_SECRET of at least 16 characters.');
  if (typeof ctx.body.secret !== 'string' || !sameSecret(ctx.body.secret, secret)) fail(403, 'That setup key is not correct.');
}

export default [
  ['POST', '/register', async (ctx) => {
    const { db, body } = ctx;
    await rateLimit(db, `register:${ctx.ip}`, 10, 3600);
    const name = v.str(body.name, 'Your name', { min: 2, max: 80 });
    const email = v.email(body.email);
    const role = v.oneOf(body.role || 'donor', ['donor', 'ngo'], 'Account type');
    const phone = v.opt(body.phone, 'Phone', 30);
    const city = v.opt(body.city, 'City', 60);
    const hash = await hashPassword(v.password(body.password));
    const [user] = await db.query(
      `insert into zakat.users (name, email, password_hash, role, phone, city) values ($1,$2,$3,$4,$5,$6)
       on conflict (email) do nothing returning *`, [name, email, hash, role, phone, city]);
    if (!user) fail(409, 'An account with this email already exists. Sign in instead.');
    await startSession(db.query, ctx, user.id);
    return { user: publicUser(user) };
  }, { public: true }],

  ['POST', '/signin', async (ctx) => {
    const { db, body } = ctx;
    const email = v.email(body.email);
    await rateLimit(db, `signin:${ctx.ip}:${email}`, 8, 900);
    await rateLimit(db, `signin-ip:${ctx.ip}`, 50, 900);
    const [user] = await db.query('select * from zakat.users where email = $1', [email]);
    // Verify against a throwaway hash when the account is unknown, so timing does not reveal it.
    const ok = await verifyPassword(String(body.password || ''), user?.password_hash || DUMMY);
    if (!user || !ok || user.disabled) fail(401, 'Email or password is not correct.');
    await startSession(db.query, ctx, user.id);
    return { user: publicUser(user) };
  }, { public: true }],

  ['POST', '/signout', async (ctx) => {
    if (ctx.token) await ctx.db.query('delete from zakat.sessions where token_hash = $1', [sha256(ctx.token)]);
    ctx.setCookie('', 0);
    return { ok: true };
  }, { public: true }],

  ['GET', '/me', async ({ me }) => ({ user: publicUser(me) }), { public: true }],

  ['PATCH', '/profile', async ({ db, me, body }) => {
    const [user] = await db.query('update zakat.users set name=$1, phone=$2, city=$3 where id=$4 returning *',
      [v.str(body.name, 'Name', { min: 2, max: 80 }), v.opt(body.phone, 'Phone', 30), v.opt(body.city, 'City', 60), me.id]);
    return { user: publicUser(user) };
  }],

  ['POST', '/password', async ({ db, me, body, token }) => {
    await rateLimit(db, `password:${me.id}`, 8, 900);
    if (!(await verifyPassword(String(body.current || ''), me.password_hash))) fail(400, 'Current password is not correct.');
    await db.query('update zakat.users set password_hash=$1 where id=$2', [await hashPassword(v.password(body.next)), me.id]);
    await db.query('delete from zakat.sessions where user_id=$1 and token_hash <> $2', [me.id, sha256(token)]);
    return { ok: true };
  }],

  // First administrator. Needs a secret that only whoever deploys the server knows.
  ['GET', '/setup', async ({ db }) => {
    const [row] = await db.query("select count(*) as n from zakat.users where role = 'admin'");
    return { needed: Number(row.n) === 0, enabled: !!configuredSecret() };
  }, { public: true }],

  ['POST', '/setup', async (ctx) => {
    await checkSecret(ctx);
    const { db, body } = ctx;
    const name = v.str(body.name, 'Your name', { min: 2, max: 80 });
    const email = v.email(body.email);
    const hash = await hashPassword(v.password(body.password));
    const user = await db.tx(async (q) => {
      await q('select pg_advisory_xact_lock(72700234)');
      if ((await q("select 1 from zakat.users where role = 'admin'")).length) fail(409, 'An administrator already exists. Sign in, or use account recovery.');
      const [row] = await q(
        `insert into zakat.users (name, email, password_hash, role) values ($1,$2,$3,'admin')
         on conflict (email) do nothing returning *`, [name, email, hash]);
      return row || fail(409, 'That email already has an account. Use a different one.');
    });
    await startSession(db.query, ctx, user.id);
    return { user: publicUser(user) };
  }, { public: true }],

  // A locked-out administrator sets a new password with the same server secret.
  ['POST', '/setup/recover', async (ctx) => {
    await checkSecret(ctx);
    const { db, body } = ctx;
    const email = v.email(body.email);
    const hash = await hashPassword(v.password(body.password));
    const [user] = await db.query("update zakat.users set password_hash=$1, disabled=false where email=$2 and role='admin' returning *", [hash, email]);
    if (!user) fail(404, 'No administrator has that email address.');
    await db.query('delete from zakat.sessions where user_id=$1', [user.id]);
    await startSession(db.query, ctx, user.id);
    return { user: publicUser(user) };
  }, { public: true }],

  // This site sends no email, so an administrator hands a member a short-lived code in person or by phone.
  ['POST', '/people/:id/reset-code', async ({ db, me, params }) => {
    needAdmin(me);
    await rateLimit(db, `reset-code:${me.id}`, 30, 3600);
    const id = v.id(params.id, 'Person');
    const [user] = await db.query('select id, role, disabled from zakat.users where id=$1', [id]);
    if (!user) fail(404, 'Person was not found.');
    if (user.role === 'admin') fail(400, 'Administrators recover their account with the setup key.');
    if (user.disabled) fail(400, 'Enable this account first.');
    const code = randomBytes(9).toString('base64url');
    await db.query(
      `insert into zakat.reset_codes (user_id, code_hash, expires_at) values ($1,$2, now() + interval '1 hour')
       on conflict (user_id) do update set code_hash=excluded.code_hash, expires_at=excluded.expires_at`, [id, sha256(code)]);
    return { code, minutes: 60 };
  }],

  ['POST', '/reset', async (ctx) => {
    const { db, body, ip } = ctx;
    await rateLimit(db, `reset:${ip}`, 10, 900);
    const email = v.email(body.email);
    const hash = await hashPassword(v.password(body.password));
    const user = await db.tx(async (q) => {
      const [used] = await q(
        `delete from zakat.reset_codes c using zakat.users u
         where u.id = c.user_id and u.email = $1 and not u.disabled and c.code_hash = $2 and c.expires_at > now()
         returning u.id`, [email, sha256(String(body.code || '').trim())]);
      if (!used) fail(400, 'That email and code do not match, or the code has expired.');
      await q('delete from zakat.sessions where user_id=$1', [used.id]);
      return (await q('update zakat.users set password_hash=$1 where id=$2 returning *', [hash, used.id]))[0];
    });
    await startSession(db.query, ctx, user.id);
    return { user: publicUser(user) };
  }, { public: true }],

  ['GET', '/people', async ({ db, me }) => {
    needAdmin(me);
    const rows = await db.query(
      `select u.id, u.name, u.email, u.role, u.city, u.disabled, u.created_at,
        (select count(*) from zakat.pledges p where p.user_id = u.id and not p.anonymous) as pledges,
        (select count(*) from zakat.applications a where a.user_id = u.id) as applications
       from zakat.users u order by u.created_at desc limit 500`);
    return { people: rows };
  }],

  ['PATCH', '/people/:id', async ({ db, me, params, body }) => {
    needAdmin(me);
    const id = v.id(params.id, 'Person');
    if (id === me.id) fail(400, 'You cannot change your own role or disable yourself.');
    const [user] = await db.query('select * from zakat.users where id=$1', [id]);
    if (!user) fail(404, 'Person was not found.');
    const role = body.role === undefined ? user.role : v.oneOf(body.role, ['donor', 'ngo', 'reviewer', 'admin'], 'Role');
    const disabled = body.disabled === undefined ? user.disabled : body.disabled === true;
    await db.query('update zakat.users set role=$1, disabled=$2 where id=$3', [role, disabled, id]);
    if (disabled) await db.query('delete from zakat.sessions where user_id=$1', [id]);
    return { ok: true };
  }],
];
