import test from 'node:test';
import assert from 'node:assert';
import {
  ASSET_TYPES, calculateZakat, metalValue, nisabThreshold, toAmount,
} from '../../shared/zakat.js';

const prices = { goldPricePerGram: 1000, silverPricePerGram: 100 };

test('nisab follows the chosen standard', () => {
  assert.equal(nisabThreshold('silver', prices), 61236);
  assert.equal(nisabThreshold('gold', prices), 87480);
});

test('2.5% is due on net wealth at or above nisab', () => {
  const r = calculateZakat({ assets: { cash: 500000 }, nisab: 100000 });
  assert.equal(r.zakat, 12500);
  assert.equal(calculateZakat({ assets: { cash: 100000 }, nisab: 100000 }).zakat, 2500);
});

test('nothing is due just below nisab', () => {
  const r = calculateZakat({ assets: { cash: 99999 }, nisab: 100000 });
  assert.equal(r.due, false);
  assert.equal(r.zakat, 0);
});

test('nothing is due before a lunar year has passed', () => {
  const r = calculateZakat({ assets: { cash: 500000 }, nisab: 100000, hawlCompleted: false });
  assert.equal(r.meetsNisab, true);
  assert.equal(r.zakat, 0);
});

test('every asset type counts and liabilities are deducted', () => {
  const assets = Object.fromEntries(ASSET_TYPES.map((k) => [k, 10000]));
  const r = calculateZakat({ assets, liabilities: { debts: 20000, expenses: 10000 }, nisab: 40000 });
  assert.equal(r.totalAssets, 80000);
  assert.equal(r.netWealth, 50000);
  assert.equal(r.zakat, 1250);
});

test('negative and junk input cannot reduce or inflate the total', () => {
  assert.equal(toAmount('-5'), 0);
  assert.equal(toAmount('abc'), 0);
  const r = calculateZakat({ assets: { cash: 1000, gold: -500 }, liabilities: { debts: -100000 }, nisab: 500 });
  assert.equal(r.netWealth, 1000);
});

test('debts above assets give zero progress, not a negative bar', () => {
  const r = calculateZakat({ assets: { cash: 10 }, liabilities: { debts: 100 }, nisab: 500 });
  assert.equal(r.progress, 0);
  assert.equal(r.zakat, 0);
});

test('rounding goes up to the whole rupee without float noise', () => {
  assert.equal(calculateZakat({ assets: { cash: 100001 }, nisab: 1 }).zakat, 2501);
  assert.equal(calculateZakat({ assets: { cash: 340000 }, nisab: 1 }).zakat, 8500);
});

test('grams are converted with the live price', () => {
  assert.equal(metalValue(11.664, 1000), 11664);
});
