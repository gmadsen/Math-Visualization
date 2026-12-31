# sequence-charts

Four charts about spectral sequences, on `spectral-sequences`. A figure module: [`js/figures/sequence-charts.mjs`](../../js/figures/sequence-charts.mjs) mounts what [`sequence-charts-scene.mjs`](../../js/figures/sequence-charts-scene.mjs) computes. The build draws the static form from the same scene file. The mathematics, the goals and the readouts are there and not in the params.

| param | required | meaning |
|---|---|---|
| `widgetId` | yes | DOM id on the outer `<div class="widget">`; the other ids are derived from it (`<id>-board`, `<id>-reset`, `<id>-teach`, `<id>-out`, and one per slider or button). |
| `mode` | yes | pages: a small filtered complex page by page. bundle: circle bundles over complex projective space. loops: loop spaces of spheres. adams: the Adams spectral sequence at the prime 2 up to column 15. Each has three goals, one of them impossible. One of `pages`, `bundle`, `loops`, `adams`. |
| `title` | yes | Widget title (plain text; escaped). |
| `hint` | yes | What the reader can do with the live figure, with $…$ maths. The static form shows its own note instead. |

Unit tests: `scripts/test-sequence-charts.mjs`.
