# weigh-cells

A plan for four weighings of three objects and the errors it leaves, on `linear-models`. A figure module: [`js/figures/weigh-cells.mjs`](../../js/figures/weigh-cells.mjs) mounts what [`weigh-cells-scene.mjs`](../../js/figures/weigh-cells-scene.mjs) computes. The build draws the static form from the same scene file. The mathematics, the goals and the readouts are there and not in the params.

| param | required | meaning |
|---|---|---|
| `widgetId` | yes | DOM id on the outer `<div class="widget">`; the other ids are derived from it (`<id>-board`, `<id>-reset`, `<id>-teach`, `<id>-out`, and one per slider or button). |
| `mode` | yes | plan: each object lies in the left pan, in the right pan or not on the scales. It has three goals, one of them impossible. One of `plan`. |
| `title` | yes | Widget title (plain text; escaped). |
| `hint` | yes | What the reader can do with the live figure, with $…$ maths. The static form shows its own note instead. |

Unit tests: `scripts/test-weigh-cells.mjs`.
