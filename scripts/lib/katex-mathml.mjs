// ABOUTME: Renders a formula with the pinned KaTeX and reports a formula KaTeX cannot typeset, a MathML script, accent,
// ABOUTME: fraction or root element with the wrong number of children, or a token element an HTML parser would break.
//
// Parse errors: the pages typeset with throwOnError:false, under which an
// undefined control sequence (`\dddot`, `\mbox`, a page macro the page never
// declared) is not a `.katex-error` badge but its own name drawn in red inside
// an otherwise rendered formula. Rendering with throwOnError:true here is the
// one check that sees every such formula, wherever it lives.
//
// The known cause is a KaTeX bug (in 0.16.11 and still in 0.19.1): when an
// operator name is the whole of a subscript, superscript or accent body
// (`\lambda_{\max}`, `x^{\dim}`, `\widehat{\deg}`, `\overline{\operatorname{conv}}`,
// a macro that expands to `\operatorname{…}`), KaTeX writes the operator's
// <mi> and its U+2061 FUNCTION APPLICATION <mo> as two separate children, so
// <msub> gets three. The visible HTML is unaffected; the MathML a screen
// reader gets is broken, and Firefox logs "Incorrect number of children".
//
// Token nesting: KaTeX writes a few constructs (`\varprojlim`, `\bmod`,
// `\stackrel`, …) with elements inside a token element, which an HTML parser
// moves out of MathML when the page is typeset at build time. The formula is
// checked as the app ships it, after lib/mathml-tokens.mjs renames such a
// token to <mrow>; any nesting left is a construct that rewrite misses.
//
// The check walks KaTeX's MathML string with a tag scanner rather than a DOM:
// KaTeX's markup is regular (escaped text, no comments, `/>` for empty
// elements), and a DOM parse per formula is what made the first version slow.

import katex from 'katex';
import { loadTopicContent } from './json-block-writer.mjs';
import { extractSpans } from './math-spans.mjs';
import { forEachMathString } from './math-strings.mjs';
import { nestedTokens, unnestTokenElements } from './mathml-tokens.mjs';
import { KATEX_MACROS, decodeEntities, topicMacros } from './topic-shell.mjs';

const ARITY = { msub: 2, msup: 2, msubsup: 3, munder: 2, mover: 2, munderover: 3, mfrac: 2, mroot: 2 };
const TAG_RE = /<(\/?)([a-zA-Z][\w-]*)[^>]*?(\/?)>/g;
const FUNCTION_APPLICATION = '\u2061';

/**
 * Returns null if KaTeX cannot parse `tex` (katexParseError says why), else
 * an array of { element, children, expected, operator } — operator is the
 * operator name written as a whole script/accent body, when that is the
 * cause, so the message can name the rewrite (`\mathrm{<operator>}`).
 */
export function mathmlArityErrors(tex, options) {
  const { parseError, arity } = analyse(tex, options);
  return parseError ? null : arity;
}

/**
 * Null if KaTeX cannot parse `tex`, else `parent>child` for every element
 * still inside a token element after unnestTokenElements (lib/mathml-tokens.mjs):
 * empty unless KaTeX writes a nesting the rewrite does not handle.
 */
export function tokenNestingErrors(tex, options) {
  const { parseError, nesting } = analyse(tex, options);
  return parseError ? null : nesting;
}

/** KaTeX's message for why it cannot typeset `tex`, or null if it can. */
export function katexParseError(tex, options) {
  return analyse(tex, options).parseError;
}

function analyse(tex, { macros = {}, displayMode = false } = {}) {
  let markup;
  try {
    // A fresh macros copy: KaTeX writes \gdef/\global definitions into it.
    // Rewritten as the build-time typesetting rewrites it, so the gate checks
    // the MathML a page built by the app ships.
    markup = unnestTokenElements(katex.renderToString(tex, {
      output: 'mathml', displayMode, throwOnError: true, strict: 'ignore', macros: { ...macros },
    }));
  } catch (e) {
    return { parseError: String(e.message).replace(/^KaTeX parse error: /, '').replace(/ at position \d+:[\s\S]*$/, ''), arity: null, nesting: null };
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
  return { parseError: null, arity: found, nesting: nestedTokens(markup) };
}

function rewriteFor(errors) {
  const advice = errors.map((e) => (e.operator
    ? `write \\mathrm{${e.operator}} for the operator name ${e.operator}`
    : `<${e.element}> has ${e.children} children, expected ${e.expected}`));
  return [...new Set(advice)].join('; ');
}

/**
 * Check every typeset formula (lib/math-strings.mjs) with the macros it is
 * typeset with: its page's, except quiz strings, which js/quiz.js typesets
 * with none. Returns [{ file, path, open, tex, close, rewrite }], one per
 * formula KaTeX cannot typeset (rewrite names KaTeX's reason) or malformed
 * formula occurrence (also `errors`, the arity findings). Results are cached
 * per (macros, display mode, formula): the corpus repeats most of its
 * formulas many times over.
 */
export function checkMathStrings(model, repoRoot) {
  const pages = new Map(); // topic (or '' for capstones, 'quiz:' for quizzes) → { macros, cache }
  const pageFor = (kind, topic) => {
    const key = kind === 'quiz' ? 'quiz:' : topic || '';
    if (!pages.has(key)) {
      let macros = kind === 'quiz' ? {} : KATEX_MACROS;
      if (topic && kind !== 'quiz') { try { macros = topicMacros(loadTopicContent(topic, repoRoot)); } catch { /* no content file */ } }
      pages.set(key, { macros, cache: new Map() });
    }
    return pages.get(key);
  };
  const findings = [];
  forEachMathString(model, repoRoot, ({ kind, topic, file, path, text }) => {
    const page = pageFor(kind, topic);
    // The browser hands auto-render decoded text, so `&lt;` inside a formula
    // reaches KaTeX as `<`.
    for (const span of extractSpans(decodeEntities(text)).spans) {
      const displayMode = span.open === '$$' || span.open === '\\[';
      const key = (displayMode ? 'D' : 'I') + span.body;
      let result = page.cache.get(key);
      if (result === undefined) {
        result = analyse(span.body, { macros: page.macros, displayMode });
        page.cache.set(key, result);
      }
      const where = { file, path, open: span.open, tex: span.body.trim(), close: span.close };
      if (result.parseError) findings.push({ ...where, rewrite: `KaTeX cannot typeset it: ${result.parseError}` });
      else if (result.arity.length) findings.push({ ...where, errors: result.arity, rewrite: rewriteFor(result.arity) });
      else if (result.nesting.length) {
        findings.push({ ...where, nesting: result.nesting,
          rewrite: `token element holds an element (${[...new Set(result.nesting)].join(', ')}), which HTML parsing moves out of MathML: `
            + 'extend unnestTokenElements in scripts/lib/mathml-tokens.mjs' });
      }
    }
  });
  return findings;
}
