#!/usr/bin/env node
// ABOUTME: Gate: renders every formula in content/, quizzes/ and concepts/ with the pinned KaTeX and the page's
// ABOUTME: macros, and fails on a formula KaTeX cannot typeset or MathML with the wrong number of children or nesting.
//
// Why, parse errors: the pages typeset with throwOnError:false, so an
// undefined command (`\dddot`, an undeclared page macro) shows as its name in
// red inside the formula, not as the `.katex-error` badge the browser test
// counts. Quiz strings are checked with their page's macros, as js/quiz.js renders them.
//
// Why, arity: Firefox (the reader's browser) rejects what Chromium tolerates. A
// KaTeX bug writes an operator name that is the whole of a subscript,
// superscript or accent (`\lambda_{\max}`, `\widehat{\deg}`, `G^{\ad}`) as
// three children of a two-child element; Firefox logs "Invalid markup:
// Incorrect number of children" on every such formula, and the MathML a
// screen reader gets is broken. The rewrite is `\mathrm{max}`, which renders
// identically. See scripts/lib/katex-mathml.mjs.
//
// Why, token nesting: a page typeset at build time (the app) is parsed as
// HTML, and an element KaTeX puts inside <mi>/<mo>/… lands outside MathML.
// The app rewrites those (scripts/lib/mathml-tokens.mjs); this fails on any
// formula the rewrite leaves nested, so a new construct is caught here.
//
// The browser test only sees what a page renders at load; this covers widget
// params and the hard and expert quiz tiers too (scripts/lib/math-strings.mjs
// is the shared list of where formulas live). Formulas a widget script builds
// at runtime are not covered.

import { dirname, resolve } from 'node:path';
import { fileURLToPath } from 'node:url';
import { loadContentModel } from './lib/content-model.mjs';
import { checkMathStrings } from './lib/katex-mathml.mjs';

const repoRoot = resolve(dirname(fileURLToPath(import.meta.url)), '..');
const started = Date.now();
const findings = checkMathStrings(await loadContentModel(), repoRoot);
const seconds = ((Date.now() - started) / 1000).toFixed(1);

if (findings.length === 0) {
  console.log(`validate-katex-mathml: OK, every formula typesets, no malformed or nested MathML (${seconds} s).`);
  process.exit(0);
}
for (const f of findings) {
  console.log(`  - ${f.file}:${f.path}\n      ${f.open}${f.tex}${f.close}\n      → ${f.rewrite}`);
}
const files = new Set(findings.map((f) => f.file)).size;
console.log(`validate-katex-mathml: FAIL, ${findings.length} formula(s) KaTeX cannot typeset or writes as malformed MathML ` +
  `in ${files} file(s) (${seconds} s). Fix each as the arrow says.`);
process.exit(1);
