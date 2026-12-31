// ABOUTME: Pure part of the figures drawn on one or two planes: a figure draws itself through plane(), write() and
// ABOUTME: bar(), and layout() turns what it drew into the picture (pixels) that the static form and the board share.
// @ts-check
//
// No DOM and no library. A figure is a function of `fig` (see record()): it
// keeps its own state, draws the whole picture again after each change, and
// names its points, buttons and goals. The build runs it once, without a page,
// for the static form; plane.mjs runs it with the page's controls and puts the
// result on a JSXGraph board. Coordinates outside a plane are pixels of a frame
// 580 wide. Where the board is narrower the planes stand side by side and the
// text goes below them, at the size it has on a wide screen.
// Unit tests: scripts/test-plane-figures.mjs.

/** @typedef {[number, number]} Pt */
/** @typedef {{ cx: number, cy: number, u: number, a: number, b: number }} Frame  centre pixel, pixels per unit, half width and half height in units */
/** @typedef {Record<string, string | number>} Style  SVG paint properties */
/** @typedef {{ key: string, label: string, z: Pt, said: string, color: string, r: number, plane: number, go: (w: Pt) => void, by: (d: Pt) => void }} Handle */
/** What a figure's `fig.goals()` and controls do on a page. @typedef {{ changed: () => void, goals: (opts: object) => { update: () => void }, control: (id: string) => any }} Page */

export const WIDE = 580;
const NARROW = 340, GAP = 8, ROW = 24;

// Points and complex numbers are pairs [x, y].
/** @param {Pt} a @param {Pt} b @returns {Pt} */
export const mul = (a, b) => [a[0] * b[0] - a[1] * b[1], a[0] * b[1] + a[1] * b[0]];
/** @param {Pt} a @param {Pt} b @returns {Pt} */
export const add = (a, b) => [a[0] + b[0], a[1] + b[1]];
/** @param {Pt} a @param {Pt} b @returns {Pt} */
export const sub = (a, b) => [a[0] - b[0], a[1] - b[1]];
/** @param {Pt} a @param {Pt} b @returns {Pt} */
export const div = (a, b) => { const d = b[0] * b[0] + b[1] * b[1]; return [(a[0] * b[0] + a[1] * b[1]) / d, (a[1] * b[0] - a[0] * b[1]) / d]; };
/** @param {Pt} a */
export const abs = (a) => Math.hypot(a[0], a[1]);
/** @param {number} r @param {number} t @returns {Pt} */
export const pol = (r, t) => [r * Math.cos(t), r * Math.sin(t)];
/** @param {Pt} c @param {number} r @param {number} [n] */
export const circle = (c, r, n = 120) => Array.from({ length: n + 1 }, (_, i) => add(c, pol(r, (2 * Math.PI * i) / n)));
/** A test for grid points: inside the box |x| ≤ a, |y| ≤ b. @param {number} a @param {number} [b] */
export const box = (a, b = a) => (/** @type {Pt} */ z) => Math.abs(z[0]) <= a && Math.abs(z[1]) <= b;
/** @param {number} x @param {number} [k] */
export const num = (x, k = 2) => String(+x.toFixed(k)).replace(/^-0$/, '0').replace('-', '−');
/** @param {Pt} z @param {number} [k] */
export function fmt(z, k = 2) {
  const x = +z[0].toFixed(k), y = +z[1].toFixed(k), im = `${Math.abs(y) === 1 ? '' : num(Math.abs(y), k)}i`;
  return !y ? num(x, k) : !x ? (y < 0 ? '−' : '') + im : num(x, k) + (y < 0 ? ' − ' : ' + ') + im;
}

const escape = (/** @type {string} */ s) => s.replace(/&/g, '&amp;').replace(/</g, '&lt;').replace(/>/g, '&gt;');
/** a^{b} and a_{b}, or one character without braces, as raised and lowered HTML. @param {string} s */
export const rich = (s) => s.split(/([_^](?:\{[^}]*\}|.))/).map((p) => (/^[_^]./.test(p) ? `<su${p[0] === '^' ? 'p' : 'b'}>${escape(p.slice(1).replace(/[{}]/g, ''))}</su${p[0] === '^' ? 'p' : 'b'}>` : escape(p))).join('');

/**
 * Runs a figure and keeps what it drew last. Without `page` its controls stand at their opening values.
 * @param {(fig: any) => void} figure @param {Page | null} [page]
 */
export function record(figure, page = null) {
  /** @type {Frame[]} */ const planes = [];
  /** @type {any[]} */ let items = [];
  /** @type {Map<string, Handle>} */ let handles = new Map();
  /** @type {any[]} */ let taps = [];
  const now = { planes, get items() { return items; }, get handles() { return handles; }, get taps() { return taps; } };

  /** @param {number} cx @param {number} cy @param {number} u @param {number} a @param {number} [b] @param {boolean} [bare] without frame and grid */
  function plane(cx, cy, u, a, b = a, bare = false) {
    const k = planes.push({ cx, cy, u, a, b }) - 1;
    const put = (/** @type {any} */ item) => { items.push({ ...item, plane: k }); };
    const line = (/** @type {Pt[]} */ zs, /** @type {Style & { close?: number }} */ { close, ...style } = {}) => put({ kind: 'path', runs: [zs], close: !!close, style: { stroke: 'var(--blue)', 'stroke-width': 2, ...style } });
    const grid = () => {
      if (bare) return;
      line([[-a, -b], [a, -b], [a, b], [-a, b]], { close: 1, fill: 'var(--inset)', stroke: 'var(--line)' });
      for (const [n, seg] of /** @type {[number, (i: number) => Pt[]][]} */ ([[a, (i) => [[i, -b], [i, b]]], [b, (j) => [[-a, j], [a, j]]]])) {
        for (let i = -Math.floor(n); i <= n; i++) line(seg(i), i ? { stroke: 'var(--line)', 'stroke-width': 0.7 } : { stroke: 'var(--mute)', 'stroke-width': 1 });
      }
    };
    grids.push(grid);
    grid();
    return {
      u,
      path: line,
      /** A disk of `r` pixels. @param {Pt} z @param {number} r @param {string} fill @param {Style} [style] */
      dot: (z, r, fill, style) => put({ kind: 'dot', z, r, style: { fill, ...style } }),
      /** A circle of `r` units. @param {Pt} z @param {number} r @param {Style} [style] */
      ring: (z, r, style) => put({ kind: 'ring', z, r, style: { stroke: 'var(--mute)', 'stroke-width': 1.5, ...style } }),
      /** The ring between two circles round 0. @param {number} r0 @param {number} r1 @param {string} fill */
      band: (r0, r1, fill) => put({ kind: 'band', r0, r1, style: { fill, 'fill-rule': 'evenodd' } }),
      /** A filled box from the corner (x, y) up and to the right. @param {number} x @param {number} y @param {number} w @param {number} h @param {string} fill @param {number} [opacity] */
      cell: (x, y, w, h, fill, opacity = 1) => put({ kind: 'cell', x, y, w, h, style: { fill, opacity } }),
      /** @param {Pt} z @param {string} color */
      cross: (z, color) => put({ kind: 'cross', z, style: { stroke: color, 'stroke-width': 3 } }),
      /** A text centred on z, moved by (dx, dy) pixels; `dy` is where its line stands. @param {Pt} z @param {string} s @param {Style} [style] @param {number} [dx] @param {number} [dy] */
      text: (z, s, style, dx = 0, dy = 0) => put({ kind: 'text', z, s, dx, dy, style: style ?? {} }),
      /** A bitmap over the box a × b. @param {string} href */
      image: (href) => put({ kind: 'image', href }),
      /** A region the reader taps. @param {string} key @param {string} label @param {boolean | null} pressed @param {Pt[]} outline @param {() => void} onTap */
      tap: (key, label, pressed, outline, onTap) => { taps.push({ key, label, pressed, outline, onTap, plane: k }); },
      /**
       * A point the reader moves on a grid of `step` (a pair if the two directions differ), among the places `ok` allows; `flat` and `vert` keep it on a line. `say` words its place for a screen reader; `by` replaces the step of the arrow keys (d is ±1 in one direction), and `move` gets what it returns.
       * @param {string} key @param {string} label @param {Pt} z
       * @param {{ ok: (z: Pt) => boolean, step?: number | Pt, flat?: boolean, vert?: boolean, color?: string, r?: number, say?: (z: Pt) => string, by?: (d: Pt) => any }} o @param {(z: Pt) => void} move
       */
      drag(key, label, z, { ok, step = 0.5, flat = false, vert = false, color = 'var(--yellow)', r = 9, say = fmt, by }, move) {
        const [sx, sy] = typeof step === 'number' ? [step, step] : step;
        const go = (/** @type {Pt} */ w) => {
          const v = /** @type {Pt} */ ([Math.round(w[0] / sx) * sx + 0, Math.round(w[1] / sy) * sy + 0]);
          if (flat) v[1] = z[1];
          if (vert) v[0] = z[0];
          if (ok(v) && (v[0] !== z[0] || v[1] !== z[1])) move(v);
        };
        handles.set(key, { key, label, z, said: say(z), color, r, plane: k, go, by: by ? (d) => move(by(d)) : (d) => go(add(z, [d[0] * sx, d[1] * sy])) });
      },
    };
  }
  /** @type {(() => void)[]} */ const grids = [];
  figure({
    still: !page,
    plane,
    /** Starts the picture again: every plane shows only its frame and grid. */
    clear() { items = []; handles = new Map(); taps = []; grids.forEach((g) => g()); page?.changed(); },
    /** @param {number} x @param {number} y  where the line stands @param {string} s @param {Style} [style] */
    write(x, y, s, style) { if (s) items.push({ kind: 'text', plane: null, x, y, s, style: style ?? {} }); },
    /** @param {number} x @param {number} y @param {number} w @param {number} h @param {string} fill */
    bar(x, y, w, h, fill) { items.push({ kind: 'bar', plane: null, x, y, w, h, style: { fill } }); },
    /** A row of buttons with data-v; returns what shows the choice. @param {string} id @param {() => unknown} get @param {(v: string) => void} set */
    choice(id, get, set) {
      const buttons = [...(page?.control(id)?.querySelectorAll('button') ?? [])];
      for (const b of buttons) b.addEventListener('click', () => set(b.dataset.v));
      return () => { for (const b of buttons) { const on = b.dataset.v === String(get()); b.classList.toggle('active', on); b.setAttribute('aria-pressed', String(on)); } };
    },
    /** A row of buttons that act. @param {string} id @param {(v: string) => void} act */
    press(id, act) { for (const b of page?.control(id)?.querySelectorAll('button') ?? []) b.addEventListener('click', () => act(b.dataset.v)); },
    /** An element of the controls, or a stand-in with its opening value. @param {string} id @param {number} [value] */
    control: (id, value) => page?.control(id) ?? { value, addEventListener() {} },
    goals: (/** @type {object} */ opts) => page?.goals(opts) ?? { update() {} },
  });
  return now;
}

/** Where each plane's pixels go on a board `w` wide: a scale and the plane's top left corner. @param {Frame[]} planes @param {number} w */
function places(planes, w) {
  if (w >= WIDE) return planes.map(({ cx, cy, u, a, b }) => ({ k: 1, x: cx - a * u + (w - WIDE) / 2, y: cy - b * u }));
  // Planes one above the other stay so.
  if (planes.length > 1 && planes.every((p) => p.cx === planes[0].cx)) {
    const k = Math.min(1, (Math.min(w, NARROW) - 2) / Math.max(...planes.map(({ u, a }) => 2 * a * u)));
    let y = 1;
    return planes.map(({ u, a, b }) => { const at = { k, x: w / 2 - k * a * u, y }; y += 2 * k * b * u + 20; return at; });
  }
  const wide = planes.map(({ u, a }) => 2 * a * u), room = Math.min(w, NARROW) - 2 - GAP * (planes.length - 1);
  const k = Math.min(1, room / wide.reduce((s, x) => s + x, 0));
  let x = (w - k * wide.reduce((s, v) => s + v, 0) - GAP * (planes.length - 1)) / 2;
  return wide.map((v) => { const at = { k, x, y: 1 }; x += k * v + GAP; return at; });
}
const planesEnd = (/** @type {Frame[]} */ planes, /** @type {number} */ w) => Math.max(...places(planes, w).map(({ k, y }, i) => y + 2 * k * planes[i].b * planes[i].u));

/** The space below the planes before the text: more if numbers stand under an axis. @param {Frame[]} planes @param {any[]} items @param {number} w */
const under = (planes, items, w) => {
  const at = places(planes, w), end = planesEnd(planes, w);
  return Math.max(12, ...items.filter((i) => i.kind === 'text' && i.plane !== null).map((i) => at[i.plane].y + at[i.plane].k * planes[i.plane].u * (planes[i.plane].b - i.z[1]) + i.dy + 8 - end));
};

/** The text and bars beside the planes, and how they are placed below them on a narrow board. @param {any[]} items */
function beside(items) {
  const side = items.filter((i) => i.plane === null), rows = side.length > 0 && side.every((i) => i.kind === 'text' && i.style['text-anchor'] !== 'start');
  return { side, rows, left: Math.min(...side.map((i) => i.x)), right: Math.max(...side.map((i) => i.x + (i.w ?? 0))), top: Math.min(...side.map((i) => (i.kind === 'text' ? i.y - 14 : i.y))) };
}

/**
 * The height a narrow board needs. `last` is the lowest line the figure can write, in the pixels of the wide frame.
 * @param {ReturnType<typeof record>} drawn @param {number} [last]
 */
export function narrowHeight({ planes, items }, last) {
  const { side, rows, top } = beside(items), end = planesEnd(planes, NARROW) + under(planes, items, NARROW);
  if (!side.length) return Math.ceil(end);
  return Math.ceil(end + (rows ? ROW * side.length : (last ?? Math.max(...side.map((i) => i.y + (i.h ?? 0)))) - top + 10));
}

const PAINT = ['fill', 'stroke', 'stroke-width', 'stroke-dasharray', 'opacity', 'fill-opacity', 'fill-rule', 'shape-rendering'];
const css = (/** @type {Style} */ s) => PAINT.filter((k) => s[k] !== undefined).map((k) => `${k}:${s[k]}`).join(';');
const r1 = (/** @type {number} */ v) => Math.round(v * 10) / 10;
const round = (/** @type {number} */ x, /** @type {number} */ y, /** @type {number} */ r) => `M${r1(x - r)} ${r1(y)}a${r1(r)} ${r1(r)} 0 1 0 ${r1(2 * r)} 0a${r1(r)} ${r1(r)} 0 1 0 ${r1(-2 * r)} 0Z`;

/**
 * The picture on a board of width w, as js/figures/panels.mjs draws it, and `unit(key, px)`, the point of its plane under a pixel.
 * @param {ReturnType<typeof record>} drawn @param {number} w
 */
export function layout({ planes, items, handles, taps }, w) {
  const at = places(planes, w), narrow = w < WIDE;
  const to = (/** @type {number} */ k, /** @type {Pt} */ [x, y]) => /** @type {Pt} */ ([at[k].x + at[k].k * planes[k].u * (x + planes[k].a), at[k].y + at[k].k * planes[k].u * (planes[k].b - y)]);
  const line = (/** @type {number} */ k, /** @type {Pt[]} */ zs, /** @type {boolean} */ close) => zs.map((z, i) => { const [x, y] = to(k, z); return `${i ? 'L' : 'M'}${r1(x)} ${r1(y)}`; }).join('') + (close ? 'Z' : '');
  const { side, rows, left, right, top } = beside(items), below = planesEnd(planes, w) + under(planes, items, w), squeeze = narrow ? Math.min(1, (w - 34) / Math.max(1, right - left)) : 1;
  /** A place beside the planes. @param {any} i @param {number} n its number among the texts @returns {Pt} */
  const aside = (i, n) => (!narrow ? [i.x + (w - WIDE) / 2, i.y] : rows ? [w / 2, below + ROW * n + 16] : [(i.style['text-anchor'] === 'start' || i.kind === 'bar' ? 4 : 17) + squeeze * (i.x - left), below + i.y - top]);
  /** @type {import('./panels.mjs').Stroke[]} */ const strokes = [];
  /** @type {any[]} */ const captions = [], pictures = [];
  const stroke = (/** @type {string} */ d, /** @type {any} */ i) => strokes.push({ id: `s${strokes.length}`, d, css: css(i.style), chart: i.plane });
  const caption = (/** @type {Pt} */ [x, y], /** @type {any} */ i) => {
    const set = i.style['font-size'] ?? (narrow ? 14 : 15), full = 0.54 * set * i.s.replace(/[_^{}]/g, '').length, room = w - (i.style['text-anchor'] === 'start' ? x : 0);
    // A line beside the planes that is too wide for a phone gets smaller letters.
    const size = narrow && i.plane === null && full > room ? Math.max(11, Math.floor((10 * set * room) / full) / 10) : set, half = 0.26 * size * i.s.replace(/[_^{}]/g, '').length;
    if (i.style['text-anchor'] !== 'start') x = Math.max(half, Math.min(w - half, x));
    captions.push({
      id: `t${captions.length}`, text: i.s, html: rich(i.s), [i.style['text-anchor'] === 'start' ? 'left' : 'cx']: r1(x), cy: r1(y - 5), size,
      css: `font-size:${size}px;color:${i.style.fill ?? 'var(--ink)'};font-weight:${i.style['font-weight'] ?? 400}`, fill: i.style.fill ?? 'var(--ink)', weight: i.style['font-weight'] ?? 400,
    });
  };
  for (const i of items) {
    if (i.plane === null) {
      const p = aside(i, side.indexOf(i));
      if (i.kind === 'text') caption(p, i); else stroke(`M${r1(p[0])} ${r1(p[1])}h${r1(squeeze * i.w)}v${r1(i.h)}h${r1(-squeeze * i.w)}Z`, i);
      continue;
    }
    const k = i.plane, s = at[k].k * planes[k].u, [x, y] = i.z ? to(k, i.z) : [0, 0];
    if (i.kind === 'path') stroke(i.runs.map((/** @type {Pt[]} */ zs) => line(k, zs, i.close)).join(''), i);
    else if (i.kind === 'dot') stroke(round(x, y, i.r), i);
    else if (i.kind === 'ring') stroke(round(x, y, Math.max(0.1, i.r * s)), i);
    else if (i.kind === 'band') { const [ox, oy] = to(k, [0, 0]); stroke(round(ox, oy, i.r1 * s) + (i.r0 ? round(ox, oy, i.r0 * s) : ''), i); }
    else if (i.kind === 'cell') { // Edges are rounded, not sizes: two cells side by side share one.
      const [x0, y0] = to(k, [i.x, i.y + i.h]), [x1, y1] = to(k, [i.x + i.w, i.y]);
      stroke(`M${r1(x0)} ${r1(y0)}H${r1(x1)}V${r1(y1)}H${r1(x0)}Z`, { ...i, style: { ...i.style, 'shape-rendering': 'crispEdges' } });
    }
    else if (i.kind === 'cross') stroke(`M${r1(x - 6)} ${r1(y - 6)}l12 12m0 -12l-12 12`, i);
    else if (i.kind === 'image') { const [cx, cy] = to(k, [-planes[k].a, planes[k].b]); pictures.push({ id: `i${pictures.length}`, href: i.href, x: cx, y: cy, w: 2 * planes[k].a * s, h: 2 * planes[k].b * s }); }
    else caption([x + i.dx, y + i.dy], i);
  }
  return {
    scene: {
      charts: planes.map(({ u, a, b }, k) => ({ plot: { x: at[k].x, y: at[k].y, w: 2 * a * u * at[k].k, h: 2 * b * u * at[k].k }, spines: [], ticks: [], tickLabels: [] })),
      strokes, captions, pictures, labels: [],
      dots: [...handles.values()].map((h) => ({ id: h.key, p: to(h.plane, h.z), color: h.color.slice(6, -1) })),
      taps: taps.map((t) => ({ id: t.key, label: t.label, pressed: t.pressed, d: line(t.plane, t.outline, true), onTap: t.onTap })),
    },
    /** @param {string} key @param {Pt} px @returns {Pt} */
    unit(key, [x, y]) { const k = /** @type {Handle} */ (handles.get(key)).plane, s = at[k].k * planes[k].u; return [(x - at[k].x) / s - planes[k].a, planes[k].b - (y - at[k].y) / s]; },
  };
}
