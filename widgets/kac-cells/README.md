# kac-cells

Two boards about the minimal models of conformal field theory. A figure module in plain SVG ([`js/figures/kac-cells.mjs`](../../js/figures/kac-cells.mjs)); the mathematics, the goals and the picture are in [`kac-cells-scene.mjs`](../../js/figures/kac-cells-scene.mjs), which the build also uses for the static form.

| `mode` | shows | the reader |
|---|---|---|
| `weights` | the weights $h_{r,s}$ of the model with $c=1-\frac6{m(m+1)}$, for $m=3,\dots,6$ | presses a model and a field |
| `product` | the fields in the product of two fields, for $m=4$ | presses the first and the second factor in turn |

Every field stands in two cells of the table. In each mode one of the three goals is impossible. Params: `widgetId`, `mode`, `title`, `hint` (see `schema.json`). Cells are pressed with a click, or reached with the arrow keys and pressed with Enter. Goals use `MVTeach`; the markup names it (`data-runtime`), so the template loads it.

Unit tests: `scripts/test-kac-cells.mjs`.
