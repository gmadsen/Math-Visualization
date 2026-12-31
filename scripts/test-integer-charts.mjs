#!/usr/bin/env node
// ABOUTME: Unit tests for the charts of the page on probabilistic number theory (js/figures/integer-charts-scene.mjs), without a
// ABOUTME: browser: pairs by greatest common divisors, prime factors by division, Dickman's function, first digits, goals, the frame.

import assert from 'node:assert/strict';
import { test } from 'node:test';
import { COUNTS, GOALS, LAW, SLIDERS, TESTS, covered, digits, factorTable, histogram, miss, opening, product, readoutTeX, rho, scene, set, share, shown, sizeOf, smoothShare } from '../js/figures/integer-charts-scene.mjs';

const MODES = ['sight', 'factors', 'smooth', 'digits'];
/** All states of a mode. */
function* states(mode) {
  const [one, two] = SLIDERS[mode], n = (x) => Math.round((x.max - x.min) / x.step); yield opening(mode);
  for (let i = 0; i <= n(one); i++) for (let j = 0; j <= n(two); j++) yield set(mode, set(mode, opening(mode), one.key, +(one.min + i * one.step).toFixed(2)), two.key, +(two.min + j * two.step).toFixed(2));
}
const near = (a, b, e = 1e-7) => assert.ok(Math.abs(a - b) <= e * (1 + Math.abs(b)), `${a} ${b}`);
const gcd = (a, b) => (b ? gcd(b, a % b) : a);
/** The different prime factors of a number, by division. */
function primesOf(n) { const out = []; for (let p = 2; p * p <= n; p++) if (n % p === 0) { out.push(p); while (n % p === 0) n /= p; } if (n > 1) out.push(n); return out; }

test('pairs: all primes give the coprime pairs, and a period gives the exact product', () => {
  for (let n = 1; n <= 30; n++) { let c = 0; for (let a = 1; a <= n; a++) for (let b = 1; b <= n; b++) if (gcd(a, b) === 1) c++; near(share({ ...opening('sight'), n, v: TESTS.length - 1 }), c / n ** 2); }
  for (const n of [6, 12, 18, 24, 30]) near(share({ ...opening('sight'), n, v: 2 }), 2 / 3);
  near(share({ ...opening('sight'), n: 30, v: 3 }), product({ ...opening('sight'), v: 3 }));
});

test('prime factors by division, and the known counts up to a million', () => {
  const { count, largest } = factorTable();
  for (let n = 2; n <= 1e6; n += 997) { const p = primesOf(n); assert.equal(count[n], p.length); assert.equal(largest[n], p[p.length - 1]); }
  for (const k of [2, 3, 4, 5, 6]) near(histogram(k).reduce((a, b) => a + b), 1);
  assert.equal(Math.round(histogram(6)[1] * 1e6), 78498 + 236); // primes and their higher powers
  assert.equal(histogram(6)[8], 0); assert.ok(covered({ ...opening('factors'), k: 6, t: 3 }) > 0.99);
});

test('Dickman: the formula below 2, a known value at 3, and the counts near it', () => {
  for (const u of [1, 1.3, 1.65, 2]) near(rho(u), 1 - Math.log(u), 1e-4);
  near(rho(3), 0.0486084, 1e-4); near(rho(4), 0.0049109, 1e-4); near(rho(5), 0.00035472, 1e-5);
  let c = 0; for (let n = 1; n <= 1000; n++) if (primesOf(n).every((p) => p <= 31)) c++; near(smoothShare(3, 2), c / 1000); near(smoothShare(4, 1), 1);
  assert.ok(Math.abs(smoothShare(6, 2) - rho(2)) < 0.04);
});

test('first digits from the exact powers', () => {
  for (let b = 2; b <= 12; b++) { const c = Array(9).fill(0); let p = 1n; const seen = {}; for (let n = 0; n < 1000; n++) { c[Number(String(p)[0]) - 1]++; p *= BigInt(b); seen[n + 1] = [...c]; } COUNTS.forEach((N, m) => digits({ ...opening('digits'), b, m }).forEach((x, i) => near(x, seen[N][i] / N))); }
  near(LAW.reduce((a, b) => a + b), 1); assert.ok(miss({ ...opening('digits'), m: 6 }) < 0.005); assert.equal(shown('k', 6), '10⁶'); assert.equal(shown('v', 5), 'all');
});

test('each possible goal is met by some state, no impossible one is, and none at the start', () => {
  for (const mode of MODES) GOALS[mode].forEach((g, i) => {
    let met = 0; for (const s of states(mode)) { const v = g.check(s); if (v === true) met++; else assert.ok(typeof v === 'string' && !/undefined|NaN|Infinity|true|false/.test(v), String(v)); }
    assert.equal(met > 0, !g.impossible, `${mode} goal ${i + 1}`);
    assert.notEqual(g.check(opening(mode)), true, `${mode} goal ${i + 1} at the start`);
  });
});

test('readouts are short, and curves stay inside', () => {
  for (const mode of MODES) for (const [w, h] of [sizeOf(mode), [320, mode === 'sight' ? 330 : 290]]) for (const s of states(mode)) {
    const t = readoutTeX(mode, s), sc = scene(mode, s, w, h);
    assert.ok(!/NaN|undefined|Infinity/.test(t) && t.split(' ').length <= 45, t);
    for (const x of sc.strokes) { assert.ok(!/NaN|Infinity/.test(x.d), `${mode} ${x.id}`); const f = sc.charts[x.chart].plot; for (const [, a, b] of x.d.matchAll(/[ML](-?[\d.]+),(-?[\d.]+)/g)) assert.ok(+a >= f.x - 0.2 && +a <= f.x + f.w + 0.2 && +b >= f.y - 0.2 && +b <= f.y + f.h + 0.2, `${mode} ${x.id} ${a},${b} ${JSON.stringify(s)}`); }
  }
});
