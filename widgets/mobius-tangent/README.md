# mobius-tangent

After using this, the reader can say why the tangent repeats after 180°: two opposite vectors span one line (`mobius-transformations`, `w-tangent`). They turn a unit vector (drag, or arrow keys by 5°, with Shift 1°) looking for every vector whose line has a given slope, 1, −√3 or ∞. Each is marked once reached, on the circle and on the graph. A dragged vector within 2° takes the angle exactly. Whether a vector has the slope is decided by the determinant of the two vectors, not by the tangent. The graph is drawn in three branches, and the keys step across the gap at 90°.

Finding both vectors of a slope publishes a `goal` outcome, `<id>#<n>` with n the slope's place in the menu; "Show me one" publishes nothing.

A **figure module** (see [`../README.md`](../README.md) § "Figure modules"): `renderMarkup` writes the widget with its static form; `js/figures/mobius-tangent.mjs` makes it live, drawn by `js/figures/panels.mjs`. Both lay out from `scene()` in `js/figures/mobius-tangent-scene.mjs`. `renderScript` returns `''`.

## Params

| param | type | notes |
|---|---|---|
| `widgetId` | string | id of the widget; its parts are `<id>-board`, `<id>-out` and `-goal`, `-turn`, `-show`, `-reset` |
| `title` | string | plain text |
| `hint` | string | what the reader can do with the live figure, `$…$` maths allowed; the static form shows its own note |

## Usage

```json
{ "type": "widget", "slug": "mobius-tangent", "params": { "widgetId": "w-tangent", "title": "…", "hint": "…" } }
```

No `widget-script` block: the page loads the module itself.
