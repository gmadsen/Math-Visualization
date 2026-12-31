# germ-charts

Five charts about singularities of functions, on `singularity-theory`. A figure module: [`js/figures/germ-charts.mjs`](../../js/figures/germ-charts.mjs) mounts what [`germ-charts-scene.mjs`](../../js/figures/germ-charts-scene.mjs) computes. The build draws the static form from the same scene file. The mathematics, the goals and the readouts are there and not in the params.

| param | required | meaning |
|---|---|---|
| `widgetId` | yes | DOM id on the outer `<div class="widget">`; the other ids are derived from it (`<id>-board`, `<id>-reset`, `<id>-teach`, `<id>-out`, and one per slider or button). |
| `mode` | yes | split: the levels of a cusp that is perturbed. newton: the Newton polygon and the Milnor number. valley: a ball in a landscape with two controls. cup: light in a round cup. turn: the solutions of an equation while its right side turns. Each has three goals, one of them impossible. One of `split`, `newton`, `valley`, `cup`, `turn`. |
| `title` | yes | Widget title (plain text; escaped). |
| `hint` | yes | What the reader can do with the live figure, with $…$ maths. The static form shows its own note instead. |

Unit tests: `scripts/test-germ-charts.mjs`.
