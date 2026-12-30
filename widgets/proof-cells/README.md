# proof-cells

Boards about derivations and what happens to them step by step, in three modes. A figure module in plain SVG ([`js/figures/proof-cells.mjs`](../../js/figures/proof-cells.mjs), through `cells.mjs`); its rules, goals and picture are in [`proof-cells-scene.mjs`](../../js/figures/proof-cells-scene.mjs), which the build also uses for the static form.

| `mode` | shows | the reader |
|---|---|---|
| `prove` | a sequent and the derivation above it | presses a formula to take it apart, until every branch is closed or shows a false case |
| `copies` | a proof with three lemmas, each used twice | removes the cuts and sees what is copied |
| `hydra` | a hydra of height two and its ordinal | cuts heads, each of which grows back in copies |

In each mode one of the three goals is impossible, and each goal starts from its own opening state. Params: `widgetId`, `mode`, `title`, `hint` (see `schema.json`). The parts are buttons: click or tap, or move with the arrow keys and press Enter or Space. Goals use `MVTeach`; the markup names it (`data-runtime`), so the template loads it.

Unit tests: `scripts/test-proof-cells.mjs`.
