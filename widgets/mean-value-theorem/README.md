# mean-value-theorem

After using this, the reader can say what the mean value theorem promises, and find the point on a graph (`real-analysis`, `w-mvt`). They move x along the curve (press or drag anywhere on the plot, slider, arrow keys) until the slope there equals the average slope from a = 0 to b = 3. A point c is marked only once x is at it, by the reader or by "Show me"; then the line at x turns green, parallel to the dashed one. Close is not equal: x catches c exactly when dragged within 5 px of it, or when a key or slider step would pass it. Four functions; the second has two points c, because the theorem promises at least one, not exactly one. The plot zooms (buttons, Ctrl + wheel, a two-finger pinch) and pans (Shift + drag); zoomed in four times or more, x moves in steps of 0.001.

Finding the first c on a function publishes a `goal` outcome, `<id>#<n>` with n the function's place in the menu; "Show me" publishes nothing.

A **figure module** (see [`../README.md`](../README.md) § "Figure modules"): `renderMarkup` writes the widget with its static form, the opening state (x³/6 − x, x = 0.6, no c marked) drawn as SVG; `js/figures/mean-value-theorem.mjs` replaces it with the live JSXGraph figure. Both lay out from `scene()` in `js/figures/mean-value-theorem-scene.mjs`, which also holds the functions, the readout and the search for every c. `renderScript` returns `''`.

## Params

| param | type | notes |
|---|---|---|
| `widgetId` | string | id of the widget; the board, slider, menu and readout are `<id>-board`, `<id>-x`, `<id>-fn`, `<id>-show`, `<id>-out` |
| `title` | string | plain text |
| `hint` | string | what the reader can do with the live figure, `$…$` maths allowed; the static form shows its own note |

## Usage

```json
{ "type": "widget", "slug": "mean-value-theorem", "params": { "widgetId": "w-mvt", "title": "…", "hint": "…" } }
```

No `widget-script` block: the page loads the module itself.
