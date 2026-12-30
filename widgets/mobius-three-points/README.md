# mobius-three-points

After using this, the reader can say where a Möbius map must send a fourth point once three are placed, and that there is no choice about it (`mobius-transformations`, `w-rigid`). Two charts: a square grid with anchors A, B, C and a point D, and the image of the grid under the map taking the anchors to A′, B′, C′. The reader puts G where they think D goes and checks it; D′ is drawn only then. With D′ showing, moving any anchor or D moves it, and G does not follow.

Every point but D′ moves: by dragging (steps of 0.05, kept in the chart), arrow keys (0.1; with Shift 0.01), or typed coordinates (up to 10⁶), and any can be sent to ∞. A checked guess within 0.15 of D′ is right and takes its place exactly; once D′ is shown, so does G brought within 0.08. Two anchors in one place leave no map: the grid goes and the readout names them. Anchors closer than 0.03 in chordal distance keep their map, with a warning that it is sensitive.

The verdict solves the cross-ratio equation for the fourth point; the picture applies the matrix. They share no step, so the verdict can come out false. Each image of a grid line is computed as a circle or line and drawn by its curvature, so a very large circle is not mistaken for a line.

Checking publishes a `prediction` outcome (`correct` or `wrong`), "Just show me" one with `shown`.

A **figure module** (see [`../README.md`](../README.md) § "Figure modules"): `renderMarkup` writes the widget with its static form; `js/figures/mobius-three-points.mjs` replaces it with the live JSXGraph figure, drawn by `js/figures/panels.mjs`. Both lay out from `scene()` in `js/figures/mobius-three-points-scene.mjs`, on the mathematics in `js/figures/projective-line.mjs`. `renderScript` returns `''`.

## Params

| param | type | notes |
|---|---|---|
| `widgetId` | string | id of the widget; its parts are `<id>-board`, `-check`, `-show`, `-example`, `-reset`, `-point`, `-re`, `-im`, `-inf`, `-out` |
| `title` | string | plain text |
| `hint` | string | what the reader can do with the live figure, `$…$` maths allowed; the static form shows its own note |

## Usage

```json
{ "type": "widget", "slug": "mobius-three-points", "params": { "widgetId": "w-rigid", "title": "…", "hint": "…" } }
```

No `widget-script` block: the page loads the module itself.
