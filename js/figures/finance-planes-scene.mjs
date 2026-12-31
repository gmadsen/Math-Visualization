// ABOUTME: The figures of the page on mathematical finance: what each one draws, its controls and its goals.
// ABOUTME: The build runs them for the static forms, js/figures/finance-planes.mjs for the live figures.
//
// Each `draw(fig)` keeps its own state and draws the whole picture after each
// change; js/figures/plane-scene.mjs record() says what `fig` offers.

import { bold, lines, mid, near, num, paint, plot, tex, THICK, view, wash } from './plane-view.mjs';

/** @typedef {[number, number]} Pt */

// ---- mathematics, tested in scripts/test-plane-figures.mjs ----

/** The chance that a standard normal number is below x. @param {number} x */
export function normal(x) { const t = 1 / (1 + 0.2316419 * Math.abs(x)), p = (Math.exp((-x * x) / 2) / Math.sqrt(2 * Math.PI)) * t * (0.31938153 + t * (-0.356563782 + t * (1.781477937 + t * (-1.821255978 + t * 1.330274429)))); return x >= 0 ? 1 - p : p; }
/** The price of a call without interest, and the number of shares in its copy. @param {number} S @param {number} K @param {number} v the volatility @param {number} T @returns {[number, number]} */
export function call(S, K, v, T) { const s = v * Math.sqrt(T); if (s < 1e-12) return [Math.max(S - K, 0), S > K ? 1 : 0]; const d = Math.log(S / K) / s + s / 2; return [S * normal(d) - K * normal(d - s), normal(d)]; }
/** Repeatable normal numbers. @param {number} s */
function dice(s) { const r = () => { s = (s + 0x6d2b79f5) | 0; let t = Math.imul(s ^ (s >>> 15), 1 | s); t = (t + Math.imul(t ^ (t >>> 7), 61 | t)) ^ t; return ((t ^ (t >>> 14)) >>> 0) / 4294967296; }; return () => Math.sqrt(-2 * Math.log(1 - r())) * Math.cos(2 * Math.PI * r()); }
/** What is left after somebody sold a call for its price and copied it with n trades, on forty paths. The share starts at 100, with the volatility 0.2 and the drift m. @param {number} n @param {number} m @returns {number[]} */
export function copies(n, m) { const g = dice(5), fine = 256, h = 1 / fine; return Array.from({ length: 40 }, () => { let S = 100, last = 100, [cash, d] = call(100, 100, 0.2, 1); for (let i = 1; i <= fine; i++) { S *= Math.exp((m - 0.02) * h + 0.2 * Math.sqrt(h) * g()); if (i % (fine / n) === 0) { cash += d * (S - last); last = S; d = call(S, 100, 0.2, 1 - i * h)[1]; } } return cash - Math.max(S - 100, 0); }); }
/** A path with 1024 steps up to the time 1: rough, as a path of Brown, or smooth. @param {string} k @returns {number[]} */
export function path(k) { if (k === 'smooth') return Array.from({ length: 1025 }, (_, i) => 0.6 * Math.sin((3 * Math.PI * i) / 1024)); const g = dice(ROUGH), x = [0]; for (let i = 0; i < 1024; i++) x.push(x[i] + g() / 32); return x; }
/** The sums of the lengths and of the squares of n equal steps along a path. @param {number[]} x @param {number} n @returns {[number, number]} */
export function steps(x, n) { let a = 0, b = 0; for (let i = 0; i < n; i++) { const d = x[((i + 1) * 1024) / n] - x[(i * 1024) / n]; a += Math.abs(d); b += d * d; } return [a, b]; }
/** The value of a put with the strike 5 for each of the six decisions (stop or not), on a tree with the start 4, the factors 2 and 1/2 and the interest 1/4. @param {boolean[]} stop @returns {number[]} */
export function plan(stop) { const pay = (/** @type {number} */ S) => Math.max(5 - S, 0); let next = [0, 1, 2, 3].map((j) => pay(4 * 2 ** (3 - 2 * j))); const v = new Array(6).fill(0); for (let t = 2; t >= 0; t--) { const now = []; for (let j = 0; j <= t; j++) { const i = (t * (t + 1)) / 2 + j, go = 0.4 * (next[j] + next[j + 1]); now.push((v[i] = stop[i] ? pay(4 * 2 ** (t - 2 * j)) : go)); } next = now; } return v; }
/** The volatility for which the formula gives the price of a market that has the volatility 0.2 + s or 0.2 − s, each with the chance 1/2. @param {number} K @param {number} s */
export function implied(K, s) { const p = (call(100, K, 0.2 + s, 1)[0] + call(100, K, 0.2 - s, 1)[0]) / 2; let a = 0.01, b = 1; for (let i = 0; i < 50; i++) { const m = (a + b) / 2; if (call(100, K, m, 1)[0] < p) a = m; else b = m; } return (a + b) / 2; }

const ROUGH = 3, TIMES = [4, 16, 64, 256, 1024], TRADES = [1, 4, 16, 64, 256];

// ---- figures ----

/** @type {Record<string, { height: number, last?: number, desc: string, draw: (fig: any) => void }>} */
export const FIGURES = {
  // Copy a contract with shares and cash.
  copy: {
    height: 324,
    desc: 'To the right the price of the share at the end, upwards the money. The orange points are what the contract pays. The blue line is what the shares and the cash are worth.',
    draw(fig) {
      const C = plot(fig, 290, 118, 540, 210, [72, 128], [-17, 44], 46, 20), s = ['s', 'c'].map((x, i) => fig.control(`cp-${x}`, [0, 0][i])), o = ['s', 'c'].map((x) => fig.control(`cp-${x}-v`)); let k = 'call', n = 'two'; const D = () => +s[0].value / 10, B = () => 10 * +s[1].value, pay = (/** @type {number} */ S) => Math.max(k === 'call' ? S - 100 : 100 - S, 0), W = (/** @type {number} */ S) => D() * S + B(), E = () => (n === 'two' ? [80, 120] : [80, 100, 120]), ok = () => E().every((S) => near(W(S), pay(S))), change = () => { goals.update(); draw(); }, a = fig.choice('cp-k', () => k, (/** @type {string} */ v) => { k = v; change(); }), b = fig.choice('cp-n', () => n, (/** @type {string} */ v) => { n = v; change(); }); for (const i of s) i.addEventListener('input', change);
      function draw() {
        fig.clear(); a(); b(); o[0].textContent = num(D()); o[1].textContent = num(B()); C.frame([], [20]); C.line([[72, 0], [128, 0]], { stroke: paint('mute'), 'stroke-width': 1.2 }); const p = Array.from({ length: 113 }, (_, i) => /** @type {Pt} */ ([72 + i / 2, W(72 + i / 2)])).filter((q) => q[1] > -15 && q[1] < 33); if (p.length > 1) C.line([p[0], p[p.length - 1]], { stroke: paint('blue'), 'stroke-width': 3 });
        for (const S of E()) { C.dot([S, pay(S)], 7, paint('orange')); C.small([S, -17], `at ${S}`, 0, -7); } C.names('', 'money at the end', [0, 20]); fig.write(290, 258, `copy: ${E().map((S) => num(W(S))).join(', ')}   contract: ${E().map(pay).join(', ')}`, mid(ok() ? 'green' : 'ink')); fig.write(290, 282, `it costs now: ${num(D())} · 100 ${B() < 0 ? '−' : '+'} ${num(Math.abs(B()))} = ${num(100 * D() + B())}`, mid('blue')); fig.write(290, 306, ok() ? 'this is a copy of the contract' : 'this is not yet a copy', mid(ok() ? 'green' : 'pink'));
      }
      const start = (/** @type {string} */ x, /** @type {string} */ y, /** @type {number} */ d, /** @type {number} */ c) => () => { k = x; n = y; s[0].value = d; s[1].value = c; };
      const goals = fig.goals({
        state: () => [k, n, D(), B()],
        targets: [
          { goal: 'The share has two possible prices. Copy the call.', setup: start('call', 'two', 0, 0), check: () => (k !== 'call' ? 'this is the put.' : n !== 'two' ? 'there are three possible prices.' : ok() || 'the blue line misses an orange point.'), hint: 'Between $80$ and $120$ the line must rise from $0$ to $20$.', why: 'Half a share and a debt of $40$. This costs $10$ now. So the call must cost $10$: at each other price somebody could make money without any risk.' },
          { goal: 'Now copy the put.', setup: start('put', 'two', 5, -4), check: () => (k !== 'put' ? 'this is the call.' : n !== 'two' ? 'there are three possible prices.' : ok() || 'the blue line misses an orange point.'), hint: 'The line must fall. One can also owe shares: then their number is negative.', why: 'One owes half a share and holds $60$ in cash. This also costs $10$.' },
          { goal: 'The share can also stay at $100$. Copy the call.', setup: start('call', 'three', 5, -4), impossible: true, check: () => (k !== 'call' ? 'this is the put.' : n !== 'three' ? 'there are only two possible prices.' : ok() || 'the blue line misses an orange point.'), why: 'The three points of the call do not lie on a line. With one share and cash one can only copy lines. So here no copy exists, and the argument for the price fails. Section 3 says what is left of it.' },
        ],
        onSelect: () => draw(),
      });
      draw();
    },
  },
  // The formula of Black and Scholes.
  price: {
    height: 324,
    desc: 'To the right the price of the share now, upwards the price of the call with the strike 100. The orange line is what the call pays at the end.',
    draw(fig) {
      const C = plot(fig, 290, 118, 540, 210, [50, 150], [-21, 68], 46, 20), s = ['s', 'v', 't'].map((x, i) => fig.control(`pr-${x}`, [100, 20, 4][i])), o = ['s', 'v', 't'].map((x) => fig.control(`pr-${x}-v`)), S = () => +s[0].value, v = () => +s[1].value / 100, T = () => +s[2].value / 4, p = () => call(S(), 100, v(), T())[0], change = () => { goals.update(); draw(); }; for (const i of s) i.addEventListener('input', change);
      function draw() {
        fig.clear(); o[0].textContent = num(S()); o[1].textContent = `${num(100 * v())} %`; o[2].textContent = num(T()); C.frame([], [20, 40]); C.line([[50, 0], [150, 0]], { stroke: paint('mute'), 'stroke-width': 1.2 }); C.line([[50, 0], [100, 0], [150, 50]], { stroke: paint('orange'), 'stroke-width': 2, 'stroke-dasharray': '6 4' }); C.graph((/** @type {number} */ x) => call(x, 100, v(), T())[0], { stroke: paint('blue'), 'stroke-width': 3 }); C.dot([S(), p()], 7, paint('yellow')); C.names('share now', 'price', [0, 20, 40]);
        fig.write(290, 258, `price of the call: ${num(p())}`, mid('blue')); fig.write(290, 282, `if one could use it now: ${num(Math.max(S() - 100, 0))}`, mid('orange')); fig.write(290, 306, `the copy holds ${num(call(S(), 100, v(), T())[1])} shares`, mid('yellow'));
      }
      const start = (/** @type {number} */ x, /** @type {number} */ y, /** @type {number} */ z) => () => [x, y, z].forEach((q, i) => { s[i].value = q; });
      const goals = fig.goals({
        state: () => [S(), v(), T()],
        targets: [
          { goal: 'The share stands at $100$, and the time is $1$ year. In the market the call costs about $12$. Which volatility belongs to this price? (Up to $0.2$ in the price.)', setup: start(100, 20, 4), check: () => (S() !== 100 ? 'the share does not stand at $100$.' : T() !== 1 ? 'the time is not $1$.' : near(p(), 12, 0.2) || `the price is $${tex(p())}$.`), hint: 'A larger volatility makes the call dearer.', why: 'At $30\\,\\%$ the price is $11.92$. In practice one goes this way: the price is known, and one computes the volatility. It is called the <em>implied volatility</em>.' },
          { goal: 'The share stands at $100$, with the volatility $20\\,\\%$. Find the time for which the call costs twice as much as for a quarter of a year.', setup: start(100, 20, 1), check: () => (S() !== 100 ? 'the share does not stand at $100$.' : v() !== 0.2 ? 'this is another volatility.' : near(p() / call(100, 100, 0.2, 0.25)[0], 2, 0.01) || `the price is $${tex(p())}$. For a quarter it is $3.99$.`), hint: 'Twice the time is not enough.', why: 'It needs four times the time. For a share at the strike the price is about $0.4\\,S\\sigma\\sqrt T$, as we see below. Chance grows like the root of the time.' },
          { goal: 'Find a call that costs less than what it would pay at once.', setup: start(120, 10, 1), impossible: true, check: () => p() < Math.max(S() - 100, 0) - 1e-4 || 'the blue curve lies above the orange line.', why: 'The call can only gain more if the share goes up, but it cannot lose more than its price if it goes down. So waiting never has a negative value here.' },
        ],
        onSelect: () => draw(),
      });
      draw();
    },
  },
  // Forty copies with few or many trades.
  hedge: {
    height: 324,
    desc: 'Forty points, one for each path of the share. The height is the money that is left at the end after the call has been paid.',
    draw(fig) {
      const C = plot(fig, 290, 118, 540, 210, [0, 41], [-29, 23], 52, 14), s = fig.control('he-n', 1), o = fig.control('he-n-v'); let k = '0'; const n = () => TRADES[+s.value], M = new Map(), get = () => { const q = `${k}/${n()}`; if (!M.has(q)) M.set(q, copies(n(), +k / 100)); return M.get(q); }, big = () => Math.max(...get().map(Math.abs)), avg = () => get().reduce((/** @type {number} */ a, /** @type {number} */ b) => a + b, 0) / 40, change = () => { goals.update(); draw(); }, show = fig.choice('he-m', () => k, (/** @type {string} */ v) => { k = v; change(); }); s.addEventListener('input', change);
      function draw() {
        fig.clear(); show(); o.textContent = String(n()); C.frame([], [-10, 10]); C.line([[0, 0], [41, 0]], { stroke: paint('mute'), 'stroke-width': 1.5 }); get().forEach((/** @type {number} */ x, /** @type {number} */ i) => { if (x > -23 && x < 17) C.dot([i + 1, x], 3.5, paint(x >= 0 ? 'green' : 'pink')); }); C.names('', 'money left', [-20, -10, 0, 10]); const out = get().filter((/** @type {number} */ x) => x <= -23 || x >= 17).length;
        fig.write(290, 258, `mean of the 40 paths: ${num(avg())}`, mid('ink')); fig.write(290, 282, `largest error: ${num(big())}`, mid('pink')); fig.write(290, 306, out ? `${out} points lie outside the picture` : 'the call was sold for 7.97', mid('mute'));
      }
      const start = (/** @type {string} */ v, /** @type {number} */ x) => () => { k = v; s.value = x; };
      const goals = fig.goals({
        state: () => [k, n()],
        targets: [
          { goal: 'Trade so often that the error is less than $2$ on all $40$ paths.', setup: start('0', 1), check: () => big() < 2 || `the largest error is $${tex(big())}$.`, hint: 'Each new trade adjusts the number of shares to the new price.', why: 'The error becomes smaller like one over the root of the number of trades. If one could trade without a break, it would be $0$.' },
          { goal: 'Trade only once, at the start. The share has the drift $+20\\,\\%$. Look at the mean, and then make it nearly $0$ (at most $0.5$) without changing the drift.', setup: start('20', 0), check: () => (k !== '20' ? 'you have changed the drift.' : Math.abs(avg()) <= 0.5 || `the mean is $${tex(avg())}$.`), hint: 'Trade more often.', why: 'With many trades the drift does not matter any more. The one who copies does not need to know whether the share will go up.' },
          { goal: 'Trade $256$ times. Find a drift for which the money left has a mean of more than $1$ or less than $-1$.', setup: start('0', 4), impossible: true, check: () => (n() !== 256 ? 'this is another number of trades.' : Math.abs(avg()) > 1 || `the mean is $${tex(avg())}$.`), why: 'The copy works path by path. It does not matter which paths are likely. This is why $\\mu$ does not appear in the formula.' },
        ],
        onSelect: () => draw(),
      });
      draw();
    },
  },
  // Three outcomes and many fair chances.
  fair: {
    height: 324,
    desc: 'Three bars at the possible prices 80, 100 and 125 of the share. Their heights are chances for which the share has the mean 100.',
    draw(fig) {
      const C = plot(fig, 290, 118, 540, 210, [70, 135], [-0.42, 1.35], 46, 20), s = fig.control('fa-q', 4), o = fig.control('fa-q-v'); let k = 'call'; const q = () => +s.value / 45, Q = () => [1.25 * q(), 1 - 2.25 * q(), q()], P = [80, 100, 125], F = /** @type {Record<string, number[]>} */ ({ call: [0, 0, 25], put: [20, 0, 0], fwd: [-20, 0, 25] }), value = () => Q().reduce((a, x, i) => a + x * F[k][i], 0), change = () => { goals.update(); draw(); }, show = fig.choice('fa-k', () => k, (/** @type {string} */ v) => { k = v; change(); }); s.addEventListener('input', change);
      function draw() {
        fig.clear(); show(); o.textContent = num(q(), 3); C.frame([], [0.5, 1]); C.line([[70, 0], [135, 0]], { stroke: paint('mute'), 'stroke-width': 1.2 }); Q().forEach((x, i) => { C.line([[P[i], 0], [P[i], x]], { stroke: paint('blue'), 'stroke-width': 26, 'stroke-linecap': 'butt' }); C.small([P[i], -0.42], `at ${P[i]}`, 0, -7); }); C.names('', 'chance', [0, 0.5, 1]);
        fig.write(290, 258, `chances: ${Q().map((x) => num(x, 3)).join(', ')}`, mid('blue')); fig.write(290, 282, `the contract pays ${F[k].map((x) => num(x)).join(', ')}`, mid('orange')); fig.write(290, 306, `its mean: ${num(value())}`, mid('green'));
      }
      const start = (/** @type {string} */ v, /** @type {number} */ x) => () => { k = v; s.value = x; };
      const goals = fig.goals({
        state: () => [k, q()],
        targets: [
          { goal: 'Find fair chances for which the call has the mean $5$.', setup: start('call', 4), check: () => (k !== 'call' ? 'this is another contract.' : near(value(), 5) || `the mean is $${tex(value())}$.`), hint: 'The slider $q$ is the chance of the price $125$. Only this price pays something, namely $25$.', why: 'The chance of $125$ must be $\\frac15$. But other fair chances give other prices. All of them are free of a sure gain, and the market must choose.' },
          { goal: 'Find a contract whose mean is the same for all fair chances.', setup: start('put', 6), check: () => k === 'fwd' || 'move the slider: the mean changes.', hint: 'Which contract is a line in the price of the share?', why: 'It pays $S-100$. One can copy it: one share and a debt of $100$, which costs $0$ now. Exactly the contracts with a copy have only one fair price.' },
          { goal: 'Find fair chances for which the call has a mean above $12$.', setup: start('call', 15), impossible: true, check: () => (k !== 'call' ? 'this is another contract.' : value() > 12 || `the mean is $${tex(value())}$.`), why: 'The chance of $125$ is at most $\\frac49$, or the chance of $100$ would be negative. So the mean is at most $\\frac{100}9=11.1$. If the call costs more, one can sell it, hold $\\frac59$ of a share and never lose.' },
        ],
        onSelect: () => draw(),
      });
      draw();
    },
  },
  // How much to invest.
  share: {
    height: 324,
    desc: 'To the right the part of the money that is in shares, upwards the yearly rate that this mixture is worth to the investor.',
    draw(fig) {
      const C = plot(fig, 290, 118, 540, 210, [0, 4], [-12, 12], 46, 20), s = ['p', 'g'].map((x, i) => fig.control(`sh-${x}`, [4, 6][i])), o = ['p', 'g'].map((x) => fig.control(`sh-${x}-v`)), p = () => +s[0].value / 8, g = () => +s[1].value / 2, f = (/** @type {number} */ x) => 2 + 6 * x - 2 * g() * x * x, change = () => { goals.update(); draw(); }; for (const i of s) i.addEventListener('input', change);
      function draw() {
        fig.clear(); o[0].textContent = `${num(100 * p(), 1)} %`; o[1].textContent = num(g()); C.frame([], [-5, 5]); C.line([[0, 0], [4, 0]], { stroke: paint('mute'), 'stroke-width': 1.2 }); C.line([[0, 2], [4, 2]], { stroke: paint('orange'), 'stroke-width': 1.5, 'stroke-dasharray': '6 4' }); const r = Array.from({ length: 321 }, (_, i) => /** @type {Pt} */ ([i / 80, f(i / 80)])).filter((z) => z[1] > -7); C.line(r, { stroke: paint('blue'), 'stroke-width': 3 }); if (f(p()) > -7) C.dot([p(), f(p())], 7, paint('yellow')); C.names('part in shares', 'worth in %', [-5, 0, 5]);
        fig.write(290, 258, `this mixture is worth ${num(f(p()))} % a year`, mid('blue')); fig.write(290, 282, 'orange: cash only, 2 % a year', mid('orange')); fig.write(290, 306, p() > 1 ? `borrowed: ${num(100 * p() - 100, 1)} % of the investor’s money` : `in cash: ${num(100 - 100 * p(), 1)} %`, mid('mute'));
      }
      const start = (/** @type {number} */ x, /** @type {number} */ y) => () => { s[0].value = x; s[1].value = y; }, best = () => near(f(p()), 2 + 9 / (2 * g()));
      const goals = fig.goals({
        state: () => [p(), g()],
        targets: [
          { goal: 'An investor has $\\gamma=3$. Find the best part in shares.', setup: start(10, 6), check: () => (g() !== 3 ? 'this is another $\\gamma$.' : best() || 'another part is worth more.'), hint: 'Look for the top of the curve.', why: 'Half of the money. The formula of the theorem below gives $\\frac{0.06}{3\\cdot0.04}=\\frac12$.' },
          { goal: 'Find an investor for whom the best is to borrow half as much as their own money and to buy shares for all of it.', setup: start(4, 6), check: () => (p() !== 1.5 ? 'the part in shares must be $150\\,\\%$.' : best() || 'for this investor another part is worth more.'), hint: 'Someone who fears risk less.', why: 'With $\\gamma=1$. This investor makes the money grow as fast as possible in the long run. Most people have a larger $\\gamma$.' },
          { goal: 'Take $\\gamma=1$. Put more than $300\\,\\%$ into shares and do better than with cash only.', setup: start(28, 2), impossible: true, check: () => (g() !== 1 ? 'this is another $\\gamma$.' : p() <= 3 ? 'this is not more than $300\\,\\%$.' : f(p()) > 2 + 1e-9 || `this is worth only $${tex(f(p()))}\\,\\%$.`), why: 'At twice the best part the gain is gone, and beyond it one is worse off than with cash. The share still rises on average. But who bets too much loses in the long run.' },
        ],
        onSelect: () => draw(),
      });
      draw();
    },
  },
  // Decide backwards on a tree.
  tree: {
    height: 290, last: 238,
    desc: 'A tree. The share starts at 4 and is doubled or halved in each of three steps. The number at a point is the price of the share. At a green point the plan says stop.',
    draw(fig) {
      const V = view(fig, 145, 140, 60, [0, 0], 2.15, 2.15), at = (/** @type {number} */ t, /** @type {number} */ j) => /** @type {Pt} */ ([-1.65 + 1.1 * t, 0.59 * (t - 2 * j)]), Q = (/** @type {Pt} */ z, w = 0.36, h = 0.25) => /** @type {Pt[]} */ ([[z[0] - w, z[1] - h], [z[0] + w, z[1] - h], [z[0] + w, z[1] + h], [z[0] - w, z[1] + h]]); let stop = new Array(6).fill(false), last = 0; const S = (/** @type {number} */ t, /** @type {number} */ j) => 4 * 2 ** (t - 2 * j), change = () => { goals.update(); draw(); };
      function draw() {
        fig.clear(); V.region([[-2.15, -2.15], [2.15, -2.15], [2.15, 2.15], [-2.15, 2.15]], { fill: 'var(--inset)', stroke: paint('line') }); for (let t = 0; t < 3; t++) for (let j = 0; j <= t; j++) for (const d of [0, 1]) V.path([at(t, j), at(t + 1, j + d)], { stroke: paint('mute'), 'stroke-width': 1.3 });
        const v = plan(stop); for (let t = 0; t <= 3; t++) for (let j = 0; j <= t; j++) { const i = (t * (t + 1)) / 2 + j, z = at(t, j), on = t < 3 && stop[i], c = t === 3 ? 'mute' : on ? 'green' : 'blue'; V.region(Q(z), { fill: 'var(--panel)', stroke: 'none' }); V.region(Q(z), { fill: wash(c, 22), stroke: paint(c), 'stroke-width': i === last && t < 3 ? 3 : 1.5 }); V.P.text(V.at(z), num(S(t, j)), { ...THICK, fill: paint('ink') }, 0, 5); if (t < 3) V.P.tap(`n${i}`, `time ${t}, price ${S(t, j)}, ${on ? 'stop' : 'go on'}`, on, Q(z), () => { stop[i] = !stop[i]; last = i; change(); }); }
        const l = lines(fig, 312), t = last === 0 ? 0 : last < 3 ? 1 : 2, j = last - (t * (t + 1)) / 2, go = [...stop]; go[last] = false; l(46, `worth of the plan: ${num(v[0], 3)}`, bold('green')); l(94, `last pressed: price ${num(S(t, j))}`); l(118, `stop there: ${num(Math.max(5 - S(t, j), 0))}`); l(142, `go on there: ${num(plan(go)[last], 3)}`); l(190, 'green: stop, blue: go on'); l(214, 'at the end one gets 5 − price'); l(238, 'or nothing');
      }
      const start = (/** @type {number[]} */ a) => () => { stop = Array.from({ length: 6 }, (_, i) => a.includes(i)); last = a[0] ?? 0; };
      const goals = fig.goals({
        state: () => stop,
        targets: [
          { goal: 'Find the best plan.', setup: start([]), check: () => plan(stop)[0] > 1.392 - 1e-9 || `this plan is worth $${tex(plan(stop)[0], 3)}$, and more is possible.`, hint: 'Begin on the right. At each point compare to stop and to go on.', why: 'It is best to stop at the price $2$ after one step, and at the price $1$ if one comes there. At the price $4$ one goes on, although stopping would pay $1$.' },
          { goal: 'Find a plan that is worth less than never to stop.', setup: start([]), check: () => plan(stop)[0] < 0.864 - 1e-9 || `this plan is worth $${tex(plan(stop)[0], 3)}$. Never to stop is worth $0.864$.`, hint: 'Stop where it pays little or nothing.', why: 'The right to stop is worth something only if it is used well. So the price of the contract is the worth of the <em>best</em> plan.' },
          { goal: 'Find a plan that is worth more than $1.4$.', setup: start([2]), impossible: true, check: () => plan(stop)[0] > 1.4 || `this plan is worth $${tex(plan(stop)[0], 3)}$.`, why: 'If one takes the better choice at each point, from the end back to the start, one gets $1.392$. No plan can beat this at any point, as one sees step by step from the right.' },
        ],
        onSelect: () => draw(),
      });
      draw();
    },
  },
  // Steps along a rough path.
  rough: {
    height: 324,
    desc: 'A path from the time 0 to the time 1. The orange line joins the points at equal steps of time.',
    draw(fig) {
      const C = plot(fig, 290, 118, 540, 210, [0, 1], [-1.75, 1.95], 46, 20), s = fig.control('ro-n', 0), o = fig.control('ro-n-v'), X = /** @type {Record<string, number[]>} */ ({ rough: path('rough'), smooth: path('smooth') }); let k = 'rough'; const n = () => TIMES[+s.value], sum = () => steps(X[k], n()), change = () => { goals.update(); draw(); }, show = fig.choice('ro-k', () => k, (/** @type {string} */ v) => { k = v; change(); }); s.addEventListener('input', change);
      function draw() {
        fig.clear(); show(); o.textContent = String(n()); C.frame([], [-1, 1]); C.line([[0, 0], [1, 0]], { stroke: paint('mute'), 'stroke-width': 1.2 }); C.line(X[k].filter((_, i) => i % 2 === 0).map((y, i) => /** @type {Pt} */ ([i / 512, y])), { stroke: paint('blue'), 'stroke-width': 1 }); C.line(Array.from({ length: Math.min(n(), 256) + 1 }, (_, i) => /** @type {Pt} */ ([i / Math.min(n(), 256), X[k][(i * 1024) / Math.min(n(), 256)]])), { stroke: paint('orange'), 'stroke-width': 2 }); C.names('time', 'value', [-1, 0, 1]);
        const [a, b] = sum(); fig.write(290, 258, `length of all steps together: ${num(a)}`, mid('orange')); fig.write(290, 282, `their squares together: ${num(b, 4)}`, mid('green')); fig.write(290, 306, `${n()} steps of time`, mid('mute'));
      }
      const start = (/** @type {string} */ v, /** @type {number} */ x) => () => { k = v; s.value = x; };
      const goals = fig.goals({
        state: () => [k, n()],
        targets: [
          { goal: 'Take the rough path. Choose the steps so that the squares together are between $0.95$ and $1.05$.', setup: start('rough', 0), check: () => (k !== 'rough' ? 'this is the smooth path.' : Math.abs(sum()[1] - 1) < 0.05 || `they are $${tex(sum()[1], 3)}$.`), hint: 'Use many small steps.', why: 'For very small steps the sum of the squares is close to the time, here $1$, though not every refinement brings it closer. This holds for almost every path of Brown. It is written $(dB)^2=dt$.' },
          { goal: 'Take the smooth path. Make the sum of the squares smaller than $0.02$.', setup: start('smooth', 1), check: () => (k !== 'smooth' ? 'this is the rough path.' : sum()[1] < 0.02 || `it is $${tex(sum()[1], 3)}$.`), hint: 'Again use small steps.', why: 'For a smooth path a step of the time $h$ has the length of about $h$, and its square $h^2$. There are $\\frac1h$ of them, so the sum goes to $0$. This is why the squares do not appear in ordinary calculus.' },
          { goal: 'Take the rough path. Choose more than $4$ steps, so that all steps together become shorter than with $4$.', setup: start('rough', 1), impossible: true, check: () => (k !== 'rough' ? 'this is the smooth path.' : n() === 4 ? 'these are $4$ steps.' : sum()[0] < steps(X.rough, 4)[0] || `the length is $${tex(sum()[0])}$, and with $4$ steps it was $${tex(steps(X.rough, 4)[0])}$.`), why: 'A way with more stops in between is never shorter. For the smooth path the lengths come to an end. For a path of Brown they grow without end.' },
        ],
        onSelect: () => draw(),
      });
      draw();
    },
  },
  // A smile from two volatilities.
  smile: {
    height: 324,
    desc: 'To the right the strike, upwards the volatility that the formula needs for the price in the market. The dashed line is at 20 percent.',
    draw(fig) {
      const C = plot(fig, 290, 118, 540, 210, [60, 150], [12, 38], 46, 20), s = ['s', 'k'].map((x, i) => fig.control(`sm-${x}`, [10, 100][i])), o = ['s', 'k'].map((x) => fig.control(`sm-${x}-v`)), d = () => +s[0].value / 100, K = () => +s[1].value, M = new Map(), get = () => { const q = `${d()}`; if (!M.has(q)) M.set(q, Array.from({ length: 46 }, (_, i) => /** @type {Pt} */ ([60 + 2 * i, 100 * implied(60 + 2 * i, d())]))); return M.get(q); }, now = () => 100 * implied(K(), d()), change = () => { goals.update(); draw(); }; for (const i of s) i.addEventListener('input', change);
      function draw() {
        fig.clear(); o[0].textContent = `${num(100 * d())} %`; o[1].textContent = num(K()); C.frame([], [20, 30]); C.line([[60, 20], [150, 20]], { stroke: paint('mute'), 'stroke-width': 1.5, 'stroke-dasharray': '6 4' }); C.path(get(), { stroke: paint('blue'), 'stroke-width': 3 }); C.dot([K(), now()], 7, paint('yellow')); C.names('strike', 'in %', [20, 30]);
        fig.write(290, 258, `true volatility: ${num(20 - 100 * d())} % or ${num(20 + 100 * d())} %`, mid('ink')); fig.write(290, 282, `strike ${num(K())}: the formula needs ${num(now(), 1)} %`, mid('yellow')); fig.write(290, 306, d() ? 'the formula cannot be right for all strikes' : 'one volatility fits all strikes', mid(d() ? 'pink' : 'green'));
      }
      const start = (/** @type {number} */ x, /** @type {number} */ y) => () => { s[0].value = x; s[1].value = y; };
      const goals = fig.goals({
        state: () => [d(), K()],
        targets: [
          { goal: 'Find a market in which one volatility fits all strikes.', setup: start(10, 100), check: () => d() === 0 || 'the curve is not flat.', hint: 'When would the formula be exactly right?', why: 'Only if the volatility is known. Then the formula is right, and the curve is flat. Before the crash of October 1987 the curves in the markets were almost flat. Since then they are not.' },
          { goal: 'Take $10\\,\\%$ of uncertainty. Find a strike for which the formula needs more than $24\\,\\%$.', setup: start(10, 100), check: () => (d() !== 0.1 ? 'this is another uncertainty.' : now() > 24 || `it needs $${tex(now(), 1)}\\,\\%$.`), hint: 'Go far away from $100$.', why: 'Only the case with the large volatility can bring the share so far. So these contracts are dearer than the formula with $20\\,\\%$ says. Great changes are more frequent than in the model.' },
          { goal: 'Find an uncertainty for which the formula needs more volatility at the strike $100$ than at $150$.', setup: start(5, 100), impossible: true, check: () => 100 * implied(100, d()) > 100 * implied(150, d()) + 1e-3 || `at $100$ it needs $${tex(100 * implied(100, d()), 1)}\\,\\%$, and at $150$ $${tex(100 * implied(150, d()), 1)}\\,\\%$.`, why: 'A mixture of two volatilities always gives a smile, low in the middle and high at the ends. In the markets for shares the left side is higher. For this one needs more: jumps, or a volatility that rises when the share falls.' },
        ],
        onSelect: () => draw(),
      });
      draw();
    },
  },
};
