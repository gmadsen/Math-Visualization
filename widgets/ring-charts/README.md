# ring-charts

Four charts about noncommutative rings, on `noncommutative-rings`. A figure module: [`js/figures/ring-charts.mjs`](../../js/figures/ring-charts.mjs) mounts what [`ring-charts-scene.mjs`](../../js/figures/ring-charts-scene.mjs) computes. The build draws the static form from the same scene file. The mathematics, the goals and the readouts are there and not in the params.

| param | required | meaning |
|---|---|---|
| `widgetId` | yes | DOM id on the outer `<div class="widget">`; the other ids are derived from it (`<id>-board`, `<id>-reset`, `<id>-teach`, `<id>-out`, and one per slider or button). |
| `mode` | yes | square: a matrix of rank one and its square. blocks: block triangular matrices and the radical. weyl: the ordered form of a product in the Weyl algebra. words: how many words avoid two given ones. Each has three goals, one of them impossible. One of `square`, `blocks`, `weyl`, `words`. |
| `title` | yes | Widget title (plain text; escaped). |
| `hint` | yes | What the reader can do with the live figure, with $…$ maths. The static form shows its own note instead. |

Unit tests: `scripts/test-ring-charts.mjs`.
