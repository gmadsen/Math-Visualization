# borel-charts

Four charts about linear algebraic groups, on `linear-algebraic-groups`. A figure module: [`js/figures/borel-charts.mjs`](../../js/figures/borel-charts.mjs) mounts what [`borel-charts-scene.mjs`](../../js/figures/borel-charts-scene.mjs) computes. The build draws the static form from the same scene file. The mathematics, the goals and the readouts are there and not in the params.

| param | required | meaning |
|---|---|---|
| `widgetId` | yes | DOM id on the outer `<div class="widget">`; the other ids are derived from it (`<id>-board`, `<id>-reset`, `<id>-teach`, `<id>-out`, and one per slider or button). |
| `mode` | yes | matrix: the lines that a 2x2 matrix keeps. orbit: an orbit of the multiplicative group in the plane. flags: two flags in the projective plane. roots: two roots and their reflections. Each has three goals, one of them impossible. One of `matrix`, `orbit`, `flags`, `roots`. |
| `title` | yes | Widget title (plain text; escaped). |
| `hint` | yes | What the reader can do with the live figure, with $…$ maths. The static form shows its own note instead. |

Unit tests: `scripts/test-borel-charts.mjs`.
