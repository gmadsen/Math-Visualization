# recursion-charts

Four charts about difference and functional equations, on `difference-and-functional-equations`. A figure module: [`js/figures/recursion-charts.mjs`](../../js/figures/recursion-charts.mjs) mounts what [`recursion-charts-scene.mjs`](../../js/figures/recursion-charts-scene.mjs) computes. The build draws the static form from the same scene file. The mathematics, the goals and the readouts are there and not in the params.

| param | required | meaning |
|---|---|---|
| `widgetId` | yes | DOM id on the outer `<div class="widget">`; the other ids are derived from it (`<id>-board`, `<id>-reset`, `<id>-teach`, `<id>-out`, and one per slider or button). |
| `mode` | yes | roots: a linear recursion of order two and its roots. gamma: solutions of f(x+1) = x f(x). lyness: the Lyness recursion in the plane. additive: the graph of an additive function on the numbers m + n√2. Each has three goals, one of them impossible. One of `roots`, `gamma`, `lyness`, `additive`. |
| `title` | yes | Widget title (plain text; escaped). |
| `hint` | yes | What the reader can do with the live figure, with $…$ maths. The static form shows its own note instead. |

Unit tests: `scripts/test-recursion-charts.mjs`.
