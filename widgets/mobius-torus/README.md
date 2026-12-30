# mobius-torus

After using this, the reader can find the representative of a point in the parallelogram of a lattice, and say how the parallelogram's edges close up into a torus (`mobius-transformations`, `w-torus`). They put G on the point of the parallelogram that is the same as z and check, then drag z over an edge, reshape the lattice with τ, or slide the gluing from flat through a cylinder to a torus.

Points are kept as lattice coordinates s + tτ on a grid of 0.1, so they stay the same point of the torus while τ moves; a z that τ would carry out of view goes to its representative. A guess within one step takes the right place exactly. On an edge both copies are accepted. The verdict solves z − G = m + nτ from the two points of the plane; the unit test compares it with the Weierstrass functions. The glued surface shows the shape only and its caption says so.

Checking publishes a `prediction` outcome.

A **figure module** (see [`../README.md`](../README.md) § "Figure modules"): `renderMarkup` writes the widget with its static form; `js/figures/mobius-torus.mjs` makes it live, drawn by `js/figures/panels.mjs`. Both lay out from `scene()` in `js/figures/mobius-torus-scene.mjs`. `renderScript` returns `''`.

## Params

| param | type | notes |
|---|---|---|
| `widgetId` | string | id of the widget; its parts are `<id>-board`, `<id>-out` and `-check`, `-show`, `-next`, `-reset`, `-glue` |
| `title` | string | plain text |
| `hint` | string | what the reader can do with the live figure, `$…$` maths allowed; the static form shows its own note |

## Usage

```json
{ "type": "widget", "slug": "mobius-torus", "params": { "widgetId": "w-torus", "title": "…", "hint": "…" } }
```

No `widget-script` block: the page loads the module itself.
