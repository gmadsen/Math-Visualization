# torus-charts

Four charts about noncommutative geometry, on `noncommutative-geometry`. A figure module: [`js/figures/torus-charts.mjs`](../../js/figures/torus-charts.mjs) mounts what [`torus-charts-scene.mjs`](../../js/figures/torus-charts-scene.mjs) computes. The build draws the static form from the same scene file. The mathematics, the goals and the readouts are there and not in the params.

| param | required | meaning |
|---|---|---|
| `widgetId` | yes | DOM id on the outer `<div class="widget">`; the other ids are derived from it (`<id>-board`, `<id>-reset`, `<id>-teach`, `<id>-out`, and one per slider or button). |
| `mode` | yes | orbit: the orbit of a rotation. butterfly: the spectrum of the Harper operator for rational flux. slope: a function on a circle and the distance formula. hear: the frequencies of a flat torus and Weyl’s law. Each has three goals, one of them impossible. One of `orbit`, `butterfly`, `slope`, `hear`. |
| `title` | yes | Widget title (plain text; escaped). |
| `hint` | yes | What the reader can do with the live figure, with $…$ maths. The static form shows its own note instead. |

Unit tests: `scripts/test-torus-charts.mjs`.
