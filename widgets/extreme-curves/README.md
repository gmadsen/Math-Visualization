# extreme-curves

Three charts about the largest of many values. A figure module on JSXGraph ([`js/figures/extreme-curves.mjs`](../../js/figures/extreme-curves.mjs)); its mathematics, goals and picture are in [`extreme-curves-scene.mjs`](../../js/figures/extreme-curves-scene.mjs), which the build also uses for the static form.

| `mode` | shows | the reader |
|---|---|---|
| `max` | the probability that the largest of $n$ exponential values is at most $x$, and the range that contains it with probability 90 % | moves $x$, and sets $n$ (a power of two) with a slider |
| `shape` | the density of the generalised extreme value law with shape $\xi$, and of the Gumbel law | moves $x$, and sets $\xi$ with a slider |
| `flood` | the chance of at least one flood in $N$ years against the return period $T$ | moves $T$, and sets $N$ with a slider |

In each mode one of the three goals is impossible. Params: `widgetId`, `mode`, `title`, `hint` (see `schema.json`). The point is dragged or moved with the arrow keys. Goals use `MVTeach`; the markup names it (`data-runtime`), so the template loads it.

Unit tests: `scripts/test-extreme-curves.mjs`.
