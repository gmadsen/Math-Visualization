# fluid-charts

Six charts about the motion of fluids. A figure module on JSXGraph ([`js/figures/fluid-charts.mjs`](../../js/figures/fluid-charts.mjs), through `panels.mjs`); its mathematics, goals and picture are in [`fluid-charts-scene.mjs`](../../js/figures/fluid-charts-scene.mjs), which the build also uses for the static form.

| `mode` | the reader |
|---|---|
| `lines` | moves time and compares streamlines, the path of a particle and a line of dye |
| `loop` | moves a loop among three vortices and reads its circulation |
| `pair` | places a second vortex, chooses its strength and sees how the two carry each other |
| `pipe` | changes the radius of a pipe and the viscosity |
| `stretch` | squeezes the core of a vortex that stretching holds together |
| `zoom` | chooses a norm and a dimension and sees how the norm changes under zooming |

In each mode one of the three goals is impossible. Params: `widgetId`, `mode`, `title`, `hint` (see `schema.json`). Points are dragged or moved with the arrow keys. Goals use `MVTeach`; the markup names it (`data-runtime`), so the template loads it.

Unit tests: `scripts/test-fluid-charts.mjs`.
