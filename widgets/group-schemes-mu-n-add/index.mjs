// group-schemes-mu-n-add widget — bespoke registry entry.
//
// Companion clock widget visualizing $\mathbb{Z}/n\mathbb{Z}$ under addition (the constant group scheme analogue), used in §2 of group-schemes.html (#examples-Ga-Gm) alongside the multiplicative $\mu_n$ widget.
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
