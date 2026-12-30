# mobius-invert

After using this, the reader can predict whether the image of a circle under 1/z is a line or a circle, and on which side of 0 it lies, by looking for the pole (`mobius-transformations`, `w-invert`). The reader chooses an answer and checks; then the image is drawn, and dragging the centre c and the edge r moves both. "Another circle" goes through six circles, among them |z − 1| = 1, 1.1 and 0.9, the unit circle, and one that meets 0 off the axes.

Centre and radius are multiples of 0.05, so a circle through 0 is met exactly. The verdict compares |c|² with r² (equal within 1e-9). The picture carries the circle's equation through the matrix of 1/z and draws the result by its curvature, so a line is drawn as a line, not as a piece of a huge circle.

Checking publishes a `prediction` outcome.

A **figure module** (see [`../README.md`](../README.md) § "Figure modules"): `renderMarkup` writes the widget with its static form; `js/figures/mobius-invert.mjs` makes it live, drawn by `js/figures/panels.mjs`. Both lay out from `scene()` in `js/figures/mobius-invert-scene.mjs`. `renderScript` returns `''`.

## Params

| param | type | notes |
|---|---|---|
| `widgetId` | string | id of the widget; its parts are `<id>-board`, `<id>-out` and `-guess`, `-check`, `-show`, `-next`, `-reset` |
| `title` | string | plain text |
| `hint` | string | what the reader can do with the live figure, `$…$` maths allowed; the static form shows its own note |

## Usage

```json
{ "type": "widget", "slug": "mobius-invert", "params": { "widgetId": "w-invert", "title": "…", "hint": "…" } }
```

No `widget-script` block: the page loads the module itself.
