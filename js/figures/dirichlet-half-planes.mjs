// ABOUTME: The live dirichlet-half-planes figure (dirichlet-series-euler-products w-halfplane): the reader drags s over
// ABOUTME: the plane, and two Observable Plot charts show the partial sums and the sums of the sizes at that s.
// @ts-check

import { Plot, chart } from './chart.mjs';
import { mountAll } from './mount.mjs';
import { RANGE, START, TERMS, partialSums, planeAt, planeMarkup, planeX, planeY, readoutTeX, snap, verdict } from './dirichlet-half-planes-scene.mjs';

const page = /** @type {any} */ (globalThis);

/** @param {HTMLElement} widget */
function mount(widget) {
  const id = widget.id;
  const part = (/** @type {string} */ name) => /** @type {HTMLElement} */ (document.getElementById(`${id}-${name}`));
  const svg = /** @type {SVGSVGElement} */ (/** @type {unknown} */ (part('plane'))), handle = part('handle'), regionsButton = part('regions');
  const buttons = /** @type {NodeListOf<HTMLButtonElement>} */ (widget.querySelectorAll('[data-series]'));
  let key = START.key, s = { sigma: START.sigma, t: START.t }, regions = false;
  /** @type {Record<string, { sigma: number, t: number }[]>} */ const tried = { eta: [], zeta: [], root: [] };
  let rows = partialSums(key, s.sigma, s.t);

  const axes = { height: 176, marginTop: 10, marginBottom: 40, marginLeft: 48, marginRight: 16 };
  const x = { type: 'log', domain: [1, TERMS], label: 'number of terms', labelAnchor: 'center', labelArrow: 'none', ticks: [1, 10, 100, 1000, 10000, 100000], tickFormat: (/** @type {number} */ v) => (v < 1e4 ? String(v) : v === 1e4 ? '10⁴' : '10⁵') };
  const y = { label: null, nice: true, zero: true, ticks: 4, grid: true, tickFormat: (/** @type {number} */ v) => (Math.abs(v) >= 1e4 ? v.toExponential(0).replace('e+', 'e') : String(Math.round(v * 1000) / 1000)).replace('-', '−') };
  const drawSums = chart(part('sums'), () => ({
    ...axes, x, y, ariaLabel: 'Real part of the partial sums against the number of terms',
    marks: [Plot.ruleY([0], { stroke: 'var(--mute)' }), Plot.areaY(rows, { x: 'n', y1: 'lo', y2: 'hi', curve: 'step-after', fill: 'var(--cyan)', stroke: 'var(--cyan)', strokeWidth: 1.5 })],
  }));
  const drawSizes = chart(part('sizes'), () => ({
    ...axes, x, y, ariaLabel: 'Sum of the sizes of the terms against the number of terms',
    marks: [Plot.ruleY([0], { stroke: 'var(--mute)' }), Plot.lineY(rows, { x: 'n', y: 'size', curve: 'step-after', stroke: 'var(--violet)', strokeWidth: 2 })],
  }));

  function show() {
    rows = partialSums(key, s.sigma, s.t);
    part('ground').innerHTML = planeMarkup(key, tried[key], regions);
    handle.setAttribute('transform', `translate(${planeX(s.sigma)} ${planeY(s.t)})`);
    handle.setAttribute('aria-valuenow', String(s.sigma));
    handle.setAttribute('aria-valuetext', `s = ${s.sigma} ${s.t < 0 ? '−' : '+'} ${Math.abs(s.t)}i`);
    for (const b of buttons) { b.classList.toggle('active', b.dataset.series === key); b.setAttribute('aria-pressed', String(b.dataset.series === key)); }
    regionsButton.textContent = `${regions ? 'hide' : 'show'} the half-planes`;
    drawSums(); drawSizes();
    page.setMathHTML(part('out'), readoutTeX(key, s));
  }
  /** @type {any} */ let goals = null;
  // Leaves a mark at s; `carried` says the last mark came from the keys, which take it along instead of leaving one a step.
  let carried = false;
  const record = () => {
    const isNew = !tried[key].some((p) => p.sigma === s.sigma && p.t === s.t);
    if (isNew) tried[key].push(s);
    return isNew;
  };
  const settle = () => { carried = false; record(); show(); if (goals) goals.update(); };
  /** @param {{ sigma: number, t: number }} next */
  const moveTo = (next) => { if (next.sigma !== s.sigma || next.t !== s.t) { s = next; show(); } };

  // A press anywhere in the plane takes s there; its mark stays where the drag ends.
  /** @param {PointerEvent} e */
  const under = (e) => {
    const m = svg.getScreenCTM();
    if (!m) return s;
    const p = new DOMPoint(e.clientX, e.clientY).matrixTransform(m.inverse());
    return planeAt(p.x, p.y);
  };
  /** @type {number | null} */
  let dragId = null;
  page.dragSurface(svg);
  const onMove = (/** @type {PointerEvent} */ e) => {
    if (dragId === null || e.pointerId !== dragId) return;
    moveTo(under(e));
  };
  const onEnd = (/** @type {PointerEvent} */ e) => {
    if (dragId === null || e.pointerId !== dragId) return;
    const pid = dragId;
    dragId = null;
    window.removeEventListener('pointermove', onMove);
    window.removeEventListener('pointerup', onEnd);
    window.removeEventListener('pointercancel', onEnd);
    try { svg.releasePointerCapture(pid); } catch { /* ignore */ }
    settle();
  };
  svg.addEventListener('pointerdown', (e) => {
    if (!e.isPrimary || e.button) return;
    dragId = e.pointerId;
    try { svg.setPointerCapture(e.pointerId); } catch { /* ignore */ }
    window.addEventListener('pointermove', onMove);
    window.addEventListener('pointerup', onEnd);
    window.addEventListener('pointercancel', onEnd);
    handle.focus({ preventScroll: true });
    e.preventDefault();
    moveTo(under(e));
  });
  handle.addEventListener('keydown', (e) => {
    const step = { ArrowLeft: [-1, 0], ArrowRight: [1, 0], ArrowUp: [0, 1], ArrowDown: [0, -1] }[e.key];
    if (!step) return;
    e.preventDefault();
    if (carried) tried[key].pop();
    s = snap(s.sigma + step[0] * RANGE.stepSigma, s.t + step[1] * RANGE.stepT);
    carried = record();
    show();
    if (goals) goals.update();
  });
  handle.addEventListener('blur', () => { carried = false; });
  for (const b of buttons) b.addEventListener('click', () => { key = /** @type {string} */ (b.dataset.series); settle(); });
  regionsButton.addEventListener('click', () => { regions = !regions; show(); });

  widget.dataset.figureState = 'live'; // first: the charts are measured once they are visible
  try { record(); show(); } catch (err) { widget.dataset.figureState = 'static'; throw err; }

  const now = () => ({ key, sigma: s.sigma, v: verdict(key, s.sigma) });
  /** @typedef {{ key: string, sigma: number, v: string }} Now */
  const strip = (/** @type {Now} */ q) => (q.v === 'conditional' ? true : q.v === 'absolute' ? 'here it converges absolutely.' : 'here it diverges.');
  goals = page.MVTeach.targets(part('teach'), {
    state: now,
    targets: [
      { goal: 'Put $s$ where a series converges, but not absolutely.', check: strip,
        why: 'Only $\\mathrm{Re}\\,s$ decided it: move $s$ straight up or down and the curves change, but not whether they settle.',
        hint: 'Alternating signs can make terms cancel although their sizes add up to infinity. Move $s$ left, slowly.' },
      { goal: 'Do it again with $\\mathrm{Re}\\,s>1$.', check: (/** @type {Now} */ q) => (q.sigma <= 1 ? `$\\mathrm{Re}\\,s=${q.sigma}$ is not greater than $1$.` : strip(q)),
        why: 'The coefficients decide where the edges are. Here $(-1)^{n+1}\\sqrt n\\,n^{-s}=(-1)^{n+1}n^{-(s-1/2)}$, so everything moves right by $\\tfrac12$.',
        hint: 'Try the series whose coefficients grow.' },
      { goal: 'Do it with $a_n=1$.', impossible: true, check: (/** @type {Now} */ q) => (q.key !== 'zeta' ? 'that is another series.' : strip(q)),
        why: 'When every $a_n\\ge0$, the two sums are the same sum at a real $s$, so both have the same edge. On the edge $\\mathrm{Re}\\,s=1$ this series diverges.' },
    ],
  });
}

mountAll('dirichlet-half-planes', mount);
