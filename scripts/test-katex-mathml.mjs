#!/usr/bin/env node
// ABOUTME: Unit test for scripts/lib/katex-mathml.mjs, the gate against formulas KaTeX cannot typeset and MathML Firefox
// ABOUTME: rejects: which formulas it flags, which it passes, and that it reaches widget params and unrendered quiz tiers.

import { mkdtempSync, mkdirSync, writeFileSync, rmSync } from 'node:fs';
import { tmpdir } from 'node:os';
import { join } from 'node:path';
import katex from 'katex';
import { JSDOM } from 'jsdom';
import { mathmlArityErrors, katexParseError, tokenNestingErrors, checkMathStrings } from './lib/katex-mathml.mjs';
import { nestedTokens, unnestTokenElements } from './lib/mathml-tokens.mjs';

let failures = 0;
function eq(name, got, expected) {
  if (JSON.stringify(got) !== JSON.stringify(expected)) {
    failures++;
    console.error(`FAIL ${name}\n  expected ${JSON.stringify(expected)}\n  got      ${JSON.stringify(got)}`);
  }
}
const kinds = (tex, macros) => (mathmlArityErrors(tex, { macros }) || []).map((e) => `${e.element}:${e.operator}`);
const HOM = { '\\Hom': '\\operatorname{Hom}', '\\ad': '\\operatorname{ad}' };

eq('operator as whole subscript', kinds('\\lambda_{\\max}'), ['msub:max']);
eq('operator as whole superscript', kinds('x^{\\dim}'), ['msup:dim']);
eq('sub and superscript together', kinds('x_{\\min}^{2}'), ['msubsup:min']);
eq('accent over an operator', kinds('\\widehat{\\deg}'), ['mover:deg']);
eq('accent over \\operatorname', kinds('\\overline{\\operatorname{conv}}'), ['mover:conv']);
eq('macro expanding to \\operatorname, under an accent', kinds('\\underline{\\Hom}(M)', HOM), ['munder:Hom']);
eq('macro expanding to \\operatorname, as a superscript', kinds('G^{\\ad}', HOM), ['msup:ad']);
eq('nested inside a subscript', kinds('K_{X_{\\min}}'), ['msub:min']);
eq('\\mathrm label is valid', kinds('\\lambda_{\\mathrm{max}}'), []);
eq('\\mathrm under an accent is valid', kinds('\\widehat{\\mathrm{deg}}'), []);
eq('operator with its own limits is valid', kinds('\\max_x f(x)'), []);
eq('operator applied inside a script is valid', kinds('e^{\\sin x}'), []);
eq('unparseable formula has no arity verdict', mathmlArityErrors('\\frac{1}{'), null);

// Under the pages' throwOnError:false an undefined control sequence is not an
// error badge: KaTeX draws its name in red inside the formula, which is why no
// load-time browser check saw `\dddot` (KaTeX 0.16.11 does not define it).
const parses = (tex, macros) => katexParseError(tex, { macros }) === null;
eq('undefined control sequence is a parse error', parses('(\\dot\\gamma\\times\\ddot\\gamma)\\cdot\\dddot\\gamma'), false);
eq('a page macro defines it', parses('\\dddot\\gamma', { '\\dddot': '\\overset{\\cdotp\\cdotp\\cdotp}{#1}' }), true);
eq('\\mbox is not a KaTeX command', parses('\\mathtt{G\\mbox{-}A}'), false);
eq('message names the command', /Undefined control sequence: \\Sha/.test(katexParseError('\\Sha')), true);
eq('valid formula parses', parses('\\int_0^1 x\\,dx'), true);

// Token elements holding elements. KaTeX writes some constructs with an
// element inside <mi>/<mo>; an HTML parser creates that element in the HTML
// namespace, so a page typeset at build time loses the formula's MathML
// there. Each case: what KaTeX writes, that the rewrite leaves no nesting,
// and that a spec-compliant HTML parser then keeps every element under
// <math> in the MathML namespace.
const MATHML_NS = 'http://www.w3.org/1998/Math/MathML';
const { window } = new JSDOM('');
const render = (tex, macros = {}) => katex.renderToString(tex, { output: 'mathml', throwOnError: true, strict: 'ignore', macros: { ...macros } });
const foreignUnderMath = (html) => [...new window.DOMParser().parseFromString(`<!doctype html><body>${html}`, 'text/html')
  .querySelectorAll('math *')].filter((el) => el.namespaceURI !== MATHML_NS).map((el) => el.localName);
const DDDOT = { '\\dddot': '\\overset{\\raisebox{-0.45em}{\\scriptsize ...}}{#1}' }; // differential-geometry's
for (const [tex, nesting, macros] of [
  ['a \\bmod b', ['mo>mrow']],
  ['\\mathop{\\mathrm{colim}}_i F', ['mo>mrow']],
  ['\\varprojlim_n A_n', ['mi>munder']],
  ['\\varinjlim A_n', ['mi>munder']],
  ['\\varliminf x_n', ['mi>munder']],
  ['\\varlimsup x_n', ['mi>mover']],
  ['w \\stackrel{?}{=} e', ['mo>mover', 'mo>mo']],
  ['\\vdots', ['mi>mi', 'mi>mpadded']],
  ['\\ulcorner M\\urcorner', ['mo>mi', 'mo>mi']],
  ['\\dddot\\gamma', ['mi>mover', 'mo>mi'], DDDOT],
]) {
  const raw = render(tex, macros);
  eq(`KaTeX nests in a token: ${tex}`, nestedTokens(raw), nesting);
  eq(`a parser moves it out of MathML: ${tex}`, foreignUnderMath(raw).length > 0, true);
  const fixed = unnestTokenElements(raw);
  eq(`rewrite leaves no nesting: ${tex}`, nestedTokens(fixed), []);
  eq(`rewrite survives parsing: ${tex}`, foreignUnderMath(fixed), []);
  eq(`gate passes after the rewrite: ${tex}`, tokenNestingErrors(tex, { macros }), []);
}
eq('\\varprojlim: the token wrapper becomes an mrow, its token-only attributes dropped',
  unnestTokenElements(render('\\varprojlim A')).replace(/^.*?<semantics>|<annotation.*$/g, ''),
  '<mrow><mrow><munder accentunder="true"><mrow><mi mathvariant="normal">l</mi><mi mathvariant="normal">i</mi>'
  + '<mi mathvariant="normal">m</mi></mrow><mo stretchy="true">←</mo></munder></mrow><mo>⁡</mo><mi>A</mi></mrow>');
// An operator spelled in upright letters is one operator with that text, its
// spacing kept; anything else inside an <mo> keeps its own structure.
const body = (tex, macros) => unnestTokenElements(render(tex, macros)).replace(/^.*?<semantics>|<annotation.*$/g, '');
eq('\\bmod: one operator, spacing kept', body('a\\bmod b'),
  '<mrow><mi>a</mi><mtext>\u200a</mtext><mo lspace="0.22em" rspace="0.22em">mod</mo><mtext>\u200a</mtext><mi>b</mi></mrow>');
eq('\\mathop{\\mathrm{colim}}: one operator', body('\\mathop{\\mathrm{colim}}_i F'), '<mrow><msub><mo>colim</mo><mi>i</mi></msub><mi>F</mi></mrow>');
eq('\\ulcorner: one operator', body('\\ulcorner M'), '<mrow><mo>⌜</mo><mi>M</mi></mrow>');
eq('\\stackrel: the stacked = is one operator, the stack an mrow', body('\\stackrel{?}{=}'),
  '<mrow><mrow><mover><mo>=</mo><mo stretchy="false" lspace="0em" rspace="0em">?</mo></mover></mrow></mrow>');
eq('an italic identifier in an <mo> stays an identifier', /<mrow><mi>γ<\/mi><\/mrow>/.test(body('\\dddot\\gamma', DDDOT)), true);
eq('an attribute an mrow takes is kept', unnestTokenElements('<math><mo mathcolor="red" stretchy="false"><mi>x</mi></mo></math>'),
  '<math><mrow mathcolor="red"><mi>x</mi></mrow></math>');
for (const tex of ['\\int_0^1 x\\,dx', 'a < b \\text{ and } \\mathrm{Hom}(A,B)', '\\sum_{i=1}^n \\binom{n}{i} x^i', '\\lim_{n\\to\\infty} a_n']) {
  const raw = render(tex);
  eq(`ordinary formula is unchanged byte for byte: ${tex}`, unnestTokenElements(raw) === raw, true);
}
const page = '<p>See <span class="katex">' + render('a\\bmod b') + '</span> and <code>&lt;mi&gt;</code>.</p><script>x = "<mi><b>";</script>';
eq('only the maths of a page is rewritten', unnestTokenElements(page).replace(/<math[\s\S]*<\/math>/, ''), page.replace(/<math[\s\S]*<\/math>/, ''));

// The walk: a fixture repo with one topic whose bad formulas sit where no
// load-time browser check looks (a widget param, an expert quiz tier), plus
// an entity-escaped formula in a raw block and one inside a widget script.
const root = mkdtempSync(join(tmpdir(), 'katex-mathml-'));
try {
  mkdirSync(join(root, 'content'));
  writeFileSync(join(root, 'content', 'demo.json'), JSON.stringify({
    topic: 'demo',
    katexMacros: { '\\Aut': '\\operatorname{Aut}' },
    hero: '<section class="hero"><h1>Demo</h1></section>',
    sections: [{ id: 's', blocks: [
      { type: 'raw', html: '<p>$a &lt; \\underline{\\Aut}(E)$ and $\\sigma_{\\mathrm{max}}$ and $\\Aut(\\dddot x)$</p>' },
      { type: 'widget', slug: 'x', params: { widgetId: 'w', title: 'Bound $|u|\\le u_{\\max}$',
        bodyScript: "el.textContent = '$t_{\\\\min}$';" } },
    ] }],
  }));
  const model = {
    topicIds: ['demo'],
    quizBanks: new Map([['demo', { quizzes: { c: {
      questions: [{ type: 'mcq', q: 'Fine: $\\pi_{\\mathrm{min}}$', choices: ['$1$'], explain: 'The page\'s macro $\\Aut(E)$, and one nobody defines: $\\Autt(E)$' }],
      expert: [{ type: 'mcq', q: 'Which?', choices: ['$$\\lambda_{\\max}$$', '$0$'], explain: '' }],
    } } }]]),
    concepts: new Map([['c', { id: 'c', topic: 'demo', blurb: 'Uses $\\widehat{\\deg}$.' }]]),
    capstones: [],
  };
  const got = checkMathStrings(model, root).map((f) => `${f.file} ${f.path} ${f.tex} → ${f.rewrite}`);
  eq('walk finds each bad formula with its file, path and rewrite', got.sort(), [
    'concepts/demo.json concepts[c].blurb \\widehat{\\deg} → write \\mathrm{deg} for the operator name deg',
    'content/demo.json sections[0].blocks[0].html \\Aut(\\dddot x) → KaTeX cannot typeset it: Undefined control sequence: \\dddot',
    'content/demo.json sections[0].blocks[0].html a < \\underline{\\Aut}(E) → write \\mathrm{Aut} for the operator name Aut',
    'content/demo.json sections[0].blocks[1].params.title |u|\\le u_{\\max} → write \\mathrm{max} for the operator name max',
    'quizzes/demo.json quizzes.c.expert[0].choices[0] \\lambda_{\\max} → write \\mathrm{max} for the operator name max',
    // js/quiz.js typesets with the page's macros, so \Aut is fine there.
    'quizzes/demo.json quizzes.c.questions[0].explain \\Autt(E) → KaTeX cannot typeset it: Undefined control sequence: \\Autt',
  ]);
} finally {
  rmSync(root, { recursive: true, force: true });
}

if (failures) {
  console.error(`test-katex-mathml: ${failures} failure(s)`);
  process.exit(1);
}
console.log('test-katex-mathml: all cases pass');
