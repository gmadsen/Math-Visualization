// simplicial-sets-realization-stepper widget — bespoke registry entry.
//
// Five-step prev/next walkthrough of the geometric realization |Δ²|. Used in §3 of simplicial-sets-and-nerve.html.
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
