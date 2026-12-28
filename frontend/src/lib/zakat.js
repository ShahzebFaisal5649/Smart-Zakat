// Zakat al-mal on cash, precious metals, trade goods, investments and receivables.
// Livestock and agricultural produce (ushr) follow different rules and are not covered.
export const ZAKAT_RATE = 0.025;
export const GOLD_NISAB_GRAMS = 87.48;    // 7.5 tola
export const SILVER_NISAB_GRAMS = 612.36; // 52.5 tola
export const GRAMS_PER_TOLA = 11.664;

export const ASSET_TYPES = ['cash', 'bank', 'gold', 'silver', 'inventory', 'investments', 'receivables', 'other'];
export const LIABILITY_TYPES = ['debts', 'expenses'];

// Blank, invalid and negative entries count as zero.
export const toAmount = (value) => {
  const n = Number(value);
  return Number.isFinite(n) && n > 0 ? n : 0;
};

export const metalValue = (grams, pricePerGram) => Math.round(toAmount(grams) * toAmount(pricePerGram));

export function nisabThreshold(standard, { goldPricePerGram, silverPricePerGram }) {
  return standard === 'gold'
    ? Math.round(toAmount(goldPricePerGram) * GOLD_NISAB_GRAMS)
    : Math.round(toAmount(silverPricePerGram) * SILVER_NISAB_GRAMS);
}

export function calculateZakat({ assets = {}, liabilities = {}, nisab, hawlCompleted = true }) {
  const sum = (keys, source) => keys.reduce((total, key) => total + toAmount(source[key]), 0);
  const totalAssets = sum(ASSET_TYPES, assets);
  const totalLiabilities = sum(LIABILITY_TYPES, liabilities);
  const netWealth = totalAssets - totalLiabilities;
  const threshold = toAmount(nisab);
  const meetsNisab = threshold > 0 && netWealth >= threshold;
  const due = meetsNisab && hawlCompleted;
  return {
    totalAssets,
    totalLiabilities,
    netWealth,
    nisab: threshold,
    meetsNisab,
    due,
    // Rounded up to the whole rupee so the obligation is never short.
    zakat: due ? Math.ceil(Math.round(netWealth * ZAKAT_RATE * 100) / 100) : 0,
    progress: threshold > 0 ? Math.min(Math.max(netWealth / threshold, 0), 1) : 0,
  };
}
