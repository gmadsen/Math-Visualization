# Drawing figures

[Widget selection and registration](README.md) · [Page-global helpers](#page-global-helpers) · [Design principles](../docs/design-principles.md)

## Figure modules

Use a [locally shipped drawing library](../PLAN.md#web-app) for plots, charts and spatial scenes. [Mean value theorem](mean-value-theorem/README.md) (`w-mvt` on `real-analysis`) is the function plot example.

### Share one scene between static and live views

1. **Scene** — `js/figures/<name>-scene.mjs` computes the mathematics and layout in pixels. Use [layout.mjs](../js/figures/layout.mjs) for margins, clipping and labels. Keep the scene independent of the DOM and drawing library so it runs at build time.
2. **Static view** — the registry renderer calls `figureWidget(…)` from [static-figure.mjs](_shared/static-figure.mjs) with a labelled SVG of the opening state. Return an empty string from `renderScript` and omit the `widget-script` block.
3. **Live view** — `data-figure="<name>"` tells the template to load `css/figure.css` and `js/figures/<name>.mjs`. Call `mountAll('<name>', mount)` to replace the static view and set `data-figure-state="live"`.

The initial view must teach on its own. It remains visible when scripts are disabled, loading fails or a browser blocks modules on a local file. In that state, the hint describes a still picture and the controls stay hidden. Run the offline bundle’s `serve.sh` for live figures.

### Choose the drawing API

| Figure | Implementation |
| --- | --- |
| Function plot | Import `mountAll` from [board.mjs](../js/figures/board.mjs) for JSXGraph. For one handle, use `dragAcross` so a press anywhere on the plot moves it. |
| Fixed charts with movable points | Pass the same layout to [`startPanels`](../js/figures/panels.mjs) and `staticPanels` in the static renderer. See the `mobius-*` figures. |
| One or two planes | Supply a drawing function to [`mountPlanes`](../js/figures/plane.mjs) and `planeFigure` in `_shared/plane-figure.mjs`. They handle grids, dragging, keys, phone layout, static views and goals. See [complex-planes](complex-planes/README.md). |
| Spatial scene | Pass curves, faces and points to [`startStage`](../js/figures/stage.mjs) and `stage: true` to `figureWidget`. See `mobius-sphere`. |
| Statistical plot | Use [`chart(host, options)`](../js/figures/chart.mjs) with Observable Plot options and `var(--token)` colours. Import `mountAll` from [mount.mjs](../js/figures/mount.mjs) to avoid loading JSXGraph. See `w-existence` on `probabilistic-method`. |

Use [plane-kit.mjs](../js/figures/plane-kit.mjs) for shared styles, drawing and controls. Keep scene statements on separate lines.

For **zoomable plots**, put `zoomControls()` in the controls. Pass the view into the scene and call `trackView` and `wireZoomButtons` to update axes, clipping and labels. Shift + drag pans. The plain wheel scrolls the page.

For **Three.js**, drag rotates the view while the mathematical state stays fixed. Draw only on change and place HTML labels over the canvas. Keep the same state on a flat board beside the scene. That board doubles as the static view and works alone without WebGL (`data-stage="none"`).

For **statistical charts**, `chart` returns a redraw function and handles typography and resizing. Use `boardClass: 'mv-charted'` for a picture beside a chart. Show the portion that works without the chart in the static view.

### Package and test

[build-vendor.mjs](../scripts/build-vendor.mjs) copies pinned libraries to `vendor/`. Add any newly used Three.js exports to `THREE_PARTS`. Use JSDoc with `// @ts-check` and run `npm run check` in `app/`. [Figure unit tests](../scripts/test-figure-units.mjs) discover scene tests automatically. Exercise label clearance and bounds across reachable states in [test-figure-layout.mjs](../scripts/test-figure-layout.mjs) and add live interactions to the [browser sample](../scripts/test-browser-smoke.mjs).

## Page-global helpers

The page template loads [`js/page-helpers.js`](../js/page-helpers.js) on every topic page, synchronously before any widget script, and [`js/page-helpers-3d.js`](../js/page-helpers-3d.js) on pages whose body uses `make3DDraggable`. Call these globals from widget scripts; never copy them into a page. A change to either file affects every page — check it with `node scripts/visual-snapshot.mjs` ([verification](../AGENTS.md#verification)).

### 2D helpers (every page)

```js
$(selector, root?)              // querySelector
$$(selector, root?)             // querySelectorAll → array
SVG(tag, attrs)                 // create namespaced SVG element
ensureArrow(svg, id, color)     // define an arrowhead marker once per svg
drawArrow(svg, p1, p2, opts)    // curved arrow with optional label, marker auto-defed
drawNode(svg, x, y, label, opts) // circle + centered label
dragSurface(svg)                // once per svg the reader drags in: a touch never scrolls the page,
                                // and a finger near a handle (inline grab/resize cursor) takes it
playback(button, {figure, …})   // a play button: frame(seconds) for smooth motion, or step() with
                                // every (ms); return false at the end. Holds while the figure is off
                                // screen or the tab hidden, and pauses when the reader takes `slider`
setMathHTML(el, html)           // set el's HTML and typeset its $…$ maths with the page's
                                // KaTeX macros — use it for any readout or label a script
                                // rewrites (textContent leaves TeX raw)
```

### 3D helpers (pages with rotatable 3D widgets)

Loaded automatically on pages that use `make3DDraggable` (3D surfaces or curves):

```js
vsub, vadd, vscl, vdot, vlen, vnorm, vcross   // basic 3-vector ops (arrays of 3)
proj3(p, yaw, pitch)                          // isometric 3D → 2D projection,
                                              // yaw around z, pitch around x
curvColor(t)                                  // diverging colormap for curvature-tinted
                                              // meshes (−1..+1 → blue..white..red)
make3DDraggable(svg, draw, opts)              // pointer-drag → { yaw, pitch, dragging };
                                              // calls draw() rAF-throttled
```

`make3DDraggable` is the canonical way to make a 3D widget rotatable. Usage pattern:

```js
function draw(){
  svg.innerHTML = '';
  const yaw = view.yaw, pitch = view.pitch;
  // decimate mesh density while dragging so the user sees smooth rotation:
  const NU = view.dragging ? 14 : 28;
  const NV = view.dragging ? 20 : 40;
  // …project vertices via proj3(P, yaw, pitch), sort quads by z (painter's
  //  algorithm), fill polygons…
}
const view = make3DDraggable(svg, draw, { yaw: 0.75, pitch: 0.55 });
draw();
```

Three recurring gotchas:

- **Decimation on drag** — cut `NU`/`NV` (or whatever your mesh density knob is) while `view.dragging` is true. The final `pointerup` triggers a full-resolution redraw automatically. Without this, heavy meshes chug visibly on rotation.
- **Legends in viewport coords, not data coords** — anchor legends at fixed viewport offsets (e.g. `translate(-230, 155)`). Anchoring to `(xmin, ymin+pad)` drifts as the bounding box changes with rotation.
- **Readout should advertise the interaction** — include a `yaw … · pitch … — drag to rotate` line in the widget's `.readout` so the affordance is discoverable.

For widgets that previously had `yaw`/`pitch` sliders, **remove the slider** — the drag interaction supersedes it and redundant controls confuse users.

### Figures on a phone (`js/figure-fit.js`)

Every topic page loads `js/figure-fit.js`. At viewports up to 700 px wide it measures each widget SVG's smallest label as drawn and, if it is under 11 px (W6), gives the figure a minimum width and wraps it in a box that scrolls sideways, with a rail under it (shows the view, pans on press or drag) and a "Whole figure" button. Tables wider than the page scroll in the same box. Above 700 px it does nothing. What it needs from a widget:

- **A `viewBox`, and labels as SVG `<text>`** (or HTML in a `foreignObject`). Canvas text is invisible to it.
- **A figure you drag or rotate declares `touch-action:none` on the whole SVG**, not only on its handles: call `dragSurface(svg)`, or use a drag engine or `make3DDraggable`, which do it. A touch anywhere in such a figure must not scroll the page. Without it, a drag on a phone scrolls the page or pans the figure instead of moving the point.
- **A figure run by controls outside it** (Play, a time slider) whose change spans its width carries `data-fit="whole"` on the `<svg>`: on a phone it then opens whole, with "Zoom in" for the details. A figure that is dragged or tapped opens whole without it.
- **Size from the `viewBox`, not from the parent's width**: the SVG's parent may be the scroll box.
