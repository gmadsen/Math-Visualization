#!/usr/bin/env node
// ABOUTME: Unit test for scripts/lib/katex-mathml.mjs, the gate against KaTeX MathML that Firefox rejects: which
// ABOUTME: formulas it flags, which it passes, and that it reaches widget params and unrendered quiz tiers.

import { mkdtempSync, mkdirSync, writeFileSync, rmSync } from 'node:fs';
import { tmpdir } from 'node:os';
import { join } from 'node:path';
import { mathmlArityErrors, checkMathStrings } from './lib/katex-mathml.mjs';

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
eq('unparseable formula is left to the other gates', mathmlArityErrors('\\frac{1}{'), null);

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
      { type: 'raw', html: '<p>$a &lt; \\underline{\\Aut}(E)$ and $\\sigma_{\\mathrm{max}}$</p>' },
      { type: 'widget', slug: 'x', params: { widgetId: 'w', title: 'Bound $|u|\\le u_{\\max}$',
        bodyScript: "el.textContent = '$t_{\\\\min}$';" } },
    ] }],
  }));
  const model = {
    topicIds: ['demo'],
    quizBanks: new Map([['demo', { quizzes: { c: {
      questions: [{ type: 'mcq', q: 'Fine: $\\pi_{\\mathrm{min}}$', choices: ['$1$'], explain: '' }],
      expert: [{ type: 'mcq', q: 'Which?', choices: ['$$\\lambda_{\\max}$$', '$0$'], explain: '' }],
    } } }]]),
    concepts: new Map([['c', { id: 'c', topic: 'demo', blurb: 'Uses $\\widehat{\\deg}$.' }]]),
    capstones: [],
  };
  const got = checkMathStrings(model, root).map((f) => `${f.file} ${f.path} ${f.tex} → ${f.rewrite}`);
  eq('walk finds each bad formula with its file, path and rewrite', got.sort(), [
    'concepts/demo.json concepts[c].blurb \\widehat{\\deg} → write \\mathrm{deg} for the operator name deg',
    'content/demo.json sections[0].blocks[0].html a < \\underline{\\Aut}(E) → write \\mathrm{Aut} for the operator name Aut',
    'content/demo.json sections[0].blocks[1].params.title |u|\\le u_{\\max} → write \\mathrm{max} for the operator name max',
    'quizzes/demo.json quizzes.c.expert[0].choices[0] \\lambda_{\\max} → write \\mathrm{max} for the operator name max',
  ]);
} finally {
  rmSync(root, { recursive: true, force: true });
}

if (failures) {
  console.error(`test-katex-mathml: ${failures} failure(s)`);
  process.exit(1);
}
console.log('test-katex-mathml: all cases pass');
