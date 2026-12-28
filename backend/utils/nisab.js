const TROY_OUNCE_GRAMS = 31.1035;
const GOLD_NISAB_GRAMS = 87.48;    // 7.5 tola
const SILVER_NISAB_GRAMS = 612.36; // 52.5 tola

// Estimates used when no live price is available. They are clearly flagged to the user.
const FALLBACK_PKR_PER_GRAM = { gold: 29500, silver: 310 };

function buildNisab({ goldPricePerGram, silverPricePerGram, estimated = false }) {
  return {
    goldPricePerGram,
    silverPricePerGram,
    goldNisabGrams: GOLD_NISAB_GRAMS,
    silverNisabGrams: SILVER_NISAB_GRAMS,
    goldNisabThreshold: Math.round(goldPricePerGram * GOLD_NISAB_GRAMS),
    silverNisabThreshold: Math.round(silverPricePerGram * SILVER_NISAB_GRAMS),
    estimated,
    updatedAt: new Date().toISOString(),
  };
}

const perGramPkr = (usdPerOunce, usdToPkr) => Math.round((usdPerOunce / TROY_OUNCE_GRAMS) * usdToPkr);

module.exports = {
  TROY_OUNCE_GRAMS, GOLD_NISAB_GRAMS, SILVER_NISAB_GRAMS, FALLBACK_PKR_PER_GRAM,
  buildNisab, perGramPkr,
};
