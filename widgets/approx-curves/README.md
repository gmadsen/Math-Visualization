# approx-curves

Four charts about approximation by polynomials. A figure module on JSXGraph ([`js/figures/approx-curves.mjs`](../../js/figures/approx-curves.mjs)); its mathematics, goals and picture are in [`approx-curves-scene.mjs`](../../js/figures/approx-curves-scene.mjs), which the build also uses for the static form.

| `mode` | shows | the reader |
|---|---|---|
| `coins` | $\lvert2x-1\rvert$ and its Bernstein polynomial of degree $n$ | moves $x$, and sets $n$ with a slider |
| `interpolate` | Runge's function and the polynomial through $n$ of its values | moves $x$, sets $n$, and moves the nodes from equal distances to Chebyshev's |
| `nodes` | the cubic $(x-x_1)(x-x_2)(x-x_3)$ on $[-1,1]$ | moves its three zeros |
| `line` | $\sqrt x$ and a line, and their difference | moves both ends of the line |

In each mode one of the three goals is impossible. A point above or below the chart is drawn at its edge, with an arrow in its name. Params: `widgetId`, `mode`, `title`, `hint` (see `schema.json`). Points are dragged or moved with the arrow keys. Goals use `MVTeach`; the markup names it (`data-runtime`), so the template loads it.

Unit tests: `scripts/test-approx-curves.mjs`.
