// ABOUTME: The live grids and the random graph of the percolation page: links opened and closed by click or keyboard,
// ABOUTME: sliders and fresh samples, with goals and predictions from MVTeach; one module, a mode per widget (data-mode).
// @ts-check
//
// The page loads this module because a widget says
// data-figure="percolation-grid"; its markup comes from
// widgets/percolation-grid/index.mjs. What is joined to what, and the picture,
// are in percolation-grid-scene.mjs.

import { mountAll } from './mount.mjs';
import { setReadout } from './panels.mjs';
import { GOALS, SLIDER, STARTS, begin, draw as picture, drawn, neighbour, opening, readoutTeX, resampled, slid, toggled } from './percolation-grid-scene.mjs';

/** @typedef {import('./percolation-grid-scene.mjs').Mode} Mode */
/** @typedef {import('./percolation-grid-scene.mjs').State} State */

const KEYS = { ArrowRight: [1, 0], ArrowLeft: [-1, 0], ArrowUp: [0, -1], ArrowDown: [0, 1] };

/** The question of a mode the reader answers before the text does. @param {Mode} mode */
function question(mode) {
  if (mode === 'dual') {
    return {
      prompt: 'Open each link with probability $\\frac12$. How likely is an open path from left to right?',
      options: [{ value: -1, label: 'less than $\\frac12$' }, { value: 0, label: 'exactly $\\frac12$' }, { value: 1, label: 'more than $\\frac12$' }],
      answer: () => 0,
      explain: () => 'In every pattern exactly one of the two crossings exists, and the dual grid is the same grid turned by a right angle.',
    };
  }
  return {
    prompt: 'At $c=2$ each point has two links on average. Which part of all the points will be in the largest cluster?',
    options: [{ value: 0.2, label: 'about a fifth' }, { value: 0.5, label: 'about half' }, { value: 0.8, label: 'about four fifths' }, { value: 1, label: 'all of them' }],
    answer: () => 0.8,
    explain: () => 'With many points the part tends to $0.797$. The text below computes it. Try more samples, and other values of $c$.',
  };
}

/** @param {HTMLElement} widget */
function mount(widget) {
  const mode = /** @type {Mode} */ (widget.dataset.mode), id = widget.id;
  const el = (/** @type {string} */ part) => /** @type {any} */ (document.getElementById(`${id}-${part}`));
  const MVTeach = /** @type {any} */ (globalThis).MVTeach;
  if (!MVTeach) throw new Error('js/widget-teach.js is not loaded');
  const svg = /** @type {SVGSVGElement} */ (el('board').querySelector('svg')), slider = SLIDER[mode], links = mode === 'build' || mode === 'circuit' || mode === 'dual';
  const shapes = /** @type {SVGGElement} */ (svg.querySelector('.mv-net'));
  let state = opening(mode), focus = 0;
  /** @type {any} */ let goals = null;

  function show() {
    const had = shapes.contains(document.activeElement);
    shapes.innerHTML = picture(mode, state, links ? focus : null);
    if (had) node(focus)?.focus({ preventScroll: true });
    if (slider) { el('p').value = String(state.p); el('p-v').textContent = state.p.toFixed(2); }
    setReadout(el('out'), readoutTeX(mode, state));
  }
  const node = (/** @type {number} */ e) => /** @type {SVGGElement | null} */ (shapes.querySelector(`[data-link="${e}"]`));
  /** @param {State} next */
  function change(next) { state = next; show(); goals?.update(); }

  if (links) {
    svg.setAttribute('role', 'group');
    svg.addEventListener('click', (e) => {
      const hit = /** @type {SVGElement} */ (e.target).closest('[data-link]');
      if (!hit) return;
      focus = +(/** @type {SVGGElement} */ (hit).dataset.link ?? 0);
      change(toggled(state, focus));
    });
    svg.addEventListener('keydown', (e) => {
      const hit = /** @type {SVGElement} */ (e.target).closest('[data-link]'), dir = KEYS[/** @type {keyof typeof KEYS} */ (e.key)];
      if (!hit) return;
      if (dir) {
        node(focus)?.setAttribute('tabindex', '-1');
        focus = neighbour(mode, focus, dir[0], dir[1]);
        node(focus)?.setAttribute('tabindex', '0');
        node(focus)?.focus({ preventScroll: true });
      } else if (e.key === 'Enter' || e.key === ' ') change(toggled(state, focus));
      else return;
      e.preventDefault();
    });
    svg.addEventListener('focusin', (e) => { const hit = /** @type {SVGElement} */ (e.target).closest('[data-link]'); if (hit) focus = +(/** @type {SVGGElement} */ (hit).dataset.link ?? 0); });
  }
  if (slider) el('p').addEventListener('input', () => change(slid(mode, state, +el('p').value)));
  el('sample')?.addEventListener('click', () => change(resampled(mode, state)));
  for (const [part, times] of /** @type {const} */ ([['one', 1], ['many', 50]])) {
    el(part)?.addEventListener('click', () => { let s = state; for (let i = 0; i < times; i++) s = drawn(s, Math.random); change(s); });
  }
  el('reset').addEventListener('click', () => {
    const from = STARTS[mode]?.[goals?.index ?? 0];
    change(from ? begin(state, from) : { ...opening(mode), sample: state.sample });
  });

  const list = GOALS[mode];
  if (list) {
    goals = MVTeach.targets(el('teach'), {
      targets: list.map((g, i) => ({ ...g, setup: STARTS[mode] && (() => { state = begin(state, /** @type {boolean[][]} */ (STARTS[mode])[i]); show(); }) })),
      state: () => state,
    });
  } else {
    MVTeach.commit(el('teach'), { ...question(mode), onReveal: () => { if (mode === 'graph') change(slid(mode, state, 2)); } });
  }
  widget.dataset.figureState = 'live';
  show();
}

mountAll('percolation-grid', mount);
