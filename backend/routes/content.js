import { fail, v, rateLimit, notify, staffIds, needStaff, needAdmin, readFile } from '../lib.js';
import { LIMITS, DOC_MIMES } from '../../shared/rules.js';

const story = (s) => ({ id: s.id, name: s.name, message: s.message, rating: s.rating, approved: s.approved, createdAt: s.created_at });
const IMAGES = DOC_MIMES.filter((m) => m.startsWith('image/'));

export default [
  ['GET', '/stories', async ({ db }) => ({
    stories: (await db.query('select * from zakat.stories where approved order by id desc limit 100')).map(story),
  }), { public: true }],

  ['POST', '/stories', async ({ db, me, body }) => {
    await rateLimit(db, `story:${me.id}`, 3, 86400);
    const message = v.str(body.message, 'Your feedback', { min: 10, max: 600 });
    const rating = v.num(body.rating, 'Rating', 1, 5);
    if (!Number.isInteger(rating)) fail(400, 'Rating must be a whole number.');
    await db.query('insert into zakat.stories (user_id, name, message, rating) values ($1,$2,$3,$4)', [me.id, me.name, message, rating]);
    await notify(db.query, await staffIds(db.query), 'Feedback waiting for approval', message, '/app/feedback');
    return { ok: true };
  }],

  ['GET', '/stories/review', async ({ db, me, query }) => {
    const all = query.scope === 'all' && me.role !== 'donor' && me.role !== 'ngo';
    const rows = await db.query(`select * from zakat.stories ${all ? '' : 'where user_id=$1'} order by id desc limit 300`, all ? [] : [me.id]);
    return { stories: rows.map(story) };
  }],

  ['PATCH', '/stories/:id', async ({ db, me, params, body }) => {
    needStaff(me);
    const done = await db.query('update zakat.stories set approved=$1 where id=$2 returning id', [body.approved === true, v.id(params.id, 'Feedback')]);
    if (!done.length) fail(404, 'Feedback was not found.');
    return { ok: true };
  }],

  ['DELETE', '/stories/:id', async ({ db, me, params }) => {
    const id = v.id(params.id, 'Feedback');
    const [s] = await db.query('select user_id from zakat.stories where id=$1', [id]);
    if (!s) fail(404, 'Feedback was not found.');
    if (s.user_id !== me.id) needStaff(me);
    await db.query('delete from zakat.stories where id=$1', [id]);
    return { ok: true };
  }],

  ['GET', '/updates', async ({ db }) => ({
    updates: await db.query('select id, title, body, district, image is not null as image, created_at as "createdAt" from zakat.updates order by id desc limit 60'),
  }), { public: true }],

  ['GET', '/updates/:id/image', async ({ db, params }) => {
    const [u] = await db.query('select image, image_mime from zakat.updates where id=$1', [v.id(params.id, 'Image')]);
    if (!u?.image) fail(404, 'Image was not found.');
    return { raw: Buffer.from(u.image), headers: { 'Content-Type': u.image_mime, 'X-Content-Type-Options': 'nosniff', 'Cache-Control': 'public, max-age=3600' } };
  }, { public: true }],

  ['POST', '/updates', async ({ db, me, body }) => {
    needAdmin(me);
    await rateLimit(db, `update:${me.id}`, 30, 3600);
    const title = v.str(body.title, 'Title', { min: 3, max: 120 });
    const text = v.str(body.body, 'Text', { min: 10, max: 2000 });
    const district = v.opt(body.district, 'District', 60);
    const image = body.image ? readFile(body.image, LIMITS.imageBytes, IMAGES) : null;
    const [row] = await db.query('insert into zakat.updates (title, body, district, image, image_mime) values ($1,$2,$3,$4,$5) returning id',
      [title, text, district, image?.buffer ?? null, image?.mime ?? null]);
    return { id: row.id };
  }],

  ['DELETE', '/updates/:id', async ({ db, me, params }) => {
    needAdmin(me);
    await db.query('delete from zakat.updates where id=$1', [v.id(params.id, 'Update')]);
    return { ok: true };
  }],
];
