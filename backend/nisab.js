import { GOLD_NISAB_GRAMS, SILVER_NISAB_GRAMS } from '../shared/zakat.js';

const TROY_OUNCE_GRAMS = 31.1035;
// Used only when there is no live source and no administrator price. Always labelled as estimates.
export const FALLBACK = { gold: 29500, silver: 310 };
const HOUR = 3600_000;

export const perGramPkr = (usdPerOunce, usdToPkr) => Math.round((usdPerOunce / TROY_OUNCE_GRAMS) * usdToPkr);

export const buildNisab = (gold, silver, source, updatedAt) => ({
  goldPricePerGram: gold, silverPricePerGram: silver,
  goldNisabGrams: GOLD_NISAB_GRAMS, silverNisabGrams: SILVER_NISAB_GRAMS,
  goldNisabThreshold: Math.round(gold * GOLD_NISAB_GRAMS), silverNisabThreshold: Math.round(silver * SILVER_NISAB_GRAMS),
  source, estimated: source === 'estimate', updatedAt,
});

const getJson = async (url, headers) => {
  const res = await fetch(url, { headers, signal: AbortSignal.timeout(6000) });
  if (!res.ok) throw new Error(`HTTP ${res.status}`);
  return res.json();
};

async function livePrices() {
  const { GOLD_API_KEY, METAL_API_KEY } = process.env;
  let usd;
  if (GOLD_API_KEY) {
    const get = async (s) => (await getJson(`https://www.goldapi.io/api/${s}/USD`, { 'x-access-token': GOLD_API_KEY })).price;
    const [gold, silver] = await Promise.all([get('XAU'), get('XAG')]);
    usd = { gold, silver };
  } else if (METAL_API_KEY) {
    const data = await getJson(`https://api.metalpriceapi.com/v1/latest?api_key=${encodeURIComponent(METAL_API_KEY)}&base=USD&currencies=XAU,XAG`);
    usd = { gold: 1 / data.rates.XAU, silver: 1 / data.rates.XAG };
  } else return null;
  const rate = (await getJson('https://api.exchangerate-api.com/v4/latest/USD')).rates.PKR;
  const gold = perGramPkr(usd.gold, rate), silver = perGramPkr(usd.silver, rate);
  return gold > 0 && silver > 0 ? { gold, silver } : null;
}

const read = async (db, key) => (await db.query('select value, updated_at from zakat.settings where key=$1', [key]))[0];
export const writeSetting = (db, key, value) => db.query(
  `insert into zakat.settings (key, value) values ($1, $2::jsonb)
   on conflict (key) do update set value = excluded.value, updated_at = now()`, [key, JSON.stringify(value)]);

// Administrator prices win, then a live price cached in the database for an hour, then the estimate.
export async function currentNisab(db) {
  const manual = await read(db, 'prices.manual');
  if (manual?.value?.gold) return buildNisab(manual.value.gold, manual.value.silver, 'admin', manual.updated_at);
  const cached = await read(db, 'prices.live');
  if (cached && Date.now() - Date.parse(cached.updated_at) < HOUR) return buildNisab(cached.value.gold, cached.value.silver, 'live', cached.updated_at);
  const live = await livePrices().catch((e) => { console.error('Price lookup failed:', e.message); return null; });
  if (live) {
    await writeSetting(db, 'prices.live', live);
    return buildNisab(live.gold, live.silver, 'live', new Date().toISOString());
  }
  return buildNisab(FALLBACK.gold, FALLBACK.silver, 'estimate', new Date().toISOString());
}
