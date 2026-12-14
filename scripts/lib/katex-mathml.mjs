// ABOUTME: Renders a formula with the pinned KaTeX and reports every MathML script, accent, fraction or root
// ABOUTME: element with the wrong number of children, which Firefox logs as invalid markup and Chromium ignores.
//
// The known cause is a KaTeX bug (in 0.16.11 and still in 0.19.1): when an
// operator name is the whole of a subscript, superscript or accent body
// (`\lambda_{\max}`, `x^{\dim}`, `\widehat{\deg}`, `\overline{\operatorname{conv}}`,
// a macro that expands to `\operatorname{…}`), KaTeX writes the operator's
// <mi> and its U+2061 FUNCTION APPLICATION <mo> as two separate children, so
// <msub> gets three. The visible HTML is unaffected; the MathML a screen
// reader gets is broken, and Firefox logs "Incorrect number of children".
//
// The check walks KaTeX's MathML string with a tag scanner rather than a DOM:
// KaTeX's markup is regular (escaped text, no comments, `/>` for empty
// elements), and a DOM parse per formula is what made the first version slow.

import katex from 'katex';
import { loadTopicContent } from './json-block-writer.mjs';
import { extractSpans } from './math-spans.mjs';
import { forEachMathString } from './math-strings.mjs';
import { KATEX_MACROS, decodeEntities, topicMacros } from './topic-shell.mjs';

const ARITY = { msub: 2, msup: 2, msubsup: 3, munder: 2, mover: 2, munderover: 3, mfrac: 2, mroot: 2 };
const TAG_RE = /<(\/?)([a-zA-Z][\w-]*)[^>]*?(\/?)>/g;
const FUNCTION_APPLICATION = '\u2061';

/**
 * Returns null if KaTeX cannot parse `tex` (other gates own parse errors),
 * else an array of { element, children, expected, operator } — operator is
 * the operator name written as a whole script/accent body, when that is the
 * cause, so the message can name the rewrite (`\mathrm{<operator>}`).
 */
export function mathmlArityErrors(tex, { macros = {}, displayMode = false } = {}) {
  let markup;
  try {
    // A fresh macros copy: KaTeX writes \gdef/\global definitions into it.
    markup = katex.renderToString(tex, {
      output: 'mathml', displayMode, throwOnError: true, strict: 'ignore', macros: { ...macros },
    });
  } catch {
    return null;
  }
  const found = [];
  const stack = [];
  TAG_RE.lastIndex = 0;
  let m;
  while ((m = TAG_RE.exec(markup))) {
    const [, closing, name, selfClosing] = m;
    if (closing) {
      const frame = stack.pop();
      const expected = ARITY[frame.name];
      if (expected !== undefined && frame.children !== expected) {
        const body = markup.slice(frame.start, m.index);
        const op = body.match(new RegExp(`<mi\\b[^>]*>([^<]+)</mi><mo>${FUNCTION_APPLICATION}</mo>`));
        found.push({ element: frame.name, children: frame.children, expected, operator: op ? op[1] : null });
      }
      continue;
    }
    if (stack.length) stack[stack.length - 1].children++;
    if (!selfClosing) stack.push({ name, children: 0, start: TAG_RE.lastIndex });
  }
  return found;
}

function rewriteFor(errors) {
  const advice = errors.map((e) => (e.operator
    ? `write \\mathrm{${e.operator}} for the operator name ${e.operator}`
    : `<${e.element}> has ${e.children} children, expected ${e.expected}`));
  return [...new Set(advice)].join('; ');
}

/**
 * Check every typeset formula (lib/math-strings.mjs) with its page's macros.
 * Returns [{ file, path, open, tex, close, errors, rewrite }], one per malformed formula
 * occurrence. Results are cached per (page macros, display mode, formula):
 * the corpus repeats most of its formulas many times over.
 */
export function checkMathStrings(model, repoRoot) {
  const pages = new Map(); // topic (or '' for capstones) → { macros, cache }
  const pageFor = (topic) => {
    const key = topic || '';
    if (!pages.has(key)) {
      let macros = KATEX_MACROS;
      if (topic) { try { macros = topicMacros(loadTopicContent(topic, repoRoot)); } catch { /* no content file */ } }
      pages.set(key, { macros, cache: new Map() });
    }
    return pages.get(key);
  };
  const findings = [];
  forEachMathString(model, repoRoot, ({ topic, file, path, text }) => {
    const page = pageFor(topic);
    // The browser hands auto-render decoded text, so `&lt;` inside a formula
    // reaches KaTeX as `<`.
    for (const span of extractSpans(decodeEntities(text)).spans) {
      const displayMode = span.open === '$$' || span.open === '\\[';
      const key = (displayMode ? 'D' : 'I') + span.body;
      let errors = page.cache.get(key);
      if (errors === undefined) {
        errors = mathmlArityErrors(span.body, { macros: page.macros, displayMode }) || [];
        page.cache.set(key, errors);
      }
      if (errors.length) findings.push({ file, path, open: span.open, tex: span.body.trim(), close: span.close, errors, rewrite: rewriteFor(errors) });
    }
  });
  return findings;
}
