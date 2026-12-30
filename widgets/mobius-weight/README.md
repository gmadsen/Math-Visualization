# mobius-weight

After using this, the reader can predict f(γz) from f(z) for a modular form: turn by k times the angle of cz + d and stretch by its size to the power k (`mobius-transformations`, `w-weight`). They put G where they expect f(γz) and check. A guess within 7% of the half-width of the value plane counts and takes the place exactly.

The values come from `js/figures/modular.mjs`, which sums the q-series at the point it is given, for Im z from 0.01 to 50, and never moves the point by a transformation law first. Two such sums on one orbit agree to about seven figures in the tests. The value at γz is a separate sum there, and the dashed path is drawn from f(z) with the factor alone, so that they meet is a result. "Only the factor" shows (cz + d)⁴ with no form, and says so. At a zero of the form the readout says so and gives no angle.

`-carry` puts z where the reader left it in the page's `mobius-modular` figure, brought into the standard domain (that figure keeps the point in its `data-point`); it is off while that point is above this chart.

Checking publishes a `prediction` outcome.

A **figure module** (see [`../README.md`](../README.md) § "Figure modules"): `renderMarkup` writes the widget with its static form; `js/figures/mobius-weight.mjs` makes it live, drawn by `js/figures/panels.mjs`. Both lay out from `scene()` in `js/figures/mobius-weight-scene.mjs`. `renderScript` returns `''`.

## Params

| param | type | notes |
|---|---|---|
| `widgetId` | string | id of the widget; its parts are `<id>-board`, `<id>-out` and `-check`, `-show`, `-i`, `-rho`, `-carry`, `-reset`, `-form`, `-map` |
| `title` | string | plain text |
| `hint` | string | what the reader can do with the live figure, `$…$` maths allowed; the static form shows its own note |

## Usage

```json
{ "type": "widget", "slug": "mobius-weight", "params": { "widgetId": "w-weight", "title": "…", "hint": "…" } }
```

No `widget-script` block: the page loads the module itself.
