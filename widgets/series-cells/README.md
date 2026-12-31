# series-cells

A board with the coefficients of a series that solves an equation, on `ordinary-differential-equations`. A figure module: [`js/figures/series-cells.mjs`](../../js/figures/series-cells.mjs) mounts what [`series-cells-scene.mjs`](../../js/figures/series-cells-scene.mjs) computes. The build draws the static form from the same scene file. The mathematics, the goals and the readouts are there and not in the params.

| param | required | meaning |
|---|---|---|
| `widgetId` | yes | DOM id on the outer `<div class="widget">`; the other ids are derived from it (`<id>-board`, `<id>-reset`, `<id>-teach`, `<id>-out`, and one per slider or button). |
| `mode` | yes | hermite: Hermite's equation. It has three goals, one of them impossible. One of `hermite`. |
| `title` | yes | Widget title (plain text; escaped). |
| `hint` | yes | What the reader can do with the live figure, with $…$ maths. The static form shows its own note instead. |

Unit tests: `scripts/test-series-cells.mjs`.
