import { createHash, randomBytes, scrypt, timingSafeEqual } from 'node:crypto';
import { promisify } from 'node:util';

const scryptAsync = promisify(scrypt);

export class HttpError extends Error {
  constructor(status, message) { super(message); this.status = status; }
}
export const fail = (status, message) => { throw new HttpError(status, message); };

export async function hashPassword(password) {
  const salt = randomBytes(16);
  const key = await scryptAsync(password, salt, 64);
  return `scrypt$${salt.toString('base64')}$${key.toString('base64')}`;
}

export async function verifyPassword(password, stored) {
  const [, salt, key] = (stored || '').split('$');
  if (!key) return false;
  const expected = Buffer.from(key, 'base64');
  const actual = await scryptAsync(password, Buffer.from(salt, 'base64'), expected.length || 64);
  return expected.length === actual.length && timingSafeEqual(actual, expected);
}

export const newToken = () => randomBytes(32).toString('base64url');
export const sha256 = (t) => createHash('sha256').update(String(t)).digest('hex');
export const sameSecret = (a, b) => timingSafeEqual(Buffer.from(sha256(a)), Buffer.from(sha256(b)));
export const newReference = () => `SZ-${randomBytes(5).toString('hex').toUpperCase()}`;

/* ---------- Input validation ---------- */

export const v = {
  str(value, label, { min = 1, max = 200 } = {}) {
    const s = typeof value === 'string' ? value.replaceAll('\u0000', '').trim() : '';
    if (s.length < min) fail(400, min > 1 ? `${label} needs at least ${min} characters.` : `${label} is required.`);
    if (s.length > max) fail(400, `${label} is too long (${max} characters at most).`);
    return s;
  },
  opt(value, label, max = 200) { return value == null || value === '' ? '' : v.str(value, label, { max, min: 0 }); },
  email(value) {
    const s = v.str(value, 'Email', { max: 120 }).toLowerCase();
    if (!/^[^\s@]+@[^\s@]+\.[^\s@]+$/.test(s)) fail(400, 'Enter a valid email address.');
    return s;
  },
  password(value) {
    if (typeof value !== 'string' || value.length < 8) fail(400, 'Use a password with at least 8 characters.');
    if (value.length > 128) fail(400, 'Password is too long.');
    return value;
  },
  num(value, label, min = 0, max = 1e9) {
    const n = Number(value);
    if (value === '' || value == null || typeof value === 'boolean' || !Number.isFinite(n) || n < min || n > max) {
      fail(400, `${label} must be between ${min.toLocaleString('en-US')} and ${max.toLocaleString('en-US')}.`);
    }
    return Math.round(n * 100) / 100;
  },
  id(value, label = 'Item') {
    const n = Number(value);
    if (!Number.isInteger(n) || n < 1 || n > 2147483647) fail(404, `${label} was not found.`);
    return n;
  },
  oneOf(value, list, label) {
    if (!list.includes(value)) fail(400, `${label} is not valid.`);
    return value;
  },
};

/* ---------- Files ---------- */

// The type comes from the file's own first bytes, never from what the browser says.
export function sniff(buffer) {
  const head = buffer.subarray(0, 12);
  if (head.subarray(0, 5).toString('latin1') === '%PDF-') return 'application/pdf';
  if (head[0] === 0xff && head[1] === 0xd8 && head[2] === 0xff) return 'image/jpeg';
  if (head.subarray(0, 8).toString('hex') === '89504e470d0a1a0a') return 'image/png';
  if (head.subarray(0, 4).toString('latin1') === 'RIFF' && head.subarray(8, 12).toString('latin1') === 'WEBP') return 'image/webp';
  return null;
}

export function readFile(data, maxBytes, allowed) {
  if (typeof data !== 'string' || !data) fail(400, 'Choose a file to upload.');
  const buffer = Buffer.from(data.replace(/^data:[^,]*,/, ''), 'base64');
  if (!buffer.length) fail(400, 'That file is empty.');
  if (buffer.length > maxBytes) fail(413, `Files can be up to ${(maxBytes / 1048576).toFixed(1).replace('.0', '')} MB.`);
  const mime = sniff(buffer);
  if (!mime || !allowed.includes(mime)) fail(400, 'Upload a PDF, JPG, PNG or WebP file.');
  return { buffer, mime };
}

export const safeName = (name) => String(name || 'file').replace(/[^\w.\- ()]+/g, '_').slice(-80) || 'file';

/* ---------- Shared helpers ---------- */

export const needUser = (me) => me || fail(401, 'Sign in to continue.');
export const needStaff = (me) => (me.role === 'admin' || me.role === 'reviewer') || fail(403, 'Only reviewers and administrators can do that.');
export const needAdmin = (me) => me.role === 'admin' || fail(403, 'Only an administrator can do that.');

export async function rateLimit(db, key, limit, seconds) {
  const [row] = await db.query(
    `insert into zakat.rate_limits as r (key, count, reset_at) values ($1, 1, now() + make_interval(secs => $2))
     on conflict (key) do update set
       count = case when r.reset_at < now() then 1 else r.count + 1 end,
       reset_at = case when r.reset_at < now() then excluded.reset_at else r.reset_at end
     returning count`, [key, seconds]);
  if (row.count > limit) fail(429, 'Too many attempts. Wait a few minutes and try again.');
}

export const notify = async (q, userIds, title, body = '', link = '') => {
  for (const id of new Set(userIds)) {
    if (id) await q('insert into zakat.notifications (user_id, title, body, link) values ($1,$2,$3,$4)', [id, title, body.slice(0, 300), link]);
  }
};

export const staffIds = async (q, adminsOnly = false) =>
  (await q(`select id from zakat.users where not disabled and role = any($1::text[])`,
    [adminsOnly ? ['admin'] : ['admin', 'reviewer']])).map((r) => r.id);
