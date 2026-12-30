# cauchy-bound

Cauchy's bound $\max|f|/R$ for $|f'(0)|$ on circles of growing radius $R$: for a function that is bounded everywhere it tends to $0$, and that is Liouville's theorem. A figure module on JSXGraph ([`js/figures/cauchy-bound.mjs`](../../js/figures/cauchy-bound.mjs), through `panels.mjs`); its mathematics, goals and picture are in [`cauchy-bound-scene.mjs`](../../js/figures/cauchy-bound-scene.mjs). Both axes count in powers of 2. Used by `complex-analysis` (`w-liouville`).

| param | meaning |
|---|---|
| `widgetId` | DOM id; the other ids are derived from it |
| `title`, `hint` | the widget's heading and what the reader can do |

Unit tests: `scripts/test-figure-layout.mjs`.
