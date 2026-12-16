# mean-value-theorem

The mean value theorem on [0, 3] (`real-analysis`, `w-mvt`): the reader drags the point a along the curve (mouse, touch, or the arrow keys once it has focus; the slider moves it too) and compares the tangent at a with the secant from 0 to 3; the point c where the two are parallel is marked, with a dashed stretch of its tangent. Three functions: sin x, x³/6 − x, e^(x/2) − 1. The plot zooms (buttons, Ctrl + wheel, a two-finger pinch) and pans (drag the background); zoomed in four times or more, a moves in steps of 0.001.

A **figure module** (see [`../README.md`](../README.md) § "Figure modules"): `renderMarkup` writes the widget with its static form, the opening state (x³/6 − x, a = 1.2) drawn as SVG; `js/figures/mean-value-theorem.mjs` replaces it with the live JSXGraph figure. Both lay out from `scene()` in `js/figures/mean-value-theorem-scene.mjs`, which also holds the functions, the readout and the search for c. `renderScript` returns `''`.

## Params

| param | type | notes |
|---|---|---|
| `widgetId` | string | id of the widget; the board, slider, menu and readout are `<id>-board`, `<id>-a`, `<id>-fn`, `<id>-out` |
| `title` | string | plain text |
| `hint` | string | what the reader can do with the live figure, `$…$` maths allowed; the static form shows its own note |

## Usage

```json
{ "type": "widget", "slug": "mean-value-theorem", "params": { "widgetId": "w-mvt", "title": "…", "hint": "…" } }
```

No `widget-script` block: the page loads the module itself.
