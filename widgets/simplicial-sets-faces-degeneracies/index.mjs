// simplicial-sets-faces-degeneracies widget — bespoke registry entry.
//
// Clickable Δ² diagram showing faces and degeneracies of vertices, edges, and the unique non-degenerate 2-simplex. Used in §2 of simplicial-sets-and-nerve.html.
//
// renderMarkup wraps the bodyMarkup artifact in the standard
//   <div class="widget" id="…">…</div>
// shell; renderScript returns the bodyScript artifact verbatim (including
// the leading newline + <script> tags and the trailing </script>) so existing
// pages render byte for byte as authored. A portable React/Three.js consumer
// would discard both artifacts and re-implement the diagram in its own
// renderer.

export function renderMarkup(params) {
  const { widgetId, bodyMarkup } = params;
  return `<div class="widget" id="${widgetId}">\n${bodyMarkup}\n</div>`;
}

export function renderScript(params) {
  const { bodyScript } = params;
  return bodyScript;
}
