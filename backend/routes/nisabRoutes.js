const express = require('express');
const axios = require('axios');
const { buildNisab, perGramPkr, FALLBACK_PKR_PER_GRAM } = require('../utils/nisab');

const router = express.Router();
const CACHE_MS = 60 * 60 * 1000;
let cache = null;

async function tryGet(label, fn) {
  try {
    return await fn();
  } catch (err) {
    console.error(`[nisab] ${label} failed: ${err.message}`);
    return null;
  }
}

async function metalPricesUsd() {
  const { GOLD_API_KEY, METAL_API_KEY } = process.env;
  if (GOLD_API_KEY) {
    const get = (symbol) => tryGet(`goldapi ${symbol}`, async () =>
      (await axios.get(`https://www.goldapi.io/api/${symbol}/USD`, {
        headers: { 'x-access-token': GOLD_API_KEY }, timeout: 7000,
      })).data.price);
    const [gold, silver] = await Promise.all([get('XAU'), get('XAG')]);
    if (gold && silver) return { gold, silver };
  }
  if (METAL_API_KEY) {
    return tryGet('metalpriceapi', async () => {
      const { data } = await axios.get('https://api.metalpriceapi.com/v1/latest', {
        params: { api_key: METAL_API_KEY, base: 'USD', currencies: 'XAU,XAG' }, timeout: 7000,
      });
      return { gold: 1 / data.rates.XAU, silver: 1 / data.rates.XAG };
    });
  }
  return null;
}

router.get('/', async (req, res) => {
  if (cache && Date.now() - cache.at < CACHE_MS) return res.json(cache.data);

  const metals = await metalPricesUsd();
  const usdToPkr = metals && await tryGet('exchange rate', async () =>
    (await axios.get('https://api.exchangerate-api.com/v4/latest/USD', { timeout: 7000 })).data.rates.PKR);

  if (metals && usdToPkr) {
    const data = buildNisab({
      goldPricePerGram: perGramPkr(metals.gold, usdToPkr),
      silverPricePerGram: perGramPkr(metals.silver, usdToPkr),
    });
    cache = { at: Date.now(), data };
    return res.json(data);
  }

  res.json(buildNisab({
    goldPricePerGram: FALLBACK_PKR_PER_GRAM.gold,
    silverPricePerGram: FALLBACK_PKR_PER_GRAM.silver,
    estimated: true,
  }));
});

module.exports = router;
