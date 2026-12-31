# haar-charts

Four charts about locally compact groups, on `locally-compact-groups`. A figure module: [`js/figures/haar-charts.mjs`](../../js/figures/haar-charts.mjs) mounts what [`haar-charts-scene.mjs`](../../js/figures/haar-charts-scene.mjs) computes. The build draws the static form from the same scene file. The mathematics, the goals and the readouts are there and not in the params.

| param | required | meaning |
|---|---|---|
| `widgetId` | yes | DOM id on the outer `<div class="widget">`; the other ids are derived from it (`<id>-board`, `<id>-reset`, `<id>-teach`, `<id>-out`, and one per slider or button). |
| `mode` | yes | scale: the measure dx/x of an interval. affine: left and right translates in the group of maps ax + b. dual: a set in Z/12 and its Fourier transform. border: the steps that lead out of a finite set in two groups. Each has three goals, one of them impossible. One of `scale`, `affine`, `dual`, `border`. |
| `title` | yes | Widget title (plain text; escaped). |
| `hint` | yes | What the reader can do with the live figure, with $…$ maths. The static form shows its own note instead. |

Unit tests: `scripts/test-haar-charts.mjs`.
