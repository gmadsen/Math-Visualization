# mobius-sphere

After using this, the reader can say when the shadow of a circle on the sphere is a straight line: when the circle passes through the north pole N (`mobius-transformations`, `w-sphere`). A plane cuts the unit sphere in a circle, and rays from N cast it on the plane t = 0. In the side view the reader drags A and B, the ends of the cut, in whole degrees; N catches them from 4°, and "Take the cut through N" puts B there. A slider moves a third point C round the circle.

Beside the side view the same is drawn in space, with the cutting plane, the circle, three rays and the shadow. Dragging that picture (or Shift + arrow keys on it) turns the camera only. Without WebGL it is left out (`data-stage="none"`) and the side view and controls work alone; the side view is also the static form.

The cutting plane always stands square to the side view. That loses nothing: turning the sphere about its axis brings any circle into this position. The shadow is the plane's equation written in z, whose |z|² term vanishes exactly when the plane goes through N, and it is drawn by curvature on the 4.4 × 4.4 square of ground shown. The marked shadows are found separately, by their rays.

Reaching a line by moving A or B publishes a `goal` outcome, `<id>#1`; the button publishes nothing.

A **figure module** (see [`../README.md`](../README.md) § "Figure modules"): `renderMarkup` writes the widget with its static form; `js/figures/mobius-sphere.mjs` makes it live, the side view by `js/figures/panels.mjs` from `scene()` and the picture in space by `js/figures/stage.mjs` from `solid()`, both in `js/figures/mobius-sphere-scene.mjs`. `renderScript` returns `''`.

## Params

| param | type | notes |
|---|---|---|
| `widgetId` | string | id of the widget; its parts are `<id>-stage`, `<id>-board`, `<id>-out` and `-pole`, `-reset`, `-follow`, `-above`, `-home` |
| `title` | string | plain text |
| `hint` | string | what the reader can do with the live figure, `$…$` maths allowed; the static form shows its own note |

## Usage

```json
{ "type": "widget", "slug": "mobius-sphere", "params": { "widgetId": "w-sphere", "title": "…", "hint": "…" } }
```

No `widget-script` block: the page loads the module itself.
