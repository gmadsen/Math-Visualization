#!/usr/bin/env node
// Structural validator for KaTeX math spans in quiz and concept JSON.
//
// Catches the common authoring mistakes that otherwise surface only at render
// time (silent KaTeX error boxes on the live page):
//
//   - Unbalanced delimiters: orphan `$`, `$$`, `\(…)` without close, `\[…]`
//     without close, or overlapping / interleaved pairs.
//   - Unbalanced braces inside a math span: unequal `{` / `}` counts (after
//     stripping escaped `\{` and `\}`).
//   - Unbalanced environments: every `\begin{foo}` needs a matching
//     `\end{foo}` inside the same span.
//   - Empty spans: `$$`, `\(\)`, `\[\]`, `$$  $$` (usually editor artifacts).
//     Warnings only.
//   - Heuristics for a couple of very common typos (stray `&` outside an
//     aligned env; `\sqrt` with no argument).
//   - Macro-aware warning pass: tokenizes each math span for `\<letters>`
//     usages, classifies them against a large whitelist of KaTeX built-ins
//     (plus the macros the page template defines — KATEX_MACROS in
//     scripts/lib/topic-shell.mjs — and the page's own `katexMacros`), and
//     emits WARNINGS for unknown macros. These
//     warnings do NOT gate the exit code — they're advisory only, meant to
//     surface typos (`\foozlez`) or macros KaTeX doesn't ship without a
//     matching `macros:` config.
//
// This is NOT a KaTeX parser — that would pull in the `katex` npm package
// and break the project's "runs from stock node, zero deps" rule. Instead
// we catch the ~80% of failures that are structural, which is by far the
// noisiest class in practice. Whether KaTeX can typeset a formula at all
// (an undefined command such as `\dddot`) is validate-katex-mathml.mjs's gate,
// which renders every formula with the pinned KaTeX.
//
// Walks every typeset string scripts/lib/math-strings.mjs lists (quiz tiers,
// concept and capstone blurbs, content markup and widget params):
//   - quizzes, concepts, capstones → all checks below.
//   - content/*.json markup (issue #210):
//     structural checks + the doubled-backslash JSON-escape gate. The
//     macro-warning pass is intentionally NOT run on content prose (it is
//     dense with page-local macros the global whitelist can't see — see
//     validateContentString / issue #196).
//
// Output format: `<file>:<path.to.field> → <error description>`, sorted by
// file. Prints a final count. Exit 1 if any errors, 0 clean. Warnings print
// but do not affect exit code.
//
// Zero dependencies: regex + string checks, runs from stock node.

import { readFileSync, readdirSync } from 'node:fs';
import { dirname, resolve, join } from 'node:path';
import { fileURLToPath } from 'node:url';
import { loadContentModel } from './lib/content-model.mjs';
import { loadTopicContent } from './lib/json-block-writer.mjs';
import { escapedAt, extractSpans } from './lib/math-spans.mjs';
import { forEachMathString } from './lib/math-strings.mjs';
import { KATEX_MACROS as SHELL_KATEX_MACROS, topicMacros as pageMacros } from './lib/topic-shell.mjs';

const repoRoot = resolve(dirname(fileURLToPath(import.meta.url)), '..');

// --strict promotes the one advisory class that is a *demonstrable* render bug
// — an unknown macro in a QUIZ string — to a gating error. js/quiz.js typesets
// quiz DOM with `renderMathInElement(el, {throwOnError:false})` and passes NO
// page macros, so a quiz using e.g. `$\GL$` renders raw red error text on every
// page (issue: the quiz-macro leak). Quiz strings must be self-contained
// (global KaTeX built-ins only). Concept/content prose stays advisory because
// it IS resolved against the owning page's declared macros. If --strict ever
// false-positives on a real KaTeX built-in the whitelist lacks (as \dashrightarrow
// did before it was added), the fix is one line: add the name to KATEX_MACROS.
//
// The 6 grandfathered project macros in USER_MACROS (\Spec \Gal \Hom \tr \ad
// \ind) are page-local too, so isKnownMacro() does NOT treat them as known in
// quiz context (see below) — quizzes must expand them inline, and the gate
// catches a regression. They stay "known" for concept/content prose, which is
// resolved against the owning page's loader.
const STRICT = process.argv.includes('--strict');

// True only while walking quiz strings (the global-render, no-page-macro
// surface). Gates the unknown-macro check under --strict.
let quizContext = false;

const errors = [];   // [{ file, path, msg }]
const warnings = []; // [{ file, path, msg }]

// Math span extraction (`escapedAt`, `extractSpans`, and the `findDelimClose`
// helper `extractSpans` calls internally) lives in ./lib/math-spans.mjs so
// audits share one extractor — the two names used here are imported above.

// ─────────────────────────────────────────────────────────────────────────
// Per-span structural checks.

function checkBraces(body) {
  // Count `{` and `}` but ignore escaped `\{` and `\}`.
  let open = 0, close = 0;
  for (let i = 0; i < body.length; i++) {
    const c = body[i];
    if (c === '{' && !escapedAt(body, i)) open++;
    else if (c === '}' && !escapedAt(body, i)) close++;
  }
  if (open !== close) {
    return `unbalanced braces inside ${body.length > 50 ? body.slice(0, 47) + '…' : body} ({=${open}, }=${close})`;
  }
  return null;
}

function checkEnvironments(body) {
  const openRe = /\\begin\{([a-zA-Z*]+)\}/g;
  const closeRe = /\\end\{([a-zA-Z*]+)\}/g;
  const stack = [];
  const unmatchedClose = [];
  // Walk tokens in order. We merge both regexes by stepping through the
  // string and matching whichever comes first. Simplest: build a combined
  // array sorted by index.
  const tokens = [];
  let m;
  while ((m = openRe.exec(body))) tokens.push({ at: m.index, kind: 'begin', name: m[1] });
  while ((m = closeRe.exec(body))) tokens.push({ at: m.index, kind: 'end', name: m[1] });
  tokens.sort((a, b) => a.at - b.at);
  for (const t of tokens) {
    if (t.kind === 'begin') stack.push(t.name);
    else {
      if (stack.length === 0) { unmatchedClose.push(t.name); continue; }
      const top = stack.pop();
      if (top !== t.name) {
        return `mismatched environment: \\begin{${top}} closed by \\end{${t.name}}`;
      }
    }
  }
  if (stack.length > 0) {
    return `unclosed environment \\begin{${stack[stack.length - 1]}} (no matching \\end)`;
  }
  if (unmatchedClose.length > 0) {
    return `orphan \\end{${unmatchedClose[0]}} (no matching \\begin)`;
  }
  return null;
}

function checkEmpty(span) {
  if (span.body.trim() === '') {
    return `empty math span ${span.open}${span.close}`;
  }
  return null;
}

function checkTypoHeuristics(body) {
  // \sqrt with no argument. Valid forms include `\sqrt{…}`, `\sqrt[n]{…}`,
  // `\sqrt 3` (single-token arg after whitespace), or `\sqrt3`. So we only
  // flag `\sqrt` followed immediately by end-of-span or a closing-ish token.
  const sqrtRe = /\\sqrt(?![a-zA-Z])(?=\s*$|\s*[)\]}])/g;
  const m = sqrtRe.exec(body);
  if (m) {
    return `suspicious \\sqrt with no argument at offset ${m.index}`;
  }
  // stray `&` outside an aligned/matrix/cases env. Cheap check: if there is
  // any `&` (not escaped) and no \begin{align|aligned|array|matrix|pmatrix|
  // bmatrix|cases|smallmatrix|split|gathered} in the span, flag it.
  let hasAmp = false;
  for (let i = 0; i < body.length; i++) {
    if (body[i] === '&' && !escapedAt(body, i)) { hasAmp = true; break; }
  }
  if (hasAmp && !/\\begin\{(align\*?|aligned|alignat\*?|array|matrix|pmatrix|bmatrix|Bmatrix|vmatrix|Vmatrix|smallmatrix|cases|split|gathered|eqnarray\*?)\}/.test(body)) {
    return `stray '&' outside an aligned/matrix/cases environment`;
  }
  return null;
}

// ─────────────────────────────────────────────────────────────────────────
// Macro-aware warning pass.
//
// Tokenizes each math span for `\<letters>` uses and emits a warning for any
// macro name that is neither a KaTeX built-in nor a macro the page's KaTeX
// loader defines (topic-shell.mjs's KATEX_MACROS plus the topic's own
// `katexMacros`), so adding a macro there propagates here automatically.
//
// The whitelist is deliberately generous. False negatives (letting a real
// typo through) are cheap; false positives (nagging about legitimate KaTeX
// macros) train authors to ignore the warnings. When in doubt, include.
//
// The whitelist draws from KaTeX's documented "Supported Functions" list
// (https://katex.org/docs/supported), de-duplicated and normalized.

// The macros every topic page's KaTeX loader defines (scripts/lib/topic-shell.mjs).
const USER_MACROS = new Set(Object.keys(SHELL_KATEX_MACROS).map((m) => m.slice(1)));

const KATEX_MACROS = new Set([
  // Greek lowercase
  'alpha', 'beta', 'gamma', 'delta', 'epsilon', 'varepsilon', 'zeta', 'eta',
  'theta', 'vartheta', 'iota', 'kappa', 'varkappa', 'lambda', 'mu', 'nu',
  'xi', 'omicron', 'pi', 'varpi', 'rho', 'varrho', 'sigma', 'varsigma',
  'tau', 'upsilon', 'phi', 'varphi', 'chi', 'psi', 'omega', 'digamma',
  // Greek uppercase
  'Alpha', 'Beta', 'Gamma', 'Delta', 'Epsilon', 'Zeta', 'Eta', 'Theta',
  'Iota', 'Kappa', 'Lambda', 'Mu', 'Nu', 'Xi', 'Omicron', 'Pi', 'Rho',
  'Sigma', 'Tau', 'Upsilon', 'Phi', 'Chi', 'Psi', 'Omega',
  'varGamma', 'varDelta', 'varTheta', 'varLambda', 'varXi', 'varPi',
  'varSigma', 'varUpsilon', 'varPhi', 'varPsi', 'varOmega',
  // Font and style
  'mathbb', 'mathbf', 'mathbfit', 'mathcal', 'mathfrak', 'mathit',
  'mathnormal', 'mathrm', 'mathscr', 'mathsf', 'mathsfit', 'mathtt',
  'boldsymbol', 'bm', 'pmb', 'bold', 'Bbb', 'bbFont', 'frak',
  'textbf', 'textit', 'textmd', 'textnormal', 'textrm', 'textsf',
  'texttt', 'textup', 'emph', 'text', 'textsc', 'textcolor',
  'color', 'colorbox', 'fcolorbox',
  // Fractions and binoms
  'frac', 'dfrac', 'tfrac', 'cfrac', 'binom', 'dbinom', 'tbinom',
  'genfrac', 'over', 'atop', 'above', 'choose', 'brack', 'brace',
  // Roots
  'sqrt', 'surd',
  // Operators (large + functional-looking)
  'sum', 'prod', 'coprod', 'int', 'iint', 'iiint', 'iiiint', 'idotsint',
  'oint', 'oiint', 'oiiint', 'intop', 'smallint',
  'bigcap', 'bigcup', 'bigsqcup', 'bigsqcap', 'biguplus', 'bigvee',
  'bigwedge', 'bigoplus', 'bigotimes', 'bigodot',
  'lim', 'limsup', 'liminf', 'varliminf', 'varlimsup', 'varinjlim',
  'varprojlim', 'injlim', 'projlim',
  'sup', 'inf', 'max', 'min', 'arg', 'det', 'dim', 'ker', 'gcd', 'lcm',
  'exp', 'log', 'ln', 'lg', 'sin', 'cos', 'tan', 'cot', 'sec', 'csc',
  'sinh', 'cosh', 'tanh', 'coth', 'arcsin', 'arccos', 'arctan', 'arccot',
  'arcsec', 'arccsc', 'arsinh', 'arcosh', 'artanh',
  'deg', 'hom', 'Pr', 'mod', 'pmod', 'bmod', 'pod',
  'operatorname', 'operatornamewithlimits', 'DeclareMathOperator',
  // Accents (single-char)
  'hat', 'widehat', 'tilde', 'widetilde', 'bar', 'overline', 'underline',
  'vec', 'dot', 'ddot', 'breve', 'check', 'grave',
  'acute', 'mathring', 'overrightarrow', 'overleftarrow', 'overleftrightarrow',
  'underrightarrow', 'underleftarrow', 'underleftrightarrow',
  'overbrace', 'underbrace', 'overgroup', 'undergroup',
  'overbracket', 'underbracket', 'overparen', 'underparen',
  'overlinesegment', 'underlinesegment', 'utilde', 'widecheck',
  'overrightharpoon', 'overleftharpoon',
  // Arrows
  'to', 'gets', 'mapsto', 'longmapsto', 'hookrightarrow', 'hookleftarrow',
  'Rightarrow', 'Leftarrow', 'Leftrightarrow', 'leftrightarrow',
  'rightarrow', 'leftarrow', 'longrightarrow', 'longleftarrow',
  'longleftrightarrow', 'Longrightarrow', 'Longleftarrow', 'Longleftrightarrow',
  'twoheadrightarrow', 'twoheadleftarrow', 'leftharpoonup', 'leftharpoondown',
  'rightharpoonup', 'rightharpoondown', 'leftrightharpoons', 'rightleftharpoons',
  'nearrow', 'searrow', 'swarrow', 'nwarrow', 'uparrow', 'downarrow',
  'updownarrow', 'Uparrow', 'Downarrow', 'Updownarrow',
  'rightrightarrows', 'leftleftarrows', 'upuparrows', 'downdownarrows',
  'rightleftarrows', 'leftrightarrows', 'Lleftarrow', 'Rrightarrow',
  'rightarrowtail', 'leftarrowtail', 'looparrowright', 'looparrowleft',
  'curvearrowright', 'curvearrowleft', 'circlearrowright', 'circlearrowleft',
  'Lsh', 'Rsh', 'upharpoonright', 'upharpoonleft', 'downharpoonright',
  'downharpoonleft', 'rightsquigarrow', 'leadsto', 'restriction',
  'dashrightarrow', 'dashleftarrow',
  'xrightarrow', 'xleftarrow', 'xRightarrow', 'xLeftarrow',
  'xleftrightarrow', 'xLeftrightarrow', 'xhookrightarrow', 'xhookleftarrow',
  'xmapsto', 'xtofrom', 'xrightharpoonup', 'xrightharpoondown',
  'xleftharpoonup', 'xleftharpoondown', 'xrightleftharpoons',
  'xleftrightharpoons', 'xlongequal', 'xtwoheadrightarrow', 'xtwoheadleftarrow',
  'implies', 'impliedby', 'iff',
  // Binary operators
  'pm', 'mp', 'times', 'div', 'cdot', 'ast', 'star', 'circ', 'bullet',
  'oplus', 'ominus', 'otimes', 'oslash', 'odot', 'boxplus', 'boxminus',
  'boxtimes', 'boxdot', 'diamond', 'Diamond', 'triangle', 'bigtriangleup',
  'bigtriangledown', 'triangleleft', 'triangleright', 'lhd', 'rhd',
  'unlhd', 'unrhd', 'oslash', 'intercal', 'wedge', 'vee', 'barwedge',
  'veebar', 'doublebarwedge', 'curlyvee', 'curlywedge', 'sqcap', 'sqcup',
  'amalg', 'ddagger', 'dagger', 'setminus', 'smallsetminus', 'wr', 'Cap',
  'Cup', 'doublecap', 'doublecup', 'leftthreetimes', 'rightthreetimes',
  'ltimes', 'rtimes',
  'divideontimes',
  // Relations
  'leq', 'le', 'lt', 'geq', 'ge', 'gt', 'neq', 'ne', 'equiv', 'sim', 'simeq', 'approx',
  'cong', 'doteq', 'propto', 'asymp', 'bowtie', 'dashv', 'vdash', 'models',
  'perp', 'mid', 'nmid', 'parallel', 'nparallel', 'smile', 'frown',
  'sqsubset', 'sqsupset', 'sqsubseteq', 'sqsupseteq', 'subset', 'supset',
  'subseteq', 'supseteq', 'subsetneq', 'supsetneq', 'subseteqq',
  'supseteqq', 'subsetneqq', 'supsetneqq', 'nsubseteq', 'nsupseteq',
  'nsubseteqq', 'nsupseteqq', 'Subset', 'Supset', 'in', 'ni', 'notin',
  'owns', 'll', 'gg', 'lll', 'ggg', 'lessless', 'greatergreater',
  'prec', 'succ', 'preceq', 'succeq', 'precsim', 'succsim', 'precapprox',
  'succapprox', 'precneqq', 'succneqq', 'lesssim', 'gtrsim', 'lessapprox',
  'gtrapprox', 'lessgtr', 'gtrless', 'lesseqgtr', 'gtreqless',
  'lesseqqgtr', 'gtreqqless', 'lneq', 'gneq', 'lneqq', 'gneqq',
  'lnsim', 'gnsim', 'lnapprox', 'gnapprox', 'doteqdot', 'risingdotseq',
  'fallingdotseq', 'circeq', 'triangleq', 'eqcirc', 'bumpeq', 'Bumpeq',
  'thickapprox', 'thicksim', 'approxeq', 'backsim', 'backsimeq',
  'ncong', 'nsim', 'nvdash', 'nvDash', 'nVdash', 'nVDash', 'vDash',
  'Vdash', 'Vvdash', 'nless', 'ngtr', 'nleq', 'ngeq', 'nleqq', 'ngeqq',
  'nleqslant', 'ngeqslant', 'lneqq', 'gneqq', 'nprec', 'nsucc',
  'npreceq', 'nsucceq', 'precnsim', 'succnsim', 'precnapprox',
  'succnapprox', 'shortmid', 'shortparallel', 'nshortmid', 'nshortparallel',
  'varpropto', 'between', 'pitchfork', 'because', 'therefore',
  'trianglelefteq', 'trianglerighteq', 'ntriangleleft', 'ntriangleright',
  'ntrianglelefteq', 'ntrianglerighteq', 'leqslant', 'geqslant',
  'eqslantless', 'eqslantgtr', 'leftarrowtriangle', 'rightarrowtriangle',
  'multimap', 'multimapdot', 'multimapdotboth', 'leftrightarrowtriangle',
  'sqsubset', 'sqsupset',
  // Set / logic
  'cup', 'cap', 'emptyset', 'varnothing', 'forall', 'exists', 'nexists',
  'neg', 'not', 'lnot', 'land', 'lor', 'top', 'bot', 'aleph', 'beth', 'gimel',
  'daleth', 'infty', 'partial', 'nabla', 'hbar', 'hslash', 'imath',
  'jmath', 'ell', 'wp', 'Re', 'Im', 'Finv', 'Game', 'eth', 'mho', 'Bbbk',
  'flat', 'natural', 'sharp', 'S', 'P', 'copyright', 'circledR',
  'circledS', 'pounds', 'yen', 'checkmark', 'diagup', 'diagdown',
  'Box', 'bigcirc', 'square', 'blacksquare', 'triangle', 'blacktriangle',
  'Diamond', 'lozenge', 'blacklozenge',
  'surd', 'spadesuit', 'clubsuit', 'heartsuit', 'diamondsuit',
  'angle', 'measuredangle', 'sphericalangle',
  // Dots and spacing
  'cdots', 'ldots', 'dots', 'dotsb', 'dotsc', 'dotsi', 'dotsm', 'dotso',
  'vdots', 'ddots', 'iddots',
  'quad', 'qquad', 'thinspace', 'medspace', 'thickspace', 'negthinspace',
  'negmedspace', 'negthickspace', 'enspace', 'kern', 'mkern', 'hskip',
  'mskip', 'hspace', 'mspace', 'nobreakspace', 'space', 'vphantom',
  'hphantom', 'phantom', 'strut', 'mathstrut', 'smash',
  // Delimiters / sizes
  'left', 'right', 'middle', 'big', 'bigl', 'bigr', 'bigm',
  'Big', 'Bigl', 'Bigr', 'Bigm', 'bigg', 'biggl', 'biggr', 'biggm',
  'Bigg', 'Biggl', 'Biggr', 'Biggm',
  'langle', 'rangle', 'lvert', 'rvert', 'lVert', 'rVert', 'lfloor',
  'rfloor', 'lceil', 'rceil', 'lbrace', 'rbrace', 'lbrack', 'rbrack',
  'lmoustache', 'rmoustache', 'lgroup', 'rgroup', 'llbracket', 'rrbracket',
  'llcorner', 'lrcorner', 'ulcorner', 'urcorner', 'vert', 'Vert',
  'backslash', 'lBrace', 'rBrace', 'lang', 'rang',
  // Stacking / layout / math style
  'underset', 'overset', 'stackrel', 'stackbin', 'substack',
  'sideset', 'prescript', 'displaystyle', 'textstyle', 'scriptstyle',
  'scriptscriptstyle', 'limits', 'nolimits',
  'atop', 'above', 'abovewithdelims', 'atopwithdelims',
  'overwithdelims',
  // Math environments (used via \begin{...})
  'begin', 'end',
  // Matrix / alignment (names used inside \begin{...})
  // (These are listed for completeness; the env-check handles \begin{...}.)
  'array', 'matrix', 'pmatrix', 'bmatrix', 'Bmatrix', 'vmatrix', 'Vmatrix',
  'smallmatrix', 'cases', 'aligned', 'align', 'alignat', 'gathered',
  'split', 'gather', 'multline', 'eqnarray', 'equation', 'subarray',
  // Raising / lowering / boxes
  'raisebox', 'lower', 'raise', 'rlap', 'llap', 'mathclap', 'mathllap',
  'mathrlap', 'mathrlap', 'hbox', 'fbox', 'framebox', 'boxed',
  'enclose', 'cancel', 'bcancel', 'xcancel', 'sout', 'ulem',
  // Misc structural
  'tag', 'notag', 'nonumber', 'label', 'ref', 'eqref',
  'intertext', 'shortintertext', 'hline', 'cline', 'hdashline',
  'toprule', 'midrule', 'bottomrule',
  'char', 'mathchoice', 'relax', 'expandafter', 'noexpand',
  // Number systems shortcut
  'colon', 'semicolon',
  // NOTE: \Sha was previously (mistakenly) whitelisted here as if it were a
  // KaTeX built-in. It isn't — it's a per-page macro (→ \text{Ш}) declared in
  // each arithmetic page's loader, now recognized via per-topic macro
  // extraction (see topicMacros / issue #196). A page using \Sha WITHOUT
  // declaring it now correctly warns.
  // Escaped specials treated as "macros" when followed by letters via lookbehind.
  // (These are accents when a letter follows; they're harmless in the whitelist.)
  'H', 'c', 'v', 'u', 'r', 'b', 'd', 't', 'l', 'o', 'O', 'AA', 'aa',
  'ss', 'L', 'i', 'j', 'aA',
  // Mods / display variants
  'mod', 'pmod', 'pod', 'bmod',
  // Typed TeX primitives occasionally appearing in this repo
  'def', 'newcommand', 'renewcommand', 'providecommand',
  'string', 'message', 'global',
  // Explicit escapes
  'lq', 'rq',
  // KaTeX environment names (again safe)
  'equation',
]);

// Match `\<letters>` macros. Excludes `\<non-letter>` which are typically
// escaped delimiters or punctuation (e.g. `\{`, `\,`, `\\`, `\$`).
const MACRO_RE = /\\([a-zA-Z]+)\*?/g;

function isKnownMacro(name) {
  if (KATEX_MACROS.has(name)) return true;
  // USER_MACROS (the 6 grandfathered project macros) are page-local — quiz.js
  // never loads them, so in quiz context they are NOT known and must be expanded
  // inline in the bank. Elsewhere (concept/content prose) the owning page's
  // loader defines them, so treat as known.
  return !quizContext && USER_MACROS.has(name);
}

// Per-page macros declared in the topic currently being walked (issue #196).
// Set before each topic's strings are validated; null for sources with no
// single owning page (e.g. capstone blurbs). A macro declared in the page's
// own loader is NOT "unknown" on that page.
let activeTopicMacros = null;

function checkUnknownMacros(body, span, file, path, macroCounts) {
  let m;
  MACRO_RE.lastIndex = 0;
  while ((m = MACRO_RE.exec(body))) {
    const name = m[1];
    if (isKnownMacro(name)) continue;
    if (activeTopicMacros && activeTopicMacros.has(name)) continue;
    const bucket = (STRICT && quizContext) ? errors : warnings;
    bucket.push({
      file,
      path,
      msg: `${span.open}…${span.close}: unknown macro "\\${name}"`,
    });
    if (macroCounts) macroCounts.set(name, (macroCounts.get(name) || 0) + 1);
  }
}

const unknownMacroCounts = new Map();

// ─────────────────────────────────────────────────────────────────────────
// Doubled-backslash JSON-escape bug (CONTENT raw blocks only).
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

// Validate a CONTENT raw-block string: structural checks (errors) + the
// doubled-backslash gate, but NOT the unknown-macro warning pass — content
// prose is dense with page-local macros (\Spec, \GL, \Sha, …) declared in each
// page's own loader, which the global whitelist can't see, so running the
// macro pass here would flood the advisory output (that's issue #196's
// per-page-macro question). Structural + doubled-backslash are macro-agnostic.
function validateContentString(s, file, path) {
  if (typeof s !== 'string' || s === '') return;
  const { spans, errors: extractErrs } = extractSpans(s);
  for (const e of extractErrs) errors.push({ file, path, msg: e });
  for (const span of spans) {
    if (checkEmpty(span)) continue;
    const braceMsg = checkBraces(span.body);
    if (braceMsg) errors.push({ file, path, msg: `${span.open}…${span.close}: ${braceMsg}` });
    const envMsg = checkEnvironments(span.body);
    if (envMsg) errors.push({ file, path, msg: `${span.open}…${span.close}: ${envMsg}` });
    const dblMsg = checkDoubledBackslash(span.body);
    if (dblMsg) errors.push({ file, path, msg: `${span.open}…${span.close}: ${dblMsg}` });
  }
}

// ─────────────────────────────────────────────────────────────────────────
// Validate one string value, annotating errors with the JSON field path.

function validateString(s, file, path) {
  if (typeof s !== 'string' || s === '') return;
  const { spans, errors: extractErrs } = extractSpans(s);
  for (const e of extractErrs) {
    errors.push({ file, path, msg: e });
  }
  for (const span of spans) {
    const emptyMsg = checkEmpty(span);
    if (emptyMsg) {
      warnings.push({ file, path, msg: emptyMsg });
      continue; // skip further checks on an empty span
    }
    const braceMsg = checkBraces(span.body);
    if (braceMsg) {
      errors.push({ file, path, msg: `${span.open}…${span.close}: ${braceMsg}` });
    }
    const envMsg = checkEnvironments(span.body);
    if (envMsg) {
      errors.push({ file, path, msg: `${span.open}…${span.close}: ${envMsg}` });
    }
    const typoMsg = checkTypoHeuristics(span.body);
    if (typoMsg) {
      warnings.push({ file, path, msg: `${span.open}…${span.close}: ${typoMsg}` });
    }
    checkUnknownMacros(span.body, span, file, path, unknownMacroCounts);
  }
}

// ─────────────────────────────────────────────────────────────────────────
// Load the content model once. The model exposes raw quiz banks (preserving
// the `.questions` tier name), the first-writer-wins concept map (keyed by
// concept id), and the raw capstones array — everything we need to iterate.

const model = await loadContentModel();

// ─────────────────────────────────────────────────────────────────────────
// Per-page KaTeX macros (issue #196). A topic's loader adds macros like \Sha
// or \GL from its content JSON `katexMacros` to the shared set. Build a
// per-topic name set so a macro USED on the page where it's DECLARED is not a
// false "unknown" warning, while a page using e.g. \Sha WITHOUT declaring it
// still warns. This replaces the bogus global 'Sha' whitelist entry — \Sha is
// a per-page macro, not a KaTeX built-in.
const topicMacros = new Map();
for (const topicId of model.topicIds) {
  let doc;
  try { doc = loadTopicContent(topicId, repoRoot); } catch { continue; }
  topicMacros.set(topicId, new Set(Object.keys(pageMacros(doc)).map((m) => m.slice(1))));
}

// ─────────────────────────────────────────────────────────────────────────
// Walk every typeset string (lib/math-strings.mjs owns where they live).
//
// NOTE: do NOT apply the page's per-page macros to quiz strings. Quiz DOM is
// typeset by js/quiz.js with its own `renderMathInElement(el, {delimiters,
// throwOnError:false})` that does NOT pass the page loader's `macros` — so a
// quiz using e.g. `$\Sha$` renders raw even on a page that declares \Sha.
// Recognizing page macros here would MASK that real quiz-render bug (Codex
// review, #405). Quizzes get the global whitelist only; per-page macros
// apply to concept blurbs (which render in the page's own auto-render pass).
// Capstones have no single owning page, so only the global whitelist applies.
// Content prose gets the macro-agnostic checks (see validateContentString).
forEachMathString(model, repoRoot, ({ kind, topic, file, path, text }) => {
  quizContext = kind === 'quiz';
  activeTopicMacros = kind === 'concept' ? topicMacros.get(topic) || null : null;
  if (kind === 'content') validateContentString(text, file, path);
  else validateString(text, file, path);
});

// Dead `renderMathInElement(<svg>, …)` calls (issue #203): KaTeX's
// auto-render extension explicitly does NOT descend into SVG subtrees, so any
// `renderMathInElement` whose target is an SVG element is dead code — the
// author expected `$…$` inside SVG `<text>` to typeset, but it never does and
// the raw source leaks on screen. This is a silent render-time KaTeX failure,
// exactly the class this validator exists to catch. The fix is to Unicode-ize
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

function cmp(a, b) {
  if (a.file !== b.file) return a.file < b.file ? -1 : 1;
  if (a.path !== b.path) return a.path < b.path ? -1 : 1;
  return 0;
}
errors.sort(cmp);
warnings.sort(cmp);

console.log(`validate-katex: scanned quizzes/*.json + concepts/*.json + ${contentTopics} content/*.json (raw blocks: structural + doubled-backslash) + ${widgetRenderers} widget renderers (dead-SVG-katex)`);
console.log('');

if (errors.length) {
  console.log(`ERRORS (${errors.length}):`);
  for (const { file, path, msg } of errors) console.log(`  - ${file}:${path} → ${msg}`);
  console.log('');
}
if (warnings.length) {
  console.log(`WARNINGS (${warnings.length}):`);
  for (const { file, path, msg } of warnings) console.log(`  - ${file}:${path} → ${msg}`);
  console.log('');
}

if (unknownMacroCounts.size > 0) {
  const top = [...unknownMacroCounts.entries()]
    .sort((a, b) => b[1] - a[1])
    .slice(0, 10);
  console.log(`Top unknown macros (${unknownMacroCounts.size} distinct):`);
  for (const [name, n] of top) console.log(`  ${n}\t\\${name}`);
  console.log('');
}

if (errors.length === 0) {
  console.log(`OK: ${warnings.length === 0 ? 'no structural KaTeX issues found' : `no errors (${warnings.length} warning${warnings.length === 1 ? '' : 's'})`}.`);
  process.exit(0);
} else {
  console.log(`FAIL: ${errors.length} structural KaTeX error(s).`);
  process.exit(1);
}
