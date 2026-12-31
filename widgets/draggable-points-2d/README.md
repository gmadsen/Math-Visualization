# draggable-points-2d

A **shared** renderer for direct-manipulation widgets: the reader grabs one or
more handle points on an SVG and the diagram + readout update live. This is the
registry's answer to the gesture gap — most corpus widgets are click/slider, and
this slug supplies genuine *drag the object itself* interaction.

The renderer owns the drag engine; the author owns only the math.

## What the renderer supplies

- One handle `<circle>` per `points[]` entry, in a top layer (always above the drawing).
- Pointer-capture drag (`pointerdown`/`move`/`up`), so a drag keeps tracking
  outside the handle.
- Clamping to the viewBox (minus the handle radius), or to per-point
  `minX/maxX/minY/maxY`; `lockX`/`lockY` restrict a handle to vertical/horizontal motion; a point with both is a fixed marker (no grab cursor, not draggable).
- Keyboard moves: every movable point is a tab stop with a focus ring. Arrow keys
  move it 5 units (1 with Shift) under the same clamps and locks; a point locked to
  a line also takes Home and End. Pinned points are not tab stops. A line under the
  figure says so.
- A name and a live value on each point for a screen reader (`role="slider"`).
- A base group `G` for the author's drawing, and a live `pts` array.

## What the author supplies (`bodyScript`)

A JS body that **defines `function draw()`**. It runs inside the IIFE with these
in scope:

- `svg`, `out` — the SVG element and the `.readout` div.
- `G` — the base `<g>` to draw into; clear it with `G.innerHTML=''` at the top of `draw()`.
- `pts` — the live handle array `[{id,x,y,...}]`, also `pts.byId[id]`. Coordinates
  are SVG/pixel coordinates within the viewBox.
- page globals `$`, `SVG`.

Optionally it also defines `function pointValue(p)`, returning the point's value in
the figure's own terms and in plain words (`'mean 1.2, standard deviation 0.8'`).
A screen reader says it after each move; without it, the point's place in the
picture is read (`'138 across, 144 up'`).

The engine calls `draw()` once on init and after every move, then syncs the
handle positions. Do **not** draw the handles yourself — the engine does.

## Params

See [`schema.json`](./schema.json). Required: `widgetId`, `svgId`, `outputId`,
`title`, `viewBox`, `svgWidth`, `svgHeight`, `points` (≥1), `bodyScript`.
Each point: `{id, x, y, color?, label?, name?, r?, lockX?, lockY?, minX?, maxX?, minY?, maxY?}`.

## Portability

`renderScript` is the HTML drag engine; a non-HTML frontend can ignore it and
drive its own handles from `points` (positions) and re-run its own draw. The
`bodyScript` is an author artifact (per-widget draw logic), like `parametric-plot`.
