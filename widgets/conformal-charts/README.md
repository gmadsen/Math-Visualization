# conformal-charts

Three charts about conformal field theory in the plane. A figure module on JSXGraph ([`js/figures/conformal-charts.mjs`](../../js/figures/conformal-charts.mjs)); its mathematics, goals and picture are in [`conformal-charts-scene.mjs`](../../js/figures/conformal-charts-scene.mjs), which the build also uses for the static form.

| `mode` | shows | the reader |
|---|---|---|
| `ring` | the correlation of two spins of the critical magnet, in the plane and on a cylinder of circumference $L$ | moves the distance $u$ and sets $L$ with a slider |
| `cross` | three fixed points and a fourth one, and the cross-ratio of the four | moves the fourth point |
| `levels` | the three lowest energies of the critical magnet on a ring, against its length $L$ | moves $L$ |

In each mode one of the three goals is impossible. Params: `widgetId`, `mode`, `title`, `hint` (see `schema.json`). Points are dragged or moved with the arrow keys. Goals use `MVTeach`; the markup names it (`data-runtime`), so the template loads it.

Unit tests: `scripts/test-conformal-charts.mjs`.
