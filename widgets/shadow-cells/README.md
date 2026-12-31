# shadow-cells

A board with nine cells and the sums along its lines, on `integral-transforms`. A figure module: [`js/figures/shadow-cells.mjs`](../../js/figures/shadow-cells.mjs) mounts what [`shadow-cells-scene.mjs`](../../js/figures/shadow-cells-scene.mjs) computes. The build draws the static form from the same scene file. The mathematics, the goals and the readouts are there and not in the params.

| param | required | meaning |
|---|---|---|
| `widgetId` | yes | DOM id on the outer `<div class="widget">`; the other ids are derived from it (`<id>-board`, `<id>-reset`, `<id>-teach`, `<id>-out`, and one per slider or button). |
| `mode` | yes | square: a picture of three by three cells. It has three goals, one of them impossible. One of `square`. |
| `title` | yes | Widget title (plain text; escaped). |
| `hint` | yes | What the reader can do with the live figure, with $…$ maths. The static form shows its own note instead. |

Unit tests: `scripts/test-shadow-cells.mjs`.
