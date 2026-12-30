// ABOUTME: The live sato-tate-moments figure (sato-tate w-moments): averages of U_n(cos θ_p) over the primes of a real curve
// ABOUTME: as Observable Plot bars. The reader predicts which stay away from 0, then raises the bound on the primes.
// @ts-check

import { Plot, chart } from './chart.mjs';
import { mountAll } from './mount.mjs';
import { BAND_FILL, BOUNDS, CURVES, DEGREES, START, Y_DOMAIN, averages, band, limit, readoutTeX, staysAway } from './sato-tate-moments-scene.mjs';

const page = /** @type {any} */ (globalThis);

/** @param {HTMLElement} widget */
function mount(widget) {
  const id = widget.id;
  const part = (/** @type {string} */ name) => /** @type {HTMLElement} */ (document.getElementById(`${id}-${name}`));
  const slider = /** @type {HTMLInputElement} */ (part('x'));
  const buttons = /** @type {NodeListOf<HTMLButtonElement>} */ (widget.querySelectorAll('[data-curve]'));
  let key = START.key, step = START.step, revealed = false;

  const redraw = chart(part('chart'), () => {
    const { count, means } = averages(key, BOUNDS[step]), b = band(count);
    const bars = DEGREES.map((n) => ({ n, mean: means[n - 1], limit: limit(key, n) }));
    return {
      height: 270, marginTop: 14, marginBottom: 42, marginLeft: 46, marginRight: 14,
      ariaLabel: `Averages of U_1 to U_8 over ${count} primes, with the band of width two standard errors`,
      x: { type: 'band', domain: DEGREES, label: 'n', labelArrow: 'none', labelAnchor: 'center', padding: 0.4 },
      y: { domain: Y_DOMAIN, label: 'average of Uₙ(cos θₚ)', labelArrow: 'none', ticks: [-0.5, 0, 0.5, 1], tickFormat: (/** @type {number} */ v) => String(v).replace('-', '−'), grid: true },
      color: { type: 'identity' },
      marks: [
        Plot.rectY([0], { y1: -b, y2: b, fill: BAND_FILL }),
        Plot.barY(bars, { x: 'n', y: 'mean', fill: (/** @type {{ mean: number }} */ d) => (Math.abs(d.mean) > b ? 'var(--yellow)' : 'var(--cyan)') }),
        Plot.ruleY([0], { stroke: 'var(--mute)' }),
        ...(revealed ? [Plot.tickY(bars, { x: 'n', y: 'limit', stroke: 'var(--pink)', strokeWidth: 3, inset: -5 })] : []),
      ],
    };
  });

  function show() {
    slider.value = String(step);
    part('xval').textContent = BOUNDS[step].toLocaleString('en-US');
    slider.setAttribute('aria-valuetext', `primes up to ${BOUNDS[step]}`);
    part('bound').hidden = !revealed; // the bound moves once a prediction is made
    for (const b of buttons) { b.classList.toggle('active', b.dataset.curve === key); b.setAttribute('aria-pressed', String(b.dataset.curve === key)); }
    redraw();
    page.setMathHTML(part('out'), readoutTeX(key, BOUNDS[step]) + (revealed ? ' Pink marks are the limits.' : ''));
  }

  function ask() {
    part('teach').replaceChildren();
    page.MVTeach.commit(part('teach'), {
      prompt: `Over the primes up to $100$ the averages are still noisy. As the bound grows to $10{,}000$, which of the eight stay away from $0$ for $${CURVES[key].tex}$?`,
      options: [
        { label: 'none of them', value: '' },
        { label: '$n=4$ and $n=8$ only', value: '4,8' },
        { label: 'every even $n$', value: '2,4,6,8' },
      ],
      answer: () => staysAway(key),
      explain: () => (CURVES[key].cm
        ? 'This curve has complex multiplication, so $a_p=0$ for half the primes. There $\\theta_p=\\pi/2$, $U_2=-1$ and $U_4=1$. Over the other half $\\theta_p$ is spread evenly, and $U_2$ and $U_4$ both average $1$. So $n=2$ cancels, and $n=4$ is the first to show that this is not Sato–Tate.'
        : 'This curve has no complex multiplication, so Sato–Tate holds and every average tends to $0$. The band shrinks as well, and a bar just outside it now and then is chance.'),
      onReveal: () => { revealed = true; step = BOUNDS.length - 1; show(); },
      onHide: () => { revealed = false; step = START.step; show(); },
    });
  }

  slider.addEventListener('input', () => { step = +slider.value; show(); });
  for (const b of buttons) b.addEventListener('click', () => {
    key = /** @type {string} */ (b.dataset.curve); step = START.step; revealed = false;
    ask(); show();
  });
  widget.dataset.figureState = 'live'; // first: the chart is measured once it is visible
  try { show(); } catch (err) { widget.dataset.figureState = 'static'; throw err; }
  ask();
}

mountAll('sato-tate-moments', mount);
