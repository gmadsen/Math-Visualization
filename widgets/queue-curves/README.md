# queue-curves

Two charts of the mean wait in a queue, in units of the mean service time. A figure module on JSXGraph ([`js/figures/queue-curves.mjs`](../../js/figures/queue-curves.mjs)); its mathematics, goals and picture are in [`queue-curves-scene.mjs`](../../js/figures/queue-curves-scene.mjs), which the build also uses for the static form.

| `mode` | shows | the reader |
|---|---|---|
| `load` | the mean wait against the load, for one server and for $c$ servers (M/M/c, Erlang's C formula) | moves the load, and sets $c$ with a slider |
| `spread` | the mean wait against the spread of the service times (M/G/1, the formula of Pollaczek and Khinchine) | moves the spread, and sets the load with a slider |

In each mode one of the three goals is impossible. A point above the chart is drawn at its upper edge, with an arrow in its name. Params: `widgetId`, `mode`, `title`, `hint` (see `schema.json`). The point is dragged or moved with the arrow keys. Goals use `MVTeach`; the markup names it (`data-runtime`), so the template loads it.

Unit tests: `scripts/test-queue-curves.mjs`.
