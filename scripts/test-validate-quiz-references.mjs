#!/usr/bin/env node
// Unit tests for validate-quiz-references.mjs's problemsIn(): what it flags in
// each question type, and the look-alikes it must pass.

import { problemsIn } from './validate-quiz-references.mjs';

let failed = 0;
function check(name, q, field, text, expected) {
  const found = problemsIn(q, field, text);
  const ok = (found.length > 0) === expected;
  if (!ok) failed++;
  console.log(`  ${ok ? 'ok  ' : 'FAIL'} ${name}${ok ? '' : ` (got ${JSON.stringify(found)})`}`);
}
const flags = (name, q, text, field = 'explain') => check(`flags ${name}`, q, field, text, true);
const passes = (name, q, text, field = 'explain') => check(`passes ${name}`, q, field, text, false);

const mcq = { type: 'mcq', q: 'Which ring is a field?', choices: ['$\\mathbb{Z}$', '$\\mathbb{Q}$', '$\\mathbb{Z}/4$'], answer: 1 };
flags('"Option 2"', mcq, 'Option 2 fails because $2$ has no inverse.');
flags('"choice (b)"', mcq, 'So choice (b) is right.');
flags('"options (3)"', mcq, 'The options (3) and (4) fail.');
flags('a label typeset as maths', mcq, 'Here option $(2)$ fails.');
flags('a bare "(0)"', mcq, 'The integers (0) have only two units.');
flags('a group "(0, 2)"', mcq, 'The others (0, 2) are not fields.');
flags('a choice naming other choices', mcq, 'Both (a) and (c)', 'choice');
flags('a hint', mcq, 'Compare statement 1 with the definition.', 'hint');
flags('a cut-off hint', mcq, 'A field is a commutative ring in which every…', 'hint');
flags('a TeX space outside maths', mcq, 'The samples are i.i.d.\\ normal.', 'q');
passes('an option named by its content', mcq, '$\\mathbb{Z}/4$ fails because $2$ has no inverse.');
passes('an ideal', mcq, 'The only ideals are $(0)$ and $(1)$.');
passes('a list of the text\'s own', mcq, 'Two things are needed: (1) a unit, and (2) inverses. By (2), done.');
passes('an article after "answer"', mcq, 'The answer a reader expects is $\\mathbb{Q}$.');
passes('an ellipsis inside a hint', mcq, 'Try $2, 3, 4, \\ldots$ and so on… until one fails.', 'hint');
passes('a TeX space inside maths', mcq, 'Take $x\\ y$ in the ring.');
passes('labels the question defines', { ...mcq, q: 'Consider (A) $\\mathbb{Z}$ and (B) $\\mathbb{Q}$.' }, 'Only (B) is a field, so statement B holds.');

const matching = { type: 'matching', q: 'Match.', left: ['x', 'y'], right: ['p', 'q'], answer: [1, 0] };
flags('"(0)→1" in a matching', matching, '(0)→1: x is a p.');
passes('a matching explained in words', matching, 'x is a p, and y is a q.');

const ordering = { type: 'ordering', q: 'Order the steps.', items: ['b', 'a'], answer: [1, 0] };
flags('"(0)" in an ordering', ordering, '(1) a, then (0) b.');
passes('positions from 1 in an ordering', ordering, '(1) a, then (2) b.');

const proof = { type: 'spot-the-error', q: 'Find the flaw.', steps: ['a', 'b', 'c'], answer: 1 };
flags('"Step 1 is the error" when step 2 is', proof, 'Step 1 is the error.');
flags('"Step 1 (the setup) is wrong"', proof, 'Step 1 (the setup) is wrong.');
flags('"Step 0" in a proof', proof, 'Step 0 is fine.');
passes('the flawed step by its shown number', proof, 'Step 2 is the error; step 1 is correct.');

if (failed) {
  console.error(`test-validate-quiz-references: ${failed} failed`);
  process.exit(1);
}
console.log('test-validate-quiz-references: OK');
