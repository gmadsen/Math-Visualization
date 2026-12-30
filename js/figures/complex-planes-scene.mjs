// ABOUTME: The figures of the complex analysis page that are drawn on planes: what each one draws, its controls and
// ABOUTME: its goals. The build runs them for the static forms, js/figures/complex-planes.mjs for the live figures.
//
// Each `draw(fig)` keeps its own state and draws the whole picture after each
// change; js/figures/plane-scene.mjs record() says what `fig` offers. `height`
// is that of the wide frame, `last` the lowest line of text a state can write.

import { abs, add, box, circle, div, fmt, mul, num, pol, sub } from './plane-scene.mjs';

export const FIGURES = {
  // A fixed triangle and w times it, for a number w the reader drags.
  'arithmetic': {
    height: 280,
    desc: 'A triangle in the plane and the triangle obtained by multiplying all its points by w.',
    draw(fig) {
      const P = fig.plane(145, 140, 27, 4.8);
      let w = [1, 0.5]; const T = [[0, 0], [2, 0], [2, 1]];
      const deg = () => Math.round(Math.atan2(w[1], w[0]) * 180 / Math.PI);
      function draw(){
        fig.clear();
        P.path(T, { close: 1, stroke: 'var(--mute)', fill: 'color-mix(in srgb, var(--mute) 25%, transparent)' }); P.path(T.map((z) => mul(w, z)), { close: 1, stroke: 'var(--yellow)', fill: 'color-mix(in srgb, var(--yellow) 22%, transparent)' });
        P.dot(T[2], 5, 'var(--mute)'); P.dot(mul(w, T[2]), 5, 'var(--yellow)');
        P.drag('w', 'the number w', w, { color: 'var(--blue)', ok: box(1.5) }, (z) => { w = z; goals.update(); draw(); }); P.text(w, 'w', { fill: 'var(--blue)', 'font-weight': 700 }, 0, -16);
        const L = { 'text-anchor': 'start' }; fig.write(305, 74, 'grey: a triangle', L); fig.write(305, 98, 'yellow: every point times w', L);
        fig.write(305, 146, 'w = ' + fmt(w), Object.assign({ 'font-weight': 700 }, L)); fig.write(305, 170, 'length |w| = ' + num(abs(w)), L); fig.write(305, 194, abs(w) ? 'angle of w = ' + num(deg()) + '°' : 'w = 0 has no angle', L);
      }
      const setup = () => { w = [1, 0.5]; }, is = (x, y) => w[0] === x && w[1] === y;
      const goals = fig.goals({
        state: () => w,
        targets: [
          { goal: 'Turn the triangle a quarter turn counterclockwise, and keep its size.', setup, check: () => is(0, 1) || (Math.abs(abs(w) - 1) > 1e-9 ? 'the size changes by the factor $' + num(abs(w)).replace('−', '-') + '$.' : 'the angle is not $90^\\circ$.'), hint: 'The size stays the same when $|w|=1$.', why: 'Multiplying by $i$ is a quarter turn. Doing it twice is a half turn, which is multiplication by $-1$. That is the meaning of $i^2=-1$.' },
          { goal: 'Turn the triangle by $45^\\circ$ and make it larger.', setup, check: () => abs(w) <= 1 ? 'the triangle does not get larger.' : deg() === 45 || 'the angle is not $45^\\circ$.', hint: 'Which numbers lie in the direction $45^\\circ$?', why: 'The angle of $w$ is the turn, and $|w|$ is the factor for all lengths. For $w=1+i$ these are $45^\\circ$ and $\\sqrt2$.' },
          { goal: 'Get the mirror image of the grey triangle in the real axis.', setup, impossible: true, check: () => abs(w) ? 'the yellow triangle is a turned copy, not a mirror image.' : 'the triangle shrinks to one point.', why: 'Multiplying by $w$ only turns and stretches. It never turns the plane over. The mirror image is $z\\mapsto\\bar z$, and this is not multiplication by any number.' },
        ],
        onSelect: () => draw(),
      });
      draw();
    },
  },
  // The slice of stereographic projection over the real axis: circle of radius 1/2 on the line, projected from the top N.
  'riemann-sphere': {
    height: 200,
    desc: 'A circle standing on a line, and the straight line from its highest point N to a point x of the line.',
    draw(fig) {
      const P = fig.plane(290, 106.4, 84, 3.4, 1.1, true), S = (z) => [z[0], z[1] - 0.4]; let x = 0.5;
      const img = () => [x / (1 + x * x), x * x / (1 + x * x)];
      function draw(){
        fig.clear(); const p = img();
        P.path([S([-3.4, 0]), S([3.4, 0])], { stroke: 'var(--mute)' }); for(let i = -3; i <= 3; i++){ P.path([S([i, -0.05]), S([i, 0.05])], { stroke: 'var(--mute)' }); P.text(S([i, 0]), num(i), { fill: 'var(--mute)' }, 0, 32); }
        P.ring(S([0, 0.5]), 0.5, { stroke: 'var(--blue)', 'stroke-width': 2.5 }); P.path([S([0, 1]), S([x, 0])], { stroke: 'var(--yellow)', 'stroke-width': 2 });
        P.dot(S([0, 1]), 6, 'var(--pink)'); P.text(S([0, 1]), 'N', { fill: 'var(--pink)', 'font-weight': 700 }, 0, -12);
        P.dot(S(p), 7, 'var(--green)');
        P.drag('x', 'the real number x', S([x, 0]), { say: (z) => num(z[0]), step: 0.25, flat: true, ok: box(3) }, (z) => { x = z[0]; goals.update(); draw(); });
        const L = { 'text-anchor': 'start' }; fig.write(14, 24, 'x = ' + num(x), Object.assign({ 'font-weight': 700 }, L)); fig.write(14, 48, 'height of the green point: ' + num(p[1], 3), L);
      }
      const h = () => img()[1], setup = () => { x = 0.5; }, say = () => 'the green point is at height $' + h().toFixed(3) + '$.';
      const goals = fig.goals({
        state: () => x,
        targets: [
          { goal: 'Bring the green point to the height of the centre, $\\tfrac12$.', setup, check: () => Math.abs(h() - 0.5) < 1e-9 || say(), hint: 'Try whole numbers.', why: 'It happens for $x=1$ and $x=-1$. On the whole sphere the unit circle $|z|=1$ goes to the equator. Points with $|z|\\lt1$ go to the lower half, and points with $|z|\\gt1$ to the upper half.' },
          { goal: 'Bring the green point to height $0.9$.', setup, check: () => Math.abs(h() - 0.9) < 1e-9 || say(), hint: 'Go far out.', why: 'The height is $\\dfrac{x^2}{1+x^2}$, which is $0.9$ for $x=\\pm3$. Equal steps on the line give smaller and smaller steps on the sphere.' },
          { goal: 'Bring the green point to $N$. You may imagine a longer line.', setup, impossible: true, check: () => say(), why: 'The line from $N$ to a point of the plane never comes back to $N$, so no number goes there. But $N$ is the limit when $|x|\\to\\infty$, on both sides. That is why $N$ is called $\\infty$.' },
        ],
        onSelect: () => draw(),
      });
      draw();
    },
  },
  // w = (z - i)/(z + i), with the horizontal line through z and its image.
  'mobius-drag': {
    height: 304,
    desc: 'On the left a point z and the upper half-plane; on the right its image w and the unit disk.',
    draw(fig) {
      const P = fig.plane(140, 140, 56, 2.3), Q = fig.plane(440, 140, 56, 2.3);
      let z = [1, 1]; const pole = () => z[0] === 0 && z[1] === -1, f = (v) => div(sub(v, [0, 1]), add(v, [0, 1]));
      function draw(){
        fig.clear();
        P.cell(-2.3, 0, 4.6, 2.3, 'color-mix(in srgb, var(--blue) 14%, transparent)'); Q.ring([0, 0], 1, { stroke: 'var(--blue)', fill: 'color-mix(in srgb, var(--blue) 14%, transparent)' });
        const line = Array.from({ length: 401 }, (_, i) => [Math.tan((i / 400 - 0.5) * 3.1), z[1]]); P.path([[-9, z[1]], [9, z[1]]], { stroke: 'var(--mute)', 'stroke-dasharray': '5 4' });
        if(z[1] !== -1) Q.path(line.map(f), { stroke: 'var(--mute)', 'stroke-dasharray': '5 4' }); else Q.path([[1, -9], [1, 9]], { stroke: 'var(--mute)', 'stroke-dasharray': '5 4' });
        if(!pole()) Q.dot(f(z), 8, 'var(--pink)');
        P.drag('z', 'the point z', z, { step: 0.5, ok: box(2) }, (v) => { z = v; goals.update(); draw(); });
        fig.write(140, 292, 'z = ' + fmt(z), { 'font-weight': 700 }); fig.write(440, 292, 'w = ' + (pole() ? '∞' : fmt(f(z))), { 'font-weight': 700, fill: 'var(--pink)' });
      }
      const at = (x, y) => () => pole() ? '$w=\\infty$.' : Math.hypot(f(z)[0] - x, f(z)[1] - y) < 1e-9 || '$w$ is somewhere else.', setup = () => { z = [1, 1]; };
      const goals = fig.goals({
        state: () => z,
        targets: [
          { goal: 'Bring $w$ to the centre of the disk.', setup, check: at(0, 0), hint: 'When is the numerator $0$?', why: '$w=0$ exactly for $z=i$. A Möbius map takes every value exactly once.' },
          { goal: 'Bring $w$ to $i$.', setup, check: at(0, 1), hint: '$w=i$ lies on the unit circle. Which $z$ have the same distance from $i$ and from $-i$?', why: '$|w|=\\frac{|z-i|}{|z+i|}$, so $|w|=1$ means that $z$ is as far from $i$ as from $-i$. These points form the real axis. Here $z=-1$.' },
          { goal: 'Make $w=\\infty$.', setup, check: () => pole() || '$w$ is a finite number.', hint: 'When is the denominator $0$?', why: 'On the Riemann sphere the map is defined at $z=-i$ too, with value $\\infty$. The dashed line through $-i$ goes to a line, and all other horizontal lines go to circles. They all pass through $w=1$, the image of $\\infty$.' },
          { goal: 'Take $z$ above the real axis and bring $w$ outside the unit circle.', setup, impossible: true, check: () => z[1] <= 0 ? '$z$ is not above the real axis.' : '$w$ is inside the unit circle.', why: 'Above the real axis $z$ is closer to $i$ than to $-i$, so $|w|\\lt1$. The upper half-plane goes exactly onto the open disk.' },
        ],
        onSelect: () => draw(),
      });
      draw();
    },
  },
  // A small square with two marked sides at z0 and its image under f; both planes have the same scale.
  'zmap': {
    height: 330,
    desc: 'A small square round the point z and its image under the chosen function.',
    draw(fig) {
      const P = fig.plane(140, 140, 32, 4), Q = fig.plane(440, 140, 32, 4);
      let fn = 'sq', z = [1, 0.5]; const btn = fig.choice('zm-f', () => fn, (v) => { fn = v; goals.update(); draw(); });
      const F = { sq: (v) => mul(v, v), inv: (v) => div([1, 0], v), bar: (v) => [v[0], -v[1]] }, D = { sq: (v) => mul([2, 0], v), inv: (v) => div([-1, 0], mul(v, v)) };
      const bad = () => fn === 'inv' && !abs(z), turn = (d) => Math.round(Math.atan2(d[1], d[0]) * 180 / Math.PI), H = 0.3;
      function mark(L, map){
        const seg = (a, b) => Array.from({ length: 21 }, (_, i) => map(add(z, [a[0] + (b[0] - a[0]) * i / 20, a[1] + (b[1] - a[1]) * i / 20])));
        L.path([].concat(seg([-H, -H], [H, -H]), seg([H, -H], [H, H]), seg([H, H], [-H, H]), seg([-H, H], [-H, -H])), { stroke: 'var(--blue)', fill: 'color-mix(in srgb, var(--blue) 20%, transparent)' });
        L.path(seg([0, 0], [H, 0]), { stroke: 'var(--green)', 'stroke-width': 4 }); L.path(seg([0, 0], [0, H]), { stroke: 'var(--pink)', 'stroke-width': 4 });
      }
      function draw(){
        btn(); fig.clear();
        mark(P, (v) => v); if(!bad()){ const big = fn === 'sq' && !abs(z) ? 8 : 1; mark(Q, (v) => F[fn](v).map((c) => big * c)); Q.dot(F[fn](z), big > 1 ? 2.5 : 4, 'var(--ink)'); }
        P.drag('z', 'the point z', z, { r: 5, ok: box(1.5) }, (v) => { z = v; goals.update(); draw(); });
        fig.write(140, 292, 'z = ' + fmt(z), { 'font-weight': 700 }); const d = D[fn] && !bad() && D[fn](z);
        fig.write(440, 292, bad() ? '1/z is not defined at 0' : 'f(z) = ' + fmt(F[fn](z)), { 'font-weight': 700 });
        fig.write(290, 318, bad() ? '' : !d ? 'the square is turned over' : 'f′(z) = ' + fmt(d) + (abs(d) ? ': turn ' + num(turn(d)) + '°, stretch by ' + num(abs(d)) : '; the image is drawn 8 times larger'));
      }
      const start = (k) => () => { fn = k; z = [1, 0.5]; }, need = (k, t) => fn === k ? null : 'this goal is about $' + t + '$.';
      const goals = fig.goals({
        state: () => [fn, z],
        targets: [
          { goal: 'For $f(z)=z^2$, find a place where the small square is turned by $90^\\circ$ and doubled in size.', setup: start('sq'), check: () => need('sq', 'z^2') || (z[0] === 0 && z[1] === 1) || 'the derivative has to be $2i$.', hint: 'The derivative of $z^2$ is $2z$.', why: 'At $z=i$ the derivative is $2i$: turn by $90^\\circ$, stretch by $2$. One complex number holds both.' },
          { goal: 'For $f(z)=z^2$, find the place where the square does not keep its shape at all.', setup: start('sq'), check: () => need('sq', 'z^2') || !abs(z) || 'the image is still nearly a square.', hint: 'Where is $f\'(z)=0$?', why: 'At $z=0$ the derivative is $0$. The green and pink sides are at right angles, but their images point in opposite directions. The angle has been doubled.' },
          { goal: 'For $f(z)=\\tfrac1z$, find a place where a small square is neither turned nor stretched.', setup: start('inv'), check: () => need('inv', '\\tfrac1z') || (bad() ? '$\\tfrac1z$ is not defined at $0$.' : (z[0] === 0 && Math.abs(z[1]) === 1) || 'the derivative is not $1$.'), hint: 'The derivative is $-\\tfrac1{z^2}$.', why: 'At $z=\\pm i$ we have $z^2=-1$, so the derivative is $1$. The small square is only moved.' },
          { goal: 'For $f(z)=\\bar z$, find a place where a small square is only turned and stretched.', setup: start('bar'), impossible: true, check: () => need('bar', '\\bar z') || 'going from green to pink is now a turn to the right.', why: '$\\bar z$ is a reflection, everywhere. The pink side was to the left of the green one, and now it is to the right. No turn can do that, so $\\bar z$ has no complex derivative at any point.' },
        ],
        onSelect: () => draw(),
      });
      draw();
    },
  },
  // A real linear map with fixed image 2 + i of 1; the reader drags the image of i.
  'cr': {
    height: 280,
    desc: 'The images of 1 and i under a real linear map, and the parallelogram they span.',
    draw(fig) {
      const P = fig.plane(145, 140, 37, 3.5);
      const a = [2, 1]; let b = [1, 2];
      const cr = () => b[0] === -1 && b[1] === 2, det = () => a[0] * b[1] - a[1] * b[0], perp = () => a[0] * b[0] + a[1] * b[1] === 0, same = () => Math.abs(abs(b) - abs(a)) < 1e-9;
      function draw(){
        fig.clear();
        P.path([[0, 0], a, add(a, b), b], { close: 1, stroke: 'var(--blue)', fill: 'color-mix(in srgb, var(--blue) 20%, transparent)' }); P.path([[0, 0], a], { stroke: 'var(--green)', 'stroke-width': 4 }); P.path([[0, 0], b], { stroke: 'var(--pink)', 'stroke-width': 4 }); P.dot(a, 6, 'var(--green)');
        P.drag('b', 'the image of i', b, { step: 1, color: 'var(--pink)', ok: box(3) }, (v) => { b = v; goals.update(); draw(); });
        const L = { 'text-anchor': 'start' }, t = (y, s, o) => fig.write(306, y, s, Object.assign({}, L, o));
        t(56, 'green: image of 1 = 2 + i', { fill: 'var(--green)' }); t(80, 'pink: image of i = ' + fmt(b), { fill: 'var(--pink)' });
        t(122, 'u_x = 2,  u_y = ' + num(b[0])); t(146, 'v_x = 1,  v_y = ' + num(b[1]));
        t(188, 'u_x = v_y: ' + (b[1] === 2 ? 'yes' : 'no')); t(212, 'u_y = −v_x: ' + (b[0] === -1 ? 'yes' : 'no')); t(236, 'determinant: ' + num(det()));
      }
      const setup = () => { b = [1, 2]; };
      const goals = fig.goals({
        state: () => b,
        targets: [
          { goal: 'Make the map complex linear, that is, multiplication by one complex number.', setup, check: () => cr() || 'multiplication by $2+i$ does not send $i$ there.', hint: 'If $1$ goes to $2+i$, where must $i$ go?', why: 'If the map is multiplication by $c$, then $1\\mapsto c=2+i$ and $i\\mapsto ic=-1+2i$. So $u_y=-v_x$ and $v_y=u_x$. These are the Cauchy–Riemann equations.' },
          { goal: 'Make the image a square again, but do not satisfy the Cauchy–Riemann equations.', setup, check: () => !perp() || !same() ? 'the image is not a square.' : !cr() || 'the equations hold.', hint: 'There are two directions at right angles to green.', why: 'With $i\\mapsto1-2i$ all angles keep their size, but the orientation is reversed. This is $z\\mapsto(2+i)\\,\\bar z$.' },
          { goal: 'Satisfy the Cauchy–Riemann equations with a negative determinant.', setup, impossible: true, check: () => cr() ? 'the determinant is $5$.' : 'the equations do not hold.', why: 'If the equations hold, the determinant is $u_x^2+v_x^2=|f\'|^2\\ge0$. A complex differentiable map never reverses orientation.' },
        ],
        onSelect: () => draw(),
      });
      draw();
    },
  },
  // All difference quotients (f(z0 + h) - f(z0))/h for one size of h.
  'quotients': {
    height: 280,
    desc: 'Twenty-four difference quotients as points in the plane.',
    draw(fig) {
      const P = fig.plane(150, 140, 40, 3.4);
      let fn = 'sq', z0 = 1, s = 1; const F = { sq: (v) => mul(v, v), bar: (v) => [v[0], -v[1]], abs: (v) => [v[0] * v[0] + v[1] * v[1], 0] };
      const rows = [fig.choice('dq-f', () => fn, (v) => { fn = v; go(); }), fig.choice('dq-z', () => z0, (v) => { z0 = +v; go(); }), fig.choice('dq-h', () => s, (v) => { s = +v; go(); })];
      const go = () => { goals.update(); draw(); }, qs = () => Array.from({ length: 24 }, (_, i) => { const h = pol(s, i * Math.PI / 12); return div(sub(F[fn](add([z0, 0], h)), F[fn]([z0, 0])), h); });
      const spread = () => { const q = qs(); let m = 0; for(const a of q) for(const b of q) m = Math.max(m, abs(sub(a, b))); return m; };
      function draw(){
        rows.forEach((f) => f()); fig.clear(); const q = qs();
        q.forEach((v, i) => P.dot(v, i % 6 ? 4 : 7, i % 12 === 0 ? 'var(--green)' : i % 6 === 0 ? 'var(--pink)' : 'var(--blue)'));
        const L = { 'text-anchor': 'start' }, t = (y, a, o) => fig.write(306, y, a, Object.assign({}, L, o));
        t(56, 'one dot for each direction of h'); t(80, 'green: h real', { fill: 'var(--green)' }); t(104, 'pink: h imaginary', { fill: 'var(--pink)' });
        t(152, 'largest distance between', {}); t(174, 'two quotients: ' + num(spread()), { 'font-weight': 700 });
      }
      const start = (k, z) => () => { fn = k; z0 = z; s = 1; }, NAME = { sq: 'z^2', bar: '\\bar z', abs: '|z|^2' };
      const need = (k, z) => fn !== k ? 'this goal is about $' + NAME[k] + '$.' : z != null && z0 !== z ? 'this goal is about $z_0=' + z + '$.' : null;
      const goals = fig.goals({
        state: () => [fn, z0, s],
        targets: [
          { goal: 'For $f(z)=z^2$ at $z_0=1$, bring all quotients within distance $\\tfrac14$ of the number $2$.', setup: start('sq', 1), check: () => need('sq', 1) || s <= 0.25 || 'some quotients are at distance $' + s + '$ from $2$.', hint: 'Only the size of $h$ matters.', why: 'The quotient is $2z_0+h$. All dots move to $2$ when $h\\to0$, from every direction. So $f\'(1)=2$.' },
          { goal: 'For $f(z)=|z|^2$, find a point where the quotients come within $\\tfrac14$ of one number.', setup: start('abs', 1), check: () => need('abs') || (z0 ? 'the green and the pink dots stay apart.' : s <= 0.25 || 'take a smaller $h$.'), hint: 'There are only two points to try.', why: 'At $z_0=0$ the quotient is $|h|^2/h=\\bar h$, which tends to $0$. So $|z|^2$ has a complex derivative at $0$, and nowhere else.' },
          { goal: 'For $f(z)=|z|^2$ at $z_0=1$, choose $h$ so small that all quotients are within distance $\\tfrac12$ of one number.', setup: start('abs', 1), impossible: true, check: () => need('abs', 1) || 'the largest distance between two quotients is $' + spread().toFixed(2) + '$.', why: 'For real $h$ the quotients tend to $2$, and for imaginary $h$ they tend to $0$. The function is as smooth as you like on $\\mathbb{R}^2$, but there is no complex derivative.' },
          { goal: 'For $f(z)=\\bar z$, choose $h$ so that all quotients are within distance $\\tfrac12$ of one number.', setup: start('bar', 1), impossible: true, check: () => need('bar') || 'the quotients fill the unit circle.', why: 'The quotient is $\\bar h/h$. It depends on the direction of $h$ only, not on its size. So the picture is the same for every $h$, and at every point.' },
        ],
        onSelect: () => draw(),
      });
      draw();
    },
  },
  // Domain colouring of a product of (z - p)^k over three fixed points; the reader sets the orders k.
  'dc': {
    height: 280,
    desc: 'A coloured picture of a function with zeros or poles at −1, 0 and 1, and the colours along a circle round them.',
    draw(fig) {
      const P = fig.plane(145, 140, 60, 2.2, 2.2, true);
      let k = [1, 0, 0]; const pts = [[-1, 0], [0, 0], [1, 0]], R = 1.6, sum = () => k[0] + k[1] + k[2], next = { 0: 1, 1: 2, 2: -1, '-1': -2, '-2': 0 };
      const val = (z) => pts.reduce((a, p, i) => { const d = sub(z, p); return [a[0] + k[i] * Math.log(abs(d) + 1e-9), a[1] + k[i] * Math.atan2(d[1], d[0])]; }, [0, 0]);   // log|f|, arg f
      function rgb(t, m){ const l = 0.5 + 0.42 * (2 / Math.PI) * Math.atan(m), a = 0.95 * Math.min(l, 1 - l), h = ((t * 6 / Math.PI) % 12 + 12) % 12; return [0, 8, 4].map((n) => { const q = (n + h) % 12; return Math.round(255 * (l - a * Math.max(-1, Math.min(q - 3, 9 - q, 1)))); }); }
      // The picture is a bitmap file made here: a 54-byte header, then the rows from the bottom up, each pixel as blue, green, red.
      const N = fig.still ? 48 : 132, size = 54 + 3 * N * N, bmp = new Uint8Array(size), head = new DataView(bmp.buffer);
      [[2, size], [10, 54], [14, 40], [18, N], [22, N], [26, 1 + (24 << 16)], [34, 3 * N * N]].forEach(([i, v]) => head.setUint32(i, v, true)); bmp.set([66, 77]);
      const url = () => { let t = ''; for(let i = 0; i < size; i += 8192) t += String.fromCharCode(...bmp.subarray(i, i + 8192)); return 'data:image/bmp;base64,' + btoa(t); };
      function draw(){
        fig.clear();
        for(let j = 0; j < N; j++) for(let i = 0; i < N; i++){ const v = val([(i + 0.5) / N * 4.4 - 2.2, (j + 0.5) / N * 4.4 - 2.2]), c = rgb(v[1], v[0]); bmp.set([c[2], c[1], c[0]], 54 + 3 * (j * N + i)); }
        P.image(url());
        P.ring([0, 0], R, { stroke: 'var(--panel)', 'stroke-width': 5 }); P.ring([0, 0], R, { stroke: 'var(--ink)', 'stroke-width': 2 });
        pts.forEach((p, i) => { P.dot(p, 13, 'var(--panel)', { stroke: 'var(--ink)', 'stroke-width': 2 }); P.text(p, num(k[i]), {}, 0, 5); P.tap('p' + i, 'order at ' + fmt(p) + ': ' + k[i], null, circle(p, 0.32, 40), () => { k[i] = next[k[i]]; goals.update(); draw(); }); });
        const L = { 'text-anchor': 'start' }; fig.write(300, 50, 'number in a dot: the order there', L); fig.write(300, 74, 'positive: zero, negative: pole', L);
        fig.write(300, 130, 'the colours along the circle,', L); fig.write(300, 152, 'once counterclockwise:', L);
        for(let i = 0; i < 128; i++){ const c = rgb(val(pol(R, (i + 0.5) / 128 * 2 * Math.PI))[1], 0); fig.bar(300 + 2 * i, 166, 2.4, 30, 'rgb(' + c + ')'); }
        fig.write(300, 224, 'colour wheel: ' + (sum() ? Math.abs(sum()) + (Math.abs(sum()) === 1 ? ' turn ' : ' turns ') + (sum() > 0 ? 'forwards' : 'backwards') : 'no full turn'), Object.assign({ 'font-weight': 700 }, L));
      }
      const setup = () => { k = [1, 0, 0]; }, z = () => k.some((x) => x > 0), p = () => k.some((x) => x < 0), say = () => 'the number of turns is $' + sum() + '$.';
      const goals = fig.goals({
        state: () => k,
        targets: [
          { goal: 'Let the colours run three times forwards round the circle.', setup, check: () => sum() === 3 || say(), hint: 'Every zero inside the circle helps.', why: 'Near a zero of order $n$ the function looks like $c\\,(z-p)^n$, so its argument makes $n$ turns. Arguments add when functions are multiplied, so the turns add too.' },
          { goal: 'Let the colours make no full turn, although there is a zero inside the circle.', setup, check: () => !z() ? 'there is no zero.' : sum() === 0 || say(), hint: 'What turns the other way?', why: 'A pole of order $n$ gives $n$ turns backwards. Zeros and poles can cancel in this count.' },
          { goal: 'Let the colours run backwards, without any pole inside the circle.', setup, impossible: true, check: () => p() ? 'there is a pole.' : say(), why: 'The number of turns is the number of zeros minus the number of poles, counted with their orders. Without poles it cannot be negative. This is the argument principle of section 20.' },
        ],
        onSelect: () => draw(),
      });
      draw();
    },
  },
  // The path from -2 to 2 through one point m, and the exact integral of z, conj z or 1/z along it.
  'contour': {
    height: 280, last: 198,
    desc: 'A path from −2 to 2 with one bend, and the value of the integral along it.',
    draw(fig) {
      const P = fig.plane(145, 140, 44, 3);
      let fn = 'id', m = [0, 2]; const btn = fig.choice('ct-f', () => fn, (v) => { fn = v; goals.update(); draw(); });
      const bad = () => fn === 'inv' && m[1] === 0, I = () => fn === 'id' ? [0, 0] : fn === 'bar' ? [0, -4 * m[1]] : [0, m[1] > 0 ? -Math.PI : Math.PI];
      const say = () => bad() ? 'not defined' : fn === 'inv' ? (m[1] > 0 ? '−πi' : 'πi') : fmt(I());
      function draw(){
        btn(); fig.clear();
        P.path([[-2, 0], [0, 2], [2, 0]], { stroke: 'var(--mute)', 'stroke-dasharray': '5 4' }); P.path([[-2, 0], m, [2, 0]], { stroke: 'var(--yellow)', 'stroke-width': 3 });
        for(const [a, b] of [[[-2, 0], m], [m, [2, 0]]]){ const d = sub(b, a), l = abs(d); if(l < 0.6) continue; const t = Math.atan2(d[1], d[0]), c = [(a[0] + b[0]) / 2, (a[1] + b[1]) / 2]; P.path([2.5, 0, -2.5].map((s) => add(c, pol(s ? 0.22 : 0.05, t + s))), { stroke: 'var(--yellow)', 'stroke-width': 3 }); }
        if(fn === 'inv') P.cross([0, 0], 'var(--pink)'); P.dot([-2, 0], 6, 'var(--green)'); P.dot([2, 0], 6, 'var(--green)');
        P.drag('m', 'the point the path goes through', m, { ok: box(2.5) }, (v) => { m = v; goals.update(); draw(); });
        const L = { 'text-anchor': 'start' }, t = (y, a, o) => fig.write(306, y, a, Object.assign({}, L, o)); t(70, 'path from −2 to 2'); t(94, 'through ' + fmt(m)); t(148, 'integral of f along the path:'); t(174, say(), { 'font-weight': 700, 'font-size': 18 });
        if(bad()) t(198, 'the path runs into the pole');
      }
      const start = (k) => () => { fn = k; m = [0, 2]; }, NAME = { id: 'z', bar: '\\bar z', inv: '\\tfrac1z' }, need = (k) => fn === k ? null : 'this goal is about $' + NAME[k] + '$.', hit = '$\\tfrac1z$ is not defined at $0$, and the path runs through it.';
      const goals = fig.goals({
        state: () => [fn, m],
        targets: [
          { goal: 'Change the path so that the integral of $z$ changes.', setup: start('id'), impossible: true, check: () => need('id') || 'the integral is still $0$.', why: '$z$ has the antiderivative $\\tfrac12z^2$. So the integral is $\\tfrac12\\cdot2^2-\\tfrac12\\cdot(-2)^2=0$ for every path from $-2$ to $2$. Only the end points matter.' },
          { goal: 'Make the integral of $\\bar z$ equal to $4i$.', setup: start('bar'), check: () => need('bar') || m[1] === -1 || 'the integral is $' + (-4 * m[1]) + 'i$.', hint: 'What happens when you move the point down?', why: 'For $\\bar z$ the integral depends on the path. Two paths differ by $2i$ times the area between them, counted with a sign. Here only the height of the point matters: moving it sideways changes nothing. $\\bar z$ is not holomorphic and has no antiderivative.' },
          { goal: 'Make the integral of $\\tfrac1z$ equal to $\\pi i$.', setup: start('inv'), check: () => need('inv') || (bad() ? hit : m[1] < 0 || 'the integral is $-\\pi i$.'), hint: 'Small changes do nothing. Make a big one.', why: 'Below $0$ the integral is $\\pi i$, and above it is $-\\pi i$. The value jumps when the path crosses $0$. The difference $2\\pi i$ is the integral once round $0$.' },
          { goal: 'Find a third value for the integral of $\\tfrac1z$.', setup: start('inv'), impossible: true, check: () => need('inv') || (bad() ? hit : 'the integral is $' + (m[1] > 0 ? '-' : '') + '\\pi i$, one of the two known values.'), why: 'As long as the path does not cross $0$, moving it does not change the integral. With one bend the path passes above $0$ or below it, so there are two values. (A path that winds round $0$ several times gives others.)' },
        ],
        onSelect: () => draw(),
      });
      draw();
    },
  },
  // (1/2 pi i) times the integral of z^2/(z - a) over |z| = 1.5; dots on the circle show the size of the integrand.
  'cauchy-formula': {
    height: 280,
    desc: 'A circle and a movable point a; dots on the circle show how large the integrand is.',
    draw(fig) {
      const P = fig.plane(145, 140, 47, 2.8), R = 1.5;
      let a = [0.5, 0.5]; const f = () => mul(a, a), where = () => Math.abs(abs(a) - R) < 1e-9 ? 'on' : abs(a) < R ? 'in' : 'out', I = () => where() === 'in' ? f() : [0, 0];
      function draw(){
        fig.clear(); P.ring([0, 0], R, { stroke: 'var(--blue)', 'stroke-width': 2.5 });
        if(where() !== 'on') for(const z of circle([0, 0], R, 32).slice(1)) P.dot(z, Math.min(16, 2 + 2 * abs(div(mul(z, z), sub(z, a)))), 'color-mix(in srgb, var(--blue) 55%, transparent)');
        P.drag('a', 'the point a', a, { ok: box(2.5) }, (v) => { a = v; goals.update(); draw(); });
        const L = { 'text-anchor': 'start' }, t = (y, s, o) => fig.write(306, y, s, Object.assign({}, L, o)); t(56, 'a = ' + fmt(a), { 'font-weight': 700 }); t(80, 'f(a) = a² = ' + fmt(f()));
        t(128, 'Cauchy integral:'); t(152, where() === 'on' ? 'not defined, a is on the circle' : fmt(I()), { 'font-weight': 700 }); t(200, 'big dots: here f(z)/(z − a)'); t(222, 'is large');
      }
      const setup = () => { a = [0.5, 0.5]; }, say = () => where() === 'on' ? '$a$ lies on the circle.' : 'the Cauchy integral is $' + fmt(I()).replace(/−/g, '-') + '$.', is = (x, y) => where() !== 'on' && I()[0] === x && I()[1] === y;
      const goals = fig.goals({
        state: () => a,
        targets: [
          { goal: 'Make the Cauchy integral equal to $-1$.', setup, check: () => is(-1, 0) || say(), hint: 'Inside the circle the integral returns $f(a)$. When is $a^2=-1$?', why: 'For $a=\\pm i$ the integral is $f(a)=-1$. The integral uses only values of $f$ on the circle, and still it knows $f(a)$.' },
          { goal: 'Make the Cauchy integral $0$ although $f(a)\\ne0$.', setup, check: () => where() === 'on' ? say() : where() === 'in' ? (abs(a) ? say() : '$f(a)=0$.') : true, hint: 'The formula has a condition on $a$.', why: 'Outside the circle $\\frac{f(z)}{z-a}$ is holomorphic on and inside the circle. So the integral is $0$ by Cauchy’s theorem, and says nothing about $f(a)$.' },
          { goal: 'Make the Cauchy integral equal to $4$.', setup, impossible: true, check: () => say(), why: 'The value would have to be $a^2=4$, so $a=\\pm2$. But these points lie outside the circle, where the integral is $0$.' },
        ],
        onSelect: () => draw(),
      });
      draw();
    },
  },
  // The disk of convergence of the Taylor series at c: it reaches to the nearest singularity.
  'taylor': {
    height: 280,
    desc: 'A movable centre and the disk of convergence, which reaches to the nearest singularity.',
    draw(fig) {
      const P = fig.plane(145, 140, 40, 3.3);
      let fn = 'geo', c = [0, 0]; const btn = fig.choice('ty-f', () => fn, (v) => { fn = v; goals.update(); draw(); }), SG = { geo: [[1, 0]], runge: [[0, 1], [0, -1]] };
      const R = () => Math.min(...SG[fn].map((s) => abs(sub(s, c))));
      function draw(){
        btn(); fig.clear(); P.ring(c, R(), { stroke: 'var(--blue)', 'stroke-width': 2.5, fill: 'color-mix(in srgb, var(--blue) 20%, transparent)' });
        SG[fn].forEach((s) => P.cross(s, 'var(--pink)')); P.drag('c', 'the centre of the series', c, { ok: box(2.5) }, (v) => { c = v; goals.update(); draw(); });
        const L = { 'text-anchor': 'start' }, t = (y, s, o) => fig.write(306, y, s, Object.assign({}, L, o)); t(70, 'centre z₀ = ' + fmt(c), { 'font-weight': 700 }); t(100, 'the Taylor series converges'); t(122, 'in the blue disk'); t(162, 'radius: ' + num(R(), 3), { 'font-weight': 700 }); t(202, 'pink: f is not defined here', { fill: 'var(--pink)' });
      }
      const start = (k) => () => { fn = k; c = [0, 0]; }, need = (k, t) => fn === k ? null : 'this goal is about $' + t + '$.', r = '\\tfrac1{1+z^2}';
      const goals = fig.goals({
        state: () => [fn, c],
        targets: [
          { goal: 'For $f(z)=\\tfrac1{1-z}$, find a centre whose disk contains the point $-2$.', setup: start('geo'), check: () => need('geo', '\\tfrac1{1-z}') || abs(sub([-2, 0], c)) < R() - 1e-9 || '$-2$ is not in the disk.', hint: 'Move away from the pole.', why: 'Around $0$ the series is $1+z+z^2+\\cdots$, with radius $1$. At $-2$ it diverges, although $f(-2)=\\tfrac13$ is a perfectly good value. Another centre gives a series that works there.' },
          { goal: 'For $f(z)=' + r + '$, find a centre on the real axis with radius $\\sqrt2$.', setup: start('runge'), check: () => need('runge', r) || (c[1] ? 'the centre is not on the real axis.' : Math.abs(R() - Math.SQRT2) < 1e-9 || 'the radius is $' + R().toFixed(3) + '$.'), hint: 'The nearest singularities are $\\pm i$.', why: 'The distance from $\\pm1$ to $\\pm i$ is $\\sqrt2$. On the real axis $f$ has no singularity at all, but its Taylor series still feels the points $\\pm i$.' },
          { goal: 'For $f(z)=' + r + '$, find a centre on the real axis with radius less than $1$.', setup: start('runge'), impossible: true, check: () => need('runge', r) || (c[1] ? 'the centre is not on the real axis.' : 'the radius is $' + R().toFixed(3) + '$.'), why: 'The radius is the distance to the nearest singularity, and every real number has distance at least $1$ from $\\pm i$.' },
        ],
        onSelect: () => draw(),
      });
      draw();
    },
  },
  // p(z) = z^3 - 2z + 4 = (z + 2)(z^2 - 2z + 2) on |z| = R, and its image curve scaled to the frame.
  'fta': {
    height: 318,
    desc: 'On the left a circle and the three roots; on the right the image of the circle under the polynomial.',
    draw(fig) {
      const P = fig.plane(130, 130, 38, 3.2), Q = fig.plane(420, 130, 120, 1.01, 1.01, true); const inp = fig.control('fa-r', 10), out = fig.control('fa-r-v');
      const roots = [[-2, 0], [1, 1], [1, -1]], p = (z) => add(sub(mul(z, mul(z, z)), [2 * z[0], 2 * z[1]]), [4, 0]), R = () => inp.value / 20;
      const hit = () => roots.some((r) => Math.abs(abs(r) - R()) < 1e-9), W = () => roots.filter((r) => abs(r) < R()).length; inp.addEventListener('input', () => { goals.update(); draw(); });
      function draw(){
        out.textContent = 'R = ' + num(R()); fig.clear();
        const c = circle([0, 0], R(), 360).map(p), m = Math.max(5, ...c.map(abs)) * 1.08, s = (z) => [z[0] / m, z[1] / m];
        roots.forEach((r) => P.dot(r, 6, 'var(--pink)')); P.ring([0, 0], Math.max(R(), 0.02), { stroke: 'var(--blue)', 'stroke-width': 2.5 });
        Q.path([[-1, -1], [1, -1], [1, 1], [-1, 1]], { close: 1, fill: 'var(--inset)', stroke: 'var(--line)' }); Q.path([[-1, 0], [1, 0]], { stroke: 'var(--line)' }); Q.path([[0, -1], [0, 1]], { stroke: 'var(--line)' });
        Q.path(c.map(s), { stroke: 'var(--yellow)', 'stroke-width': 2.5 }); Q.dot(s([4, 0]), 5, 'var(--green)'); Q.dot([0, 0], 6, 'var(--ink)');
        fig.write(130, 278, 'circle |z| = R; pink: roots of p'); fig.write(420, 278, 'its image; large dot: 0, green: 4'); fig.write(290, 306, hit() ? 'the image runs through 0' : 'the image winds round 0: ' + W() + (W() === 1 ? ' time' : ' times'), { 'font-weight': 700 });
      }
      const setup = () => { inp.value = 10; }, say = () => hit() ? 'the image runs through $0$, so there is no winding number.' : 'the winding number is $' + W() + '$.';
      const goals = fig.goals({
        state: () => +inp.value,
        targets: [
          { goal: 'Make the image wind round $0$ three times.', setup, check: () => (!hit() && W() === 3) || say(), hint: 'Think of a very large circle.', why: 'On a large circle $z^3$ is much larger than $-2z+4$, so $p(z)$ goes round three times, as $z^3$ does. On a tiny circle $p(z)$ stays near $p(0)=4$ and does not go round at all.' },
          { goal: 'Make the image run exactly through $0$.', setup, check: () => hit() || say(), hint: 'It has to happen between winding numbers $2$ and $3$.', why: 'At $R=2$ the circle contains the root $-2$. The winding number can only change when the curve crosses $0$. So somewhere between the tiny and the large circle there must be a root. That proves the theorem.' },
          { goal: 'Make the image wind round $0$ exactly once.', setup, impossible: true, check: () => say(), why: 'The winding number is the number of roots inside the circle. The coefficients are real, so $1+i$ and $1-i$ are both roots. They have the same absolute value and enter together, and the number jumps from $0$ to $2$.' },
        ],
        onSelect: () => draw(),
      });
      draw();
    },
  },
  // |z^2 + 1/4| on the closed unit disk, and a ring of neighbours of z: larger or smaller than |f(z)|?
  'maxmod': {
    height: 280,
    desc: 'The unit disk shaded by the absolute value of f, a movable point and a ring of neighbours.',
    draw(fig) {
      const P = fig.plane(145, 140, 112, 1.2);
      let z = [0.5, 0.5]; const f = (v) => abs(add(mul(v, v), [0.25, 0]));
      const near = () => circle(z, 0.17, 24).slice(1).filter((v) => abs(v) <= 1), big = () => near().filter((v) => f(v) > f(z) + 1e-9).length, small = () => near().filter((v) => f(v) < f(z) - 1e-9).length, edge = () => abs(z) > 1 - 1e-9;
      const s = 0.1, shade = () => { for(let i = -10; i < 10; i++) for(let j = -10; j < 10; j++){ const v = [(i + 0.5) * s, (j + 0.5) * s]; if(abs(v) < 1) P.cell(i * s, j * s, s, s, 'color-mix(in srgb, var(--blue) ' + Math.round(4 + 56 * f(v) / 1.25) + '%, var(--panel))'); } };
      function draw(){
        fig.clear(); shade(); P.ring([0, 0], 1, { stroke: 'var(--ink)', 'stroke-width': 2 });
        P.drag('z', 'the point z', z, { step: 0.25, r: 6, ok: (v) => abs(v) <= 1 + 1e-9 }, (v) => { z = v; goals.update(); draw(); });
        near().forEach((v) => { const up = f(v) > f(z) + 1e-9; P.dot(v, up ? 5 : 3.5, up ? 'var(--pink)' : 'var(--ink)', { stroke: 'var(--panel)' }); });
        const L = { 'text-anchor': 'start' }, t = (y, a, o) => fig.write(306, y, a, Object.assign({}, L, o)); t(56, 'stronger blue: |f| is larger'); t(100, 'z = ' + fmt(z), { 'font-weight': 700 }); t(124, '|f(z)| = ' + num(f(z), 3), { 'font-weight': 700 });
        t(168, 'points round z:'); t(192, 'large pink dot: |f| is larger there', { fill: 'var(--pink)' }); t(216, 'small dot: |f| is not larger there');
      }
      const setup = () => { z = [0.5, 0.5]; };
      const goals = fig.goals({
        state: () => z,
        targets: [
          { goal: 'Find a point of the closed disk where $|f|$ is as large as possible.', setup, check: () => f(z) > 1.25 - 1e-9 || '$|f(z)|=' + f(z).toFixed(3) + '$, and the maximum is larger.', hint: 'Follow the pink dots.', why: 'At $z=\\pm1$ we have $|f(z)|=\\tfrac54$. There are always pink dots until you reach the edge.' },
          { goal: 'Find a point where <em>all</em> neighbours have larger $|f|$.', setup, check: () => (big() === near().length) || 'some neighbours have smaller $|f|$.', hint: 'What is the smallest possible value of $|f|$?', why: 'At $z=\\pm\\tfrac i2$ we have $f(z)=0$. A minimum of $|f|$ inside is possible, but only at a zero of $f$: otherwise $\\tfrac1f$ would have a maximum there.' },
          { goal: 'Find a point <em>inside</em> the disk, not on the edge, where all neighbours have smaller $|f|$.', setup, impossible: true, check: () => edge() ? '$z$ is on the edge.' : 'there are neighbours with larger $|f|$.', why: 'By Cauchy’s formula, $f(z)$ is the average of $f$ over any small circle round $z$. An average cannot be larger in absolute value than all the numbers averaged. Even at $z=0$, where $f\'(z)=0$, there are pink dots.' },
        ],
        onSelect: () => draw(),
      });
      draw();
    },
  },
  // f(z) = z^2 + 3z/2 on the unit disk: how often is a value w taken?
  'open-mapping': {
    height: 304,
    desc: 'The unit disk and its image under f, whose boundary curve makes a small loop.',
    draw(fig) {
      const P = fig.plane(140, 140, 100, 1.28), Q = fig.plane(440, 140, 48, 2.67);
      let w = [1, 0.5]; const f = (z) => add(mul(z, z), [1.5 * z[0], 1.5 * z[1]]);
      const sols = () => { const d = add(w, [0.5625, 0]), r = Math.sqrt(abs(d)), t = Math.atan2(d[1], d[0]) / 2, q = pol(r, t); return [add([-0.75, 0], q), sub([-0.75, 0], q)].filter((z) => abs(z) < 1 - 1e-9); };
      function draw(){
        fig.clear(); P.ring([0, 0], 1, { stroke: 'var(--blue)', 'stroke-width': 2.5, fill: 'color-mix(in srgb, var(--blue) 14%, transparent)' });
        Q.path(circle([0, 0], 1, 240).map(f), { close: 1, 'stroke-width': 2.5, fill: 'color-mix(in srgb, var(--blue) 14%, transparent)' }); Q.ring([0, 0], 0.5, { stroke: 'var(--green)', 'stroke-width': 2, 'stroke-dasharray': '5 4' }); Q.dot([0, 0], 4, 'var(--green)');
        P.dot([0, 0], 4, 'var(--green)'); sols().forEach((z) => P.dot(z, 8, 'var(--pink)'));
        Q.drag('w', 'the value w', w, { step: 0.25, ok: box(2.5) }, (v) => { w = v; goals.update(); draw(); });
        fig.write(140, 292, 'solutions of f(z) = w: ' + sols().length, { 'font-weight': 700, fill: 'var(--pink)' }); fig.write(440, 292, 'w = ' + fmt(w), { 'font-weight': 700 });
      }
      const setup = () => { w = [1, 0.5]; }, say = () => 'the number of solutions in the disk is $' + sols().length + '$.';
      const goals = fig.goals({
        state: () => w,
        targets: [
          { goal: 'Find a value $w$ that is taken twice in the disk.', setup, check: () => sols().length === 2 || say(), hint: 'The blue curve has a small loop inside.', why: 'The number of solutions of $f(z)=w$ is the number of times the blue curve winds round $w$. Inside the small loop it is $2$.' },
          { goal: 'Find a value $w$ with $|w|\\le\\tfrac54$ that is not taken in the disk.', setup, check: () => abs(w) > 1.25 ? '$|w|\\gt\\tfrac54$.' : !sols().length || say(), hint: 'Look to the left.', why: 'So the image is not large in every direction. Openness only promises <em>some</em> small disk round each value.' },
          { goal: 'Find a value inside the green dashed circle that is not taken.', setup, impossible: true, check: () => abs(w) >= 0.5 ? '$w$ is not inside the green circle.' : say(), why: 'The blue curve does not enter the green circle, so it winds equally often round all points in it. The value $0=f(0)$ is taken, and therefore all of them are. This is the proof of the open mapping theorem.' },
        ],
        onSelect: () => draw(),
      });
      draw();
    },
  },
  // f(z) = z (z - a)/(1 - conj(a) z) for |a| <= 1, and the image of the circle |z| = 1/2.
  'schwarz': {
    height: 280,
    desc: 'The unit disk, the circle of radius one half and its image under f.',
    draw(fig) {
      const P = fig.plane(145, 140, 112, 1.2);
      let a = [0.25, 0.25]; const rot = () => abs(a) > 1 - 1e-9, f = (z) => rot() ? mul([-a[0], -a[1]], z) : mul(z, div(sub(z, a), sub([1, 0], mul([a[0], -a[1]], z))));
      const top = () => Math.max(...circle([0, 0], 0.5, 360).map((z) => abs(f(z))));
      function draw(){
        fig.clear(); P.ring([0, 0], 1, { stroke: 'var(--ink)', 'stroke-width': 2 }); P.ring([0, 0], 0.5, { stroke: 'var(--blue)', 'stroke-width': 2.5, 'stroke-dasharray': '6 4' });
        P.path(circle([0, 0], 0.5, 360).map(f), { stroke: 'var(--pink)', 'stroke-width': 3 }); P.dot([0, 0], 4, 'var(--ink)');
        P.drag('a', 'the parameter a', a, { step: 0.25, ok: (v) => abs(v) <= 1 + 1e-9 }, (v) => { a = v; goals.update(); draw(); }); P.text(a, 'a', { fill: 'var(--yellow)', 'font-weight': 700 }, 0, -14);
        const L = { 'text-anchor': 'start' }, t = (y, s, o) => fig.write(306, y, s, Object.assign({}, L, o)); t(56, 'a = ' + fmt(a), { 'font-weight': 700 }); t(96, 'blue: the circle |z| = ½', { fill: 'var(--blue)' }); t(120, 'pink: its image under f', { fill: 'var(--pink)' }); t(160, 'largest |f(z)| on it: ' + num(top(), 3)); t(184, '|f′(0)| = |a| = ' + num(abs(a), 3));
      }
      const setup = () => { a = [0.25, 0.25]; };
      const goals = fig.goals({
        state: () => a,
        targets: [
          { goal: 'Make the pink curve a circle of radius $\\tfrac14$ round $0$.', setup, check: () => !abs(a) || 'on the pink curve $|f|$ reaches $' + top().toFixed(3) + '$.', hint: 'Which simple function sends $|z|=\\tfrac12$ to $|w|=\\tfrac14$?', why: 'For $a=0$ we have $f(z)=z^2$. Then $f\'(0)=0$, and all points move towards $0$.' },
          { goal: 'Make the pink curve lie exactly on the blue one.', setup, check: () => rot() || 'on the pink curve $|f|$ reaches only $' + top().toFixed(3) + '$.', hint: 'Bring $a$ to the edge.', why: 'For $|a|=1$ the fraction is constant, and $f(z)=-az$ is a rotation. Only rotations reach the bound.' },
          { goal: 'Make the pink curve leave the blue disk.', setup, impossible: true, check: () => 'on the pink curve $|f|$ is at most $' + top().toFixed(3) + '$.', why: 'This is Schwarz’s lemma: $|f(z)|\\le|z|$ for every holomorphic $f\\colon\\mathbb{D}\\to\\mathbb{D}$ with $f(0)=0$, not only for the functions in this figure.' },
        ],
        onSelect: () => draw(),
      });
      draw();
    },
  },
  // 1/((z-1)(z-2)) = 1/(z-2) - 1/(z-1): each fraction has two geometric series, inside or outside its circle.
  'laurent': {
    height: 280, last: 236,
    desc: 'Circles of radius 1 and 2 through the two poles, with the region where both chosen series converge.',
    draw(fig) {
      const P = fig.plane(145, 140, 40, 3.3);
      let A = 'in', B = 'out'; const rows = [fig.choice('lr-a', () => A, (v) => { A = v; goals.update(); draw(); }), fig.choice('lr-b', () => B, (v) => { B = v; goals.update(); draw(); })];
      const lo = () => Math.max(A === 'out' ? 1 : 0, B === 'out' ? 2 : 0), hi = () => Math.min(A === 'in' ? 1 : Infinity, B === 'in' ? 2 : Infinity), has = (r) => lo() < r && r < hi();
      function draw(){
        rows.forEach((f) => f()); fig.clear();
        if(lo() < hi()){ P.band(lo(), Math.min(hi(), 6), 'color-mix(in srgb, var(--green) 28%, transparent)'); }
        P.ring([0, 0], 1, {}); P.ring([0, 0], 2, {}); P.cross([1, 0], 'var(--pink)'); P.cross([2, 0], 'var(--pink)');
        [[0, 0.5, '½'], [0, 1.5, '3/2'], [0, 3, '3']].forEach(([x, y, s]) => { P.dot([x, -y], 5, has(y) ? 'var(--green)' : 'var(--mute)'); P.text([x, -y], s, {}, 18, 5); });
        const L = { 'text-anchor': 'start' }, t = (y, s, o) => fig.write(300, y, s, Object.assign({}, L, o));
        t(40, '−1/(z − 1) ='); t(64, A === 'in' ? '1 + z + z² + z³ + …' : '−1/z − 1/z² − 1/z³ − …', { 'font-weight': 700 }); t(86, A === 'in' ? 'for |z| < 1' : 'for |z| > 1'); t(122, '1/(z − 2) ='); t(146, B === 'in' ? '−1/2 − z/4 − z²/8 − …' : '1/z + 2/z² + 4/z³ + …', { 'font-weight': 700 }); t(168, B === 'in' ? 'for |z| < 2' : 'for |z| > 2');
        t(212, 'green: both series converge', { fill: 'var(--green)' }); if(lo() >= hi()) t(236, 'here: nowhere', { 'font-weight': 700 });
      }
      const setup = () => { A = 'in'; B = 'out'; }, say = (r) => () => has(r) || 'at $|z|=' + r + '$ one of the two series diverges.';
      const goals = fig.goals({
        state: () => [A, B],
        targets: [
          { goal: 'Get an expansion that is valid for $|z|=\\tfrac12$.', setup, check: say(0.5), hint: 'Both poles are farther out.', why: 'With only positive powers this is the Taylor series at $0$. It converges for $|z|\\lt1$.' },
          { goal: 'Get an expansion that is valid for $|z|=\\tfrac32$.', setup, check: say(1.5), hint: 'One pole is farther in, the other farther out.', why: 'Negative powers come from the pole inside, positive powers from the pole outside. The expansion holds on the annulus $1\\lt|z|\\lt2$.' },
          { goal: 'Get an expansion that is valid for $|z|=3$.', setup, check: say(3), hint: 'Now both poles are farther in.', why: 'For $|z|\\gt2$ there are only negative powers. The same function has three expansions round $0$, one for each region between the poles.' },
          { goal: 'Get one expansion that is valid for $|z|=\\tfrac12$ and for $|z|=\\tfrac32$.', setup, impossible: true, check: () => has(0.5) ? 'it is not valid for $|z|=\\tfrac32$.' : has(1.5) ? 'it is not valid for $|z|=\\tfrac12$.' : 'it is valid for neither.', why: 'It would converge on the whole region between these circles, including $z=1$, and its sum would be continuous there. But $f$ has a pole at $1$.' },
        ],
        onSelect: () => draw(),
      });
      draw();
    },
  },
  // |f| at distance 1, 1/2, ..., 1/16 from 0 along one of eight directions, on a logarithmic scale.
  'singularity': {
    height: 276,
    desc: 'Eight directions towards 0, and bars for the size of f at five points on the way.',
    draw(fig) {
      const P = fig.plane(120, 130, 90, 1.25);
      let fn = 'sinc', d = 0; const btn = fig.choice('sg-f', () => fn, (v) => { fn = v; goals.update(); draw(); });
      const RS = [1, 0.5, 0.25, 0.125, 0.0625], cos = () => [1, Math.SQRT1_2, 0, -Math.SQRT1_2, -1, -Math.SQRT1_2, 0, Math.SQRT1_2][d], sinc = (z) => { const s = [Math.sin(z[0]) * Math.cosh(z[1]), Math.cos(z[0]) * Math.sinh(z[1])]; return abs(s) / abs(z); };
      const lg = (r) => fn === 'pole' ? -2 * Math.log10(r) : fn === 'ess' ? cos() / r / Math.LN10 : Math.log10(sinc(pol(r, d * Math.PI / 4)));
      const kind = () => fn === 'pole' ? 'inf' : fn === 'sinc' ? 'fin' : cos() > 0 ? 'inf' : cos() < 0 ? 'zero' : 'one';
      function draw(){
        btn(); fig.clear();
        for(let i = 0; i < 8; i++){ const e = pol(1.08, i * Math.PI / 4), at = e; P.dot(at, i === d ? 9 : 6, i === d ? 'var(--yellow)' : 'var(--panel)', { stroke: 'var(--mute)', 'stroke-width': 2 }); P.tap('d' + i, 'direction ' + 45 * i + ' degrees', i === d, circle(at, 0.17, 40), () => { d = i; goals.update(); draw(); }); }
        const e = pol(1, d * Math.PI / 4); P.path([[0, 0], [0.98 * e[0], 0.98 * e[1]]], { stroke: 'var(--yellow)', 'stroke-width': 1.5 }); RS.forEach((r) => P.dot([e[0] * r, e[1] * r], 4.5, 'var(--blue)')); P.dot([0, 0], 4, 'var(--pink)');
        const y0 = 130, X = (i) => 296 + 52 * i; fig.bar(270, y0 - 0.75, 282, 1.5, 'var(--mute)');
        RS.forEach((r, i) => { const v = lg(r), h = Math.max(-70, Math.min(70, 10 * v)), pw = Math.round(v), s = Math.abs(v) < 0.005 ? '1' : Math.abs(v) < 2.5 ? num(10 ** v, Math.abs(v) < 1 && v < 0 ? 3 : 2) : '10^{' + num(pw) + '}'; if(Math.abs(h) > 0.5) fig.bar(X(i) - 14, h > 0 ? y0 - h : y0, 28, Math.abs(h), h > 0 ? 'var(--pink)' : 'var(--green)'); fig.write(X(i), h >= 0 ? y0 - h - 8 : y0 - h + 18, s); fig.write(X(i), 244, ['1', '1/2', '1/4', '1/8', '1/16'][i], { fill: 'var(--mute)' }); });
        fig.write(400, 22, 'the size |f(z)|', { 'font-weight': 700 }); fig.write(400, 266, 'distance |z| from 0');
      }
      const start = (k) => () => { fn = k; d = 0; }, need = (k, t) => fn === k ? null : 'this goal is about $' + t + '$.', E = 'e^{1/z}';
      const goals = fig.goals({
        state: () => [fn, d],
        targets: [
          { goal: 'For $e^{1/z}$, find a direction in which the values tend to $0$.', setup: start('ess'), check: () => need('ess', E) || kind() === 'zero' || 'they do not tend to $0$.', hint: '$|e^{1/z}|=e^{\\operatorname{Re}(1/z)}$.', why: 'To the left of $0$ the real part of $\\tfrac1z$ tends to $-\\infty$. To the right it tends to $+\\infty$, and the values explode.' },
          { goal: 'For $e^{1/z}$, find a direction in which $|f|$ neither grows nor shrinks.', setup: start('ess'), check: () => need('ess', E) || kind() === 'one' || 'the size changes.', hint: 'When is $\\tfrac1z$ purely imaginary?', why: 'On the imaginary axis $|e^{1/z}|=1$, but the values run round the unit circle faster and faster. So all kinds of behaviour happen near one essential singularity.' },
          { goal: 'For $\\tfrac1{z^2}$, find a direction in which $|f|$ stays bounded.', setup: start('pole'), impossible: true, check: () => need('pole', '\\tfrac1{z^2}') || '$|f(z)|=\\tfrac1{|z|^2}$ tends to $\\infty$.', why: 'At a pole $|f(z)|\\to\\infty$ from every direction. That is what separates it from an essential singularity.' },
          { goal: 'Choose the function that could be repaired by giving it one value at $0$.', setup: start('pole'), check: () => fn === 'sinc' || 'its values near $0$ do not approach one number.', hint: 'Look at the directions, one after another.', why: '$\\dfrac{\\sin z}z=1-\\dfrac{z^2}6+\\cdots$ tends to $1$ from every direction. With $f(0)=1$ it is holomorphic everywhere.' },
        ],
        onSelect: () => draw(),
      });
      draw();
    },
  },
  // Four simple poles with known residues and a circle the reader moves.
  'res-contour': {
    height: 300, last: 216,
    desc: 'Four poles with their residues, and a movable circle.',
    draw(fig) {
      const P = fig.plane(160, 150, 48, 3);
      const poles = [[[-1.4, 0.55], 1], [[1.3, 0.7], -2], [[0.2, -1.3], 0.5], [[1.7, -0.6], 1.5]]; let c = [-0.5, 0], r = 1.5; const btn = fig.choice('rc-r', () => r, (v) => { r = +v; goals.update(); draw(); });
      const through = () => poles.some((p) => Math.abs(abs(sub(p[0], c)) - r) < 1e-9), inside = () => poles.filter((p) => abs(sub(p[0], c)) < r), sum = () => inside().reduce((a, p) => a + p[1], 0), pi = (s, tex) => { const v = 2 * s, n = num(Math.abs(v)); return !v ? '0' : (v < 0 ? (tex ? '-' : '−') : '') + (n === '1' ? '' : n) + (tex ? '\\pi i' : 'πi'); };
      function draw(){
        btn(); fig.clear(); P.ring(c, r, { stroke: 'var(--blue)', 'stroke-width': 3, fill: 'color-mix(in srgb, var(--blue) 14%, transparent)' }); P.path([[-0.13, 0.13], [0, 0], [0.13, 0.13]].map((v) => add(c, [r + v[0], v[1] * -1 + 0.05])), { 'stroke-width': 3 });
        poles.forEach((p) => { const on = inside().includes(p); P.cross(p[0], on ? 'var(--pink)' : 'var(--mute)'); P.text(p[0], (p[1] > 0 ? '+' : '') + num(p[1]), { 'font-weight': 700, fill: on ? 'var(--pink)' : 'var(--ink)' }, 0, -13); });
        P.drag('c', 'the centre of the circle', c, { step: 0.25, ok: box(2.5) }, (v) => { c = v; goals.update(); draw(); });
        const L = { 'text-anchor': 'start' }, t = (y, s, o) => fig.write(326, y, s, Object.assign({}, L, o)); t(70, 'numbers: the residues'); t(94, 'poles inside: ' + inside().length); t(118, 'sum of their residues: ' + num(sum())); t(166, 'integral round the circle:'); t(192, through() ? 'not defined' : pi(sum()), { 'font-weight': 700, 'font-size': 18 }); if(through()) t(216, 'the circle runs through a pole');
      }
      const setup = () => { c = [-0.5, 0]; r = 1.5; }, say = () => through() ? 'the circle runs through a pole, so the integral is not defined.' : 'the integral is $' + pi(sum(), true) + '$.';
      const goals = fig.goals({
        state: () => [c, r],
        targets: [
          { goal: 'Make the integral equal to $4\\pi i$.', setup, check: () => sum() === 2 || say(), hint: 'The residues inside have to add up to $2$. You can change the size of the circle too.', why: 'The circle contains the poles with residues $0.5$ and $1.5$. The integral is $2\\pi i\\cdot2=4\\pi i$. Moving the circle a little does not change it.' },
          { goal: 'Make the integral $0$ although there are poles inside.', setup, check: () => !inside().length ? 'there is no pole inside.' : !sum() || say(), hint: 'One residue is negative.', why: '$-2+0.5+1.5=0$. So an integral of $0$ does not show that there is no singularity inside.' },
          { goal: 'Make the integral equal to $8\\pi i$.', setup, impossible: true, check: () => say(), why: 'The residues inside would have to add up to $4$, but the positive ones add up to $3$ only. The integral can take only finitely many values, and it jumps from one to another when the circle crosses a pole.' },
        ],
        onSelect: () => draw(),
      });
      draw();
    },
  },
  // f(z) = (z + 1)^2 (z - 1)/(z - i) on a movable circle; the image is squeezed into the unit disk by w/(1 + |w|).
  'arg': {
    height: 304,
    desc: 'A circle with zeros and poles on the left, and the image of the circle under f on the right.',
    draw(fig) {
      const P = fig.plane(140, 140, 52, 2.5), Q = fig.plane(440, 140, 125, 1.03, 1.03, true);
      let c = [1.5, 0], r = 1.25; const btn = fig.choice('ag-r', () => r, (v) => { r = +v; goals.update(); draw(); }), Z = [[[-1, 0], 2], [[1, 0], 1], [[0, 1], -1]];
      const f = (z) => { const a = add(z, [1, 0]); return div(mul(mul(a, a), sub(z, [1, 0])), sub(z, [0, 1])); }, inn = () => Z.filter((q) => abs(sub(q[0], c)) < r), W = () => inn().reduce((s, q) => s + q[1], 0), pole = () => inn().includes(Z[2]);
      function draw(){
        btn(); fig.clear(); const K = circle(c, r, 480), sq = (w) => { const m = 1 + abs(w); return [w[0] / m, w[1] / m]; }, img = K.map((z) => sq(f(z)));
        Q.ring([0, 0], 1, { stroke: 'var(--line)', fill: 'var(--inset)' }); Q.path(img, { stroke: 'var(--yellow)', 'stroke-width': 2.5 });
        for(let i = 30; i < 480; i += 80){ const p = img[i], n = img[i + 2], t = Math.atan2(n[1] - p[1], n[0] - p[0]); Q.path([2.5, 0, -2.5].map((s) => add(p, s ? pol(0.07, t + s) : [0, 0])), { stroke: 'var(--yellow)', 'stroke-width': 2.5 }); }
        Q.dot([0, 0], 6, 'var(--ink)'); P.ring(c, r, { stroke: 'var(--blue)', 'stroke-width': 2.5, fill: 'color-mix(in srgb, var(--blue) 12%, transparent)' });
        Z.forEach(([z, k]) => { k > 0 ? P.dot(z, 6, 'var(--green)') : P.cross(z, 'var(--pink)') });
        P.drag('c', 'the centre of the circle', c, { ok: box(2) }, (v) => { c = v; goals.update(); draw(); });
        Z.forEach(([z, k]) => P.text(z, k === 2 ? 'double zero' : k === 1 ? 'zero' : 'pole', { fill: k > 0 ? 'var(--green)' : 'var(--pink)' }, k === 1 ? 24 : k === 2 ? -24 : 0, k > 0 ? 26 : -16));
        fig.write(140, 292, 'zeros inside − poles inside = ' + num(W()), {}); fig.write(440, 292, 'turns of the image round 0: ' + num(W()), { 'font-weight': 700 });
      }
      const setup = () => { c = [1.5, 0]; r = 1.25; }, say = () => 'the image makes $' + W() + '$ ' + (W() === 1 ? 'turn' : 'turns') + ' round $0$.';
      const goals = fig.goals({
        state: () => [c, r],
        targets: [
          { goal: 'Make the image wind round $0$ twice.', setup, check: () => W() === 2 || say(), hint: 'A double zero counts twice.', why: 'The number of turns is the number of zeros inside minus the number of poles inside, with multiplicity. The circle round all three points also gives $2+1-1=2$.' },
          { goal: 'Make the image wind round $0$ once <em>clockwise</em>.', setup, check: () => W() === -1 || say(), hint: 'What counts negatively?', why: 'With only the pole inside, the number is $0-1=-1$. Near the pole $f$ behaves like a constant times $\\tfrac1{z-i}$, whose argument runs backwards.' },
          { goal: 'Make the image wind round $0$ zero times, with a zero of $f$ inside the circle.', setup, check: () => !inn().some((q) => q[1] > 0) ? 'there is no zero inside.' : W() === 0 || say(), hint: 'Zeros and poles can cancel.', why: 'The simple zero at $1$ and the pole at $i$ cancel. The winding number sees only the difference.' },
          { goal: 'Make the image wind round $0$ three times, with the pole inside the circle.', setup, impossible: true, check: () => pole() ? say() : 'the pole is not inside.', why: 'There are three zeros in all, counted with multiplicity. With the pole inside, the difference is at most $3-1=2$.' },
        ],
        onSelect: () => draw(),
      });
      draw();
    },
  },
  // z^4 - 6z + 3: its zeros, and the sizes of its three terms on |z| = R.
  'rouche': {
    height: 280,
    desc: 'The zeros of the polynomial, a circle of radius R, and bars for the sizes of its terms on the circle.',
    draw(fig) {
      const P = fig.plane(140, 140, 48, 2.6); const inp = fig.control('ro-r', 10), out = fig.control('ro-r-v');
      let Z = [[1, 0], [0.4, 0.9], [-0.65, 0.72], [-0.6, -0.6]]; const p = (z) => { const q = mul(z, z); return add(sub(mul(q, q), [6 * z[0], 6 * z[1]]), [3, 0]); };
      for(let n = 0; n < 200; n++) Z = Z.map((z, i) => sub(z, div(p(z), Z.reduce((a, w, j) => j === i ? a : mul(a, sub(z, w)), [1, 0]))));   // Durand–Kerner
      const R = () => inp.value / 20, T = () => [R() ** 4, 6 * R(), 3], top = () => { const t = T(), i = t.indexOf(Math.max(...t)); return t[i] > t[(i + 1) % 3] + t[(i + 2) % 3] ? i : -1; }, N = () => Z.filter((z) => abs(z) < R()).length;
      inp.addEventListener('input', () => { goals.update(); draw(); });
      function draw(){
        out.textContent = 'R = ' + num(R()); fig.clear(); P.ring([0, 0], R(), { stroke: 'var(--blue)', 'stroke-width': 2.5, fill: 'color-mix(in srgb, var(--blue) 12%, transparent)' }); Z.forEach((z) => P.dot(z, 6, 'var(--pink)'));
        const t = T(), k = top(), m = Math.max(...t), names = ['|z⁴|', '|−6z|', '|3|'], L = { 'text-anchor': 'start' };
        fig.write(292, 30, 'sizes of the terms on |z| = R', L); t.forEach((v, i) => { const y = 46 + 34 * i; fig.write(292, y + 16, names[i], L); fig.bar(346, y, Math.max(1, 150 * v / m), 22, i === k ? 'var(--green)' : 'var(--blue)'); fig.write(354 + 150 * v / m, y + 16, num(v), L); });
        fig.write(292, 176, k < 0 ? 'no term beats the other two' : names[k] + ' beats the sum of the others', Object.assign({ 'font-weight': 700, fill: k < 0 ? 'var(--ink)' : 'var(--green)' }, L)); fig.write(292, 222, 'zeros inside: ' + N(), Object.assign({ 'font-weight': 700, fill: 'var(--pink)' }, L));
      }
      const setup = () => { inp.value = 10; }, dom = (i, s) => top() === i || 'here ' + s + ' is not larger than the other two together.';
      const goals = fig.goals({
        state: () => +inp.value,
        targets: [
          { goal: 'Find a circle on which $z^4$ beats the other two terms together.', setup, check: () => dom(0, '$|z^4|$'), hint: 'Take a large circle.', why: 'At $R=2$ we have $16\\gt12+3$. By Rouché’s theorem the polynomial has as many zeros in $|z|\\lt2$ as $z^4$ has, namely four.' },
          { goal: 'Find a circle on which $-6z$ beats the other two terms together.', setup, check: () => dom(1, '$|6z|$'), hint: 'Neither too large nor too small.', why: 'At $R=1$ we have $6\\gt1+3$. So there are as many zeros in $|z|\\lt1$ as $-6z$ has, namely one. The other three lie in $1\\lt|z|\\lt2$.' },
          { goal: 'Find a circle with exactly two zeros inside.', setup, check: () => N() === 2 || 'the number of zeros inside is $' + N() + '$.', hint: 'Watch the pink dots.', why: 'Here no term beats the others, so this comparison says nothing. Rouché’s theorem gives a sufficient condition. If it fails, you need another comparison or the argument principle.' },
          { goal: 'Find a circle with exactly three zeros inside.', setup, impossible: true, check: () => 'the number of zeros inside is $' + N() + '$.', why: 'The polynomial is real, and its two non-real zeros are conjugate. They are equally far from $0$ and enter the circle at the same moment.' },
        ],
        onSelect: () => draw(),
      });
      draw();
    },
  },
  // The Joukowski map (z + 1/z)/2 applied to the circle through 1 with centre c.
  'conf': {
    height: 304,
    desc: 'A circle through the point 1 and its image under the Joukowski map.',
    draw(fig) {
      const P = fig.plane(140, 140, 60, 2.2), Q = fig.plane(440, 140, 76, 1.75, 1.74);
      let c = [-0.125, 0.25]; const J = (z) => { const w = add(z, div([1, 0], z)); return [w[0] / 2, w[1] / 2]; };
      function draw(){
        fig.clear(); const d = sub([1, 0], c), r = abs(d), t0 = Math.atan2(d[1], d[0]), K = Array.from({ length: 361 }, (_, i) => add(c, pol(r, t0 + i * Math.PI / 180)));
        P.path(K, { 'stroke-width': 2.5 }); P.dot([-1, 0], 5, 'var(--mute)'); P.dot([1, 0], 6, 'var(--pink)'); Q.path(K.map(J), { 'stroke-width': 2.5, fill: 'color-mix(in srgb, var(--blue) 22%, transparent)' }); Q.dot([1, 0], 6, 'var(--pink)');
        P.drag('c', 'the centre of the circle', c, { step: 0.125, ok: (z) => z[0] <= 0 && z[0] >= -0.5 && Math.abs(z[1]) <= 0.5 }, (v) => { c = v; goals.update(); draw(); });
        fig.write(140, 292, 'centre c = ' + fmt(c, 3), {}); fig.write(440, 292, 'image under ½(z + 1/z)', {});
      }
      const setup = () => { c = [-0.125, 0.25]; };
      const goals = fig.goals({
        state: () => c,
        targets: [
          { goal: 'Make the image a flat plate, a straight segment.', setup, check: () => !abs(c) || 'the image is not a segment.', hint: 'Which circle through $1$ is the simplest?', why: 'On the unit circle $\\tfrac12(z+\\tfrac1z)=\\operatorname{Re}z$. The circle is folded onto the segment from $-1$ to $1$, and each inner point of the segment is hit twice.' },
          { goal: 'Make a wing that is symmetric about the real axis and has positive thickness.', setup, check: () => c[1] ? 'the wing is not symmetric.' : c[0] < 0 || 'the wing has no thickness.', hint: 'The circle has to be symmetric, and larger than the unit circle.', why: 'With $c\\lt0$ the point $-1$ lies inside the circle. The image is round in front and sharp at the back.' },
          { goal: 'Make a curved plate without thickness.', setup, check: () => c[0] ? 'the plate has thickness.' : c[1] !== 0 || 'the plate is flat.', hint: 'The circle should run through $-1$ as well.', why: 'If $c$ is on the imaginary axis, the circle runs through $1$ and $-1$, and its image is an arc of a circle, passed twice.' },
          { goal: 'Get rid of the sharp point at $1$.', setup, impossible: true, check: () => 'the image still has a sharp point at $1$.', why: 'The derivative $\\tfrac12(1-\\tfrac1{z^2})$ is $0$ at $z=1$, so angles are doubled there. A smooth curve makes the angle $180^\\circ$ at each point, and this becomes $360^\\circ$: the image turns back on itself.' },
        ],
        onSelect: () => draw(),
      });
      draw();
    },
  },
  // z -> e^{i t} (z - a)/(1 - conj(a) z) on a polar grid of the disk.
  'disk-auto': {
    height: 326,
    desc: 'A polar grid on the unit disk and its image under a disk automorphism.',
    draw(fig) {
      const P = fig.plane(140, 140, 112, 1.15), Q = fig.plane(440, 140, 112, 1.15);
      let a = [0.25, 0.25], t = 0; const btn = fig.choice('da-t', () => t, (v) => { t = +v; goals.update(); draw(); }), E = () => [[1, 0], [0, 1], [-1, 0], [0, -1]][t / 90], f = (z) => mul(E(), div(sub(z, a), sub([1, 0], mul([a[0], -a[1]], z))));
      const grid = [0.25, 0.5, 0.75].map((r) => circle([0, 0], r)).concat(Array.from({ length: 8 }, (_, i) => Array.from({ length: 41 }, (_, k) => pol(k / 40, i * Math.PI / 4))));
      function draw(){
        btn(); fig.clear();
        [[P, (z) => z], [Q, f]].forEach(([L, m]) => { grid.forEach((l) => L.path(l.map(m), { stroke: 'var(--mute)', 'stroke-width': 1.2 })); L.ring([0, 0], 1, { stroke: 'var(--ink)', 'stroke-width': 2 }); });
        for(const [z, col] of [[[0, 0], 'var(--green)'], [[0.5, 0], 'var(--pink)']]){ P.dot(z, 7, col); Q.dot(f(z), 7, col); }
        P.drag('a', 'the point a that goes to 0', a, { step: 0.25, r: 7, ok: (v) => abs(v) < 1 - 1e-9 }, (v) => { a = v; goals.update(); draw(); });
        fig.write(140, 292, 'a = ' + fmt(a), { 'font-weight': 700 }); fig.write(440, 292, 'φ(0) = ' + fmt(f([0, 0])), { fill: 'var(--green)', 'font-weight': 700 }); fig.write(440, 314, 'φ(½) = ' + fmt(f([0.5, 0])), { fill: 'var(--pink)', 'font-weight': 700 });
      }
      const setup = () => { a = [0.25, 0.25]; t = 0; }, near = (z, x) => abs(sub(f([z, 0]), [x, 0])) < 1e-9, say = (z, s) => '$\\varphi(' + s + ')=' + fmt(f([z, 0])).replace(/−/g, '-') + '$.';
      const goals = fig.goals({
        state: () => [a, t],
        targets: [
          { goal: 'Make $\\varphi(\\tfrac12)=0$.', setup, check: () => near(0.5, 0) || say(0.5, '\\tfrac12'), hint: 'Which point goes to $0$?', why: 'The map sends $a$ to $0$, so take $a=\\tfrac12$. The angle does not matter. In this way every point can be moved to the centre.' },
          { goal: 'Make $\\varphi(0)=\\tfrac12$.', setup, check: () => near(0, 0.5) || say(0, '0'), hint: '$\\varphi(0)=-e^{i\\theta}a$.', why: 'With $\\theta=0$ take $a=-\\tfrac12$; with other angles turn $a$ accordingly. For every angle there is one solution.' },
          { goal: 'Make $\\varphi(0)=0$ and $\\varphi(\\tfrac12)=\\tfrac14$.', setup, impossible: true, check: () => abs(a) ? say(0, '0') : say(0.5, '\\tfrac12'), why: 'By Schwarz’s lemma for $\\varphi$ and for its inverse, an automorphism with $\\varphi(0)=0$ satisfies $|\\varphi(z)|=|z|$. It is a rotation, so $|\\varphi(\\tfrac12)|=\\tfrac12$.' },
        ],
        onSelect: () => draw(),
      });
      draw();
    },
  },
  // A region, tracked as sector (angle k * 90 degrees), strip (height k * pi/2), plane or disk, and the maps applied to it.
  'riemann-mapping': {
    height: 280, last: 235,
    desc: 'A region with a grid, and its image under the maps applied so far.',
    draw(fig) {
      const P = fig.plane(145, 140, 40, 3.3);
      let S, msg = ''; const Q = Math.PI / 2, name = () => S.t === 'sec' ? ({ 1: 'open quadrant', 2: 'upper half-plane', 4: 'plane without the ray [0, ∞)', 0.5: 'sector of 45°' })[S.k] : S.t === 'strip' ? 'strip of height ' + ({ 0.5: 'π/4', 1: 'π/2', 2: 'π', 4: '2π' })[S.k] : S.t === 'disk' ? 'unit disk' : 'whole plane';
      const seq = (a, b, n) => Array.from({ length: n + 1 }, (_, i) => a + (b - a) * i / n), arg = (z) => { const t = Math.atan2(z[1], z[0]); return t < -1e-9 ? t + 2 * Math.PI : t; };
      const maps = { sq: (z) => pol(abs(z) ** 2, 2 * arg(z)), rt: (z) => pol(Math.sqrt(abs(z)), arg(z) / 2), ex: (z) => pol(Math.exp(z[0]), z[1]), lg: (z) => [Math.log(abs(z)), arg(z)], cy: (z) => div(sub(z, [0, 1]), add(z, [0, 1])) };
      const make = (t, k) => ({ t, k, steps: [], cur: t === 'sec' ? seq(-2.4, 2.4, 9).map((x) => seq(0.002, k * Q - 0.002, 80).map((u) => pol(Math.exp(x), u))).concat(seq(0, 1, 6).slice(1, -1).map((s) => seq(-6, 6, 160).map((x) => pol(Math.exp(x), s * k * Q)))) : t === 'strip' ? seq(-3, 3, 12).map((x) => seq(0, k * Q, 40).map((y) => [x, y])).concat(seq(0, 1, 6).slice(1, -1).map((s) => seq(-7, 7, 160).map((x) => [x, s * k * Q]))) : seq(-3, 3, 6).map((x) => [[x, -4], [x, 4]]).concat(seq(-3, 3, 6).map((y) => [[-4, y], [4, y]])), rim: t === 'sec' ? [0.0001, k * Q - 0.0001].map((u) => seq(-9, 9, 240).map((x) => pol(Math.exp(x), u))) : t === 'strip' ? [0, k * Q].map((y) => seq(-9, 9, 240).map((x) => [x, y])) : [] });
      function rule(op){
        const { t, k } = S, two = 'This map is not one-to-one here: it sends two points of the region to the same point.', other = 'This is possible, but the result is not one of the regions of this figure.';
        if(t === 'disk') return op === 'sq' ? two : op === 'rt' || op === 'lg' ? 'The disk contains 0, and there is no holomorphic root or logarithm round 0.' : other;
        if(op === 'sq') return t === 'plane' ? two : t === 'strip' ? other : k <= 2 ? ['sec', 2 * k] : two;
        if(op === 'rt') return t === 'plane' ? 'There is no holomorphic root on a region that contains 0.' : t === 'strip' ? other : k >= 1 ? ['sec', k / 2] : other;
        if(op === 'ex') return t === 'strip' ? ['sec', k] : two;
        if(op === 'lg') return t === 'sec' ? ['strip', k] : t === 'plane' ? 'There is no holomorphic logarithm on a region that contains 0.' : other;
        return t === 'sec' && k === 2 ? ['disk', 0] : t === 'plane' || (t === 'sec' && k === 4) ? 'The region contains −i, where this map has a pole.' : 'The image lies in the disk, but does not fill it.';
      }
      const LAB = { sq: 'z²', rt: '√z', ex: 'e^z', lg: 'log z', cy: '(z − i)/(z + i)' };
      fig.press('rm-op', (op) => { if(op === 'undo'){ home(); goals.update(); draw(); return; } const r = rule(op); if(typeof r === 'string') msg = r; else { msg = ''; S = { t: r[0], k: r[1], steps: S.steps.concat(LAB[op]), cur: S.cur.map((l) => l.map(maps[op])), rim: S.rim.map((l) => l.map(maps[op])) }; } goals.update(); draw(); });
      function draw(){
        fig.clear(); S.cur.forEach((l) => P.path(l, { stroke: 'var(--blue)', 'stroke-width': 1.5 })); S.rim.forEach((l) => P.path(l, { stroke: 'var(--yellow)', 'stroke-width': 3 }));
        const L = { 'text-anchor': 'start' }, t = (y, s, o) => fig.write(300, y, s, Object.assign({}, L, o)); t(44, 'now: ' + name(), { 'font-weight': 700 }); t(68, 'yellow: its boundary'); t(108, 'maps so far:'); (S.steps.length ? S.steps : ['none']).slice(-6).forEach((s, i) => t(130 + 21 * i, s)); fig.control('rm-msg').textContent = msg;
      }
      let first = ['sec', 1]; const home = () => { S = make(...first); msg = ''; }, start = (t, k) => () => { first = [t, k]; home(); }, done = () => S.t === 'disk' || 'the region is not the disk yet.'; home();
      const goals = fig.goals({
        state: () => S,
        targets: [
          { goal: 'Map the open quadrant onto the unit disk.', setup: start('sec', 1), check: done, hint: 'The last map sends the upper half-plane onto the disk. First make the quadrant into a half-plane.', why: '$z^2$ doubles the angle of $90^\\circ$, and then $\\frac{z-i}{z+i}$ gives the disk. Each step is holomorphic and one-to-one, so the composition is too.' },
          { goal: 'Map the strip $0\\lt\\operatorname{Im}z\\lt\\pi$ onto the unit disk.', setup: start('strip', 2), check: done, hint: 'What does $e^z$ do with horizontal lines?', why: '$e^{x+iy}$ has angle $y$. So the strip goes to all points with angle between $0$ and $\\pi$, which is the upper half-plane.' },
          { goal: 'Map the plane without the ray $[0,\\infty)$ onto the unit disk.', setup: start('sec', 4), check: done, hint: 'You need half the angle.', why: 'The root halves all angles, from $360^\\circ$ to $180^\\circ$. The region covers almost the whole plane, and still it is conformally a disk.' },
          { goal: 'Map the whole plane onto the unit disk.', setup: start('plane', 0), impossible: true, check: done, why: 'A holomorphic map $\\mathbb{C}\\to\\mathbb{D}$ is a bounded entire function, so it is constant by Liouville’s theorem. The plane is the one simply connected region that the theorem has to exclude.' },
        ],
        onSelect: () => draw(),
      });
      draw();
    },
  },
  // Boundary temperatures 0 or 1 on eight arcs; inside, the harmonic function given by the angles at which the arcs are seen.
  'harmonic': {
    height: 300,
    desc: 'A disk whose boundary is divided into eight arcs, coloured by temperature.',
    draw(fig) {
      const P = fig.plane(150, 150, 118, 1.24, 1.24, true);
      let hot = [1, 0, 0, 0, 0, 0, 0, 0], p = [0.5, 0]; const T2 = 2 * Math.PI, A = Math.PI / 4;
      const u = (z) => hot.reduce((s, h, i) => { if(!h) return s; const a = sub(pol(1, A * i), z), b = sub(pol(1, A * (i + 1)), z), t = (Math.atan2(b[1], b[0]) - Math.atan2(a[1], a[0]) + 2 * T2) % T2; return s + t / Math.PI - A / T2; }, 0), n = () => hot.filter(Boolean).length;
      function draw(){
        fig.clear(); const s = 0.08; for(let i = -12.5; i < 12; i++) for(let j = -12.5; j < 12; j++){ const z = [(i + 0.5) * s, (j + 0.5) * s]; if(abs(z) < 0.96) P.cell(z[0] - s / 2, z[1] - s / 2, s, s, 'color-mix(in srgb, var(--pink) ' + Math.round(100 * u(z)) + '%, var(--blue))', 0.6); }
        hot.forEach((h, i) => { const arc = (r) => Array.from({ length: 21 }, (_, j) => pol(r, A * i + 0.03 + (A - 0.06) * j / 20)), band = arc(1.01).concat(arc(1.16).reverse()); P.path(band, { close: 1, fill: h ? 'var(--pink)' : 'var(--blue)', stroke: 'none' }); P.tap('h' + i, 'arc ' + (i + 1) + (h ? ', temperature 1' : ', temperature 0'), !!h, band, () => { hot[i] = 1 - h; goals.update(); draw(); }); });
        P.dot([0, 0], 5, 'var(--ink)', { stroke: 'var(--panel)', 'stroke-width': 2 });
        P.drag('p', 'the point p', p, { step: 0.25, ok: (z) => abs(z) < 0.95 }, (v) => { p = v; goals.update(); draw(); });
        const L = { 'text-anchor': 'start' }, t = (y, s, o) => fig.write(322, y, s, Object.assign({}, L, o)); t(60, 'pink arcs: temperature 1', { fill: 'var(--pink)' }); t(84, 'blue arcs: temperature 0', { fill: 'var(--blue)' }); t(132, 'at the centre: ' + num(n() / 8, 3), { 'font-weight': 700 }); t(160, 'at the yellow point: ' + num(u(p), 3), { 'font-weight': 700 });
      }
      const setup = () => { hot = [1, 0, 0, 0, 0, 0, 0, 0]; p = [0.5, 0]; };
      const goals = fig.goals({
        state: () => [hot, p],
        targets: [
          { goal: 'Make the temperature at the centre exactly $\\tfrac12$.', setup, check: () => n() === 4 || 'it is $' + n() / 8 + '$.', hint: 'Does it matter which arcs are warm?', why: 'The value at the centre is the average over the circle. Any four arcs of the eight will do.' },
          { goal: 'Keep the centre at exactly $\\tfrac12$ and bring the yellow point above $0.85$.', setup, check: () => n() !== 4 ? 'the centre is at $' + n() / 8 + '$.' : u(p) > 0.85 || 'the yellow point is at $' + u(p).toFixed(3) + '$.', hint: 'Put the warm arcs next to each other.', why: 'Close to the edge the nearby arcs count most. The value at $p$ is still an average of the boundary values, but a weighted one.' },
          { goal: 'Leave at least one arc cold, and bring the yellow point to exactly $1$.', setup, impossible: true, check: () => n() === 8 ? 'no arc is cold.' : 'the yellow point is at $' + u(p).toFixed(3) + '$.', why: 'In the average every arc has a positive weight. So one cold arc lowers the temperature at every point inside. A harmonic function has its maximum only on the edge, unless it is constant.' },
        ],
        onSelect: () => draw(),
      });
      draw();
    },
  },
  // Following a root or a logarithm along a path round 0, in quarter turns t from z = 1.
  'monodromy': {
    height: 326,
    desc: 'A path round 0 starting at 1, and the value of the function followed along it.',
    draw(fig) {
      const P = fig.plane(140, 140, 60, 2.2), Q = fig.plane(440, 140, 60, 2.2);
      let fn = 'sqrt', t = 0; const btn = fig.choice('mc-f', () => fn, (v) => { fn = v; goals.update(); draw(); }), K = { sqrt: 2, cube: 3 }, home = () => t % 4 === 0;
      fig.press('mc-t', (v) => { t = Math.max(-16, Math.min(16, t + +v)); goals.update(); draw(); });
      const val = (s) => fn === 'log' ? [0, s * Math.PI / 2] : pol(1, s * Math.PI / 2 / K[fn]);
      const say = () => fn === 'log' ? (t ? (t < 0 ? '−' : '') + ({ 2: '', 1: '' }[Math.abs(t)] ?? (t % 2 ? Math.abs(t) : num(Math.abs(t) / 2))) + 'πi' + (t % 2 ? '/2' : '') : '0') : (() => { const d = ((90 * t / K[fn]) % 360 + 360) % 360; return d === 0 ? '1' : d === 180 ? '−1' : fmt(val(t), 3); })();
      function draw(){
        btn(); fig.clear(); const N = Math.max(1, Math.abs(t) * 12), pt = (i) => { const s = t * i / N; return pol(1 + 0.05 * Math.abs(s), s * Math.PI / 2); };
        if(t) P.path(Array.from({ length: N + 1 }, (_, i) => pt(i)), { stroke: 'var(--yellow)', 'stroke-width': 2.5 }); P.cross([0, 0], 'var(--pink)'); P.dot([1, 0], 5, 'var(--green)'); P.dot(pt(N), 8, 'var(--yellow)');
        const f = fn === 'log' ? 0.16 : 1, sc = (w) => [w[0], w[1] * f]; if(t) Q.path(Array.from({ length: N + 1 }, (_, i) => sc(val(t * i / N))), { stroke: 'var(--blue)', 'stroke-width': 2.5 }); Q.dot(sc(val(0)), 5, 'var(--green)'); Q.dot(sc(val(t)), 8, 'var(--blue)');
        fig.write(140, 292, 'quarter turns: ' + num(t) + (home() ? ', z = 1' : ', z = ' + fmt(pol(1, t * Math.PI / 2))), { 'font-weight': 700 }); fig.write(440, 292, 'value now: ' + say(), { 'font-weight': 700 }); if(fn === 'log') fig.write(440, 314, 'the height is drawn smaller', { fill: 'var(--mute)' }); else fig.write(140, 314, 'the path is drawn as a spiral', { fill: 'var(--mute)' });
      }
      const start = (k) => () => { fn = k; t = 0; }, need = (k, s) => fn === k ? null : 'this goal is about $' + s + '$.', back = () => home() ? null : 'you are not back at $z=1$.';
      const goals = fig.goals({
        state: () => [fn, t],
        targets: [
          { goal: 'Follow $\\sqrt z$, starting with $\\sqrt1=1$. Come back to $z=1$ with the value $-1$.', setup: start('sqrt'), check: () => need('sqrt', '\\sqrt z') || back() || (t / 4) % 2 !== 0 || 'the value is $1$.', hint: 'Go once round.', why: 'The value has half the angle of $z$. After one turn its angle is $180^\\circ$. After two turns the value is $1$ again: the square root has two sheets.' },
          { goal: 'Follow $\\sqrt[3]z$ and go round $0$. Come back to $z=1$ with the value $1$.', setup: start('cube'), check: () => need('cube', '\\sqrt[3]z') || back() || (!t ? 'you have not gone round.' : (t / 4) % 3 === 0 || 'the value is not $1$.'), hint: 'One turn changes the angle of the value by $120^\\circ$.', why: 'Three turns bring the cube root back. It has three sheets.' },
          { goal: 'Follow $\\log z$, starting with $\\log1=0$. Come back to $z=1$ with the value $-4\\pi i$.', setup: start('log'), check: () => need('log', '\\log z') || back() || t === -8 || 'this is not $-4\\pi i$.', hint: 'Which way does the value go up?', why: 'Each turn counterclockwise adds $2\\pi i$, and each turn clockwise subtracts it.' },
          { goal: 'Follow $\\log z$ round $0$, with at least one full turn in total. Come back to $z=1$ with the value $0$.', setup: start('log'), impossible: true, check: () => need('log', '\\log z') || back() || (t ? 'the value is not $0$.' : 'the total number of turns is $0$.'), why: 'After $n$ turns the value is $2\\pi in$, and this is $0$ only for $n=0$. The logarithm has infinitely many sheets.' },
        ],
        onSelect: () => draw(),
      });
      draw();
    },
  },
};
