// infinity-topoi-geometric-morphism widget — bespoke registry entry.
//
// Unit and counit of a geometric morphism, computed on the Sierpinski space. A sheaf of sets there is one map F(X) to F(U), which the reader edits. Four goals ask when the unit or counit is an isomorphism, for the open inclusion, the closed point and the map to a point; the last goal is impossible because an open inclusion is an embedding. Bespoke: bodyMarkup and bodyScript are verbatim artifacts.
//
// renderMarkup wraps the bodyMarkup artifact in the standard
//   <div class="widget" id="…">…</div>
// shell; renderScript returns the bodyScript artifact verbatim (including
// the leading newline + <script> tags and the trailing </script>) so existing
// pages render byte for byte as authored. A portable React/Three.js consumer
// would discard both artifacts and re-implement the widget in its own
// renderer.

export function renderMarkup(params) {
  const { widgetId, bodyMarkup } = params;
  return `<div class="widget" id="${widgetId}">\n${bodyMarkup}\n</div>`;
}

export function renderScript(params) {
  const { bodyScript } = params;
  return bodyScript;
}
