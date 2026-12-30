// ABOUTME: The figures of the functional analysis page that are drawn on a plane: what each one draws, its controls and
// ABOUTME: its goals. The build runs them for the static forms, js/figures/functional-planes.mjs for the live figures.
//
// Each `draw(fig)` keeps its own state and draws the whole picture after each
// change; js/figures/plane-scene.mjs record() says what `fig` offers. `height`
// is that of the wide frame, `last` the lowest line of text a state can write.

import { abs, add, box, circle, fmt, num, pol, sub } from './plane-scene.mjs';

/** A point as a screen reader hears it. */
const spot = (z) => '(' + num(z[0]) + ', ' + num(z[1]) + ')';

export const FIGURES = {
  // The unit ball of the p-"norm" in the plane, two points of it, and their midpoint.
  'ball': {
    height: 280,
    desc: 'The unit ball of a p-norm in the plane, two of its points and their midpoint.',
    draw(fig) {
      const P = fig.plane(145, 140, 88, 1.5);
      let p = 2, x = [1, 0], y = [0, 1]; const btn = fig.choice('bl-p', () => p, (v) => { p = +v; const ok = (z) => N(z) <= 1 + 1e-9; if(!ok(x)) x = [1, 0]; if(!ok(y)) y = [0, 1]; goals.update(); draw(); });
      const N = (z) => p === Infinity ? Math.max(Math.abs(z[0]), Math.abs(z[1])) : (Math.abs(z[0]) ** p + Math.abs(z[1]) ** p) ** (1 / p), mid = () => [(x[0] + y[0]) / 2, (x[1] + y[1]) / 2], out = () => N(mid()) > 1 + 1e-9;
      function draw(){
        btn(); fig.clear();
        P.path(Array.from({ length: 721 }, (_, i) => { const e = pol(1, i * Math.PI / 360), r = N(e); return [e[0] / r, e[1] / r]; }), { close: 1, stroke: 'var(--blue)', 'stroke-width': 2.5, fill: 'color-mix(in srgb, var(--blue) 18%, transparent)' });
        P.path([x, y], { stroke: 'var(--mute)', 'stroke-width': 2 }); const ok = (z) => N(z) <= 1 + 1e-9;
        P.drag('x', 'the point x', x, { say: spot, step: 0.25, ok }, (z) => { x = z; goals.update(); draw(); }); P.drag('y', 'the point y', y, { say: spot, step: 0.25, ok, color: 'var(--green)' }, (z) => { y = z; goals.update(); draw(); });
        P.dot(mid(), 7, out() ? 'var(--pink)' : 'var(--ink)');
        const L = { 'text-anchor': 'start' }, t = (h, s, o) => fig.write(306, h, s, Object.assign({}, L, o)), pt = (z) => '(' + num(z[0], 3) + ', ' + num(z[1], 3) + ')';
        t(50, 'blue: all points of size at most 1'); t(92, 'yellow: x = ' + pt(x)); t(116, 'green: y = ' + pt(y)); t(140, 'midpoint: ' + pt(mid())); t(182, 'size of the midpoint: ' + num(N(mid())), { 'font-weight': 700 }); t(206, out() ? 'it is outside' : 'it is in the ball', { 'font-weight': 700, fill: out() ? 'var(--pink)' : 'var(--ink)' });
      }
      const start = (k) => () => { p = k; x = [1, 0]; y = [-1, 0]; };
      const goals = fig.goals({
        state: () => [p, x, y],
        targets: [
          { goal: 'Take $p=\\tfrac12$. Find two points of the ball whose midpoint is outside.', setup: start(0.5), check: () => p !== 0.5 ? 'here $p$ is not $\\tfrac12$.' : out() || 'the midpoint is in the ball.', hint: 'Try two of the four tips.', why: '$x=(1,0)$ and $y=(0,1)$ have size $1$, but $\\tfrac12(x+y)$ has size $\\bigl(\\tfrac1{\\sqrt2}+\\tfrac1{\\sqrt2}\\bigr)^2=2$. So the triangle inequality fails, and for $p\\lt1$ the formula does not give a norm.' },
          { goal: 'Find a $p$ for which the point $(\\tfrac34,\\tfrac34)$ is in the ball, and move $x$ there.', setup: start(2), check: () => (Math.abs(x[0]) === 0.75 && Math.abs(x[1]) === 0.75) || '$x$ is not there yet.', hint: 'The balls grow with $p$.', why: 'The size of this point is $\\tfrac34\\cdot2^{1/p}$, and for $p=\\infty$ it is $\\tfrac34$. The same vector can have different lengths in different norms.' },
          { goal: 'Do goal 1 again with $p=1$: two points of the ball, midpoint outside.', setup: start(1), impossible: true, check: () => p !== 1 ? 'here $p$ is not $1$.' : 'the midpoint is in the ball.', why: 'The triangle inequality gives $\\|\\tfrac12(x+y)\\|\\le\\tfrac12\\|x\\|+\\tfrac12\\|y\\|\\le1$. The unit ball of every norm is convex.' },
        ],
        onSelect: () => draw(),
      });
      draw();
    },
  },
  // The nearest points of a set M (a line through 0, or a circle) to a point x that the reader drags.
  'proj': {
    height: 280, last: 188,
    desc: 'A point x in the plane and its nearest point in a line or in a circle.',
    draw(fig) {
      const P = fig.plane(145, 140, 40, 3.3);
      let M = 'line', x = [2, 2.5]; const btn = fig.choice('pj-m', () => M, (v) => { M = v; goals.update(); draw(); }), R = 2;
      const many = () => M === 'circle' && !abs(x), Px = () => M === 'line' ? (() => { const c = (2 * x[0] + x[1]) / 5; return [2 * c, c]; })() : [R * x[0] / abs(x), R * x[1] / abs(x)];
      function draw(){
        btn(); fig.clear();
        if(M === 'line') P.path([[-8, -4], [8, 4]], { stroke: 'var(--blue)', 'stroke-width': 3 }); else P.ring([0, 0], R, { stroke: 'var(--blue)', 'stroke-width': many() ? 5 : 3 });
        if(!many()){ const q = Px(), d = sub(x, q); if(M === 'line'){ P.path([[0, 0], x], { stroke: 'var(--mute)' }); if(abs(d) > 0.4){ const a = pol(0.22, Math.atan2(1, 2)), b = [d[0] / abs(d) * 0.22, d[1] / abs(d) * 0.22]; P.path([add(q, a), add(add(q, a), b), add(q, b)], { stroke: 'var(--ink)', 'stroke-width': 1.5 }); } } P.path([q, x], { stroke: 'var(--pink)', 'stroke-width': 3 }); P.dot(q, 7, 'var(--green)'); }
        P.drag('x', 'the point x', x, { say: spot, ok: box(3) }, (z) => { x = z; goals.update(); draw(); });
        const L = { 'text-anchor': 'start' }, t = (h, s, o) => fig.write(306, h, s, Object.assign({}, L, o)), sq = (z) => num(z[0] * z[0] + z[1] * z[1]);
        t(50, 'blue: the set M'); t(74, 'yellow: x = (' + num(x[0]) + ', ' + num(x[1]) + ')');
        if(many()){ t(116, 'every point of the circle', { 'font-weight': 700 }); t(140, 'is nearest to x', { 'font-weight': 700 }); return; }
        const q = Px(), d = sub(x, q); t(98, 'green: nearest point p of M'); t(122, 'pink: x − p');
        if(M === 'line'){ t(164, '|x|^2 = ' + sq(x)); t(188, '|p|^2 + |x − p|^2 = ' + sq(q) + ' + ' + sq(d)); } else t(164, 'distance |x − p| = ' + num(abs(d)));
      }
      const start = (k) => () => { M = k; x = [2, 2.5]; };
      const goals = fig.goals({
        state: () => [M, x],
        targets: [
          { goal: 'Let $M$ be the line. Find an $x\\ne0$ whose nearest point in $M$ is $0$.', setup: start('line'), check: () => M !== 'line' ? 'here $M$ is not the line.' : !abs(x) ? '$x$ is $0$.' : abs(Px()) < 1e-9 || 'the nearest point is not $0$.', hint: 'The pink segment always meets the line at a right angle.', why: 'These $x$ are exactly the vectors orthogonal to $M$. They form the line $M^\\perp$.' },
          { goal: 'Let $M$ be the line. Find an $x$ with two different nearest points.', setup: start('line'), impossible: true, check: () => M !== 'line' ? 'here $M$ is not the line.' : 'there is one nearest point.', why: 'If $m_1$ and $m_2$ were both nearest, their midpoint would lie in $M$ and would be nearer to $x$. The parallelogram law proves this in every inner product space.' },
          { goal: 'Let $M$ be the circle. Find an $x$ with two different nearest points.', setup: start('circle'), check: () => M !== 'circle' ? 'here $M$ is not the circle.' : many() || 'there is one nearest point.', hint: 'Where are all distances equal?', why: 'The centre has the same distance from all points of the circle. The circle is not convex: the midpoint of two of its points is not on it. So the proof does not apply.' },
        ],
        onSelect: () => draw(),
      });
      draw();
    },
  },
  // A unit vector x and its image Tx; the ellipse is the image of the unit circle.
  'opnorm': {
    height: 280,
    desc: 'The unit circle and its image, an ellipse or a segment, with a vector x and its image Tx.',
    draw(fig) {
      const P = fig.plane(145, 140, 40, 3.3); const inp = fig.control('op-a', 0), out = fig.control('op-a-v');
      let k = 'sym'; const T = { sym: [1, 2, 2, 1], shear: [1, 1, 0, 1], row: [1.5, 2, 0, 0] }, NORM = { sym: 3, shear: (1 + Math.sqrt(5)) / 2, row: 2.5 }, btn = fig.choice('op-t', () => k, (v) => { k = v; goals.update(); draw(); });
      const im = (z) => { const m = T[k]; return [m[0] * z[0] + m[1] * z[1], m[2] * z[0] + m[3] * z[1]]; }, x = () => pol(1, inp.value * Math.PI / 12), s = () => abs(im(x())); inp.addEventListener('input', () => { goals.update(); draw(); });
      function draw(){
        btn(); out.textContent = num(15 * inp.value) + '°'; fig.clear();
        P.path(circle([0, 0], 1, 240).map(im), { stroke: 'var(--pink)', 'stroke-width': 2.5 }); P.ring([0, 0], 1, { stroke: 'var(--blue)', 'stroke-width': 2.5 });
        P.path([[0, 0], x()], { stroke: 'var(--blue)', 'stroke-width': 3 }); P.path([[0, 0], im(x())], { stroke: 'var(--pink)', 'stroke-width': 3 }); P.dot(x(), 6, 'var(--blue)'); P.dot(im(x()), 6, 'var(--pink)');
        const L = { 'text-anchor': 'start' }, t = (h, a, o) => fig.write(306, h, a, Object.assign({}, L, o)); t(56, 'blue: the unit circle, and x', { fill: 'var(--blue)' }); t(80, 'pink: the images, and Tx', { fill: 'var(--pink)' }); t(128, '|Tx| = ' + num(s(), 3), { 'font-weight': 700 }); t(170, 'norm of T: the largest |Tx|'); t(192, 'for |x| ≤ 1');
      }
      const start = (m) => () => { k = m; inp.value = 0; }, NAME = { sym: '\\begin{pmatrix}1&2\\\\2&1\\end{pmatrix}', shear: '\\begin{pmatrix}1&1\\\\0&1\\end{pmatrix}' }, need = (m) => k === m ? null : 'this goal is about another matrix.', say = () => '$|Tx|=' + s().toFixed(3) + '$.';
      const goals = fig.goals({
        state: () => [k, +inp.value],
        targets: [
          { goal: 'For $T=' + NAME.sym + '$, make $|Tx|$ as large as possible.', setup: start('sym'), check: () => need('sym') || s() > 3 - 1e-9 || say() + ' Another $x$ gives more.', hint: 'Which $x$ points along the long axis of the ellipse?', why: 'At $45^\\circ$ we have $Tx=3x$, and $\\|T\\|=3$. For a symmetric matrix the norm is the largest $|\\lambda|$ of an eigenvalue. Here the eigenvalues are $3$ and $-1$.' },
          { goal: 'For $T=' + NAME.shear + '$, find $x$ with $|Tx|\\gt1.6$.', setup: start('shear'), check: () => need('shear') || s() > 1.6 || say(), hint: 'Try angles near $60^\\circ$.', why: 'All entries of $T$ are at most $1$, and the only eigenvalue is $1$. Still $\\|T\\|=\\tfrac{1+\\sqrt5}2\\approx1.618$. In general the norm is the largest singular value.' },
          { goal: 'For $T=' + NAME.sym + '$, find $x$ with $|x|=1$ and $|Tx|\\gt3$.', setup: start('sym'), impossible: true, check: () => need('sym') || say(), why: 'Write $x=a\\,u+b\\,v$ with the orthonormal eigenvectors $u,v$. Then $|Tx|^2=9a^2+b^2\\le9(a^2+b^2)=9$. So $|Tx|\\le3|x|$ for all $x$, and $3$ is the smallest number with this property.' },
        ],
        onSelect: () => draw(),
      });
      draw();
    },
  },
  // The functional l(x) = 2 x1 + x2 against the inner product with a vector y that the reader drags.
  'riesz': {
    height: 280,
    desc: 'Level lines of a linear functional and a vector y, with a table comparing the functional and the inner product with y.',
    draw(fig) {
      const P = fig.plane(145, 140, 40, 3.3); let y = [1, 2];
      const TEST = [[1, 0], [0, 1], [1, 1], [-1, 2]], l = (x) => 2 * x[0] + x[1], ip = (x) => x[0] * y[0] + x[1] * y[1], ok = (i) => Math.abs(l(TEST[i]) - ip(TEST[i])) < 1e-9;
      function draw(){
        fig.clear(); for(let c = -8; c <= 8; c += 2) P.path([[c / 2 - 2, 4], [c / 2 + 2, -4]], { stroke: 'var(--blue)', 'stroke-width': c ? 1.2 : 3 });
        P.path([[0, 0], y], { stroke: 'var(--yellow)', 'stroke-width': 3 }); P.drag('y', 'the vector y', y, { say: spot, ok: box(3) }, (z) => { y = z; goals.update(); draw(); });
        const L = { 'text-anchor': 'start' }, t = (x, h, s, o) => fig.write(x, h, s, Object.assign({}, L, o)); t(300, 34, 'y = (' + num(y[0]) + ', ' + num(y[1]) + ')', { 'font-weight': 700 }); t(300, 74, 'x', { fill: 'var(--mute)' }); t(380, 74, 'ℓ(x)', { fill: 'var(--blue)' }); t(450, 74, '⟨x, y⟩', { fill: 'var(--yellow)' });
        TEST.forEach((x, i) => { const h = 102 + 26 * i; t(300, h, '(' + num(x[0]) + ', ' + num(x[1]) + ')'); t(380, h, num(l(x))); t(450, h, num(ip(x))); t(510, h, ok(i) ? '=' : '≠', { 'font-weight': 700, fill: ok(i) ? 'var(--green)' : 'var(--pink)' }); });
        t(300, 226, 'blue lines: ℓ(x) = constant'); t(300, 248, 'thick: ℓ(x) = 0');
      }
      const setup = () => { y = [1, 2]; }, all = () => TEST.every((_, i) => ok(i));
      const goals = fig.goals({
        state: () => y,
        targets: [
          { goal: 'Make $\\langle x,y\\rangle=\\ell(x)$ in the first row, but not in the second.', setup, check: () => !ok(0) ? 'the first row does not agree.' : !ok(1) || 'the second row agrees too.', hint: 'The first row only sees $y_1$.', why: '$\\langle e_1,y\\rangle=y_1$ has to be $\\ell(e_1)=2$. The second coordinate of $y$ is still free.' },
          { goal: 'Make $\\langle x,y\\rangle=\\ell(x)$ in all rows.', setup, check: () => all() || 'some rows do not agree.', hint: 'Read off both coordinates from the first two rows.', why: '$y=(2,1)$. It is orthogonal to the thick line, the kernel of $\\ell$. That is how the proof of the theorem finds $y$ in any Hilbert space.' },
          { goal: 'Make the first two rows agree, but not the third.', setup, impossible: true, check: () => !ok(0) || !ok(1) ? 'the first two rows do not both agree.' : 'the third row agrees too.', why: 'Both sides are linear in $x$. If they agree at $e_1$ and $e_2$, they agree everywhere. So there is exactly one $y$ for $\\ell$.' },
        ],
        onSelect: () => draw(),
      });
      draw();
    },
  },
  // Extensions l(x, y) = x + t y of the functional x on the horizontal axis, and the unit ball of three norms.
  'bigfour': {
    height: 280,
    desc: 'The unit ball of a norm in the plane, the horizontal axis, and the line on which the extended functional has the value 1.',
    draw(fig) {
      const P = fig.plane(145, 140, 62, 2.1); const inp = fig.control('hb-s', 0), out = fig.control('hb-s-v'); let p = 1; const btn = fig.choice('hb-p', () => p, (v) => { p = +v; goals.update(); draw(); });
      const t = () => inp.value / 4, N = () => p === 1 ? Math.max(1, Math.abs(t())) : p === 2 ? Math.hypot(1, t()) : 1 + Math.abs(t()); inp.addEventListener('input', () => { goals.update(); draw(); });
      function draw(){
        btn(); out.textContent = 't = ' + num(t()); fig.clear(); const at = { stroke: 'var(--blue)', 'stroke-width': 2.5, fill: 'color-mix(in srgb, var(--blue) 20%, transparent)' };
        if(p === 2) P.ring([0, 0], 1, at); else P.path(p === 1 ? [[1, 0], [0, 1], [-1, 0], [0, -1]] : [[1, 1], [-1, 1], [-1, -1], [1, -1]], Object.assign({ close: 1 }, at));
        P.path([[-3, 0], [3, 0]], { stroke: 'var(--green)', 'stroke-width': 3 }); const cut = N() > 1 + 1e-9; P.path([[1 + 3 * t(), -3], [1 - 3 * t(), 3]], { stroke: cut ? 'var(--pink)' : 'var(--yellow)', 'stroke-width': 3 }); P.dot([1, 0], 6, 'var(--ink)');
        const L = { 'text-anchor': 'start' }, w = (h, s, o) => fig.write(306, h, s, Object.assign({}, L, o)), a = Math.abs(t()); w(50, 'green: the subspace M', { fill: 'var(--green)' }); w(74, 'blue: the unit ball', { fill: 'var(--blue)' }); w(116, 'extension:'); w(138, 'ℓ(x, y) = x' + (t() ? (t() < 0 ? ' − ' : ' + ') + (a === 1 ? '' : num(a) + ' ') + 'y' : ''), { 'font-weight': 700 }); w(180, 'steep line: ℓ = 1'); w(202, cut ? 'it cuts through the ball' : 'it only touches the ball', { fill: cut ? 'var(--pink)' : 'var(--ink)' }); w(236, 'norm of ℓ: ' + num(N()), { 'font-weight': 700 });
      }
      const start = (k) => () => { p = k; inp.value = 0; }, need = (k) => p === k ? null : 'this goal is about another norm.';
      const goals = fig.goals({
        state: () => [p, t()],
        targets: [
          { goal: 'For $\\|\\cdot\\|_1$, find an extension of norm $1$ with $t\\ne0$.', setup: start(1), check: () => need(1) || (!t() ? 'here $t=0$.' : N() === 1 || 'the norm is $' + N() + '$.'), hint: 'Tilt the line a little. The ball has a corner there.', why: 'Every $t$ with $|t|\\le1$ works. So a norm-preserving extension exists, but it need not be unique.' },
          { goal: 'For $\\|\\cdot\\|_2$, find an extension of norm $1$ with $t\\ne0$.', setup: start(2), impossible: true, check: () => need(2) || (!t() ? 'here $t=0$.' : 'the norm is $' + N().toFixed(3) + '$.'), why: 'The norm is $\\sqrt{1+t^2}$. The disk is round at $(1,0)$, and only the vertical line touches it there. In a Hilbert space the extension of the same norm is unique.' },
          { goal: 'For $\\|\\cdot\\|_\\infty$, find an extension of norm $\\tfrac32$.', setup: start(Infinity), check: () => need(Infinity) || N() === 1.5 || 'the norm is $' + N() + '$.', hint: 'Evaluate $\\ell$ at the corners of the square.', why: 'The largest value on the square is at a corner, $1+|t|$. So the norm is $\\tfrac32$ for $t=\\pm\\tfrac12$.' },
          { goal: 'For any of the three norms, find an extension of norm less than $1$.', setup: start(1), impossible: true, check: () => 'the norm is $' + N().toFixed(2) + '$.', why: 'The point $(1,0)$ lies in $M$, has norm $1$, and $\\ell$ is $1$ there. An extension can never have a smaller norm than the functional on $M$. Hahn–Banach says that it need not have a larger one.' },
        ],
        onSelect: () => draw(),
      });
      draw();
    },
  },
  // T has eigenvalues -1, 1, 2 on three orthogonal axes; the reader chooses f there, and f(T) is read off.
  'sym': {
    height: 284,
    desc: 'The eigenvalues of T on a horizontal axis, and above or below each one the chosen value of the function f.',
    draw(fig) {
      const P = fig.plane(140, 140, 28, 3.5, 4.6); const E = [-1, 1, 2]; let f = [-1, 1, 2];
      const is = (g) => E.every((l, i) => f[i] === g(l)), proj = () => f.every((v) => v === 0 || v === 1);
      const say = () => is((l) => l) ? 'T itself' : is(() => 1) ? 'the identity' : is(() => 0) ? 'zero' : is((l) => l * l) ? 'T^2' : proj() ? 'an orthogonal projection' : f.every((v) => Math.abs(v) === 1) ? 'unitary' : f.every((v) => v >= 0) ? 'positive' : 'self-adjoint';
      function draw(){
        fig.clear(); E.forEach((l, i) => { P.path([[l, 0], [l, f[i]]], { stroke: 'var(--blue)', 'stroke-width': 3 }); }); E.forEach((l, i) => P.drag('f' + i, 'the value of f at ' + num(l), [l, f[i]], { step: 1, vert: true, say: (z) => num(z[1]), ok: (z) => Math.abs(z[1]) <= 4 }, (z) => { f[i] = z[1]; goals.update(); draw(); })); E.forEach((l, i) => P.text([l, 0], num(l), {}, 0, f[i] < 0 ? -10 : f[i] === 0 ? 26 : 20));
        const L = { 'text-anchor': 'start' }, t = (h, s, o) => fig.write(290, h, s, Object.assign({}, L, o)); t(46, 'on the axis: the eigenvalues of T'); t(70, 'yellow: the chosen values of f'); E.forEach((l, i) => t(112 + 24 * i, 'f(T) v_' + (i + 1) + ' = ' + (f[i] === 0 ? '0' : (f[i] === 1 ? '' : f[i] === -1 ? '−' : num(f[i]) + ' ') + 'v_' + (i + 1)))); t(202, 'f(T) is ' + say(), { 'font-weight': 700 }); t(226, 'norm of f(T): ' + Math.max(...f.map(Math.abs)));
      }
      const setup = () => { f = [-1, 1, 2]; };
      const goals = fig.goals({
        state: () => f,
        targets: [
          { goal: 'Make $f(T)=T^2$.', setup, check: () => is((l) => l * l) || 'some value of $f$ is not right.', hint: '$T^2v=\\lambda^2v$ for an eigenvector $v$.', why: 'Only the values of $f$ on the spectrum matter. For $f(\\lambda)=\\lambda^2$ they are $1,1,4$.' },
          { goal: 'Make $f(T)$ the orthogonal projection onto the eigenspace of $2$.', setup, check: () => is((l) => l === 2 ? 1 : 0) || '$f(T)$ has to fix $v_3$ and to send $v_1$ and $v_2$ to $0$.', hint: 'Use only the values $0$ and $1$.', why: '$f$ is the indicator function of $\\{2\\}$. In this way every part of the spectrum has its projection. These projections are the building blocks of the spectral theorem.' },
          { goal: 'Make $f(T)$ a self-adjoint operator whose square is $T$.', setup, impossible: true, check: () => 'the square of $f(T)$ is not $T$.', why: 'At the eigenvalue $-1$ we would need a real number $f(-1)$ with $f(-1)^2=-1$. The square of a self-adjoint operator is always positive: $\\langle S^2x,x\\rangle=\\|Sx\\|^2\\ge0$. A self-adjoint operator with spectrum in $[0,\\infty)$ does have such a root.' },
        ],
        onSelect: () => draw(),
      });
      draw();
    },
  },
  // Where a number lambda lies in the spectrum of the right shift S, the left shift S* and multiplication by x.
  'specclass': {
    height: 280, last: 258,
    desc: 'The spectrum of an operator in the complex plane, and a movable number lambda.',
    draw(fig) {
      const P = fig.plane(145, 140, 78, 1.7); let op = 'S', z = [1.25, 0.5]; const btn = fig.choice('sp-t', () => op, (v) => { op = v; goals.update(); draw(); });
      const kind = () => { const r = abs(z); if(op === 'M') return z[1] === 0 && z[0] >= 0 && z[0] <= 1 ? 'c' : 'n'; return r > 1 + 1e-9 ? 'n' : r > 1 - 1e-9 ? 'c' : op === 'S' ? 'r' : 'p'; };
      const TXT = { n: ['not in the spectrum'], c: ['continuous spectrum:', 'the range is dense, not closed'], r: ['residual spectrum:', 'the range is not dense'], p: ['point spectrum:', 'λ is an eigenvalue'] }, COL = { n: 'var(--ink)', c: 'var(--blue)', r: 'var(--pink)', p: 'var(--green)' };
      function draw(){
        btn(); fig.clear(); if(op === 'M') P.path([[0, 0], [1, 0]], { stroke: 'var(--blue)', 'stroke-width': 7 }); else P.ring([0, 0], 1, { stroke: 'var(--blue)', 'stroke-width': 3.5, fill: 'color-mix(in srgb, var(--' + (op === 'S' ? 'pink' : 'green') + ') 24%, transparent)' });
        P.drag('l', 'the number lambda', z, { step: 0.25, ok: box(1.5) }, (v) => { z = v; goals.update(); draw(); });
        const L = { 'text-anchor': 'start' }, t = (h, s, o) => fig.write(300, h, s, Object.assign({}, L, o)), k = kind(); t(44, 'λ = ' + fmt(z), { 'font-weight': 700 }); TXT[k].forEach((s, i) => t(74 + 24 * i, s, { fill: COL[k], 'font-weight': i ? 400 : 700 }));
        if(op === 'T'){ const r = abs(z); t(146, '(1, λ, λ^2, …) has sizes |λ|^n:'); for(let i = 0; i < 9; i++){ const h = Math.min(70, 40 * r ** i); fig.bar(302 + 26 * i, 236 - h, 18, Math.max(1, h), k === 'p' ? 'var(--green)' : 'var(--mute)'); } t(258, k === 'p' ? 'they shrink: a vector of ℓ^2' : 'not a vector of ℓ^2'); }
        if(op === 'S') { t(146, 'S x = λx would force'); t(168, 'x_1 = 0, x_2 = 0, …'); t(190, 'so S has no eigenvector'); } if(op === 'M'){ t(146, 'x f(x) = λ f(x) forces'); t(168, 'f = 0 away from x = λ,'); t(190, 'so f = 0 in L^2'); }
      }
      const start = (k) => () => { op = k; z = [1.25, 0.5]; }, NAME = { S: 'S', T: 'S^*', M: 'M_x' }, need = (k) => op === k ? null : 'this goal is about $' + NAME[k] + '$.';
      const goals = fig.goals({
        state: () => [op, z],
        targets: [
          { goal: 'Find an eigenvalue of the left shift $S^*(x_1,x_2,\\dots)=(x_2,x_3,\\dots)$ other than $0$.', setup: start('T'), check: () => need('T') || (!abs(z) ? 'this is $0$.' : kind() === 'p' || 'this is not an eigenvalue.'), hint: 'The eigenvector would be $(1,\\lambda,\\lambda^2,\\dots)$.', why: 'The sequence $(1,\\lambda,\\lambda^2,\\dots)$ lies in $\\ell^2$ exactly for $|\\lambda|\\lt1$. So every point of the open disk is an eigenvalue.' },
          { goal: 'Find an eigenvalue of the right shift $S(x_1,x_2,\\dots)=(0,x_1,x_2,\\dots)$.', setup: start('S'), impossible: true, check: () => need('S') || 'this is not an eigenvalue.', why: 'If $Sx=\\lambda x$, then $0=\\lambda x_1$, $x_1=\\lambda x_2$ and so on. For $\\lambda\\ne0$ this gives $x_1=0$, then $x_2=0$, … For $\\lambda=0$ it gives $x=0$ at once. Still the whole closed disk is in the spectrum.' },
          { goal: 'Find a $\\lambda$ that belongs to the spectrum of multiplication by $x$ on $L^2[0,1]$.', setup: start('M'), check: () => need('M') || kind() === 'c' || '$\\tfrac1{x-\\lambda}$ is bounded on $[0,1]$, so $M_x-\\lambda$ has an inverse.', hint: 'When is $\\tfrac1{x-\\lambda}$ unbounded on $[0,1]$?', why: 'The spectrum is the interval $[0,1]$, all the values of the function $x$. There is no eigenvalue, but there are functions concentrated near $x=\\lambda$ that are almost eigenvectors.' },
        ],
        onSelect: () => draw(),
      });
      draw();
    },
  },
  // The largest value of <x, y> for x in the unit ball of the p-norm, y = (2, 1).
  'dual': {
    height: 280,
    desc: 'A unit ball, a fixed vector y, and the line of all points with the same inner product with y as x.',
    draw(fig) {
      const P = fig.plane(145, 140, 62, 2.1); let p = 1, x = [0, 0]; const inside = (z) => p === 1 ? Math.abs(z[0]) + Math.abs(z[1]) <= 1 + 1e-9 : p === 2 ? abs(z) <= 1 + 1e-9 : Math.max(Math.abs(z[0]), Math.abs(z[1])) <= 1 + 1e-9;
      const btn = fig.choice('du-p', () => p, (v) => { p = +v; if(!inside(x)) x = [0, 0]; goals.update(); draw(); }), v = () => 2 * x[0] + x[1], Q = { 1: '∞', 2: '2', Infinity: '1' }, D = { 1: '2', 2: '√5 = 2.236', Infinity: '3' };
      function draw(){
        btn(); fig.clear(); const at = { stroke: 'var(--blue)', 'stroke-width': 2.5, fill: 'color-mix(in srgb, var(--blue) 20%, transparent)' }; if(p === 2) P.ring([0, 0], 1, at); else P.path(p === 1 ? [[1, 0], [0, 1], [-1, 0], [0, -1]] : [[1, 1], [-1, 1], [-1, -1], [1, -1]], Object.assign({ close: 1 }, at));
        const c = v() / 2; P.path([[c - 2, 4], [c + 2, -4]], { stroke: 'var(--pink)', 'stroke-width': 2.5 }); P.path([[0, 0], [2, 1]], { stroke: 'var(--green)', 'stroke-width': 3 }); P.dot([2, 1], 6, 'var(--green)');
        P.drag('x', 'the vector x', x, { say: spot, step: 0.25, ok: inside }, (z) => { x = z; goals.update(); draw(); });
        const L = { 'text-anchor': 'start' }, t = (h, s, o) => fig.write(306, h, s, Object.assign({}, L, o)); t(50, 'green: y = (2, 1)', { fill: 'var(--green)' }); t(74, 'blue: ||x||_{' + (p === Infinity ? '∞' : p) + '} ≤ 1', { fill: 'var(--blue)' }); t(98, 'yellow: x = (' + num(x[0]) + ', ' + num(x[1]) + ')'); t(140, '⟨x, y⟩ = 2x_1 + x_2 = ' + num(v()), { 'font-weight': 700 }); t(164, 'pink: all x with this value', { fill: 'var(--pink)' }); t(206, '||y||_{' + Q[p] + '} = ' + D[p], { 'font-weight': 700 });
      }
      const start = (k) => () => { p = k; x = [0, 0]; }, need = (k) => p === k ? null : 'this goal is about another ball.', say = () => '$\\langle x,y\\rangle=' + v() + '$.';
      const goals = fig.goals({
        state: () => [p, x],
        targets: [
          { goal: 'For $\\|x\\|_1\\le1$, make $\\langle x,y\\rangle$ as large as possible.', setup: start(1), check: () => need(1) || v() === 2 || say() + ' More is possible.', hint: 'Push the pink line as far as you can.', why: 'The best $x$ is the corner $(1,0)$. It puts everything on the largest entry of $y$. So the functional $\\langle\\cdot,y\\rangle$ has norm $\\|y\\|_\\infty=2$.' },
          { goal: 'For $\\|x\\|_\\infty\\le1$, make $\\langle x,y\\rangle$ as large as possible.', setup: start(Infinity), check: () => need(Infinity) || v() === 3 || say() + ' More is possible.', hint: 'Every entry of $x$ may be $1$ at the same time.', why: 'At $(1,1)$ the value is $2+1=\\|y\\|_1$. The norms for $1$ and $\\infty$ are dual to each other.' },
          { goal: 'For $\\|x\\|_2\\le1$, make $\\langle x,y\\rangle$ larger than $\\|y\\|_2=\\sqrt5$.', setup: start(2), impossible: true, check: () => need(2) || say(), why: 'Cauchy–Schwarz: $|\\langle x,y\\rangle|\\le\\|x\\|_2\\,\\|y\\|_2$. The value $\\sqrt5$ is reached when $x$ points in the direction of $y$, at $\\tfrac1{\\sqrt5}(2,1)$. Hölder’s inequality is the same statement for $p$ and $q$.' },
        ],
        onSelect: () => draw(),
      });
      draw();
    },
  },
};
