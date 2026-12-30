// ABOUTME: The live three-point rigidity figure (mobius-transformations w-rigid) on JSXGraph: the reader moves two
// ABOUTME: triples and a guess for the image of a fourth point (drag, arrow keys, typed coordinates), then checks it.
// @ts-check
//
// The page loads this module (scripts/lib/topic-shell.mjs) because a widget
// says data-figure="mobius-three-points"; the widget's markup, static form
// included, comes from widgets/mobius-three-points/index.mjs.

import { JXG, STILL, accentText, dragPoints, frameDrawer, mountAll, setVisible, startBoard, text, textSize } from './board.mjs';
import { CATCH, HALF, HANDLES, NEAR, RADIUS, START, TICK_PX, colorOf, opening, plain, readoutTeX, scene, valueAt, verdict } from './mobius-three-points-scene.mjs';

/** @typedef {import('./mobius-three-points-scene.mjs').Id} Id */
/** @typedef {import('./mobius-three-points-scene.mjs').Val} Val */

const KEY_STEP = 0.1, FINE_STEP = 0.01;
const MAX_TYPED = 1e6; // projective-line.mjs: far inside the range where a value stays distinct from infinity
const NS = 'http://www.w3.org/2000/svg';

/** @param {HTMLElement} widget */
function mount(widget) {
  const id = widget.id;
  const el = (/** @type {string} */ part) => /** @type {any} */ (document.getElementById(`${id}-${part}`));
  const host = /** @type {HTMLElement} */ (el('board')), out = /** @type {HTMLElement} */ (el('out'));
  const example = /** @type {HTMLSelectElement} */ (el('example')), menu = /** @type {HTMLSelectElement} */ (el('point'));
  const re = /** @type {HTMLInputElement} */ (el('re')), im = /** @type {HTMLInputElement} */ (el('im'));
  const check = /** @type {HTMLButtonElement} */ (el('check')), show = /** @type {HTMLButtonElement} */ (el('show'));

  let state = opening(START), chosen = /** @type {Id} */ ('G'), guessed = false;
  let w = 0, h = 0;
  /** @type {any} */ let board = null;
  /** @type {Record<string, any>} */ let dots = {};
  /** @type {Record<string, any>} */ let labels = {};
  /** @type {SVGPathElement[][]} */ let grids = [];
  /** @type {SVGPathElement} */ let gapLine;
  /** @type {HTMLElement[][]} */ let names = [];
  /** @type {ReturnType<typeof scene>} */ let cur;

  /** @type {Map<string, [number, number]>} */
  const sizes = new Map();
  /** @type {(t: string, px: number) => [number, number]} */
  const measure = (t, px) => {
    const k = `${px}|${t}`, size = sizes.get(k) ?? textSize(host, t, px === TICK_PX ? 'mv-tick' : 'mv-point');
    sizes.set(k, size);
    return size;
  };

  function build() {
    if (board) JXG.JSXGraph.freeBoard(board);
    w = host.clientWidth; h = host.clientHeight;
    cur = scene(state, w, h, { measure });
    // The board's coordinates are the scene's pixels, y negated.
    board = startBoard(host, {
      bbox: [0, 0, w, -h], fixedView: true,
      title: widget.querySelector('.ttl')?.textContent || 'Three points decide a Möbius map',
      description: 'Two charts of the complex plane: a square grid with points A, B, C, D, and its image under the Möbius map taking A, B, C to A′, B′, C′, with G, your guess for the image of D.',
    });
    board.suspendUpdate();
    const svg = /** @type {SVGSVGElement} */ (board.renderer.svgRoot);
    const under = document.createElementNS(NS, 'g');
    grids = cur.charts.map(({ plot }, k) => {
      const clip = svg.appendChild(document.createElementNS(NS, 'clipPath')), rect = clip.appendChild(document.createElementNS(NS, 'rect'));
      clip.id = `${host.id}-chart-${k}`;
      for (const [name, v] of Object.entries({ x: plot.x, y: plot.y, width: plot.w, height: plot.h })) rect.setAttribute(name, String(v));
      const g = under.appendChild(document.createElementNS(NS, 'g'));
      g.setAttribute('clip-path', `url(#${clip.id})`);
      return ['re', 'im', 'axes'].map((kind) => {
        const path = g.appendChild(document.createElementNS(NS, 'path'));
        path.setAttribute('class', `mv-grid-${kind}`);
        return path;
      });
    });
    gapLine = under.appendChild(document.createElementNS(NS, 'path'));
    gapLine.style.cssText = 'fill:none;stroke:var(--green);stroke-width:2;stroke-dasharray:5 4';
    frameDrawer(board)({
      spines: cur.charts.flatMap((c) => c.spines), ticks: cur.charts.flatMap((c) => c.ticks), zero: null,
      tickLabels: cur.charts.flatMap((c) => c.tickLabels),
    });
    svg.prepend(under);
    names = cur.texts.map(() => ['title', 'note'].map(() => {
      const div = document.createElement('div');
      div.className = 'JXGtext mv-name';
      host.append(div);
      return div;
    }));
    // D′ first, so that G is drawn over it.
    dots = {}; labels = {};
    for (const q of [{ id: 'D2', name: 'D′' }, ...HANDLES]) {
      const hollow = q.id === 'G';
      dots[q.id] = board.create('point', [0, 0], {
        ...STILL, name: '', withLabel: false, showInfobox: false, size: RADIUS, face: q.id === 'D2' ? 'diamond' : 'circle',
        fillColor: () => (hollow ? 'var(--panel)' : `var(--${colorNow(q.id)})`),
        strokeColor: () => (hollow ? `var(--${colorNow(q.id)})` : 'var(--panel)'), strokeWidth: hollow ? 2.5 : 1.5,
      });
      labels[q.id] = text(board, q.name, 'mv-label mv-point', () => accentText(colorNow(q.id)));
    }
    board.unsuspendUpdate();
    dots.D2.rendNode.classList.add('mv-answer');
    for (const { id: q } of HANDLES) wire(q);
    draw();
  }
  const colorNow = (/** @type {string} */ q) => cur.dots.find((d) => d.id === q)?.color ?? colorOf(q);

  function draw() {
    cur = scene(state, w, h, { measure });
    board.suspendUpdate();
    cur.charts.forEach((c, k) => [c.grid.re, c.grid.im, c.grid.axes].forEach((d, i) => grids[k][i].setAttribute('d', d)));
    gapLine.setAttribute('d', cur.gap ? `M${cur.gap[0].join()}L${cur.gap[1].join()}` : '');
    cur.texts.forEach((t, k) => {
      const [title, note] = names[k];
      title.innerHTML = `<i>${t.title}</i>`;
      note.textContent = t.note;
      title.style.left = `${t.left}px`; note.style.right = `${w - t.right}px`;
      title.style.top = note.style.top = `${t.cy}px`;
    });
    for (const q of Object.keys(dots)) {
      const d = cur.dots.find((x) => x.id === q), l = cur.labels.find((x) => x.id === q);
      setVisible(dots[q], !!d);
      setVisible(labels[q], !!l);
      if (d) dots[q].moveTo([d.p[0], -d.p[1]]);
      if (l) {
        if (q === 'D2') labels[q].setText(l.text);
        labels[q].setCoords(l.cx, -l.cy);
      }
    }
    board.unsuspendUpdate();
    for (const { id: q, name } of HANDLES) dots[q].rendNode.setAttribute('aria-label', `${name} = ${plain(state.at[q])}. Arrow keys move it.`);
    fields();
    check.disabled = !state.revealed && (!guessed || !cur.hasMap);
    check.textContent = state.revealed ? 'Hide the answer' : 'Check my guess';
    show.disabled = state.revealed || !cur.hasMap;
    const tex = readoutTeX(state), setMath = /** @type {any} */ (globalThis).setMathHTML;
    if (typeof setMath === 'function') setMath(out, tex); else out.textContent = tex;
  }

  // The typed coordinates follow the chosen point; a field being typed in is left alone.
  function fields() {
    menu.value = chosen;
    const z = state.at[chosen];
    [re, im].forEach((input, k) => {
      if (document.activeElement === input && z && input.value !== '' && +input.value === z[k]) return;
      input.value = z ? String(+z[k].toFixed(6)) : '';
      input.placeholder = z ? '' : '∞';
    });
  }

  /** @param {Id} q @param {Val} z */
  function set(q, z) {
    chosen = q;
    if (q === 'G') guessed = true;
    state.at[q] = z;
    // Once D′ is shown, G brought to it takes its place exactly.
    if (q === 'G' && state.revealed) settle(CATCH);
    draw();
  }
  /** @param {number} within */
  function settle(within) {
    const v = verdict(state), right = !!v && v.off !== null && v.off <= within;
    if (v && right) state.at.G = v.forced;
    return right;
  }
  function reveal() {
    state.revealed = true;
    draw();
  }

  /** @param {Id} q */
  function wire(q) {
    const point = dots[q], node = point.rendNode, stroke = () => (q === 'G' ? `var(--${colorNow(q)})` : 'var(--panel)');
    node.classList.add('mv-handle');
    node.setAttribute('tabindex', '0');
    node.setAttribute('role', 'button');
    node.setAttribute('aria-roledescription', 'movable point');
    node.addEventListener('keydown', (/** @type {KeyboardEvent} */ e) => {
      const dir = { ArrowRight: [1, 0], ArrowLeft: [-1, 0], ArrowUp: [0, 1], ArrowDown: [0, -1] }[e.key], z = state.at[q];
      if (!dir || !z) return;
      e.preventDefault();
      const step = e.shiftKey ? FINE_STEP : KEY_STEP;
      // Kept in the chart: a point stepped out of it would lose the keyboard focus with its drawing.
      const [x, y] = dir.map((v, k) => Math.min(HALF, Math.max(-HALF, +(z[k] + v * step).toFixed(6))));
      set(q, [x, y]);
    });
    // The focus ring: an SVG point has no outline in every browser, so its stroke shows focus.
    node.addEventListener('focus', () => { chosen = q; fields(); point.setAttribute({ strokeColor: 'var(--ink)', strokeWidth: 3 }); });
    node.addEventListener('blur', () => point.setAttribute({ strokeColor: stroke, strokeWidth: q === 'G' ? 2.5 : 1.5 }));
  }

  dragPoints(host, {
    pick: (p, reach) => {
      /** @type {Id | null} */ let best = null;
      let least = reach;
      for (const d of cur.dots) {
        const r = Math.hypot(d.p[0] - p[0], d.p[1] - p[1]);
        // Later points are drawn on top, so they win a tie: two that coincide can be pulled apart.
        if (d.id !== 'D2' && r <= least) { best = d.id; least = r; }
      }
      return best;
    },
    at: (q) => /** @type {import('./layout.mjs').Pt} */ (cur.dots.find((d) => d.id === q)?.p),
    moveTo: (q, p) => set(q, valueAt(cur, HANDLES.find((x) => x.id === q)?.chart ?? 0, p)),
    grab: (q) => dots[q].rendNode.focus({ preventScroll: true }), // the arrow keys then act on it
  });

  check.addEventListener('click', () => {
    if (state.revealed) { state.revealed = false; guessed = false; draw(); return; }
    const right = settle(NEAR);
    widget.dispatchEvent(new CustomEvent('mv:outcome', { bubbles: true, detail: { kind: 'prediction', widget: id, item: id, outcome: right ? 'correct' : 'wrong' } }));
    reveal();
  });
  show.addEventListener('click', () => {
    widget.dispatchEvent(new CustomEvent('mv:outcome', { bubbles: true, detail: { kind: 'prediction', widget: id, item: id, outcome: 'shown' } }));
    reveal();
  });
  const restart = () => { state = opening(example.value); chosen = 'G'; guessed = false; draw(); };
  example.addEventListener('change', restart);
  el('reset').addEventListener('click', restart);
  menu.addEventListener('change', () => { chosen = /** @type {Id} */ (menu.value); fields(); });
  for (const input of [re, im]) {
    input.addEventListener('change', () => {
      const [x, y] = [re, im].map((f) => (f.value === '' ? 0 : +f.value));
      if ([x, y].every((v) => Number.isFinite(v) && Math.abs(v) <= MAX_TYPED)) set(chosen, [x, y]); else fields();
    });
  }
  el('inf').addEventListener('click', () => set(chosen, null));
  new ResizeObserver(() => {
    if (board && (host.clientWidth !== w || host.clientHeight !== h)) build();
  }).observe(host);
  // Labels were measured in whatever face had loaded; measure again once the page's fonts are in.
  document.fonts?.ready.then(() => { sizes.clear(); draw(); });

  build();
}

mountAll('mobius-three-points', mount);
