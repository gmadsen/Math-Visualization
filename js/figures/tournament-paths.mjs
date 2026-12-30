// ABOUTME: The live tournament-paths figure (probabilistic-method w-existence): the reader draws random tournaments and
// ABOUTME: their Hamilton path counts pile up in an Observable Plot histogram beside the mean over all tournaments.
// @ts-check

import { Plot, chart, d3 } from './chart.mjs';
import { accentText, mountAll } from './mount.mjs';
import { START, binEdges, meanCount, readoutTeX, tournament, tournamentSvg } from './tournament-paths-scene.mjs';

/** @typedef {import('./tournament-paths-scene.mjs').Tournament} Tournament */

/** @param {HTMLElement} widget */
function mount(widget) {
  const id = widget.id;
  const part = (/** @type {string} */ name) => /** @type {HTMLElement} */ (document.getElementById(`${id}-${name}`));
  const slider = /** @type {HTMLInputElement} */ (part('n')), best = /** @type {HTMLButtonElement} */ (part('best'));
  let shown = START, top = START;
  /** @type {number[]} */ let counts = [START.count];

  const redraw = chart(part('chart'), () => {
    const n = shown.n, edges = binEdges(n), mean = meanCount(n);
    return {
      height: 312, marginTop: 34, marginBottom: 44, marginLeft: 46, marginRight: 14,
      ariaLabel: `Histogram of the Hamilton path counts of ${counts.length} random tournaments on ${n} vertices, with the mean ${mean} marked`,
      x: { domain: [0, edges[edges.length - 1]], label: 'number of Hamilton paths', labelAnchor: 'center', labelArrow: 'none', ticks: d3.ticks(0, edges[edges.length - 1], 6).filter(Number.isInteger), tickFormat: 'd' },
      y: { label: 'tournaments drawn', labelArrow: 'none', nice: true, ticks: 5, tickFormat: (/** @type {number} */ v) => (Number.isInteger(v) ? String(v) : ''), grid: true },
      color: { type: 'identity' },
      marks: [
        Plot.rectY(counts, Plot.binX(
          { y: 'count', fill: (/** @type {number[]} */ xs) => (xs.includes(shown.count) ? 'var(--yellow)' : 'var(--cyan)') },
          { x: (/** @type {number} */ d) => d, fill: (/** @type {number} */ d) => d, thresholds: edges, inset: 0.5 },
        )),
        Plot.ruleY([0], { stroke: 'var(--mute)' }),
        Plot.ruleX([mean], { stroke: 'var(--pink)', strokeWidth: 2, strokeDasharray: '6 4' }),
        Plot.text([mean], { x: (/** @type {number} */ d) => d, text: () => `mean ${mean}`, frameAnchor: 'top', dy: -16, fill: accentText('pink'), fontSize: 13 }),
      ],
    };
  });

  function show() {
    part('graph').innerHTML = tournamentSvg(shown, id);
    redraw();
    best.disabled = shown === top;
    const mean = meanCount(shown.n);
    const tex = readoutTeX(shown, { total: counts.length, reached: counts.filter((c) => c >= mean).length, best: top.count });
    const setMath = /** @type {any} */ (globalThis).setMathHTML;
    if (typeof setMath === 'function') setMath(part('out'), tex); else part('out').textContent = tex;
  }
  /** @param {number} times */
  function drawMore(times) {
    for (let i = 0; i < times; i++) {
      shown = tournament(shown.n, () => Math.random() < 0.5);
      counts.push(shown.count);
      if (shown.count > top.count) top = shown;
    }
    show();
  }

  slider.addEventListener('input', () => {
    part('nval').textContent = slider.value;
    shown = top = tournament(+slider.value, () => Math.random() < 0.5);
    counts = [shown.count];
    show();
  });
  part('one').addEventListener('click', () => drawMore(1));
  part('many').addEventListener('click', () => drawMore(200));
  best.addEventListener('click', () => { shown = top; show(); });
  slider.value = String(START.n); // a reload may have kept another value
  widget.dataset.figureState = 'live'; // first: the chart is measured once it is visible
  try { show(); } catch (err) { widget.dataset.figureState = 'static'; throw err; }
}

mountAll('tournament-paths', mount);
