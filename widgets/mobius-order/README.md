# mobius-order

After using this, the reader can compose two Möbius maps in either order, say which factor acts first, and give a pair that commutes (`mobius-transformations`, `w-order`). Each column takes z through the two maps, one number line per stop, with infinity in its own place at the right end. The left column is drawn; the reader predicts where the right one ends and checks. The verdict applies the product of the matrices once, the picture the two maps in turn.

Checking publishes a `prediction` outcome.

A **figure module** (see [`../README.md`](../README.md) § "Figure modules"): `renderMarkup` writes the widget with its static form; `js/figures/mobius-order.mjs` makes it live, drawn by `js/figures/panels.mjs`. Both lay out from `scene()` in `js/figures/mobius-order-scene.mjs`. `renderScript` returns `''`.

## Params

| param | type | notes |
|---|---|---|
| `widgetId` | string | id of the widget; its parts are `<id>-board`, `<id>-out` and `-check`, `-show`, `-first`, `-second`, `-reset` |
| `title` | string | plain text |
| `hint` | string | what the reader can do with the live figure, `$…$` maths allowed; the static form shows its own note |

## Usage

```json
{ "type": "widget", "slug": "mobius-order", "params": { "widgetId": "w-order", "title": "…", "hint": "…" } }
```

No `widget-script` block: the page loads the module itself.
