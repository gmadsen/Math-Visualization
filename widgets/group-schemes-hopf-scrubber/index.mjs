// group-schemes-hopf-scrubber widget — bespoke registry entry.
//
// Bespoke proof-scrubber walkthrough showing how the Hopf-algebra structure on the coordinate ring $\mathcal{O}(G)$ encodes the group-scheme axioms, used in §3 of group-schemes.html (#hopf-algebra).
//
// renderMarkup emits an empty host div — the page-global library (or the
// IIFE inside bodyScript) builds the widget chrome inside it at runtime.
// renderScript returns the bodyScript artifact verbatim (including the
// leading newline + <script> tags and the trailing </script>) so existing
// pages render byte for byte as authored. A portable React/Three.js consumer
// would discard the artifact and re-implement the widget in its own
// renderer.

export function renderMarkup(params) {
  const { widgetId } = params;
  return `<div class="widget" id="${widgetId}"></div>`;
}

export function renderScript(params) {
  const { bodyScript } = params;
  return bodyScript;
}
