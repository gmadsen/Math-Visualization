# hyperreal-charts

Four charts about nonstandard analysis, on `nonstandard-analysis`. A figure module: [`js/figures/hyperreal-charts.mjs`](../../js/figures/hyperreal-charts.mjs) mounts what [`hyperreal-charts-scene.mjs`](../../js/figures/hyperreal-charts-scene.mjs) computes. The build draws the static form from the same scene file. The mathematics, the goals and the readouts are there and not in the params.

| param | required | meaning |
|---|---|---|
| `widgetId` | yes | DOM id on the outer `<div class="widget">`; the other ids are derived from it (`<id>-board`, `<id>-reset`, `<id>-teach`, `<id>-out`, and one per slider or button). |
| `mode` | yes | sizes: the product of the numbers [n^p] and [c n^q]. vote: a sequence of period 6 and the piece that decides. zoom: a curve under a microscope. walk: a walk with N steps of the size N^-e. Each has three goals, one of them impossible. One of `sizes`, `vote`, `zoom`, `walk`. |
| `title` | yes | Widget title (plain text; escaped). |
| `hint` | yes | What the reader can do with the live figure, with $…$ maths. The static form shows its own note instead. |

Unit tests: `scripts/test-hyperreal-charts.mjs`.
