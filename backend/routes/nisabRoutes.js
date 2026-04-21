const express = require('express');
const router  = express.Router();
const axios   = require('axios');

const TROY_OZ_TO_G   = 31.1035;
const SILVER_NISAB_G = 612.36;
const GOLD_NISAB_G   = 87.48;

router.get('/', async (req, res) => {
  let goldUSD   = null;
  let silverUSD = null;
  let usdToPkr  = null;

  // ── Source 1: GoldAPI.io ──
  try {
    const r = await axios.get('https://www.goldapi.io/api/XAU/USD', {
      headers: { 'x-access-token': process.env.GOLD_API_KEY },
      timeout: 7000,
    });
    if (r.data && r.data.price) {
      goldUSD = r.data.price;
      console.log('[Nisab] goldapi.io => gold=$' + goldUSD);
    }
  } catch (e) { console.error('[Nisab] goldapi.io gold failed:', e.message); }

  try {
    const r = await axios.get('https://www.goldapi.io/api/XAG/USD', {
      headers: { 'x-access-token': process.env.GOLD_API_KEY },
      timeout: 7000,
    });
    if (r.data && r.data.price) {
      silverUSD = r.data.price;
      console.log('[Nisab] goldapi.io => silver=$' + silverUSD);
    }
  } catch (e) { console.error('[Nisab] goldapi.io silver failed:', e.message); }

  // ── Source 2: MetalpriceAPI fallback ──
  if (!goldUSD || !silverUSD) {
    try {
      const METAL_KEY = process.env.METAL_API_KEY;
      const r = await axios.get('https://api.metalpriceapi.com/v1/latest', {
        params: { api_key: METAL_KEY, base: 'USD', currencies: 'XAU,XAG' },
        timeout: 7000,
      });
      if (r.data && r.data.success) {
        if (!goldUSD)   goldUSD   = 1 / r.data.rates.XAU;
        if (!silverUSD) silverUSD = 1 / r.data.rates.XAG;
        console.log('[Nisab] MetalpriceAPI => gold=$' + goldUSD?.toFixed(2) + ' silver=$' + silverUSD?.toFixed(2));
      }
    } catch (e) { console.error('[Nisab] MetalpriceAPI failed:', e.message); }
  }

  // ── Exchange rate: exchangerate-api ──
  try {
    const r = await axios.get('https://api.exchangerate-api.com/v4/latest/USD', { timeout: 7000 });
    usdToPkr = r.data.rates.PKR;
    console.log('[Nisab] exchangerate-api => USD/PKR=' + usdToPkr);
  } catch (e) { console.error('[Nisab] exchangerate-api failed:', e.message); }

  if (!usdToPkr) {
    try {
      const r = await axios.get('https://api.frankfurter.app/latest?from=USD&to=PKR', { timeout: 7000 });
      usdToPkr = r.data.rates.PKR;
      console.log('[Nisab] frankfurter => USD/PKR=' + usdToPkr);
    } catch (e) { console.error('[Nisab] frankfurter failed:', e.message); }
  }

  // ── Build response ──
  if (goldUSD && silverUSD && usdToPkr) {
    const goldPricePerGram   = Math.round((goldUSD   / TROY_OZ_TO_G) * usdToPkr);
    const silverPricePerGram = Math.round((silverUSD / TROY_OZ_TO_G) * usdToPkr);
    console.log('[Nisab] SUCCESS => gold=PKR' + goldPricePerGram + '/g  silver=PKR' + silverPricePerGram + '/g');
    return res.json({
      goldPricePerGram,
      silverPricePerGram,
      goldNisabThreshold:   Math.round(goldPricePerGram   * GOLD_NISAB_G),
      silverNisabThreshold: Math.round(silverPricePerGram * SILVER_NISAB_G),
      standardUsed: 'silver',
      usdToPkr,
      updatedAt: new Date().toISOString(),
    });
  }

  // ── Static fallback (realistic April 2026 rates) ──
  console.error('[Nisab] ALL APIS FAILED - using static fallback');
  const goldPricePerGram   = 29500;
  const silverPricePerGram = 310;
  return res.json({
    goldPricePerGram,
    silverPricePerGram,
    goldNisabThreshold:   Math.round(goldPricePerGram   * GOLD_NISAB_G),
    silverNisabThreshold: Math.round(silverPricePerGram * SILVER_NISAB_G),
    standardUsed: 'silver',
    updatedAt:    new Date().toISOString(),
    error: 'All live APIs failed - using estimated fallback rates',
  });
});

module.exports = router;