import { test } from 'node:test';
import assert from 'node:assert/strict';
import { simulate, compare } from '../js/calc.js';

const near = (a, b, tol = 0.01) => assert.ok(Math.abs(a - b) <= tol, `expected ${b}, got ${a}`);

const SAMPLE = [
  { name: 'TD Visa', balance: 4820.17, apr: 19.99, min: 145 },
  { name: 'Line of credit', balance: 1150, apr: 8.95, min: 35 },
];

test('one debt of 1000 at 12% paying 100 a month clears in 11 months with 58.98 interest', () => {
  // n = -ln(1 - 0.01 x 1000 / 100) / ln(1.01) = 10.59, so 11 payments.
  const r = simulate([{ name: 'Card', balance: 1000, apr: 12, min: 100 }], 0, 'snowball');
  assert.equal(r.months, 11);
  near(r.totalInterest, 58.98);
  near(r.totalPaid, 1058.98);
  assert.deepEqual(r.payoffOrder, ['Card']);
});

test('freed minimums roll over: two 0% debts of 600 and 300 at 200 a month take 5 months', () => {
  // Month 3 clears Card B. Its freed 100 goes to Card A, so A goes 300, 200, 100, 0.
  const r = simulate([
    { name: 'Card A', balance: 600, apr: 0, min: 100 },
    { name: 'Card B', balance: 300, apr: 0, min: 100 },
  ], 0, 'custom');
  assert.equal(r.months, 5);
  near(r.totalPaid, 900);
  near(r.totalInterest, 0);
  assert.deepEqual(r.payoffOrder, ['Card B', 'Card A']);
});

test('avalanche never costs more interest than snowball, and targets the highest rate first', () => {
  const snow = simulate(SAMPLE, 300, 'snowball');
  const aval = simulate(SAMPLE, 300, 'avalanche');
  assert.ok(aval.totalInterest <= snow.totalInterest + 0.01);
  assert.ok(aval.months <= snow.months);
  assert.equal(aval.payoffOrder[0], 'TD Visa');
  assert.equal(snow.payoffOrder[0], 'Line of credit');
});

test('a minimum below monthly interest never clears the debt and is flagged', () => {
  // Interest is 1000 x 24% / 12 = 20 a month, and the minimum is only 10.
  const r = simulate([{ name: 'Store card', balance: 1000, apr: 24, min: 10 }], 0, 'snowball');
  assert.equal(r.months, Infinity);
  assert.deepEqual(r.belowInterest, ['Store card']);
  assert.ok(r.warning.length > 0);
  assert.ok(!Number.isNaN(r.totalInterest));
});

test('no debts or non-positive balances give zero months and empty results', () => {
  const r = simulate([{ name: '', balance: -5, apr: 5, min: 10 }], 50, 'avalanche');
  assert.equal(r.months, 0);
  near(r.totalInterest, 0);
  assert.deepEqual(r.payoffOrder, []);
  assert.equal(simulate([], 100, 'snowball').months, 0);
});

test('compare counts the debt-free date from the start month', () => {
  // 11 payments starting December 2026: the last one is in October 2027.
  const rows = compare([{ name: 'Card', balance: 1000, apr: 12, min: 100 }], 0, '2026-12-01');
  assert.equal(rows.length, 3);
  assert.equal(rows[0].debtFree, '2027-10-01');
});
