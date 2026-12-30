# transcendence-cells

Boards about algebraic and transcendental numbers, in two modes. A figure module in plain SVG ([`js/figures/transcendence-cells.mjs`](../../js/figures/transcendence-cells.mjs), through `cells.mjs`); its mathematics, goals and picture are in [`transcendence-cells-scene.mjs`](../../js/figures/transcendence-cells-scene.mjs), which the build also uses for the static form.

| `mode` | shows | the reader |
|---|---|---|
| `poly` | the coefficients of a polynomial and its value at a given number | changes the coefficients until the number is a root; whether it is one is decided exactly, not from the rounded value |
| `sort` | nine numbers | marks each as algebraic, transcendental or open |

"Open" means that no proof has been accepted; the page's section 9 says where things stand, so a change there changes `NINE` too. In each mode one of the three goals is impossible, and each goal starts from its own opening state. Params: `widgetId`, `mode`, `title`, `hint` (see `schema.json`). The parts are buttons: click or tap, or move with the arrow keys and press Enter or Space. Goals use `MVTeach`; the markup names it (`data-runtime`), so the template loads it.

Unit tests: `scripts/test-transcendence-cells.mjs`.
