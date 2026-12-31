# orbit-charts

Four charts about arithmetic dynamics, on `arithmetic-dynamics`. A figure module: [`js/figures/orbit-charts.mjs`](../../js/figures/orbit-charts.mjs) mounts what [`orbit-charts-scene.mjs`](../../js/figures/orbit-charts-scene.mjs) computes. The build draws the static form from the same scene file. The mathematics, the goals and the readouts are there and not in the params.

| param | required | meaning |
|---|---|---|
| `widgetId` | yes | DOM id on the outer `<div class="widget">`; the other ids are derived from it (`<id>-board`, `<id>-reset`, `<id>-teach`, `<id>-out`, and one per slider or button). |
| `mode` | yes | points: all rational points with a finite orbit under x^2 + a/b^2. clock: the orbit of 0 modulo m. height: heights divided by 2^n. bits: odd and even in two orbits of (x^2 - x)/2. Each has three goals, one of them impossible. One of `points`, `clock`, `height`, `bits`. |
| `title` | yes | Widget title (plain text; escaped). |
| `hint` | yes | What the reader can do with the live figure, with $…$ maths. The static form shows its own note instead. |

Unit tests: `scripts/test-orbit-charts.mjs`.
