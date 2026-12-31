# function-charts

Five charts about special functions, on `special-functions`. A figure module: [`js/figures/function-charts.mjs`](../../js/figures/function-charts.mjs) mounts what [`function-charts-scene.mjs`](../../js/figures/function-charts-scene.mjs) computes. The build draws the static form from the same scene file. The mathematics, the goals and the readouts are there and not in the params.

| param | required | meaning |
|---|---|---|
| `widgetId` | yes | DOM id on the outer `<div class="widget">`; the other ids are derived from it (`<id>-board`, `<id>-reset`, `<id>-teach`, `<id>-out`, and one per slider or button). |
| `mode` | yes | gamma: other solutions of f(x+1) = x f(x). product: the area under a product of Legendre polynomials. nodes: a quadrature rule with two nodes. multipole: the series of a potential. bessel: a Bessel function and its wave far out. Each has three goals, one of them impossible. One of `gamma`, `product`, `nodes`, `multipole`, `bessel`. |
| `title` | yes | Widget title (plain text; escaped). |
| `hint` | yes | What the reader can do with the live figure, with $…$ maths. The static form shows its own note instead. |

Unit tests: `scripts/test-function-charts.mjs`.
