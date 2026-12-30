// ABOUTME: The figures of the partial differential equations page: what each one draws, its controls and its goals.
// ABOUTME: The build runs them for the static forms, js/figures/pde-planes.mjs for the live figures.
//
// Each `draw(fig)` keeps its own state and draws the whole picture after each
// change; js/figures/plane-scene.mjs record() says what `fig` offers. `height`
// is that of the wide frame, `last` the lowest line of text a state can write.

import { num } from './plane-scene.mjs';

/** @typedef {[number, number]} Pt */

/**
 * A chart with its own scales on a plane without grid: the box [x0, x1] × [y0, y1], w × h pixels round the centre (cx, cy).
 * @param {any} fig @param {number} cx @param {number} cy @param {number} w @param {number} h @param {Pt} xs @param {Pt} ys
 */
function chart(fig, cx, cy, w, h, [x0, x1], [y0, y1]) {
  const P = fig.plane(cx, cy, 1, w / 2, h / 2, true), at = (/** @type {Pt} */ [x, y]) => /** @type {Pt} */ ([w * ((x - x0) / (x1 - x0) - 0.5), h * ((y - y0) / (y1 - y0) - 0.5)]);
  const line = (/** @type {Pt[]} */ zs, /** @type {any} */ style) => P.path(zs.map(at), style);
  return {
    at, line,
    /** The frame, the axis y = 0 and the marks on both sides. @param {number[]} xt @param {number[]} yt */
    frame(xt, yt) {
      P.path([[-w / 2, -h / 2], [w / 2, -h / 2], [w / 2, h / 2], [-w / 2, h / 2]], { close: 1, fill: 'var(--inset)', stroke: 'var(--line)' });
      for (const x of xt) line([[x, y0], [x, y1]], { stroke: 'var(--line)', 'stroke-width': 0.7 });
      for (const y of yt) line([[x0, y], [x1, y]], { stroke: y ? 'var(--line)' : 'var(--mute)', 'stroke-width': y ? 0.7 : 1 });
      for (const y of yt) if (y) P.text(at([x0, y]), num(y), { fill: 'var(--mute)', 'font-size': 13 }, 14, 5);
    },
    graph(/** @type {(x: number) => number} */ f, /** @type {any} */ style, n = 240) { line(Array.from({ length: n + 1 }, (_, i) => { const x = x0 + ((x1 - x0) * i) / n; return [x, f(x)]; }), style); },
    dot: (/** @type {Pt} */ z, /** @type {number} */ r, /** @type {string} */ fill) => P.dot(at(z), r, fill),
    text: (/** @type {Pt} */ z, /** @type {string} */ s, /** @type {any} */ style, dx = 0, dy = 0) => P.text(at(z), s, style, dx, dy),
  };
}

const START = { 'text-anchor': 'start' }, BOLD = { ...START, 'font-weight': 700 }, MUTE = { ...START, fill: 'var(--mute)' };
/** Lines of text beside a figure from the pixel x on. @param {any} fig @param {number} x */
const lines = (fig, x) => (/** @type {number} */ y, /** @type {string} */ s, /** @type {any} */ style = START) => fig.write(x, y, s, style);

/** 1 − erf(x): a power series near 0, a continued fraction further out, where the values are tiny. @param {number} x */
export function erfc(x) {
  if (x < 0) return 2 - erfc(-x);
  if (x < 2) { let s = x, t = x; for (let n = 1; n < 60; n++) { t *= (-x * x) / n; s += t / (2 * n + 1); } return 1 - (2 / Math.sqrt(Math.PI)) * s; }
  let f = 0;
  for (let k = 60; k > 0; k--) f = k / 2 / (x + f);
  return Math.exp(-x * x) / Math.sqrt(Math.PI) / (x + f);
}
/** The solution of u_t = u_xx on the line that starts as 1 on [a, b] and 0 elsewhere. @param {number} x @param {number} t @param {number} a @param {number} b */
export function boxHeat(x, t, a, b) {
  if (t <= 0) return x >= a && x <= b ? 1 : 0;
  const s = 2 * Math.sqrt(t);
  return x > b ? 0.5 * (erfc((x - b) / s) - erfc((x - a) / s)) : x < a ? 0.5 * (erfc((a - x) / s) - erfc((b - x) / s)) : 1 - 0.5 * (erfc((x - a) / s) + erfc((b - x) / s));
}
/** A small number for a reader, as 3.1 · 10^{−7}. @param {number} v */
export function small(v) {
  if (!v) return '0';
  if (v < 1e-99) return 'less than 10^{−99}';
  if (v >= 0.01) return num(v, 3);
  const e = Math.floor(Math.log10(v));
  return `${(v / 10 ** e).toFixed(1)} · 10^{−${-e}}`;
}

/** Characteristic slopes of u_xx + 2b u_xy + c u_yy: the roots m of m² − 2bm + c = 0. @param {number} b @param {number} c */
export const slopes = (b, c) => { const d = b * b - c; return d < 0 ? [] : d === 0 ? [b] : [b + Math.sqrt(d), b - Math.sqrt(d)]; };

const hump = (/** @type {number} */ x) => Math.max(0, 1 - Math.abs(x));

/**
 * The wave with speed 1 that starts at rest from the hump on [-1, 1), and with `far` also from the one on [3, 4).
 * The right ends are left out: where two halves meet, only one of them counts.
 * @param {number} x @param {number} t @param {boolean} far
 */
export function twoHumps(x, t, far) {
  const f = (/** @type {number} */ s) => (s >= -1 && s < 1) || (far && s >= 3 && s < 4) ? 1 : 0;
  return 0.5 * (f(x - t) + f(x + t));
}

export const FIGURES = {
  // u_t + c u_x = 0: the value at (x, t) is found on the initial line, x - ct.
  transport: {
    height: 300,
    desc: 'The x–t plane with a point, the line through it along which u is constant, and the graph of the starting values below.',
    draw(fig) {
      const P = chart(fig, 160, 105, 290, 170, [-3, 3], [0, 3]), G = chart(fig, 160, 245, 290, 70, [-3, 3], [-0.15, 1.25]);
      let c = 1, x = 0, t = 1.5;
      const inp = fig.control('tr-x', 0), out = fig.control('tr-x-v'), int = fig.control('tr-t', 6), ont = fig.control('tr-t-v');
      const btn = fig.choice('tr-c', () => c, (v) => { c = +v; goals.update(); draw(); }), foot = () => x - c * t, u = () => hump(foot());
      const read = () => { x = inp.value / 4; t = int.value / 4; };
      inp.addEventListener('input', () => { read(); goals.update(); draw(); }); int.addEventListener('input', () => { read(); goals.update(); draw(); });
      function draw() {
        read(); btn(); fig.clear(); out.textContent = 'x = ' + num(x); ont.textContent = 't = ' + num(t);
        P.frame([-2, -1, 0, 1, 2], [0, 1, 2]); G.frame([-2, -1, 0, 1, 2], [0, 1]); for (const s of [-2, -1, 0, 1, 2]) G.text([s, -0.15], num(s), { fill: 'var(--mute)', 'font-size': 13 }, 0, 17);
        for (let s = -9; s <= 9; s++) P.line([[s, 0], [s + 3 * c, 3]], { stroke: 'var(--mute)', 'stroke-width': 1, 'stroke-dasharray': '3 4' });
        P.line([[foot(), 0], [x, t]], { stroke: 'var(--yellow)', 'stroke-width': 3 }); P.dot([x, t], 8, 'var(--yellow)'); P.dot([foot(), 0], 6, 'var(--green)');
        G.graph(hump, { stroke: 'var(--blue)', 'stroke-width': 2.5 }); G.dot([foot(), u()], 6, 'var(--green)');
        P.text([-3, 3], 't', { fill: 'var(--mute)' }, 12, 18); P.text([3, 0], 'x', { fill: 'var(--mute)' }, -12, -8);
        const w = lines(fig, 325); w(40, 'yellow: the point (x, t)'); w(64, 'line through it: u is constant'); w(88, 'green: where it meets t = 0'); w(130, 'x − ct = ' + num(foot())); w(158, 'u(x, t) = ' + num(u()), BOLD); w(230, 'blue: the starting values', { ...START, fill: 'var(--blue)' }); w(254, 'u(x, 0)', { ...START, fill: 'var(--blue)' });
      }
      const setup = () => { c = 1; inp.value = 0; int.value = 6; read(); };
      const goals = fig.goals({
        state: () => [c, x, t],
        targets: [
          { goal: 'Take $c=1$ and $t=2$. Find the $x$ where $u(x,2)=1$.', setup, check: () => c !== 1 ? 'here $c$ is not $1$.' : t !== 2 ? 'here $t$ is not $2$.' : u() === 1 || '$u=' + num(u()) + '$.', hint: 'The starting values are largest at $0$. Follow the line from there.', why: 'The line through $(0,0)$ reaches $x=2$ at $t=2$. The hump has moved to the right by $ct$ and kept its shape.' },
          { goal: 'Now take $c=-1$, and find a point with $t=2$ where $u=1$.', setup, check: () => c !== -1 ? 'here $c$ is not $-1$.' : t !== 2 ? 'here $t$ is not $2$.' : u() === 1 || '$u=' + num(u()) + '$.', hint: 'The lines lean the other way.', why: 'For $c=-1$ the solution is $u(x,t)=u(x+t,0)$. The hump moves to the left.' },
          { goal: 'Find a point where $u$ is larger than $1$.', setup, impossible: true, check: () => '$u=' + num(u()) + '$ here.', why: 'Every value of $u$ is a starting value, carried along a line. The starting values are at most $1$.' },
        ],
        onSelect: () => draw(),
      });
      draw();
    },
  },
  // u_xx + 2b u_xy + c u_yy: the type by the place of (b, c) and the characteristic directions.
  classify: {
    height: 304,
    desc: 'Left, the point (b, c) and the parabola c = b squared. Right, the characteristic directions of the equation.',
    draw(fig) {
      const P = fig.plane(145, 138, 52, 2.4), Q = fig.plane(425, 138, 52, 2.4);
      let z = [0.5, 1.5]; const type = () => { const d = z[0] ** 2 - z[1]; return d < 0 ? 'elliptic' : d ? 'hyperbolic' : 'parabolic'; };
      function draw() {
        fig.clear(); const par = Array.from({ length: 81 }, (_, i) => { const b = -2.4 + 0.06 * i; return [b, b * b]; });
        P.path([[-1.55, 2.4], ...par.filter(([b]) => Math.abs(b) < 1.55), [1.55, 2.4]], { fill: 'color-mix(in srgb, var(--green) 22%, transparent)', stroke: 'none', close: 1 }); P.path(par, { stroke: 'var(--pink)', 'stroke-width': 2.5 });
        P.text([0, 2], 'elliptic', { fill: 'color-mix(in srgb, var(--green) 60%, var(--ink))' }); P.text([1.05, -1.5], 'hyperbolic', { fill: 'var(--blue)' }); P.text([-1.4, 0.4], 'parabolic', { fill: 'var(--pink)' });
        P.drag('q', 'the point (b, c)', z, { ok: ([b, c]) => Math.abs(b) <= 2 && Math.abs(c) <= 2, say: (w) => 'b = ' + num(w[0]) + ', c = ' + num(w[1]) }, (w) => { z = w; goals.update(); draw(); });
        const m = slopes(z[0], z[1]);
        for (const k of m) for (let s = -14; s <= 14; s++) Q.path([[-3, s - 3 * k], [3, s + 3 * k]], { stroke: 'var(--blue)', 'stroke-width': s ? 1 : 3 });
        if (!m.length) Q.text([0, 0], 'no real directions', {}, 0, -10);
        fig.write(145, 286, 'b = ' + num(z[0]) + ', c = ' + num(z[1]) + ': ' + type(), { 'font-weight': 700 }); fig.write(425, 286, m.length ? 'slopes: ' + m.map((k) => num(k)).join(' and ') : 'characteristic directions: none', {});
      }
      const setup = () => { z = [0.5, 1.5]; };
      const goals = fig.goals({
        state: () => z,
        targets: [
          { goal: 'Make the equation parabolic, with $b\\ne0$.', setup, check: () => !z[0] ? 'here $b=0$.' : type() === 'parabolic' || 'the equation is ' + type() + '.', hint: 'The point has to lie on the pink curve.', why: 'On the curve $c=b^2$ the two roots coincide, and there is one family of characteristic lines. For $b=1$ the equation is $u_{xx}+2u_{xy}+u_{yy}=0$.' },
          { goal: 'Make the two characteristic directions perpendicular.', setup, check: () => { const m = slopes(z[0], z[1]); return m.length < 2 ? 'there are not two directions.' : Math.abs(m[0] * m[1] + 1) < 1e-9 || 'the product of the slopes is $' + num(m[0] * m[1]) + '$.'; }, hint: 'The product of the two slopes has to be $-1$. The product of the roots of $m^2-2bm+c$ is $c$.', why: 'This holds for $c=-1$ and every $b$. For $b=0$ it is the equation $u_{xx}-u_{yy}=0$, a wave equation with speed $1$.' },
          { goal: 'Make the equation elliptic with $c\\le0$.', setup, impossible: true, check: () => type() === 'elliptic' ? 'here $c\\gt0$.' : 'the equation is ' + type() + '.', why: 'Elliptic means $c\\gt b^2$, and $b^2\\ge0$. In the general form $a$ and $c$ must have the same sign.' },
        ],
        onSelect: () => draw(),
      });
      draw();
    },
  },
  // The heat equation on the line, starting from 1 on [-1, 1] and 0 elsewhere.
  heat: {
    height: 260,
    desc: 'The temperature along a line at time t, the starting temperature, and one marked place.',
    draw(fig) {
      const G = chart(fig, 165, 125, 310, 200, [-6, 6], [-0.08, 1.15]), T = [0, 0.05, 0.1, 0.25, 0.5, 1, 1.5, 2, 3, 4, 6, 8, 12, 16];
      const inp = fig.control('ht-t', 3), out = fig.control('ht-t-v'), inx = fig.control('ht-x', 6), oux = fig.control('ht-x-v');
      const t = () => T[+inp.value], x = () => inx.value / 2, u = () => boxHeat(x(), t(), -1, 1), mid = () => boxHeat(0, t(), -1, 1);
      for (const c of [inp, inx]) c.addEventListener('input', () => { goals.update(); draw(); });
      function draw() {
        fig.clear(); out.textContent = 't = ' + num(t()); oux.textContent = 'x = ' + num(x());
        G.frame([-4, -2, 0, 2, 4], [0, 0.5, 1]); for (const s of [-4, -2, 0, 2, 4]) G.text([s, -0.08], num(s), { fill: 'var(--mute)', 'font-size': 13 }, 0, 18);
        G.line([[-6, 0], [-1, 0], [-1, 1], [1, 1], [1, 0], [6, 0]], { stroke: 'var(--mute)', 'stroke-width': 2, 'stroke-dasharray': '5 4' });
        if (t()) G.graph((s) => boxHeat(s, t(), -1, 1), { stroke: 'var(--pink)', 'stroke-width': 3 });
        G.line([[x(), 0], [x(), 1.15]], { stroke: 'var(--yellow)', 'stroke-width': 1 }); G.dot([x(), u()], 7, 'var(--yellow)');
        const w = lines(fig, 345); w(44, 'dashed: temperature at t = 0'); w(68, 'pink: temperature at time t'); w(110, 'at the yellow point:'); w(134, 'u = ' + small(u()), BOLD); w(176, 'in the middle:'); w(200, 'u = ' + small(mid()), BOLD);
      }
      const at = (/** @type {number} */ i, /** @type {number} */ j) => () => { inp.value = i; inx.value = j; };
      const goals = fig.goals({
        state: () => [+inp.value, +inx.value],
        targets: [
          { goal: 'Cool the middle to less than $\\tfrac12$.', setup: at(3, 6), check: () => mid() < 0.5 || 'the middle still has temperature $' + mid().toFixed(2) + '$.', hint: 'Let more time pass.', why: 'The heat has spread out. The total amount, the area under the curve, is $2$ at every time.' },
          { goal: 'At $x=3$, get a temperature above $0.15$.', setup: at(3, 6), check: () => x() !== 3 ? 'this is not $x=3$.' : u() > 0.15 || (t() > 4 ? 'the temperature is falling again: ' : 'the temperature is ') + '$' + u().toFixed(3) + '$.', hint: 'Not too early and not too late.', why: 'First heat arrives from the middle. Later it moves on to places further out. In between the temperature has a maximum.' },
          { goal: 'Find a place and a time $t\\gt0$ where the temperature is exactly $0$.', setup: at(1, 6), impossible: true, check: () => t() ? 'the temperature is positive here.' : 'here $t=0$.', why: 'The solution is an average of the starting values with the weights $K_t(x-y)$, and all these weights are positive. So $u\\gt0$ everywhere as soon as $t\\gt0$, even if the value is very small.' },
        ],
        onSelect: () => draw(),
      });
      draw();
    },
  },
  // The one-dimensional wave equation with speed 1: the value at (x, t) from the data on [x - t, x + t].
  wave: {
    height: 280,
    desc: 'The x–t plane with a point, the triangle below it, and on the axis the interval where the starting data is not zero.',
    draw(fig) {
      const P = fig.plane(150, 140, 60, 2.4, 2.1, true), OFF = 1.75, at = ([x, t]) => [x, t - OFF];
      let z = [1, 1.5], kind = 'f'; const btn = fig.choice('wv-k', () => kind, (v) => { kind = v; goals.update(); draw(); });
      const f = (x) => (Math.abs(x) <= 0.5 ? 1 : 0), part = () => Math.max(0, Math.min(0.5, z[0] + z[1]) - Math.max(-0.5, z[0] - z[1]));
      const u = () => (kind === 'f' ? 0.5 * (f(z[0] - z[1]) + f(z[0] + z[1])) : 0.5 * part());
      function draw() {
        btn(); fig.clear(); P.path([[-2.4, -OFF], [2.4, -OFF], [2.4, 2.1], [-2.4, 2.1]], { close: 1, fill: 'var(--inset)', stroke: 'var(--line)' });
        for (let i = -2; i <= 2; i++) P.path([at([i, 0]), at([i, 4])], { stroke: 'var(--line)', 'stroke-width': 0.7 }); for (let j = 1; j <= 3; j++) { P.path([at([-3, j]), at([3, j])], { stroke: 'var(--line)', 'stroke-width': 0.7 }); P.text(at([-2.4, j]), num(j), { fill: 'var(--mute)', 'font-size': 13 }, 12, 5); }
        P.path([at([-0.5, 0]), at([0.5, 0])], { stroke: 'var(--blue)', 'stroke-width': 8 });
        P.path([at([z[0] - z[1], 0]), at(z), at([z[0] + z[1], 0])], { close: 1, fill: 'color-mix(in srgb, var(--yellow) 18%, transparent)', stroke: 'var(--yellow)', 'stroke-width': 2 });
        if (kind === 'f') for (const s of [-1, 1]) P.dot(at([z[0] + s * z[1], 0]), 6, 'var(--green)'); else if (part()) P.path([at([Math.max(-0.5, z[0] - z[1]), 0]), at([Math.min(0.5, z[0] + z[1]), 0])], { stroke: 'var(--green)', 'stroke-width': 8 });
        P.drag('z', 'the point (x, t)', at(z), { step: 0.25, ok: (w) => Math.abs(w[0]) <= 2 && w[1] + OFF >= 0 && w[1] + OFF <= 3.5, say: (w) => 'x = ' + num(w[0]) + ', t = ' + num(w[1] + OFF) }, (w) => { z = [w[0], w[1] + OFF]; goals.update(); draw(); });
        P.text([-2.4, 2.1], 't', { fill: 'var(--mute)' }, 12, 18); for (let i = -2; i <= 2; i++) P.text(at([i, 0]), num(i), { fill: 'var(--mute)', 'font-size': 13 }, 0, 19);
        const w = lines(fig, 318); w(40, 'x = ' + num(z[0]) + ', t = ' + num(z[1]), BOLD); w(76, kind === 'f' ? 'blue: here u starts with 1' : 'blue: here u_t starts with 1'); w(98, 'all other data is 0', START);
        w(134, kind === 'f' ? 'green: the two starting values' : 'green: the part of the blue'); w(156, kind === 'f' ? 'that u uses' : 'interval that u uses'); w(198, kind === 'f' ? 'u = half their sum = ' + num(u()) : 'u = half its length = ' + num(u(), 3), BOLD);
      }
      const start = (k) => () => { kind = k; z = [1, 1.5]; }, need = (k) => kind === k ? null : k === 'f' ? 'this goal is about the string that starts with a displacement.' : 'this goal is about the string that starts with a push.';
      const goals = fig.goals({
        state: () => [kind, z],
        targets: [
          { goal: 'Start with a displacement. At $x=2$, find a time when $u=\\tfrac12$.', setup: start('f'), check: () => need('f') || (z[0] !== 2 ? 'this is not $x=2$.' : u() === 0.5 || '$u=' + num(u()) + '$.'), hint: 'One corner of the triangle has to lie on the blue interval.', why: 'Half of the displacement moves to the right with speed $1$. It passes $x=2$ between $t=1.5$ and $t=2.5$. After that $u$ is $0$ again.' },
          { goal: 'Start with a push. Find a point with $t\\ge2$ where $u=\\tfrac12$.', setup: start('g'), check: () => need('g') || (z[1] < 2 ? 'here $t\\lt2$.' : u() === 0.5 || '$u=' + num(u(), 3) + '$.'), hint: 'The whole blue interval has to lie below the triangle.', why: 'From some time on the triangle contains the whole interval, and it stays so. A push moves the string by $\\tfrac12$ for ever. In one dimension a velocity leaves a trace.' },
          { goal: 'With either start, get $u\\ne0$ at $x=2$ before the time $t=1.5$.', setup: start('g'), impossible: true, check: () => z[0] !== 2 ? 'this is not $x=2$.' : z[1] >= 1.5 ? 'here $t\\ge1.5$.' : '$u=0$: the triangle does not reach the blue interval.', why: 'The point $x=2$ is at distance $1.5$ from the blue interval. Nothing travels faster than speed $1$.' },
        ],
        onSelect: () => draw(),
      });
      draw();
    },
  },
  // Wave and heat from the same start; a second box far away is switched on, and x = 0 is watched.
  compare: {
    height: 300,
    desc: 'Two charts with the same starting values, one for the wave equation and one for the heat equation, with and without a second hump far away.',
    draw(fig) {
      const W = chart(fig, 165, 78, 310, 100, [-5, 5], [-0.1, 1.2]), H = chart(fig, 165, 226, 310, 100, [-5, 5], [-0.1, 1.2]), inp = fig.control('cm-t', 1), out = fig.control('cm-t-v');
      let far = 'on'; const btn = fig.choice('cm-f', () => far, (v) => { far = v; goals.update(); draw(); }), t = () => inp.value / 4;
      inp.addEventListener('input', () => { goals.update(); draw(); });
      const wave = (x, on) => twoHumps(x, t(), on), heat = (x, on) => boxHeat(x, t(), -1, 1) + (on ? boxHeat(x, t(), 3, 4) : 0);
      const dw = () => wave(0, true) - wave(0, false), dh = () => (t() ? boxHeat(0, t(), 3, 4) : 0);
      function draw() {
        btn(); fig.clear(); out.textContent = 't = ' + num(t()); const on = far === 'on';
        for (const [C, u, color] of [[W, wave, 'var(--blue)'], [H, heat, 'var(--pink)']]) {
          C.frame([-4, -2, 0, 2, 4], [0, 1]); C.line([[-5, 0], [-1, 0], [-1, 1], [1, 1], [1, 0], ...(on ? [[3, 0], [3, 1], [4, 1], [4, 0]] : []), [5, 0]], { stroke: 'var(--mute)', 'stroke-dasharray': '5 4' });
          C.graph((x) => u(x, on), { stroke: color, 'stroke-width': 2.5 }, 500); C.dot([0, u(0, on)], 6, 'var(--yellow)');
        }
        for (const s of [-4, -2, 0, 2, 4]) H.text([s, -0.1], num(s), { fill: 'var(--mute)', 'font-size': 13 }, 0, 17);
        const w = lines(fig, 340); w(44, 'wave equation', { ...BOLD, fill: 'var(--blue)' }); w(72, 'effect of the far hump'); w(94, 'on u(0, t):'); w(118, small(dw()), BOLD); w(192, 'heat equation', { ...BOLD, fill: 'var(--pink)' }); w(220, 'effect of the far hump'); w(242, 'on u(0, t):'); w(266, small(dh()), BOLD); w(150, 'dashed: the start', MUTE);
      }
      const setup = () => { far = 'on'; inp.value = 1; };
      const goals = fig.goals({
        state: () => [far, +inp.value],
        targets: [
          { goal: 'Wave equation: find a time when the far hump has an effect at $x=0$.', setup, check: () => dw() > 0 || 'the effect is $0$ at this time.', hint: 'The hump begins at $x=3$, and the speed is $1$.', why: 'The hump needs the time $3$ to reach $x=0$. It is there from $t=3$ until $t=4$, when it has passed.' },
          { goal: 'Heat equation: find a time when the effect at $x=0$ is larger than $0.01$.', setup, check: () => dh() > 0.01 || 'the effect is still smaller.', hint: 'Look at the last number.', why: 'The effect is there from the beginning, but for small $t$ it is tiny: at $t=\\tfrac14$ about $10^{-5}$. In practice heat needs some time as well.' },
          { goal: 'Heat equation: find a time $t\\gt0$ when the effect at $x=0$ is exactly $0$.', setup, impossible: true, check: () => t() ? 'the effect is not $0$.' : 'here $t=0$.', why: 'By linearity the effect is itself a solution of the heat equation, with the far hump as start. It is positive everywhere for $t\\gt0$.' },
        ],
        onSelect: () => draw(),
      });
      draw();
    },
  },
  // The discrete Laplace equation on four inner cells: each is balanced if it is the mean of its four neighbours.
  laplace: {
    height: 290,
    desc: 'A square of four inner cells with given numbers round it. The reader changes the inner numbers.',
    draw(fig) {
      const P = fig.plane(145, 145, 62, 2, 2, true), C = [[-1, 0], [0, 0], [-1, -1], [0, -1]], EDGE = { top: [4, 0, 0, 0], both: [4, 4, 0, 0], ring: [4, 4, 4, 4] };
      let e = 'top', v = [0, 0, 0, 0], k = 0; const btn = fig.choice('lp-e', () => e, (s) => { e = s; goals.update(); draw(); });
      fig.press('lp-d', (d) => { v[k] = Math.max(-2, Math.min(6, v[k] + +d)); goals.update(); draw(); });
      const mean = (i) => { const [t, b, l, r] = EDGE[e]; return ((i < 2 ? t : v[i - 2]) + (i < 2 ? v[i + 2] : b) + (i % 2 ? v[i - 1] : l) + (i % 2 ? r : v[i + 1])) / 4; }, ok = (i) => Math.abs(mean(i) - v[i]) < 1e-9, all = () => v.every((_, i) => ok(i));
      function draw() {
        btn(); fig.clear(); const [t, b, l, r] = EDGE[e];
        const wall = (x, y, w, h, n) => { P.cell(x, y, w, h, 'color-mix(in srgb, var(--pink) ' + (12 + 14 * n) + '%, var(--blue))', 0.45); P.text([x + w / 2, y + h / 2], num(n), { 'font-weight': 700 }, 0, 5); };
        for (const x of [-1, 0]) { wall(x, 1, 0.98, 0.6, t); wall(x, -1.6, 0.98, 0.6, b); } for (const y of [-1, 0]) { wall(-1.6, y, 0.6, 0.98, l); wall(1, y, 0.6, 0.98, r); }
        C.forEach(([x, y], i) => { P.path([[x + 0.02, y + 0.02], [x + 0.98, y + 0.02], [x + 0.98, y + 0.98], [x + 0.02, y + 0.98]], { close: 1, fill: ok(i) ? 'color-mix(in srgb, var(--green) 28%, transparent)' : 'var(--inset)', stroke: i === k ? 'var(--yellow)' : 'var(--line)', 'stroke-width': i === k ? 3 : 1 }); P.text([x + 0.5, y + 0.5], num(v[i]), { 'font-weight': 700, 'font-size': 19 }, 0, 2); P.text([x + 0.5, y + 0.5], 'mean ' + num(mean(i)), { fill: 'var(--mute)', 'font-size': 13 }, 0, 22);
          P.tap('u' + i, 'inner cell ' + (i + 1) + ': ' + num(v[i]) + ', mean of its neighbours ' + num(mean(i)), i === k, [[x, y], [x + 1, y], [x + 1, y + 1], [x, y + 1]], () => { k = i; draw(); }); });
        const w = lines(fig, 310); w(60, 'outside: the given values'); w(84, 'inside: your values'); w(126, 'mean: the average of the'); w(148, 'four neighbours of a cell'); w(190, 'green: value = mean', { ...START, fill: 'var(--green)' }); w(214, 'balanced cells: ' + v.filter((_, i) => ok(i)).length + ' of 4', BOLD);
      }
      const start = (s) => () => { e = s; v = [0, 0, 0, 0]; k = 0; }, need = (s) => e === s ? null : 'this goal is about other outside values.', some = () => 'some cells are not balanced.';
      const goals = fig.goals({
        state: () => [e, v],
        targets: [
          { goal: 'Outside there is $4$ on top and at the bottom, and $0$ at the sides. Balance all four cells.', setup: start('both'), check: () => need('both') || all() || some(), hint: 'By symmetry all four values are equal. Call them $a$ and solve $a=\\tfrac14(4+0+a+a)$.', why: 'All cells have the value $2$. This is the discrete form of $\\Delta u=0$ with given boundary values.' },
          { goal: 'Now there is $4$ on top only. Balance all four cells.', setup: start('top'), check: () => need('top') || all() || some(), hint: 'The two upper cells are equal, and the two lower cells are equal: $a=\\tfrac14(4+a+b)$ and $b=\\tfrac14(a+b)$.', why: 'The upper cells have the value $1.5$, the lower ones $0.5$. If you replace every value by its mean again and again, you come closer and closer to this solution from any start.' },
          { goal: 'Outside all values are $4$. Balance all cells with at least one value different from $4$.', setup: start('ring'), impossible: true, check: () => need('ring') || (all() ? 'all values are $4$.' : some()), why: 'Look at the largest inner value. If it is larger than $4$, it is larger than the mean of its neighbours, because two of them are $4$. A smallest value below $4$ fails in the same way. This is the maximum principle, and it proves that the solution is unique.' },
        ],
        onSelect: () => draw(),
      });
      draw();
    },
  },
  // -u'' = f on (0, 1) with u = 0 at the ends, tested with three hat functions; the reader drags the heights.
  weak: {
    height: 280,
    desc: 'A broken line over the interval from 0 to 1 with three points to move, and a table of three tests.',
    draw(fig) {
      const P = fig.plane(150, 130, 62, 2.15, 1.55, true); let c = [0, 0, 0], load = 'even'; const btn = fig.choice('wk-f', () => load, (s) => { load = s; goals.update(); draw(); });
      const F = { even: [2, 2, 2], point: [0, 4, 0] }, at = (i, h) => [i - 2, 2 * h - 1], left = (i) => 4 * (2 * c[i] - (c[i - 1] ?? 0) - (c[i + 1] ?? 0)), ok = (i) => Math.abs(left(i) - F[load][i]) < 1e-9, all = () => c.every((_, i) => ok(i));
      function draw() {
        btn(); fig.clear(); P.path([[-2.15, -1.55], [2.15, -1.55], [2.15, 1.55], [-2.15, 1.55]], { close: 1, fill: 'var(--inset)', stroke: 'var(--line)' });
        for (let i = 0; i <= 4; i++) { P.path([at(i, -0.2), at(i, 2)], { stroke: 'var(--line)', 'stroke-width': 0.7 }); P.text(at(i, 0), ['0', '¼', '½', '¾', '1'][i], { fill: 'var(--mute)', 'font-size': 13 }, 0, 25); } P.path([at(0, 0), at(4, 0)], { stroke: 'var(--mute)' }); P.path([at(0, 1), at(4, 1)], { stroke: 'var(--line)', 'stroke-width': 0.7 }); P.text(at(0, 1), '1', { fill: 'var(--mute)', 'font-size': 13 }, 9, -4);
        P.path([at(0, 0), ...c.map((h, i) => at(i + 1, h)), at(4, 0)], { stroke: 'var(--yellow)', 'stroke-width': 3 });
        c.forEach((h, i) => P.drag('c' + i, 'the height at ' + ['one quarter', 'one half', 'three quarters'][i], at(i + 1, h), { vert: true, ok: (w) => w[1] >= -1 && w[1] <= 1.5, say: (w) => num((w[1] + 1) / 2) }, (w) => { c[i] = (w[1] + 1) / 2; goals.update(); draw(); }));
        const w = lines(fig, 316), v = lines(fig, 390), r = lines(fig, 470), s = lines(fig, 540); w(44, load === 'even' ? 'load: f = 8 everywhere' : 'load: total 4, all at x = ½', BOLD); w(84, 'test', MUTE); v(84, '∫ u′φ′', MUTE); r(84, '∫ f φ', MUTE);
        c.forEach((_, i) => { const h = 112 + 28 * i; w(h, 'φ_' + (i + 1)); v(h, num(left(i))); r(h, num(F[load][i])); s(h, ok(i) ? '=' : '≠', { ...BOLD, fill: ok(i) ? 'var(--green)' : 'var(--pink)' }); });
        w(212, 'φ_1, φ_2, φ_3: hats of height 1'); w(234, 'with the tip at ¼, ½, ¾');
      }
      const start = (s) => () => { load = s; c = [0, 0, 0]; }, need = (s) => load === s ? null : 'this goal is about the other load.';
      const goals = fig.goals({
        state: () => [load, c],
        targets: [
          { goal: 'Take $f=8$ everywhere. Make all three tests agree.', setup: start('even'), check: () => need('even') || all() || 'some test does not agree.', hint: 'By symmetry the outer heights $a$ are equal. The tests say $4(2a-b)=2$ and $4(2b-2a)=2$.', why: 'The heights are $\\tfrac34,1,\\tfrac34$. The solution of $-u\'\'=8$ is $u=4x(1-x)$, and the broken line agrees with it at the three points.' },
          { goal: 'Now the load is concentrated at $x=\\tfrac12$. Make all three tests agree.', setup: start('point'), check: () => need('point') || all() || 'some test does not agree.', hint: 'Where there is no load, the line should not bend.', why: 'The solution is a tent with height $1$. It has no second derivative at $\\tfrac12$, so $-u\'\'=f$ makes no sense there in the old way. But the tests with $u\'$ make sense, and $u$ passes all of them.' },
          { goal: 'Take $f=8$. Make all three tests agree with a middle height different from $1$.', setup: start('even'), impossible: true, check: () => need('even') || (all() ? 'the middle height is $1$.' : 'some test does not agree.'), why: 'If two broken lines pass all tests, their difference $d$ satisfies $\\int d\'\\varphi\'=0$ for all three hats, so also for $d$ itself. Then $\\int (d\')^2=0$, and $d=0$.' },
        ],
        onSelect: () => draw(),
      });
      draw();
    },
  },
  // -u'' - λu = sin(πx) on (0, 1) with u = 0 at the ends; λ = Lπ².
  resonance: {
    height: 260,
    desc: 'The solutions of a boundary value problem on the interval from 0 to 1 for a chosen number lambda.',
    draw(fig) {
      const G = chart(fig, 160, 125, 300, 200, [0, 1], [-2.2, 2.2]), inp = fig.control('rs-l', 4), out = fig.control('rs-l-v'), L = () => inp.value / 2 - 2, how = () => { const l = L(), r = Math.sqrt(l); return l === 1 ? 'none' : l > 0 && Number.isInteger(r) ? 'many' : 'one'; };
      inp.addEventListener('input', () => { goals.update(); draw(); });
      function draw() {
        fig.clear(); const l = L(), k = how(), amp = 1 / (1 - l); out.textContent = l ? 'λ = ' + (l === 1 ? '' : l === -1 ? '−' : num(l)) + 'π²' : 'λ = 0';
        G.frame([0.25, 0.5, 0.75], [-2, -1, 0, 1, 2]); G.text([0, -2.2], '0', { fill: 'var(--mute)', 'font-size': 13 }, 6, 17); G.text([1, -2.2], '1', { fill: 'var(--mute)', 'font-size': 13 }, -6, 17);
        const base = (/** @type {number} */ x) => amp * Math.sin(Math.PI * x);
        if (k === 'many') for (const c of [-0.9, -0.6, -0.3, 0.3, 0.6, 0.9]) G.graph((x) => base(x) + c * Math.sin(Math.sqrt(l) * Math.PI * x), { stroke: 'var(--mute)', 'stroke-width': 1.2 });
        if (k !== 'none') G.graph(base, { stroke: 'var(--yellow)', 'stroke-width': 3 }); else G.text([0.5, 0], 'no solution', { 'font-weight': 700 }, 0, -10);
        const w = lines(fig, 335); w(40, '−u″ − λu = sin(πx)', BOLD); w(64, 'u(0) = u(1) = 0'); w(106, k === 'none' ? 'no solution' : k === 'one' ? 'exactly one solution:' : 'infinitely many solutions:', { ...BOLD, fill: k === 'one' ? 'var(--ink)' : 'var(--pink)' });
        if (k !== 'none') { w(134, 'u = A sin(πx)' + (k === 'many' ? ' + C sin(' + num(Math.sqrt(l)) + 'πx)' : '')); w(158, 'A = 1/(π^2 − λ)'); w(182, k === 'many' ? 'C is any number' : ''); w(222, 'drawn: π^2 u', MUTE); }
      }
      const setup = () => { inp.value = 4; };
      const goals = fig.goals({
        state: () => +inp.value,
        targets: [
          { goal: 'Find a $\\lambda$ for which there is no solution.', setup, check: () => how() === 'none' || 'here there is a solution.', hint: 'Watch how large the solution becomes.', why: 'For $\\lambda=\\pi^2$ multiply the equation by $\\sin\\pi x$ and integrate by parts twice. The left side gives $0$, the right side $\\int_0^1\\sin^2\\pi x\\,dx=\\tfrac12$.' },
          { goal: 'Find a $\\lambda$ for which there is more than one solution.', setup, check: () => how() === 'many' || (how() === 'none' ? 'here there is none.' : 'here there is exactly one.'), hint: 'Then $-u\'\'=\\lambda u$ with $u(0)=u(1)=0$ has a solution other than $0$.', why: 'For $\\lambda=4\\pi^2$ you can add any multiple of $\\sin2\\pi x$. The numbers $\\pi^2,4\\pi^2,9\\pi^2,\\dots$ are the eigenvalues of $-u\'\'$ with these boundary values.' },
          { goal: 'Find a $\\lambda\\lt0$ for which there is no solution, or more than one.', setup, impossible: true, check: () => L() < 0 ? 'here there is exactly one solution.' : 'here $\\lambda$ is not negative.', why: 'For $\\lambda\\le0$ the form $a(u,v)=\\int u\'v\'-\\lambda uv$ satisfies $a(u,u)\\ge\\int(u\')^2$. It is coercive, and the Lax–Milgram theorem gives exactly one solution for every right side.' },
        ],
        onSelect: () => draw(),
      });
      draw();
    },
  },
  // |x|^(-α) on the unit ball of R^n: in W^{k,2} exactly if 2(α + k) < n.
  embed: {
    height: 270,
    desc: 'The function r to the power minus alpha near 0, with the conditions for its derivatives to be square integrable.',
    draw(fig) {
      const G = chart(fig, 140, 130, 250, 210, [0, 1], [0, 6]); let n = 3, k = 1; const inp = fig.control('em-a', 4), out = fig.control('em-a-v'), a = () => inp.value / 4, ok = (j) => 2 * (a() + j) < n;
      const bn = fig.choice('em-n', () => n, (v) => { n = +v; goals.update(); draw(); }), bk = fig.choice('em-k', () => k, (v) => { k = +v; goals.update(); draw(); }), inside = () => Array.from({ length: k + 1 }, (_, j) => ok(j)).every(Boolean);
      inp.addEventListener('input', () => { goals.update(); draw(); });
      function draw() {
        bn(); bk(); fig.clear(); out.textContent = 'α = ' + num(a()); G.frame([0.25, 0.5, 0.75], [0, 1, 2, 3, 4, 5]); G.line(Array.from({ length: 200 }, (_, i) => { const r = Math.max(6.4 ** (-1 / a()), 0.0005) + ((1 - Math.max(6.4 ** (-1 / a()), 0.0005)) * i) / 199; return [r, r ** -a()]; }), { stroke: 'var(--pink)', 'stroke-width': 3 });
        G.text([0, 0], '0', { fill: 'var(--mute)', 'font-size': 13 }, 6, 17); G.text([1, 0], 'r = 1', { fill: 'var(--mute)', 'font-size': 13 }, -14, 17);
        const w = lines(fig, 285); w(40, 'u = r^{−' + num(a()) + '},  r = |x| in ℝ^{' + n + '}', BOLD); w(64, 'u is not bounded near 0', { ...START, fill: 'var(--pink)' });
        for (let j = 0; j <= k; j++) w(104 + 26 * j, (j ? 'derivatives of order ' + j : 'u itself') + ' in L^2: ' + (ok(j) ? 'yes' : 'no'), { ...START, fill: ok(j) ? 'var(--green)' : 'var(--pink)' });
        w(204, inside() ? 'u is in H^{' + k + '}' : 'u is not in H^{' + k + '}', BOLD); w(232, 'H^{' + k + '} contains only bounded'); w(254, 'functions if ' + 2 * k + ' > ' + n + ': ' + (2 * k > n ? 'yes' : 'no'));
      }
      const start = (N, K) => () => { n = N; k = K; inp.value = 4; };
      const goals = fig.goals({
        state: () => [n, k, +inp.value],
        targets: [
          { goal: 'In $\\mathbb{R}^3$, find an unbounded function in $H^1$.', setup: start(3, 1), check: () => n !== 3 || k !== 1 ? 'this goal is about $n=3$ and $k=1$.' : inside() || 'the first derivatives are not in $L^2$.', hint: 'The function must grow more slowly.', why: 'For $\\alpha=\\tfrac14$ the gradient has size $\\alpha r^{-\\alpha-1}$, and $\\int_0^1r^{-2\\alpha-2}\\,r^2\\,dr$ is finite. One weak derivative is not enough for a bounded function in three dimensions.' },
          { goal: 'Find a dimension in which $r^{-1}$ lies in $H^2$.', setup: start(3, 2), check: () => k !== 2 ? 'this goal is about $k=2$.' : a() !== 1 ? 'here $\\alpha$ is not $1$.' : inside() || 'in dimension $' + n + '$ it does not.', hint: 'The condition is $2(\\alpha+k)\\lt n$.', why: 'In high dimensions there is little volume near $0$: the ball of radius $r$ has volume proportional to $r^n$. So a function may grow faster there.' },
          { goal: 'In $\\mathbb{R}^3$, find an $\\alpha$ with $r^{-\\alpha}$ in $H^2$.', setup: start(3, 2), impossible: true, check: () => n !== 3 || k !== 2 ? 'this goal is about $n=3$ and $k=2$.' : 'it is not in $H^2$.', why: 'We would need $2(\\alpha+2)\\lt3$ with $\\alpha\\gt0$. Here $2k=4\\gt3=n$, and Sobolev’s theorem says that every function in $H^2$ is continuous.' },
        ],
        onSelect: () => draw(),
      });
      draw();
    },
  },
};
