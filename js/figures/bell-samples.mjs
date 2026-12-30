// ABOUTME: The live bell-samples figure (quantum-information w-bell-samples): forty finite CHSH experiments on each of three
// ABOUTME: sources as Observable Plot dots beside the exact values. The reader predicts which sources ever pass the bound.
// @ts-check

import { Plot, chart } from './chart.mjs';
import { mountAll } from './mount.mjs';
import { BAND_FILL, BOTTOM, DOMAIN, H, PAIRS, ROW, RUNS, SIDE, SOURCES, START, TOP, beyond, caption, combine, crossing, estimates, readoutTeX } from './bell-samples-scene.mjs';

const page = /** @type {any} */ (globalThis);

/** @param {HTMLElement} widget */
function mount(widget) {
  const id = widget.id;
  const part = (/** @type {string} */ name) => /** @type {HTMLElement} */ (document.getElementById(`${id}-${name}`));
  const slider = /** @type {HTMLInputElement} */ (part('n'));
  let { step, seed } = START, revealed = false, runs = estimates(PAIRS[step], seed);

  const redraw = chart(part('chart'), () => {
    // y runs down in rows of height 1: a caption, then the source's dots spread over the rest in the order they were run.
    const dots = !revealed ? [] : runs.flatMap((row, k) => row.map((s, i) => ({ s, y: k + 0.45 + 0.45 * ((i * 0.618) % 1) })));
    const exact = SOURCES.map((s, k) => ({ s: combine(s.means), y1: k + 28 / ROW, y2: k + 1 - 4 / ROW }));
    return {
      height: H, marginTop: TOP, marginBottom: BOTTOM, marginLeft: SIDE, marginRight: SIDE,
      ariaLabel: `${SOURCES.map(caption).join('; ')}.${revealed ? ` ${RUNS} estimates of S for each, from ${PAIRS[step]} pairs a group.` : ''}`,
      x: { domain: DOMAIN, ticks: [0, 1, 2, 3, 4], tickFormat: 'd', label: 'estimate of S', labelAnchor: 'center', labelArrow: 'none' },
      y: { domain: [3, 0], axis: null },
      color: { type: 'identity' },
      marks: [
        Plot.rect([0], { x1: 0, x2: 2, y1: 0, y2: 3, fill: BAND_FILL }),
        Plot.ruleX([2], { stroke: 'var(--mute)', strokeWidth: 2 }),
        Plot.ruleX(exact, { x: 's', y1: 'y1', y2: 'y2', stroke: 'var(--pink)', strokeWidth: 3 }),
        Plot.dot(dots, { x: 's', y: 'y', r: 3.2, fill: (/** @type {{ s: number }} */ d) => (beyond(d.s) ? 'var(--yellow)' : 'var(--cyan)') }),
        Plot.text(SOURCES, { x: 0, y: (/** @type {unknown} */ _, /** @type {number} */ k) => k, text: caption, textAnchor: 'start', dx: 6, dy: 14, fill: 'var(--ink)', fontSize: 13 }),
        Plot.text([2], { x: 2, frameAnchor: 'top', dy: -16, text: () => 'the bound, 2', fill: 'var(--ink)', fontSize: 13 }),
      ],
    };
  });

  function show() {
    slider.value = String(step);
    part('nval').textContent = String(PAIRS[step]);
    slider.setAttribute('aria-valuetext', `${PAIRS[step]} pairs in each group`);
    part('more').hidden = !revealed; // nothing is drawn, and nothing moves, before a prediction
    redraw();
    page.setMathHTML(part('out'), revealed ? readoutTeX(runs, PAIRS[step]) : 'Pink marks are the exact values. No experiment has been run yet.');
  }
  function run() { runs = estimates(PAIRS[step], seed); show(); }

  slider.addEventListener('input', () => { step = +slider.value; run(); });
  part('again').addEventListener('click', () => { seed++; run(); });
  widget.dataset.figureState = 'live'; // first: the chart is measured once it is visible
  try { show(); } catch (err) { widget.dataset.figureState = 'static'; throw err; }
  page.MVTeach.commit(part('teach'), {
    prompt: `Each experiment measures $${PAIRS[START.step]}$ pairs in each of the four groups, and each source is tried ${RUNS} times. Which sources give at least one estimate above $2$?`,
    options: [
      { label: 'only the singlet at its best directions', value: 'best' },
      { label: 'the tables and the singlet at its best directions', value: 'tables,best' },
      { label: 'all three', value: 'tables,within,best' },
    ],
    answer: () => crossing(runs),
    explain: () => 'Samples this small scatter widely. Even the source whose exact value is $1.78$ passes $2$ now and then. Now raise the number of pairs: which rows still cross the bound?',
    onReveal: () => { revealed = true; show(); },
    onHide: () => { revealed = false; ({ step, seed } = START); run(); },
  });
}

mountAll('bell-samples', mount);
