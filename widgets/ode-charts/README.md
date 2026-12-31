# ode-charts

Five charts about ordinary differential equations, on `ordinary-differential-equations`. A figure module: [`js/figures/ode-charts.mjs`](../../js/figures/ode-charts.mjs) mounts what [`ode-charts-scene.mjs`](../../js/figures/ode-charts-scene.mjs) computes. The build draws the static form from the same scene file. The mathematics, the goals and the readouts are there and not in the params.

| param | required | meaning |
|---|---|---|
| `widgetId` | yes | DOM id on the outer `<div class="widget">`; the other ids are derived from it (`<id>-board`, `<id>-reset`, `<id>-teach`, `<id>-out`, and one per slider or button). |
| `mode` | yes | slope: a slope field and the solution through a point. wait: an equation with many solutions. iterate: Picard steps. resonance: the size of a forced oscillation. shoot: a boundary value problem. Each has three goals, one of them impossible. One of `slope`, `wait`, `iterate`, `resonance`, `shoot`. |
| `title` | yes | Widget title (plain text; escaped). |
| `hint` | yes | What the reader can do with the live figure, with $…$ maths. The static form shows its own note instead. |

Unit tests: `scripts/test-ode-charts.mjs`.
