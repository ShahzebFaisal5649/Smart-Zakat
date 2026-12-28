// A small router over plain request and response objects, shared by Vercel, local dev and tests.
import { getDb } from './db.js';
import { HttpError, sha256 } from './lib.js';
import auth from './routes/auth.js';
import pledges from './routes/pledges.js';
import applications from './routes/applications.js';
import organisations from './routes/organisations.js';
import support from './routes/support.js';
import content from './routes/content.js';
import workspace from './routes/workspace.js';

const routes = [auth, pledges, applications, organisations, support, content, workspace].flat().map(([method, path, handler, opts = {}]) => ({
  method, handler, public: !!opts.public,
  keys: [...path.matchAll(/:(\w+)/g)].map((m) => m[1]),
  regex: new RegExp(`^${path.replace(/:\w+/g, '([^/]+)')}$`),
}));

const COOKIE = 'sz_session';
const MAX_BODY = 3.5 * 1024 * 1024;
const readCookie = (header = '') => header.split(/;\s*/).find((c) => c.startsWith(`${COOKIE}=`))?.slice(COOKIE.length + 1) || '';

const reply = (status, data, headers = {}) => ({
  status, body: JSON.stringify(data),
  headers: { 'Content-Type': 'application/json; charset=utf-8', 'Cache-Control': 'no-store', ...headers },
});

export async function handle({ method, path, query = {}, headers = {}, body = {}, ip = 'local' }, db) {
  const cookies = [];
  const secure = headers['x-forwarded-proto'] === 'https' ? '; Secure' : '';
  try {
    let route, match;
    for (const r of routes) {
      if (r.method === method && (match = r.regex.exec(path))) { route = r; break; }
    }
    if (!route) return reply(404, { error: 'Not found.' });
    // Cross-site forms cannot set this header, which blocks request forgery.
    if (method !== 'GET' && headers['x-requested-with'] !== 'smart-zakat') return reply(403, { error: 'Request blocked.' });

    db ??= await getDb();
    if (!db) return reply(503, { error: 'This service is not available yet because the database is not connected.', code: 'no_database' });

    const token = readCookie(headers.cookie);
    let me = null;
    if (token) {
      [me = null] = await db.query(
        `select u.* from zakat.sessions s join zakat.users u on u.id = s.user_id
         where s.token_hash = $1 and s.expires_at > now() and not u.disabled`, [sha256(token)]);
    }
    if (!route.public && !me) return reply(401, { error: 'Sign in to continue.' });

    const params = Object.fromEntries(route.keys.map((k, i) => [k, match[i + 1]]));
    const out = await route.handler({
      db, me, token, ip, params, query, body: body && typeof body === 'object' && !Array.isArray(body) ? body : {},
      setCookie: (value, maxAge) => cookies.push(`${COOKIE}=${value}; Path=/; HttpOnly; SameSite=Lax; Max-Age=${maxAge}${secure}`),
    });
    if (out?.raw) return { status: 200, body: out.raw, headers: { 'Cache-Control': 'private, no-store', ...out.headers } };
    return reply(200, out, cookies.length ? { 'Set-Cookie': cookies.at(-1) } : {});
  } catch (e) {
    if (e instanceof HttpError) return reply(e.status, { error: e.message });
    console.error('API error:', e.message);
    return reply(500, { error: 'Something went wrong on our side. Please try again.' });
  }
}

// Node's http request and response, as used by Vercel and the local server.
export async function nodeHandler(req, res) {
  const url = new URL(req.url, 'http://x');
  const query = Object.fromEntries(url.searchParams);
  const path = `/${(query.path ?? url.pathname.replace(/^\/api\/?/, '')).replace(/^\/|\/$/g, '')}`;
  delete query.path;
  let body;
  // Vercel parses the body on first access and throws on malformed JSON.
  try { body = req.body; } catch { body = {}; }
  if (body === undefined && req.method !== 'GET') {
    const chunks = [];
    let size = 0;
    for await (const chunk of req) {
      size += chunk.length;
      if (size <= MAX_BODY) chunks.push(chunk);
    }
    if (size > MAX_BODY) {
      res.statusCode = 413;
      res.setHeader('Content-Type', 'application/json');
      return res.end('{"error":"That upload is too large."}');
    }
    body = Buffer.concat(chunks).toString();
  }
  if (typeof body === 'string' || Buffer.isBuffer(body)) {
    try { body = body.length ? JSON.parse(body.toString()) : {}; } catch { body = {}; }
  }
  const forwarded = String(req.headers['x-real-ip'] || req.headers['x-forwarded-for'] || '').split(',')[0].trim();
  const out = await handle({ method: req.method, path, query, headers: req.headers, body, ip: forwarded || req.socket?.remoteAddress || 'local' });
  res.statusCode = out.status;
  for (const [k, value] of Object.entries(out.headers)) res.setHeader(k, value);
  res.end(out.body);
}
