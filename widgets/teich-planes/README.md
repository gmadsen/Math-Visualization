# teich-planes

Three charts about the shapes of surfaces. A figure module on JSXGraph ([`js/figures/teich-planes.mjs`](../../js/figures/teich-planes.mjs)); its mathematics, goals and picture are in [`teich-planes-scene.mjs`](../../js/figures/teich-planes-scene.mjs), which the build also uses for the static form.

| `mode` | shows | the reader |
|---|---|---|
| `torus` | a point $\tau$ of the upper half-plane, the point of the standard region with the same torus, and the lattice at area $1$ with its shortest vector | moves $\tau$ |
| `stretch` | $\tau$ with the hyperbolic circle around $i$ through it, and the ellipse to which the linear map takes a circle | moves $\tau$ |
| `twist` | on the torus with a cusp, the length of a curve $\gamma$ and of two curves that cross it once, against the shift $t$ | moves $t$, and sets the length of $\gamma$ with a slider |

In each mode one of the three goals is impossible. A green point above the chart is named with an arrow. Params: `widgetId`, `mode`, `title`, `hint` (see `schema.json`). Points are dragged or moved with the arrow keys. Goals use `MVTeach`; the markup names it (`data-runtime`), so the template loads it.

Unit tests: `scripts/test-teich-planes.mjs`.
