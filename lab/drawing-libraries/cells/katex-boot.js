// ABOUTME: Typesets $…$ in a cell with the vendored KaTeX and the notebook's shared macros, as the topic-page
// ABOUTME: template does (scripts/lib/topic-shell.mjs), so no cell asks a CDN for KaTeX.
window.MVKatexMacros = { '\\Spec': '\\operatorname{Spec}', '\\Gal': '\\operatorname{Gal}', '\\Hom': '\\operatorname{Hom}',
  '\\tr': '\\operatorname{tr}', '\\ad': '\\operatorname{ad}', '\\ind': '\\operatorname{ind}' };
document.addEventListener('DOMContentLoaded', () => {
  renderMathInElement(document.body, {
    delimiters: [{ left: '$$', right: '$$', display: true }, { left: '$', right: '$', display: false },
      { left: '\\(', right: '\\)', display: false }, { left: '\\[', right: '\\]', display: true }],
    throwOnError: false, strict: (c) => (c === 'unicodeTextInMathMode' ? 'ignore' : 'warn'), macros: window.MVKatexMacros,
  });
});
