// Postgres access. DATABASE_URL in production; an embedded PGlite for local work and tests.
// Every table is written as zakat.<name> because the database is shared and pooled connections
// cannot rely on a session search_path.
import { SCHEMA, SCHEMA_VERSION } from './schema.js';

const DATE = 1082, NUMERIC = 1700, INT8 = 20, TIMESTAMPTZ = 1184;
const iso = (v) => new Date(v).toISOString();

async function connectPg(url) {
  const pg = (await import('pg')).default;
  pg.types.setTypeParser(DATE, (v) => v);
  pg.types.setTypeParser(NUMERIC, Number);
  pg.types.setTypeParser(INT8, Number);
  pg.types.setTypeParser(TIMESTAMPTZ, iso);
  const local = /@(localhost|127\.0\.0\.1)/.test(url);
  const pool = new pg.Pool({ connectionString: url, max: 3, ssl: local || /sslmode=/.test(url) ? undefined : { rejectUnauthorized: true } });
  const wrap = (c) => async (sql, params = []) => (await c.query(sql, params)).rows;
  return {
    query: wrap(pool),
    async tx(fn) {
      const client = await pool.connect();
      try {
        await client.query('begin');
        const out = await fn(wrap(client));
        await client.query('commit');
        return out;
      } catch (e) {
        await client.query('rollback');
        throw e;
      } finally {
        client.release();
      }
    },
    close: () => pool.end(),
  };
}

export async function connectPglite(dir) {
  // The name is built at run time so the production bundle never includes PGlite.
  const name = ['@electric-sql', 'pglite'].join('/');
  const { PGlite } = await import(name);
  const db = new PGlite({ dataDir: dir, parsers: { [DATE]: (v) => v, [NUMERIC]: Number, [INT8]: Number, [TIMESTAMPTZ]: iso } });
  const wrap = (c) => async (sql, params = []) => (await c.query(sql, params)).rows;
  return {
    query: wrap(db),
    tx: (fn) => db.transaction((t) => fn(wrap(t))),
    close: () => db.close(),
  };
}

// Safe to run on every cold start: usually one query, and an advisory lock stops two instances
// creating tables at once.
export async function migrate(db) {
  const [found] = await db.query("select to_regclass('zakat.meta') is not null as ok");
  if (found.ok) {
    const [row] = await db.query('select version from zakat.meta');
    if (row?.version >= SCHEMA_VERSION) return db;
  }
  await db.tx(async (q) => {
    await q('select pg_advisory_xact_lock(72700233)');
    await q('create schema if not exists zakat');
    for (const statement of SCHEMA) await q(statement);
    await q('insert into zakat.meta (id, version) values (1, $1) on conflict (id) do update set version = excluded.version', [SCHEMA_VERSION]);
  });
  return db;
}

let shared;
export function getDb() {
  shared ??= (async () => {
    const url = process.env.DATABASE_URL || process.env.POSTGRES_URL;
    if (url) return migrate(await connectPg(url));
    if (process.env.VERCEL || process.env.NODE_ENV === 'production') return null;
    return migrate(await connectPglite(process.env.PGLITE_DIR));
  })().catch((e) => { shared = undefined; throw e; });
  return shared;
}
