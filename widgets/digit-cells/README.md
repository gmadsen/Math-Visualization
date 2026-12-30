# digit-cells

Two boards about digits, for the page on perfectoid spaces. A figure module in plain SVG ([`js/figures/digit-cells.mjs`](../../js/figures/digit-cells.mjs)); the mathematics, the goals and the picture are in [`digit-cells-scene.mjs`](../../js/figures/digit-cells-scene.mjs), which the build also uses for the static form.

| `mode` | shows | the reader |
|---|---|---|
| `sum` | the sum of two 3-adic integers, and the sum of the power series with the same digits | presses the digits of both numbers |
| `powers` | the first five digits of a 5-adic integer $a$ and of $a^5, a^{25}, \dots$ | presses the digits of $a$ |

A press raises a digit by one. In each mode one of the three goals is impossible. Params: `widgetId`, `mode`, `title`, `hint` (see `schema.json`). Digits are pressed with a click, or reached with the arrow keys and pressed with Enter. Goals use `MVTeach`; the markup names it (`data-runtime`), so the template loads it.

Unit tests: `scripts/test-digit-cells.mjs`.
