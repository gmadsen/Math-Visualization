// ABOUTME: The live plane figures of the linear algebra page on JSXGraph: handles dragged or moved by arrow keys, with
// ABOUTME: goals and predictions from the shared teaching patterns (MVTeach); one module, a mode per widget (data-mode).
// @ts-check
//
// The page loads this module (scripts/lib/topic-shell.mjs) because a widget
// says data-figure="linear-plane"; the widget's markup, static form included,
// comes from widgets/linear-plane/index.mjs. All mathematics is in
// linear-plane-scene.mjs.

import { JXG, STILL, accentText, dragPoints, frameDrawer, mountAll, startBoard, textSize } from './board.mjs';
import { GOALS, HANDLES, MATRICES, RADIUS, TICK_PX, W, apply, arrowPaths, at, combination, direction, invariantLines, lineAngle, mapParts, moved, nearest, num, opening, pointAt, readoutTeX, scene, singular, vec } from './linear-plane-scene.mjs';

/** @typedef {import('./linear-plane-scene.mjs').Mode} Mode */
/** @typedef {import('./linear-plane-scene.mjs').State} State */
/** @typedef {import('./linear-plane-scene.mjs').V} V */

const NS = 'http://www.w3.org/2000/svg';
const DESCRIPTIONS = {
  map: 'Two charts of the plane: the unit grid with the vectors e₁, e₂ and x, and its image under a linear map T, with the images of e₁ and e₂ and G, your guess for the image of x.',
  kernel: 'Two charts of the plane: the unit grid with e₁, e₂ and x, and its image under T. Lines of points with the same image are drawn on the left, the image of T on the right.',
  det: 'Two charts of the plane: the unit square with the letter F in it, and the parallelogram T sends it to.',
  basis: 'One plane with a fixed vector v, two basis vectors b₁ and b₂ with their grid, and v written as a combination of them.',
  eigen: 'One plane with a unit vector x, the line through it, and its image Tx.',
  project: 'One plane with a line W, a vector v, a point p on W and the difference from p to v.',
  stretch: 'One plane with the unit circle, a unit vector x on it, and its image Tx.',
};

/** The question of a mode the reader answers before seeing. @param {Mode} mode @param {() => State} now */
function question(mode, now) {
  if (mode === 'map') {
    return {
      prompt: `Where does $T$ send $x=${vec(now().x)}$? Put $G$ there.`,
      commitHint: 'Of the vectors, only $e_1$ and $e_2$ have their images drawn. They are enough.',
      describe: () => `Your guess is $G=${vec(now().g)}$.`,
      answer: () => apply(now().cols, now().x),
      same: (/** @type {V} */ a, /** @type {V} */ b) => Math.hypot(a[0] - b[0], a[1] - b[1]) < 0.01,
      explain: (/** @type {V} */ y) => { const { x } = now(); return `$Tx=${vec(y)}$, the green point.<br>The dashed steps use the same coefficients as $x$ does: $Tx=${combination(x, 'Te_1', 'Te_2')}$.`; },
    };
  }
  if (mode === 'eigen') {
    const count = () => { const found = invariantLines(now().cols); return found === 'every' ? 'every' : found.length; };
    return {
      prompt: 'How many lines through $0$ does $T$ send into themselves? Turn $x$ to look for them.',
      options: [{ value: 0, label: 'none' }, { value: 1, label: 'one' }, { value: 2, label: 'two' }, { value: 'every', label: 'every line' }],
      answer: count,
      explain: () => {
        const found = invariantLines(now().cols);
        if (found === 'every') return `$T$ multiplies every vector by $${num(now().cols[0][0])}$.`;
        if (!found.length) return 'Every line is turned. The eigenvalues are not real.';
        const values = found.map((l) => num(l.value)).join(',\\ ');
        return found.length === 1 ? `Only the line with $\\lambda=${values}$. The characteristic polynomial has a double root, but there is one line.` : `They have $\\lambda=${values}$${found.some((l) => Math.abs(l.value) < 1e-9) ? '; the line with $\\lambda=0$ is the kernel' : ''}.`;
      },
    };
  }
  if (mode === 'project') {
    return {
      prompt: 'Slide $p$ along $W$ to the point nearest to $v$.',
      commitHint: 'The dashed segment is $v-p$. Make it as short as you can.',
      describe: () => `Your point is $p=${combination([now().t, 0], 'u', '')}$.`,
      answer: () => nearest(now().v),
      same: (/** @type {number} */ a, /** @type {number} */ b) => Math.abs(a - b) <= 0.1 + 1e-9, // 0.1 either way, in spite of rounding
      explain: (/** @type {number} */ t) => `The nearest point is $Pv=${combination([t, 0], 'u', '')}$, where $v-Pv$ is perpendicular to $W$.`,
    };
  }
  if (mode === 'stretch') {
    return {
      prompt: 'Turn $x$ to the direction that $T$ stretches the most.',
      commitHint: '$x$ always has length $1$. Watch the length of $Tx$.',
      describe: () => `Your direction is $${num(now().angle, 1)}^\\circ$.`,
      answer: () => now().angle + 0, // compared by the length it reaches, below
      same: () => { const s = singular(now().cols); return s.equal || lineAngle(direction(now().angle), s.v1) <= 4; },
      explain: () => {
        const { v1, s1, s2 } = singular(now().cols), a = ((Math.atan2(v1[1], v1[0]) * 180) / Math.PI + 180) % 180;
        const eig = invariantLines(now().cols), own = eig !== 'every' && eig.some((l) => lineAngle(l.dir, v1) < 1e-6);
        return `The greatest stretch is $\\sigma_1=${num(s1, 3)}$, at $${num(a, 1)}^\\circ$; the least is $\\sigma_2=${num(s2, 3)}$, at right angles to it. ${own ? 'Here $v_1$ is also an eigenvector.' : '$v_1$ is not an eigenvector: $Tv_1$ points elsewhere.'}`;
      },
    };
  }
  return null;
}
/** The handle whose place is the reader's answer. @type {Partial<Record<Mode, string>>} */
const GUESS = { map: 'g', project: 't', stretch: 'angle' };

/** @param {HTMLElement} widget */
function mount(widget) {
  const mode = /** @type {Mode} */ (widget.dataset.mode), id = widget.id;
  const el = (/** @type {string} */ part) => /** @type {any} */ (document.getElementById(`${id}-${part}`));
  const host = /** @type {HTMLElement} */ (el('board')), out = /** @type {HTMLElement} */ (el('out')), teach = /** @type {HTMLElement} */ (el('teach'));
  const menu = /** @type {HTMLSelectElement | null} */ (el('matrix'));
  const MVTeach = /** @type {any} */ (globalThis).MVTeach;
  if (!MVTeach) throw new Error('js/widget-teach.js is not loaded');
  const handles = HANDLES[mode];

  let state = opening(mode), w = 0, h = 0;
  /** @type {any} */ let board = null;
  /** @type {SVGGElement} */ let under;
  /** @type {SVGGElement} */ let over;
  /** @type {Record<string, any>} */ let points = {};
  /** @type {HTMLElement} */ let labelLayer;
  /** @type {ReturnType<typeof scene>} */ let cur;
  /** @type {any} */ let ask = null;
  /** @type {any} */ let goals = null;

  /** @type {Map<string, [number, number]>} */
  const sizes = new Map();
  /** @type {(t: string, px: number) => [number, number]} */
  const measure = (t, px) => {
    const k = `${px}|${t}`, size = sizes.get(k) ?? textSize(host, t, px === TICK_PX ? 'mv-tick' : 'mv-vec');
    sizes.set(k, size);
    return size;
  };
  /** @param {Element} parent @param {string} tag @param {Record<string, string>} attrs */
  const svg = (parent, tag, attrs) => {
    const e = parent.appendChild(document.createElementNS(NS, tag));
    for (const [k, v] of Object.entries(attrs)) e.setAttribute(k, v);
    return e;
  };

  function build() {
    if (board) JXG.JSXGraph.freeBoard(board);
    w = host.clientWidth; h = host.clientHeight;
    cur = scene(mode, state, w, h, { measure });
    // The board's coordinates are the scene's pixels, y negated.
    board = startBoard(host, { bbox: [0, 0, w, -h], fixedView: true, title: widget.querySelector('.ttl')?.textContent || 'A linear map', description: DESCRIPTIONS[mode] });
    board.suspendUpdate();
    const root = /** @type {SVGSVGElement} */ (board.renderer.svgRoot);
    frameDrawer(board)({ spines: cur.charts.flatMap((c) => c.spines), ticks: cur.charts.flatMap((c) => c.ticks), zero: null, tickLabels: cur.charts.flatMap((c) => c.tickLabels) });
    under = document.createElementNS(NS, 'g');
    cur.charts.forEach(({ plot }, k) => {
      const clip = svg(root, 'clipPath', { id: `${host.id}-chart-${k}` });
      svg(clip, 'rect', { x: String(plot.x), y: String(plot.y), width: String(plot.w), height: String(plot.h) });
    });
    over = document.createElementNS(NS, 'g');
    root.prepend(under, over);
    for (const t of cur.titles) {
      const div = document.createElement('div');
      div.className = 'JXGtext mv-name';
      div.textContent = t.text;
      div.style.left = `${t.left}px`; div.style.top = `${t.cy}px`;
      host.append(div);
    }
    labelLayer = document.createElement('div');
    host.append(labelLayer);
    points = {};
    for (const q of [...handles].reverse()) {
      const hollow = q.id === 'g' || q.id === 't';
      points[q.id] = board.create('point', [0, 0], {
        ...STILL, name: '', withLabel: false, showInfobox: false, size: q.id === 'g' ? RADIUS + 1 : RADIUS,
        fillColor: hollow ? 'var(--panel)' : `var(--${q.color})`,
        fillOpacity: q.id === 'g' ? 0 : 1,
        strokeColor: hollow ? `var(--${q.color})` : 'var(--panel)', strokeWidth: hollow ? 2.5 : 1.5,
      });
    }
    board.unsuspendUpdate();
    for (const q of handles) wire(q, points[q.id]);
    draw();
  }

  const stepsHost = /** @type {HTMLElement | null} */ (el('steps'));
  let replayRaf = 0;
  let replayStart = 0;
  const STEP_MS = 900;
  const prefersReducedMotion = () =>
    typeof window !== 'undefined'
    && typeof window.matchMedia === 'function'
    && window.matchMedia('(prefers-reduced-motion: reduce)').matches;

  function stopReplay() {
    if (replayRaf) {
      cancelAnimationFrame(replayRaf);
      replayRaf = 0;
    }
    replayStart = 0;
  }

  /** @param {1 | 2 | 3} step */
  function setStep(step) {
    stopReplay();
    state = { ...state, step };
    draw();
  }

  function startReplay() {
    // Replay keeps the reader's guess G, input x, and map T intact.
    stopReplay();
    if (!state.revealed) return;
    state = { ...state, step: 1 };
    draw();
    if (prefersReducedMotion()) return;
    const tick = (/** @type {number} */ ts) => {
      if (!state.revealed || document.hidden) {
        stopReplay();
        return;
      }
      if (!replayStart) replayStart = ts;
      const elapsed = ts - replayStart;
      const nextStep = /** @type {1 | 2 | 3} */ (elapsed < STEP_MS ? 1 : elapsed < 2 * STEP_MS ? 2 : 3);
      if (state.step !== nextStep) {
        state = { ...state, step: nextStep };
        draw();
      }
      if (nextStep < 3) replayRaf = requestAnimationFrame(tick);
      else stopReplay();
    };
    replayRaf = requestAnimationFrame(tick);
  }

  function renderMapSteps() {
    if (mode !== 'map' || !stepsHost) return;
    if (!state.revealed) {
      stepsHost.hidden = true;
      stepsHost.replaceChildren();
      return;
    }
    stepsHost.hidden = false;
    const curStep = state.step ?? 3;
    const { c1Text, c2Text, sumText } = mapParts(state);
    const activeEl = /** @type {any} */ (document.activeElement);
    const focusKey = activeEl && activeEl.dataset && stepsHost.contains(activeEl) ? activeEl.dataset.focusKey : '';
    const mkBtn = (/** @type {string} */ cls, /** @type {string} */ label, /** @type {string} */ key, /** @type {() => void} */ onClick, /** @type {boolean} */ active = false, /** @type {number} */ stepNum = 0) => {
      const b = document.createElement('button');
      b.type = 'button';
      b.className = cls + (active ? ' is-active' : '');
      b.dataset.focusKey = key;
      if (stepNum) b.dataset.step = String(stepNum);
      if (stepNum) b.setAttribute('aria-pressed', active ? 'true' : 'false');
      b.textContent = (active && stepNum ? '▸ ' : '') + label;
      b.addEventListener('click', onClick);
      return b;
    };
    const op = (/** @type {string} */ s) => {
      const sp = document.createElement('span');
      sp.className = 'mv-step-op';
      sp.setAttribute('aria-hidden', 'true');
      sp.textContent = s;
      return sp;
    };
    const prevBtn = mkBtn('', 'Prev', 'prev', () => setStep(/** @type {1 | 2 | 3} */ (Math.max(1, curStep - 1))));
    prevBtn.disabled = curStep <= 1;
    const nextBtn = mkBtn('', 'Next', 'next', () => setStep(/** @type {1 | 2 | 3} */ (Math.min(3, curStep + 1))));
    nextBtn.disabled = curStep >= 3;
    const replayBtn = mkBtn('', 'Replay', 'replay', startReplay);
    replayBtn.id = `${id}-replay`;
    stepsHost.replaceChildren(
      mkBtn('mv-step-term', c1Text, 's1', () => setStep(1), curStep === 1, 1),
      op('+'),
      mkBtn('mv-step-term', c2Text, 's2', () => setStep(2), curStep === 2, 2),
      op('='),
      mkBtn('mv-step-term', sumText, 's3', () => setStep(3), curStep === 3, 3),
      prevBtn,
      nextBtn,
      replayBtn,
    );
    if (focusKey) {
      const target = /** @type {HTMLButtonElement | null} */ (stepsHost.querySelector(`button[data-focus-key="${focusKey}"]`));
      if (target && !target.disabled) target.focus({ preventScroll: true });
      else /** @type {HTMLButtonElement | null} */ (stepsHost.querySelector(`button[data-step="${curStep}"]`))?.focus({ preventScroll: true });
    }
  }

  function draw() {
    cur = scene(mode, state, w, h, { measure });
    under.replaceChildren(); over.replaceChildren();
    for (const s of cur.shapes) svg(under, 'path', { d: s.d, class: s.cls, 'clip-path': `url(#${host.id}-chart-${s.chart})` });
    for (const a of cur.arrows) {
      const { line, tip } = arrowPaths(a);
      svg(over, 'path', { d: line, class: `mv-arrow${a.dashed ? ' mv-dashed' : ''}${a.bold ? ' mv-bold' : ''}`, style: `stroke:var(--${a.color})` });
      if (tip) svg(over, 'path', { d: tip, style: `fill:var(--${a.color});stroke:none` });
    }
    for (const d of cur.dots) if (!d.handle) svg(over, 'circle', { cx: String(d.p[0]), cy: String(d.p[1]), r: '5', style: `fill:var(--${d.color});stroke:var(--panel)`, 'data-mark': d.id });
    labelLayer.replaceChildren(...cur.labels.map((l) => {
      const div = document.createElement('div');
      div.className = 'JXGtext mv-tick mv-vec';
      div.innerHTML = l.html;
      div.style.left = `${l.cx}px`; div.style.top = `${l.cy}px`;
      div.style.color = l.color === 'mute' ? 'var(--mute)' : accentText(l.color);
      return div;
    }));
    board.suspendUpdate();
    for (const q of handles) {
      const d = cur.dots.find((x) => x.handle && x.id === q.id);
      if (d) points[q.id].moveTo([d.p[0], -d.p[1]]);
    }
    board.unsuspendUpdate();
    for (const q of handles) {
      const z = at(mode, state, q.id), name = q.name.replace(/<[^>]*>/g, '');
      points[q.id].rendNode.setAttribute('aria-label', q.move === 'circle' ? `${name} at ${num(state.angle, 1)} degrees. Arrow keys turn it.` : `${name} = (${num(z[0])}, ${num(z[1])}). Arrow keys move it.`);
    }
    renderMapSteps();
    const tex = readoutTeX(mode, state), setMath = /** @type {any} */ (globalThis).setMathHTML;
    if (typeof setMath === 'function') setMath(out, tex); else out.textContent = tex;
  }

  // What a change of the figure means for the question or the goals.
  /** @param {string} moving */
  function after(moving) {
    stopReplay();
    if (goals) goals.update();
    if (!ask) return;
    if (moving === GUESS[mode]) {
      if (ask.revealed) ask.reset();
      ask.commit(mode === 'map' ? state.g : mode === 'project' ? state.t : state.angle);
    } else if (moving !== 'angle') {
      ask.reset();
      if (mode === 'map') ask.setPrompt(question('map', () => state)?.prompt);
    }
  }
  /** @param {string} q @param {V} z @param {number} [step] */
  function move(q, z, step) {
    const next = moved(mode, state, q, z, step);
    if (!next || JSON.stringify(next) === JSON.stringify(state)) return;
    state = next;
    draw();
    after(q);
  }

  /** @param {import('./linear-plane-scene.mjs').Handle} q @param {any} point */
  function wire(q, point) {
    const node = point.rendNode, look = { strokeColor: point.visProp.strokecolor, strokeWidth: point.visProp.strokewidth };
    node.classList.add('mv-handle');
    node.dataset.handle = q.id;
    node.setAttribute('tabindex', '0');
    node.setAttribute('role', 'button');
    node.setAttribute('aria-roledescription', 'movable point');
    node.addEventListener('keydown', (/** @type {KeyboardEvent} */ e) => {
      const dir = { ArrowRight: [1, 0], ArrowLeft: [-1, 0], ArrowUp: [0, 1], ArrowDown: [0, -1] }[e.key];
      if (!dir) return;
      e.preventDefault();
      const z = at(mode, state, q.id), up = dir[0] + dir[1];
      if (q.move === 'circle') move(q.id, direction(state.angle + (e.shiftKey ? 1 : q.step) * (dir[1] || -dir[0])), 1);
      else if (q.move === 'line') move(q.id, [z[0] + up * q.step * W[0], z[1] + up * q.step * W[1]]);
      else move(q.id, [z[0] + dir[0] * q.step, z[1] + dir[1] * q.step]);
    });
    // The focus ring: an SVG point has no outline in every browser, so its stroke shows focus.
    node.addEventListener('focus', () => point.setAttribute({ strokeColor: 'var(--ink)', strokeWidth: 3 }));
    node.addEventListener('blur', () => point.setAttribute(look));
  }

  dragPoints(host, {
    pick: (p, reach) => {
      /** @type {string | null} */ let best = null;
      let least = reach;
      // Later points are drawn on top, so they win a tie: two that coincide can be pulled apart.
      for (const d of cur.dots) {
        const r = Math.hypot(d.p[0] - p[0], d.p[1] - p[1]);
        if (d.handle && r <= least) { best = d.id; least = r; }
      }
      return best;
    },
    inPlot: ([x, y]) => cur.charts.some(({ plot }) => x >= plot.x && x <= plot.x + plot.w && y >= plot.y && y <= plot.y + plot.h),
    at: (q) => /** @type {import('./layout.mjs').Pt} */ (cur.dots.find((d) => d.handle && d.id === q)?.p),
    moveTo: (q, p) => move(q, pointAt(cur, handles.find((x) => x.id === q)?.chart ?? 0, p)),
    grab: (q) => points[q].rendNode.focus({ preventScroll: true }), // the arrow keys then act on it
  });

  /** Back to the opening state, with the matrix the menu names. */
  function restart() {
    stopReplay();
    state = opening(mode);
    if (menu) { const [a, b] = MATRICES[menu.value].cols; state.cols = [[...a], [...b]]; }
    draw();
    after('');
  }
  menu?.addEventListener('change', restart);
  el('reset').addEventListener('click', restart);

  build();
  const q = question(mode, () => state);
  if (q) {
    ask = MVTeach.commit(teach, {
      ...q,
      hintLast: true,
      onReveal: () => { stopReplay(); state = { ...state, revealed: true, step: 3 }; draw(); },
      onHide: () => { stopReplay(); if (state.revealed) { state = { ...state, revealed: false, step: 3 }; draw(); } },
    });
  } else {
    goals = MVTeach.targets(teach, { targets: GOALS[mode], state: () => state });
  }
  document.addEventListener('visibilitychange', () => { if (document.hidden) stopReplay(); });
  new ResizeObserver(() => { if (host.clientWidth !== w || host.clientHeight !== h) build(); }).observe(host);
  // Labels were measured in whatever face had loaded; measure again once the page's fonts are in.
  document.fonts?.ready.then(() => { sizes.clear(); draw(); });
}

mountAll('linear-plane', mount);
