const test = require('node:test');
const assert = require('node:assert');
const { buildNisab, perGramPkr } = require('../utils/nisab');

test('nisab uses 87.48 g of gold and 612.36 g of silver', () => {
  const n = buildNisab({ goldPricePerGram: 1000, silverPricePerGram: 100 });
  assert.equal(n.goldNisabThreshold, 87480);
  assert.equal(n.silverNisabThreshold, 61236);
  assert.equal(n.estimated, false);
});

test('converts a USD per troy ounce price to PKR per gram', () => {
  assert.equal(perGramPkr(31.1035, 280), 280);
});
