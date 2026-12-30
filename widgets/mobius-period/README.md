# mobius-period

After using this, the reader can say which points share a value of q = exp(2πiz), and that all of the plane gives ℂ without 0 while the upper half-plane gives the punctured disk (`mobius-transformations`, `w-period`). They put G on a second point with the same q as z and check. The strips' edges, the seam of the cylinder and the positive real axis are one colour, as are the real line, its ring and the unit circle.

Points move on a grid of 0.05 (arrow keys one step, with Shift four), and a guess within one step of a right point takes it exactly. The verdict compares the two values of q; the copies in the picture are placed by adding whole numbers. When q lies outside the q-plane shown (|q| above about 1.5) the caption says so.

Checking publishes a `prediction` outcome.

A **figure module** (see [`../README.md`](../README.md) § "Figure modules"): `renderMarkup` writes the widget with its static form; `js/figures/mobius-period.mjs` makes it live, drawn by `js/figures/panels.mjs`. Both lay out from `scene()` in `js/figures/mobius-period-scene.mjs`. `renderScript` returns `''`.

## Params

| param | type | notes |
|---|---|---|
| `widgetId` | string | id of the widget; its parts are `<id>-board`, `<id>-out` and `-check`, `-show`, `-one`, `-i`, `-reset` |
| `title` | string | plain text |
| `hint` | string | what the reader can do with the live figure, `$…$` maths allowed; the static form shows its own note |

## Usage

```json
{ "type": "widget", "slug": "mobius-period", "params": { "widgetId": "w-period", "title": "…", "hint": "…" } }
```

No `widget-script` block: the page loads the module itself.
