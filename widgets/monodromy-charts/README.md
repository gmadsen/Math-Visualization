# monodromy-charts

Four charts about differential Galois theory, on `differential-galois-theory`. A figure module: [`js/figures/monodromy-charts.mjs`](../../js/figures/monodromy-charts.mjs) mounts what [`monodromy-charts-scene.mjs`](../../js/figures/monodromy-charts-scene.mjs) computes. The build draws the static form from the same scene file. The mathematics, the goals and the readouts are there and not in the params.

| param | required | meaning |
|---|---|---|
| `widgetId` | yes | DOM id on the outer `<div class="widget">`; the other ids are derived from it (`<id>-board`, `<id>-reset`, `<id>-teach`, `<id>-out`, and one per slider or button). |
| `mode` | yes | loops: the factor of z^(a/b) after walks around 0. series: solutions of y'' = (x^2 + c) y. integral: which integrals of x^p (1-x)^q are elementary. triangle: triangles with the angles pi/l, pi/m, pi/n and their groups. Each has three goals, one of them impossible. One of `loops`, `series`, `integral`, `triangle`. |
| `title` | yes | Widget title (plain text; escaped). |
| `hint` | yes | What the reader can do with the live figure, with $…$ maths. The static form shows its own note instead. |

Unit tests: `scripts/test-monodromy-charts.mjs`.
