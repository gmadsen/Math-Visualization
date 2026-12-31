// ABOUTME: The live half of a figure made of one or more fixed charts whose points the reader moves: draws the scene a
// ABOUTME: figure's layout gives (grids and curves, points, labels, captions) on one board, and wires drag, keys, focus.
// @ts-check
//
// A figure's scene module lays the picture out in pixels with no DOM; the
// build draws it as the static form (widgets/_shared/static-figure.mjs
// staticPanels()) and this module draws it live, so the two cannot differ.
// Used by the Möbius figures. The board has no pan and no zoom.

import { JXG, STILL, accentText, dragPoints, frameDrawer, setVisible, startBoard, text, textSize } from './board.mjs';

/** @typedef {import('./layout.mjs').Pt} Pt */
/** @typedef {import('./layout.mjs').Box} Box */
/** A curve: an SVG path in pixels, cut to chart `chart` unless that is null. @typedef {{ id: string, d: string, css: string, chart: number | null }} Stroke */
/** @typedef {{ id: string, p: Pt, color: string }} Dot */
/** @typedef {{ id: string, text: string, color: string, cx: number, cy: number }} Label */
/** Plain text above a chart; `right` measures from the frame's right edge, `cx` is its middle; `html` and `css` replace the plain look. @typedef {{ id: string, text: string, html?: string, css?: string, italic?: boolean, left?: number, right?: number, cx?: number, cy: number }} Caption */
/** A region the reader taps, outlined by an SVG path in pixels. @typedef {{ id: string, label: string, pressed: boolean | null, d: string, onTap: () => void }} Tap */
/** A bitmap under everything else. @typedef {{ id: string, href: string, x: number, y: number, w: number, h: number }} Picture */
/**
 * @typedef {object} Scene
 * @property {{ plot: Box, spines: [Pt, Pt][], ticks: [Pt, Pt][], tickLabels: import('./layout.mjs').TickLabel[] }[]} charts
 * @property {Stroke[]} strokes  back to front; a new id goes on top; an empty `d` hides one
 * @property {Dot[]} dots
 * @property {Label[]} labels
 * @property {Caption[]} captions
 * @property {Tap[]} [taps]
 * @property {Picture[]} [pictures]
 */
/** A point the figure can show; those with a `name` are the reader's to move. @typedef {{ id: string, name?: string, face?: string, hollow?: boolean, size?: number }} Mark */

export const DOT_R = 6;
const NS = 'http://www.w3.org/2000/svg';

/**
 * Starts the figure in `host` and returns `draw()`, to call after a change of state.
 * @param {HTMLElement} host
 * @param {{
 *   title: string, description: string, marks: Mark[],
 *   scene: (w: number, h: number, measure: (text: string, px: number) => [number, number]) => Scene,
 *   tickPx: number,
 *   moveTo: (id: string, px: Pt) => void,
 *   onKey: (id: string, e: KeyboardEvent) => boolean,
 *   onFocus?: (id: string) => void,
 *   describe: (id: string) => string,
 * }} figure  `marks` back to front, and `scene` may add to them: a point that appears later is made then; `onKey` says whether it took the key
 */
export function startPanels(host, { title, description, marks, scene, tickPx, moveTo, onKey, onFocus, describe }) {
  let w = 0, h = 0;
  /** @type {any} */ let board = null;
  /** @type {Record<string, any>} */ let dots = {};
  /** @type {Record<string, any>} */ let labels = {};
  /** @type {Record<string, SVGPathElement>} */ let paths = {};
  /** @type {Record<string, HTMLElement>} */ let captions = {};
  /** @type {Record<string, SVGGElement>} */ let taps = {};
  /** @type {Record<string, SVGImageElement>} */ let pictures = {};
  /** @type {SVGGElement} */ let under;
  /** @type {SVGGElement} */ let over;
  /** @type {Scene} */ let cur;
  /** @type {ReturnType<typeof frameDrawer>} */ let drawFrame;
  // The tick numbers on the board: a chart may change its scale.
  let framed = '';
  let holding = false;

  /** @type {Map<string, [number, number]>} */
  const sizes = new Map();
  /** @type {(t: string, px: number) => [number, number]} */
  const measure = (t, px) => {
    const k = `${px}|${t}`, size = sizes.get(k) ?? textSize(host, t, px === tickPx ? 'mv-tick' : 'mv-point');
    sizes.set(k, size);
    return size;
  };
  const colorNow = (/** @type {string} */ id) => (cur.dots.find((d) => d.id === id) ?? cur.labels.find((l) => l.id === id))?.color ?? 'yellow';

  function build() {
    if (board) JXG.JSXGraph.freeBoard(board);
    w = host.clientWidth; h = host.clientHeight;
    cur = scene(w, h, measure);
    // The board's coordinates are the scene's pixels, y negated.
    board = startBoard(host, { bbox: [0, 0, w, -h], fixedView: true, title, description });
    board.suspendUpdate();
    const svg = /** @type {SVGSVGElement} */ (board.renderer.svgRoot);
    under = document.createElementNS(NS, 'g');
    over = document.createElementNS(NS, 'g');
    cur.charts.forEach(({ plot }, k) => {
      const clip = svg.appendChild(document.createElementNS(NS, 'clipPath')), rect = clip.appendChild(document.createElementNS(NS, 'rect'));
      clip.id = `${host.id}-chart-${k}`;
      for (const [name, v] of Object.entries({ x: plot.x, y: plot.y, width: plot.w, height: plot.h })) rect.setAttribute(name, String(v));
    });
    drawFrame = frameDrawer(board);
    framed = '';
    svg.prepend(under);
    svg.append(over);
    for (const div of Object.values(captions)) div.remove();
    paths = {}; captions = {}; taps = {}; pictures = {}; dots = {}; labels = {};
    board.unsuspendUpdate();
    draw();
  }

  /** Puts a point and its label on the board. @param {Mark} m */
  function make(m) {
    dots[m.id] = board.create('point', [0, 0], {
      ...STILL, name: '', withLabel: false, showInfobox: false, size: m.size ?? DOT_R, face: m.face ?? 'circle',
      fillColor: () => (m.hollow ? 'var(--panel)' : `var(--${colorNow(m.id)})`),
      strokeColor: () => (m.hollow ? `var(--${colorNow(m.id)})` : 'var(--panel)'), strokeWidth: m.hollow ? 2.5 : 1.5,
    });
    dots[m.id].rendNode.dataset.mark = dots[m.id].rendNode.dataset.key = m.id;
    labels[m.id] = text(board, m.name ?? m.id, 'mv-label mv-point', () => accentText(colorNow(m.id)));
    if (m.name) wire(m);
  }

  function draw() {
    cur = scene(w, h, measure);
    board.suspendUpdate();
    for (const m of marks) if (!dots[m.id]) make(m);
    if (!holding && marks.some((m) => m.name)) hold();
    const tickLabels = cur.charts.flatMap((c) => c.tickLabels), now = tickLabels.map((t) => `${t.text}@${t.cx},${t.cy}`).join();
    if (now !== framed) {
      drawFrame({ spines: cur.charts.flatMap((c) => c.spines), ticks: cur.charts.flatMap((c) => c.ticks), zero: null, tickLabels });
      framed = now;
    }
    keep(pictures, cur.pictures ?? [], () => { const image = document.createElementNS(NS, 'image'); under.prepend(image); return image; });
    for (const p of cur.pictures ?? []) for (const [name, v] of Object.entries({ href: p.href, x: p.x, y: p.y, width: p.w, height: p.h })) pictures[p.id].setAttribute(name, String(v));
    keep(paths, cur.strokes, (s) => {
      const path = under.appendChild(document.createElementNS(NS, 'path'));
      path.dataset.stroke = s.id;
      return path;
    });
    for (const s of cur.strokes) {
      const path = paths[s.id];
      if (s.chart === null) path.removeAttribute('clip-path'); else path.setAttribute('clip-path', `url(#${host.id}-chart-${s.chart})`);
      path.setAttribute('d', s.d);
      path.style.cssText = `fill:none;${s.css}`;
    }
    keep(taps, cur.taps ?? [], (t) => {
      const g = over.appendChild(document.createElementNS(NS, 'g')), ring = g.appendChild(document.createElementNS(NS, 'path'));
      for (const [name, v] of Object.entries({ class: 'mv-hit', role: 'button', tabindex: '0', 'data-key': t.id })) g.setAttribute(name, v);
      ring.setAttribute('class', 'mv-ring');
      const act = (/** @type {Event} */ e) => { e.preventDefault(); cur.taps?.find((x) => x.id === t.id)?.onTap(); };
      g.addEventListener('click', act);
      g.addEventListener('keydown', (e) => { if (e.key === 'Enter' || e.key === ' ') act(e); });
      // dragPoints() holds the page by cancelling a touch, and a cancelled touch never becomes a click.
      g.addEventListener('touchstart', (e) => e.stopPropagation(), { passive: true });
      return g;
    });
    for (const t of cur.taps ?? []) {
      taps[t.id].setAttribute('aria-label', t.label);
      if (t.pressed !== null) taps[t.id].setAttribute('aria-pressed', String(t.pressed));
      /** @type {SVGPathElement} */ (taps[t.id].firstChild).setAttribute('d', t.d);
    }
    keep(captions, cur.captions, () => {
      const div = document.createElement('div');
      div.className = 'JXGtext mv-name';
      host.append(div);
      return div;
    });
    for (const c of cur.captions) {
      const { style } = captions[c.id];
      if (c.html === undefined) captions[c.id].textContent = c.text; else captions[c.id].innerHTML = c.html;
      style.cssText = c.css ?? '';
      style.fontStyle = c.italic ? 'italic' : '';
      if (c.cx !== undefined) { style.left = `${c.cx}px`; style.top = `${c.cy}px`; style.transform = 'translate(-50%, -50%)'; continue; }
      style.left = c.left === undefined ? '' : `${c.left}px`;
      style.right = c.right === undefined ? '' : `${c.right}px`;
      style.top = `${c.cy}px`;
    }
    for (const { id, name } of marks) {
      const d = cur.dots.find((x) => x.id === id), l = cur.labels.find((x) => x.id === id);
      setVisible(dots[id], !!d);
      setVisible(labels[id], !!l);
      if (d) dots[id].moveTo([d.p[0], -d.p[1]]);
      if (l) { labels[id].setText(l.text); labels[id].setCoords(l.cx, -l.cy); }
      if (name) dots[id].rendNode.setAttribute('aria-label', describe(id));
    }
    board.unsuspendUpdate();
  }

  /** @param {Mark} m */
  function wire(m) {
    const point = dots[m.id], node = point.rendNode;
    node.classList.add('mv-handle');
    node.setAttribute('tabindex', '0');
    node.setAttribute('role', 'button');
    node.setAttribute('aria-roledescription', 'movable point');
    node.addEventListener('keydown', (/** @type {KeyboardEvent} */ e) => { if (onKey(m.id, e)) e.preventDefault(); });
    // The focus ring: an SVG point has no outline in every browser, so its stroke shows focus.
    node.addEventListener('focus', () => { onFocus?.(m.id); point.setAttribute({ strokeColor: 'var(--ink)', strokeWidth: 3 }); });
    node.addEventListener('blur', () => point.setAttribute({ strokeColor: m.hollow ? `var(--${colorNow(m.id)})` : 'var(--panel)', strokeWidth: m.hollow ? 2.5 : 1.5 }));
  }

  /** Lets the reader drag the points, from the first one on; the host outlives its boards, so this runs once. */
  function hold() {
    holding = true;
    dragPoints(host, {
      pick: (p, reach) => {
        /** @type {string | null} */ let best = null;
        let least = reach;
        for (const m of marks) {
          const d = m.name && cur.dots.find((x) => x.id === m.id);
          if (!d) continue;
          const r = Math.hypot(d.p[0] - p[0], d.p[1] - p[1]);
          // Later points are drawn on top, so they win a tie: two that coincide can be pulled apart.
          if (r <= least) { best = m.id; least = r; }
        }
        return best;
      },
      at: (id) => /** @type {Pt} */ (cur.dots.find((d) => d.id === id)?.p),
      inPlot: ([x, y]) => cur.charts.some(({ plot }) => x >= plot.x && x <= plot.x + plot.w && y >= plot.y && y <= plot.y + plot.h),
      moveTo,
      grab: (id) => dots[id].rendNode.focus({ preventScroll: true }), // the arrow keys then act on it
    });
  }
  new ResizeObserver(() => {
    // No size: the figure is hidden, and is built again when it comes back at another one.
    if (board && host.clientWidth && (host.clientWidth !== w || host.clientHeight !== h)) build();
  }).observe(host);
  // Labels were measured in whatever face had loaded; measure again once the page's fonts are in.
  document.fonts?.ready.then(() => { sizes.clear(); draw(); });
  build();
  return draw;
}

/**
 * Matches a picture's elements to a list with ids: makes the missing ones, removes those no longer listed.
 * @template {Element} E @template {{ id: string }} I
 * @param {Record<string, E>} have @param {I[]} list @param {(item: I) => E} make
 */
function keep(have, list, make) {
  const ids = new Set(list.map((x) => x.id));
  for (const id of Object.keys(have)) if (!ids.has(id)) { have[id].remove(); delete have[id]; }
  for (const x of list) have[x.id] ??= make(x);
}

/** Writes a readout, typesetting its $…$. @param {HTMLElement} out @param {string} tex */
export function setReadout(out, tex) {
  const setMath = /** @type {any} */ (globalThis).setMathHTML;
  if (typeof setMath === 'function') setMath(out, tex); else out.textContent = tex;
}

/** Publishes what the reader did (widgets/README.md § "Outcome events"). @param {HTMLElement} widget @param {string} kind @param {string} outcome @param {number} [n] */
export function publish(widget, kind, outcome, n) {
  const item = n ? `${widget.id}#${n}` : widget.id;
  widget.dispatchEvent(new CustomEvent('mv:outcome', { bubbles: true, detail: { kind, widget: widget.id, item, outcome } }));
}
