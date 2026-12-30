# growth-cells

A surface that grows block by block, for the page on stochastic PDEs. A figure module in plain SVG ([`js/figures/growth-cells.mjs`](../../js/figures/growth-cells.mjs)); the rule, the goals and the picture are in [`growth-cells-scene.mjs`](../../js/figures/growth-cells-scene.mjs), which the build also uses for the static form.

The surface has ten slopes, up or down. The reader presses a valley, and a block turns it into a small hill. Three goals ask for a certain surface with as few blocks as possible; one of them is impossible. Each goal starts from the first surface.

Params: `widgetId`, `title`, `hint` (see `schema.json`). Valleys are pressed with a click, or reached with the arrow keys and pressed with Enter. Goals use `MVTeach`; the markup names it (`data-runtime`), so the template loads it.

Unit tests: `scripts/test-growth-cells.mjs`.
