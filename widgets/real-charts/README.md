# real-charts

Four charts about real polynomials and curves, on `real-algebraic-geometry`. A figure module: [`js/figures/real-charts.mjs`](../../js/figures/real-charts.mjs) mounts what [`real-charts-scene.mjs`](../../js/figures/real-charts-scene.mjs) computes. The build draws the static form from the same scene file. The mathematics, the goals and the readouts are there and not in the params.

| param | required | meaning |
|---|---|---|
| `widgetId` | yes | DOM id on the outer `<div class="widget">`; the other ids are derived from it (`<id>-board`, `<id>-reset`, `<id>-teach`, `<id>-out`, and one per slider or button). |
| `mode` | yes | sturm: sign changes in Sturm's chain of x^3 - 3x + 1. cusp: the real roots of x^3 + px + q and the plane of p and q. bound: a lower bound for a quartic, proved by squares. ovals: a quartic curve near two ellipses. Each has three goals, one of them impossible. One of `sturm`, `cusp`, `bound`, `ovals`. |
| `title` | yes | Widget title (plain text; escaped). |
| `hint` | yes | What the reader can do with the live figure, with $…$ maths. The static form shows its own note instead. |

Unit tests: `scripts/test-real-charts.mjs`.
