#!/usr/bin/env node
// Quiz texts must name an answer option by what it says, not by a number or a
// letter the page does not show (quizzes/README.md § "Naming the options").
//
// js/quiz.js draws the choices of mcq, multi-select and proof-completion as
// plain radio buttons and checkboxes, in the bank's order, with no label. A
// matching question letters its left column A, B, …; an ordering shows
// positions from 1; the steps of a proof are numbered from 1. So this fails on:
//   - "option 3", "choice (b)", "(0)", "(1, 2)", "both (A) and (B)" in a
//     question with unlabelled choices, unless the question itself carries that
//     label ("(A) … (B) …") or the text uses it as a list of its own;
//   - "(0)→3" in a matching, "(0)" in an ordering, "Step 0" in a proof;
//   - "Step 2 is the error" in a spot-the-error whose flawed step is step 3;
//   - a hint cut off with "…", and a TeX control space ("i.i.d.\ ") outside
//     maths, which shows as a backslash.
//
// Exit 0 if every bank passes, 1 otherwise, one line per text.
//
// Usage: node scripts/validate-quiz-references.mjs

import { resolve } from 'node:path';
import { fileURLToPath } from 'node:url';

import { loadContentModel } from './lib/content-model.mjs';

const TIERS = ['questions', 'hard', 'expert'];
const UNLABELLED = new Set(['mcq', 'multi-select', 'proof-completion']);
const PROOFS = new Set(['spot-the-error', 'proof-completion']);

// Texts known to fail, by `topic/concept/tier/index/field`. Delete a line when
// its text is fixed; an entry that no longer fails is reported, not an error.
const KNOWN = new Map([
  // The answer key itself looks wrong, so the text waits for that fix.
  ['differential-forms/exterior-derivative/hard/1/explain', 'key and explanation disagree'],
  // Banks being reworked in other pull requests when this check was written.
  ['functional-analysis/big-four-theorems/questions/0/hint', 'page rework'],
  ['functional-analysis/compact-operators/questions/2/hint', 'page rework'],
  ['functional-analysis/riesz-representation/questions/1/hint', 'page rework'],
  ['functional-analysis/weak-topology/hard/1/explain', 'page rework'],
  ['smooth-manifolds/vector-field-flows/hard/0/explain', 'page rework'],
  ['smooth-manifolds/lie-bracket-fields/questions/2/explain', 'page rework'],
  ['smooth-manifolds/partition-of-unity/questions/1/hint', 'page rework'],
  ['smooth-manifolds/orientation/questions/0/hint', 'page rework'],
  ['smooth-manifolds/orientation/hard/2/explain', 'page rework'],
]);

const MATH = /\$\$[\s\S]*?\$\$|\\\[[\s\S]*?\\\]|\\\([\s\S]*?\\\)|\$[^$]*\$/g;
// The text with each formula replaced by one character. `labels` keeps "$(2)$"
// and "$2$" as written, so that "option $(2)$" is seen; alone, $(2)$ is an ideal.
const words = (s, labels = false) => String(s ?? '').replace(/\\\$/g, ' ')
  .replace(MATH, (m) => (labels && /^\$\(?[0-9A-Ha-h]\)?\$$/.test(m) ? m.slice(1, -1) : '\u0001'))
  .replace(/<[^>]*>/g, '');

const flat = (v) => (typeof v === 'string' ? [v]
  : v && typeof v === 'object' ? Object.values(v).flatMap(flat) : []);

const NAMED = /\b(?:[Oo]ptions?|[Cc]hoices?|[Aa]nswers?|[Dd]istractors?|[Ss]tatements?|[Ii]tems?)\s+(?:\(([0-9A-Ha-h])\)|([0-9]|[A-H])(?![\w'’-]))/g;
const GROUP = /\(([0-9A-Ha-h])(?:\s*(?:,|and|&|–|-)\s*[0-9A-Ha-h])+\)/g;
const PAREN = /(?<![\w\u0001])\(([0-9A-Ha-h])\)/g;

// Labels a text uses as a list of its own: "(1) … (2) … (3) …" from the first
// label up, each introduced in order.
function ownList(text) {
  const seen = [...text.matchAll(PAREN)].map((m) => m[1]);
  const own = new Set();
  for (const first of ['1', 'a', 'A']) {
    let next = first.charCodeAt(0);
    for (const s of seen) if (s.charCodeAt(0) === next) own.add(String.fromCharCode(next++));
    if (own.size === 1) own.delete(first);
  }
  return own;
}

/** What is wrong with one text of a question: a list of short messages. */
export function problemsIn(q, field, raw) {
  const text = words(raw);
  const out = [];
  if (/\\[ ,;]/.test(text)) out.push('TeX spacing outside maths shows as a backslash');
  if (field === 'hint' && /(?:…|\.\.\.)\s*$/.test(raw)) out.push('the hint is cut off with "…"');
  if (field === 'q') return out;

  if (UNLABELLED.has(q.type)) {
    // Labels the reader can see: in the question, the steps, or (for an
    // explanation or a hint) at the head of a choice.
    const shown = [q.q, ...flat(q.steps), ...(field === 'choice' ? [] : flat(q.choices))]
      .map((t) => words(t)).join(' \u0002 ');
    const visible = new Set([...shown.matchAll(/\(([0-9A-Za-z])\)/g)].map((m) => m[1]));
    const own = ownList(text);
    const hidden = (l) => !visible.has(l) && !own.has(l);
    for (const m of words(raw, true).matchAll(NAMED)) {
      const label = m[1] ?? m[2];
      if (!visible.has(label)) out.push(`"${m[0]}" names a label the page does not show`);
    }
    for (const m of text.matchAll(GROUP)) if (hidden(m[1])) out.push(`"${m[0]}" names labels the page does not show`);
    for (const m of text.matchAll(PAREN)) if (hidden(m[1])) out.push(`"${m[0]}" names a label the page does not show`);
  }
  if (q.type === 'matching' && /\(\d\)\s*(?:→|->)/.test(text)) out.push('"(n)→m" numbers rows the page does not number');
  if (q.type === 'ordering' && /\(0\)|\b(?:step|item) 0\b/i.test(text)) out.push('counts from 0; the page numbers the order from 1');
  if (PROOFS.has(q.type) && /\bsteps? 0\b/i.test(text)) out.push('"Step 0": the page numbers steps from 1');
  if (q.type === 'spot-the-error' && field === 'explain') {
    const m = text.match(/\bstep (\d+)(?: \([^)]*\))? (?:is|contains|has) (?:the |an? )?(?:error|flaw|mistake|wrong|false|flawed|incorrect)\b/i);
    if (m && Number(m[1]) !== q.answer + 1) out.push(`"${m[0]}", but the flawed step is step ${q.answer + 1}`);
  }
  return [...new Set(out)];
}

/** Every text of a question a reader sees, as [field, text]. */
function textsOf(q) {
  const list = [['q', q.q], ['explain', q.explain], ['hint', q.hint]];
  if (UNLABELLED.has(q.type)) for (const c of q.choices ?? []) list.push(['choice', c]);
  return list.filter(([, t]) => typeof t === 'string');
}

async function main() {
  const { quizBanks } = await loadContentModel();
  const errors = [];
  const stale = new Set(KNOWN.keys());
  let texts = 0;
  for (const [topic, bank] of quizBanks) {
    for (const [concept, entry] of Object.entries(bank?.quizzes ?? {})) {
      for (const tier of TIERS) {
        (entry[tier] ?? []).forEach((q, i) => {
          for (const [field, text] of textsOf(q)) {
            texts++;
            const found = problemsIn(q, field, text);
            if (!found.length) continue;
            const key = `${topic}/${concept}/${tier}/${i}/${field}`;
            if (KNOWN.has(key)) { stale.delete(key); continue; }
            errors.push(`quizzes/${topic}.json ${concept} ${tier}[${i}] ${field}: ${found.join('; ')}`);
          }
        });
      }
    }
  }
  for (const key of stale) console.log(`validate-quiz-references: ${key} passes now; delete it from KNOWN`);
  if (errors.length) {
    for (const e of errors) console.error(e);
    console.error(`\nvalidate-quiz-references: ${errors.length} text(s) to fix (quizzes/README.md § "Naming the options")`);
    process.exit(1);
  }
  console.log(`validate-quiz-references: OK (${texts} texts, ${KNOWN.size} known exceptions)`);
}

if (process.argv[1] && resolve(process.argv[1]) === fileURLToPath(import.meta.url)) await main();
