# composition-explorer

A small interactive category-theory widget: displays a finite category as an SVG
diagram (objects as nodes, morphisms as arrows with identity loops), lets the
reader click two composable morphisms, and prints the composite per a fixed
composition table. It was `w-cat` on `category-theory.html` until that section
switched to a build-a-category exercise; no page uses it now. Its params live
on as `example.json`, the fixture the widget tests and
`examples/react-consumer` render.

The `schema.json` describes the params: DOM ids for the widget container, SVG,
readout, and reset button; titles / hints / legends; `objects` (id, x, y);
`morphisms` (id, src, tgt, label, optional `loop` and `curve`); `composition`
(keyed by `"left.right"` — right applied first); and `compositionLines`, an
optional array-of-arrays grouping the composition table into visual rows so the
embedded script can be pretty-printed. Example `objects` entry:
`{ "id": "A", "x": 120, "y": 200 }`. A React consumer reads params (here
`example.json`), validates against `schema.json`, and renders however it
likes — the embedded `<script>` block is a browser-side convenience, not a
contract.

`index.mjs` exports two pure string-returning functions: `renderMarkup(params)`
emits the `<div class="widget">…</div>` HTML, and `renderScript(params)` emits
the `<script>…</script>` IIFE.
