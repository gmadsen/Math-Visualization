# transcendence-charts

Two charts about proofs of transcendence. A figure module on JSXGraph ([`js/figures/transcendence-charts.mjs`](../../js/figures/transcendence-charts.mjs)); its mathematics, goals and picture are in [`transcendence-charts-scene.mjs`](../../js/figures/transcendence-charts-scene.mjs), which the build also uses for the static form.

| `mode` | shows | the reader |
|---|---|---|
| `rate` | how close fractions come to the square root of 2 and to Liouville's number | turns a line, whose slope is an exponent |
| `trap` | the upper bound for the integer in Hermite's proof against the prime p | moves the prime, and sets the degree with a slider |

In each mode one of the three goals is impossible. Params: `widgetId`, `mode`, `title`, `hint` (see `schema.json`). The point is dragged or moved with the arrow keys. Goals use `MVTeach`; the markup names it (`data-runtime`), so the template loads it.

Unit tests: `scripts/test-transcendence-charts.mjs`.
