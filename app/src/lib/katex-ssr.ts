// ABOUTME: Typesets `$…$`, `$$…$$`, `\(…\)` and `\[…\]` in an HTML string at build time, by running KaTeX's own
// ABOUTME: auto-render over a jsdom copy, so the result matches what the legacy page's runtime pass would produce.
import { JSDOM } from 'jsdom';
import renderMathInElement from 'katex/contrib/auto-render';
import { unnestTokenElements } from '../../../scripts/lib/mathml-tokens.mjs';

// The same options as the template's runtime loader (scripts/lib/topic-shell.mjs).
const DELIMITERS = [
  { left: '$$', right: '$$', display: true },
  { left: '$', right: '$', display: false },
  { left: '\\(', right: '\\)', display: false },
  { left: '\\[', right: '\\]', display: true },
];

export function typesetHtml(html: string, macros: Record<string, string>): string {
  const dom = new JSDOM(`<!doctype html><body>${html}</body>`);
  // auto-render reads the globals `document` (to build nodes) and `Node`
  // (for node-type constants); they point at the jsdom copy for this call.
  const g = globalThis as Record<string, unknown>;
  const previous = { document: g.document, Node: g.Node };
  g.document = dom.window.document;
  g.Node = dom.window.Node;
  try {
    renderMathInElement(dom.window.document.body, {
      delimiters: DELIMITERS,
      throwOnError: false,
      strict: (code: string) => (code === 'unicodeTextInMathMode' ? 'ignore' : 'warn'),
      // KaTeX writes \gdef definitions into the macros object it is given; a
      // copy keeps them from leaking into the caller's table.
      macros: { ...macros },
    });
    // KaTeX nests elements inside some MathML token elements (`\varprojlim`,
    // `\bmod`, …). The DOM it built here holds them; the reader's browser,
    // parsing this HTML, would move them out of MathML.
    return unnestTokenElements(dom.window.document.body.innerHTML);
  } finally {
    g.document = previous.document;
    g.Node = previous.Node;
    dom.window.close();
  }
}
