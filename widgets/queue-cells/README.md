# queue-cells

Boards about waiting, in two modes. A figure module in plain SVG ([`js/figures/queue-cells.mjs`](../../js/figures/queue-cells.mjs), through `cells.mjs`); its mathematics, goals and picture are in [`queue-cells-scene.mjs`](../../js/figures/queue-cells-scene.mjs), which the build also uses for the static form.

| `mode` | shows | the reader |
|---|---|---|
| `slots` | up to five customers at one server, two minutes each, and how many are there in each minute | chooses the minutes in which a customer comes |
| `order` | four jobs with their times and costs, in the order they are served | exchanges neighbours |

In each mode one of the three goals is impossible, and each goal starts from the opening state. Params: `widgetId`, `mode`, `title`, `hint` (see `schema.json`). The parts are buttons: click or tap, or move with the arrow keys and press Enter or Space. Goals use `MVTeach`; the markup names it (`data-runtime`), so the template loads it.

Unit tests: `scripts/test-queue-cells.mjs`.
