# hyper-cells

A board with the coefficients of a hypergeometric series, on `special-functions`. A figure module: [`js/figures/hyper-cells.mjs`](../../js/figures/hyper-cells.mjs) mounts what [`hyper-cells-scene.mjs`](../../js/figures/hyper-cells-scene.mjs) computes. The build draws the static form from the same scene file. The mathematics, the goals and the readouts are there and not in the params.

| param | required | meaning |
|---|---|---|
| `widgetId` | yes | DOM id on the outer `<div class="widget">`; the other ids are derived from it (`<id>-board`, `<id>-reset`, `<id>-teach`, `<id>-out`, and one per slider or button). |
| `mode` | yes | gauss: the series of Gauss with three numbers a, b, c. It has three goals, one of them impossible. One of `gauss`. |
| `title` | yes | Widget title (plain text; escaped). |
| `hint` | yes | What the reader can do with the live figure, with $…$ maths. The static form shows its own note instead. |

Unit tests: `scripts/test-hyper-cells.mjs`.
