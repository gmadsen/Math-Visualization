#!/usr/bin/env node
// ABOUTME: Gate on the KaTeX mistakes that still typeset: unclosed delimiters, empty formulas, doubled backslashes in
// ABOUTME: quizzes/, concepts/ and content/, and scripts that ask KaTeX to typeset inside an <svg>, which it skips.
//
// Whether KaTeX can typeset a formula at all (braces, environments, a stray
// `&`, an undefined command) is validate-katex-mathml.mjs's gate: it renders
// every formula with the pinned KaTeX and the macros the page gives it. This
// one covers what that render cannot see, because no formula is extracted or
// the wrong one renders without complaint:
//
//   - Unclosed or orphaned delimiters: a `$` with no partner, `\(` without
//     `\)`. No formula is found, and the reader sees raw TeX.
//   - Empty formulas: `$ $`, `\(\)`. KaTeX renders nothing.
//   - A doubled backslash before a letter: a line break, then plain text.
//   - `renderMathInElement(svg, …)`: KaTeX does not descend into <svg>.
//
// Walks every string scripts/lib/math-strings.mjs lists (quiz tiers, concept
// and capstone blurbs, content markup and widget params), then the scripts in
// content/ and the widget renderers for the last check.
//
// Output: `<file>:<path.to.field> → <what is wrong>`, sorted by file. Exits 1
// on any finding.

import { readFileSync, readdirSync } from 'node:fs';
import { dirname, resolve, join } from 'node:path';
import { fileURLToPath } from 'node:url';
import { loadContentModel } from './lib/content-model.mjs';
import { loadTopicContent } from './lib/json-block-writer.mjs';
import { extractSpans } from './lib/math-spans.mjs';
import { forEachMathString } from './lib/math-strings.mjs';

const repoRoot = resolve(dirname(fileURLToPath(import.meta.url)), '..');

const errors = []; // [{ file, path, msg }]

// ─────────────────────────────────────────────────────────────────────────
// Doubled-backslash JSON-escape bug.
//
// A `content/<topic>.json` `type:"raw"` HTML block is JSON-decoded ONCE before
// it reaches the browser, so a single-backslash macro must be authored as `\\`
// in the JSON source (e.g. `$\\mathcal{K}$` → decodes to `$\mathcal{K}$`). If
// an author writes a *doubled* backslash (`$\\\\mathcal{K}$`), it decodes to
// `$\\mathcal{K}$` — and KaTeX reads that leading `\\` as a line-break
// primitive followed by the plain text "mathcal", silently mangling the math
// under `throwOnError:false`. This is exactly the regression PR #209 shipped
// in 5 places that only the multi-agent review caught (issue #210).
//
// After JSON decode, the bug shows as `\\` immediately followed by a letter.
// We deliberately SKIP any span containing a `\begin{…}` environment, because
// there `\\` is a legitimate row separator that is routinely followed by the
// next cell's letter (`\begin{pmatrix}a&b\\c&d\end{pmatrix}`) — flagging those
// would be ~19 corpus-wide false positives. Bare `\\` followed by whitespace,
// `&`, brace, or end (a real line break) is also fine.
const DOUBLED_BACKSLASH = /\\\\[a-zA-Z]/;

function checkDoubledBackslash(body) {
  if (/\\begin\{/.test(body)) return null; // matrix/aligned/cases — `\\` is a row break
  const m = DOUBLED_BACKSLASH.exec(body);
  if (!m) return null;
  return `doubled backslash "\\\\${m[0].slice(2)}" — likely a JSON double-escape ` +
    `(author wrote \\\\ where one backslash was meant); KaTeX reads it as a ` +
    `line break + plain text. Use a single backslash in the JSON source.`;
}

// ─────────────────────────────────────────────────────────────────────────
// Walk every typeset string (lib/math-strings.mjs owns where they live).

const model = await loadContentModel();

forEachMathString(model, repoRoot, ({ file, path, text }) => {
  const { spans, errors: delimiterErrors } = extractSpans(text);
  for (const msg of delimiterErrors) errors.push({ file, path, msg });
  for (const { open, close, body } of spans) {
    if (body.trim() === '') { errors.push({ file, path, msg: `empty math span ${open}${close}` }); continue; }
    const msg = checkDoubledBackslash(body);
    if (msg) errors.push({ file, path, msg: `${open}…${close}: ${msg}` });
  }
});

// Dead `renderMathInElement(<svg>, …)` calls (issue #203): KaTeX's
// auto-render extension explicitly does NOT descend into SVG subtrees, so any
// `renderMathInElement` whose target is an SVG element is dead code — the
// author expected `$…$` inside SVG `<text>` to typeset, but it never does and
// the raw source leaks on screen. This is a silent render-time KaTeX failure,
// which no formula-by-formula check can see. The fix is to Unicode-ize
// the SVG labels (the #201/#202 pattern) or wrap the math in `<foreignObject>`.
//
// Detection is deliberately conservative: a target identifier is treated as an
// SVG element only when, within the SAME code string, it is named `svg` (the
// page-global `SVG()` helper's conventional sink) or assigned from
// `createElementNS(…)` / the `SVG(…)` helper. Targets resolved via
// `getElementById` / `querySelector` / `$('#…')` / `createElement` are HTML
// containers where `renderMathInElement` works correctly and are never flagged
// — that keeps the corpus's many legitimate `renderMathInElement(out, …)`
// readout calls clean. Known blind spot (accepted): a node made with plain
// `createElement(…)` and then `appendChild`-ed into an SVG root isn't tracked
// across that data flow, so it would slip through — but no such case exists in
// the corpus, and the documented dead-call shape is the named/`createElementNS`
// one this catches.
function svgTargetInString(code, name) {
  if (name === 'svg') return true;
  const ns = new RegExp(`\\b(?:const|let|var)?\\s*${name}\\s*=\\s*[^;]*createElementNS\\s*\\(`);
  const helper = new RegExp(`\\b(?:const|let|var)?\\s*${name}\\s*=\\s*SVG\\s*\\(`);
  return ns.test(code) || helper.test(code);
}
function scanDeadSvgKatex(node, rel, path) {
  if (Array.isArray(node)) {
    node.forEach((v, i) => scanDeadSvgKatex(v, rel, `${path}[${i}]`));
  } else if (typeof node === 'string') {
    const re = /renderMathInElement\s*\(\s*([A-Za-z_$][\w$]*)/g;
    let m;
    while ((m = re.exec(node))) {
      const arg = m[1];
      if (arg === 'document' || arg === 'body') continue;
      if (svgTargetInString(node, arg)) {
        errors.push({
          file: rel,
          path,
          msg: `dead renderMathInElement(${arg}, …) — KaTeX does not descend into SVG, so $…$ in SVG <text> never renders. Unicode-ize the labels or use <foreignObject>.`,
        });
      }
    }
  } else if (node && typeof node === 'object') {
    for (const [k, v] of Object.entries(node)) {
      scanDeadSvgKatex(v, rel, path ? `${path}.${k}` : k);
    }
  }
}

// Content (issue #210): the structured `content/<topic>.json` source was
// walked above for structural + doubled-backslash issues; here only for dead
// SVG typesetting in its scripts.
let contentTopics = 0;
for (const topicId of model.topicIds) {
  let doc;
  try { doc = loadTopicContent(topicId, repoRoot); } catch { continue; }
  if (!doc) continue;
  contentTopics++;
  scanDeadSvgKatex(doc, `content/${topicId}.json`, '');
}

// Registry-widget renderers (Codex review on #203): a `type:"widget"` block in
// content/*.json carries only `{slug, params}` — the executable script is
// produced later by `renderScript(params)` in `widgets/<slug>/index.mjs`, so a
// dead renderMathInElement(svg, …) authored there never appears in `doc` and
// would slip past the content scan above. Scan the renderer sources directly
// (same source-text heuristic) so the registry-backed path is covered too.
const widgetsDir = resolve(repoRoot, 'widgets');
let widgetRenderers = 0;
const widgetSources = [];
try {
  for (const slug of readdirSync(widgetsDir)) {
    const idx = join(widgetsDir, slug, 'index.mjs');
    try { widgetSources.push([`widgets/${slug}/index.mjs`, readFileSync(idx, 'utf8')]); } catch { /* no index.mjs (e.g. _shared dir handled below) */ }
  }
  const sharedDir = join(widgetsDir, '_shared');
  try {
    for (const f of readdirSync(sharedDir)) {
      if (f.endsWith('.mjs')) widgetSources.push([`widgets/_shared/${f}`, readFileSync(join(sharedDir, f), 'utf8')]);
    }
  } catch { /* no _shared dir */ }
} catch { /* no widgets dir */ }
for (const [rel, src] of widgetSources) {
  widgetRenderers++;
  scanDeadSvgKatex(src, rel, '');
}

// ─────────────────────────────────────────────────────────────────────────
// Report.

const key = (e) => `${e.file}\0${e.path}`;
errors.sort((a, b) => (key(a) < key(b) ? -1 : key(a) > key(b) ? 1 : 0));

const scope = `quizzes/, concepts/, ${contentTopics} content/*.json and ${widgetRenderers} widget renderers`;
if (errors.length === 0) {
  console.log(`validate-katex: OK, no unclosed, empty or double-escaped formulas and no typesetting inside <svg> in ${scope}.`);
  process.exit(0);
}
for (const { file, path, msg } of errors) console.log(`  - ${file}:${path} → ${msg}`);
console.log(`validate-katex: FAIL, ${errors.length} finding(s) in ${scope}.`);
process.exit(1);
