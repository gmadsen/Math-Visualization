// ABOUTME: The lab page's two behaviours: a theme switch that sets data-theme on the page and on every cell (and fires
// ABOUTME: 'mvtheme:change' in each, as js/theme-toggle.js does), and cell iframes sized to their content.
(function () {
  'use strict';
  const frames = [...document.querySelectorAll('iframe.cell')];

  // Not persisted: the lab never writes the reader's notebook theme.
  function applyTheme(mode) {
    const docs = [document, ...frames.map((f) => f.contentDocument).filter(Boolean)];
    for (const d of docs) {
      if (mode === 'dark') d.documentElement.removeAttribute('data-theme');
      else d.documentElement.dataset.theme = mode;
      d.dispatchEvent(new CustomEvent('mvtheme:change', { detail: { mode } }));
    }
    document.querySelectorAll('.theme button').forEach((b) => b.setAttribute('aria-pressed', String(b.dataset.mode === mode)));
  }
  let mode = 'dark';
  document.querySelectorAll('.theme button').forEach((b) => b.addEventListener('click', () => { mode = b.dataset.mode; applyTheme(mode); }));

  // Same origin, so the page can read each cell's height and follow it as the cell changes.
  function attach(f) {
    {
      const d = f.contentDocument;
      // The body's own height: the document's scrollHeight never drops below the iframe's height, so it only grows.
      const fit = () => { f.style.height = Math.ceil(d.body.getBoundingClientRect().height) + 'px'; };
      new ResizeObserver(fit).observe(d.body);
      fit();
      if (mode !== 'dark') applyTheme(mode);
    }
  }
  // A cell can finish loading before this script runs.
  for (const f of frames) {
    f.addEventListener('load', () => attach(f));
    if (f.contentDocument && f.contentDocument.readyState === 'complete' && f.contentDocument.body) attach(f);
  }
})();
