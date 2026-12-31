#!/usr/bin/env node
// ABOUTME: Unit tests, in jsdom, for the outcome events js/quiz.js publishes (widgets/README.md § "Outcome events"):
// ABOUTME: a quiz-answer per graded check, a mastery per tier newly mastered, else silence; and a construction question's canvas.

import { readFileSync } from 'node:fs';
import { dirname, join } from 'node:path';
import { fileURLToPath, pathToFileURL } from 'node:url';
import assert from 'node:assert/strict';
import { test } from 'node:test';

const scriptsDir = dirname(fileURLToPath(import.meta.url));
const repoRoot = join(scriptsDir, '..');
const { JSDOM, VirtualConsole } = await import(pathToFileURL(join(scriptsDir, 'node_modules', 'jsdom', 'lib', 'api.js')).href);
const src = (f) => readFileSync(join(repoRoot, 'js', f), 'utf8');

const BANK = {
  title: 'c',
  questions: [
    { type: 'mcq', q: 'pick b', choices: ['a', 'b'], answer: 1 },
    { type: 'numeric', q: 'two', answer: 2 },
    { type: 'multi-select', q: 'a and c', choices: ['a', 'b', 'c'], answer: [0, 2] },
  ],
  hard: [{ type: 'mcq', q: 'pick a', choices: ['a', 'b'], answer: 0 }],
};

// A page with one quiz for concept `c1`, its progress record seeded with
// `progress`; returns the window and the list of published event details.
async function boot(progress = {}, { virtualConsole } = {}) {
  const dom = new JSDOM('<!doctype html><body><section id="s"><div class="quiz" data-concept="c1"></div></section></body>',
    { url: 'http://localhost/t.html', runScripts: 'outside-only', virtualConsole });
  const w = dom.window;
  w.localStorage.setItem('mvnb.progress.v1', JSON.stringify(progress));
  w.eval(src('progress.js'));
  w.eval(src('quiz.js'));
  w.MVQuizBank = { t: { quizzes: { c1: BANK } } };
  const got = [];
  w.document.addEventListener('mv:outcome', (e) => got.push({ ...JSON.parse(JSON.stringify(e.detail)), from: e.target.matches('.quiz') ? 'quiz' : 'question' }));
  await w.MVQuiz.init('t');
  return { w, got };
}

const qDiv = (w, tier, i) => w.document.querySelectorAll(`[data-role="${tier}-tier"] [data-role="check"]`)[i].closest('.row').parentElement;
function answer(w, tier, i, value) {
  const q = qDiv(w, tier, i);
  const type = (tier === 'v1' ? BANK.questions : BANK.hard)[i].type;
  if (type === 'numeric') q.querySelector('[data-role="numin"]').value = String(value);
  else for (const v of [].concat(value)) q.querySelector(`input[value="${v}"]`).checked = true;
  check(w, tier, i);
}
const check = (w, tier, i) => qDiv(w, tier, i).querySelector('[data-role="check"]').click();
const answerAllV1 = (w) => { answer(w, 'v1', 0, 1); answer(w, 'v1', 1, 2); answer(w, 'v1', 2, [0, 2]); };
const answerEvent = (item, outcome, tier = 'v1') => ({ kind: 'quiz-answer', concept: 'c1', tier, item, outcome, from: 'question' });
const masteryEvent = (tier) => ({ kind: 'mastery', concept: 'c1', tier, item: tier, outcome: 'mastered', from: 'quiz' });

test('a check with nothing picked is not an answer', async () => {
  const { w, got } = await boot();
  check(w, 'v1', 0);
  assert.match(qDiv(w, 'v1', 0).querySelector('[data-role="fb"]').textContent, /pick an option/);
  assert.deepEqual(got, []);
});

// A page whose one quiz holds just `q`; `type(...values)` fills its boxes and checks.
async function bootOne(q) {
  const { w, got } = await boot();
  w.document.body.innerHTML = '<div class="quiz" data-concept="c3"></div>';
  w.MVQuizBank.t3 = { quizzes: { c3: { title: 'c', questions: [q] } } };
  await w.MVQuiz.init('t3');
  const quiz = w.document.querySelector('.quiz');
  const type = (...values) => {
    const boxes = quiz.querySelectorAll('input[type="text"]');
    assert.equal(boxes.length, values.length);
    values.forEach((v, i) => { boxes[i].value = v; });
    quiz.querySelector('[data-role="check"]').click();
    return quiz.querySelector('[data-role="fb"]').textContent;
  };
  return { w, got, type, mastered: () => w.MVProgress.isMastered('c3', 'v1') };
}
const NOT_NUMBERS = ['12xyz', '12 3', '1e', '12e+', '1e999', '12/', '/2', '24/2/1', '12/0', 'Infinity', 'NaN', '0x0c', '12%', '1,2', '--12', '.'];

test('a typed answer is graded only when all of it is a number; anything else is no answer and no mastery', async () => {
  const boxes = [
    [{ type: 'numeric', q: 'twelve', answer: 12 }, (v) => [v]],
    [{ type: 'complex', q: '12 + 12i', answer: [12, 12] }, (v) => [v, '12']],
    [{ type: 'complex', q: '12 + 12i', answer: [12, 12] }, (v) => ['12', v]],
    [{ type: 'guess-my-rule', q: 'times 12', examples: [[2, 24]], testCases: [[1, 12], [1, 12]] }, (v) => ['12', v]],
  ];
  for (const [q, fill] of boxes) {
    const { got, type, mastered } = await bootOne(q);
    for (const bad of NOT_NUMBERS) {
      const said = type(...fill(bad));
      assert.ok(said.includes(`“${bad}”`) && said.includes('1/2'), `${q.type}: "${bad}" says "${said}"`);
    }
    assert.match(type(...fill('  ')), q.type === 'numeric' ? /enter a number/ : /fill in every box/);
    assert.deepEqual(got, []);
    assert.equal(mastered(), false, `${q.type}: an entry that is not a number gave mastery`);
    assert.match(type(...fill('12/2')), /^✗/, `${q.type}: 12/2 is 6, not 12`);
    assert.equal(mastered(), false);
    assert.match(type(...fill(' 24/2 ')), /correct/);
    assert.equal(mastered(), true);
  }
});

test('signs, decimals, scientific notation, fractions and the tolerance are kept', async () => {
  const { w } = await boot();
  const ok = (answer, raw, tol) => w.MVQuiz.grade({ type: 'numeric', answer, tol }, raw);
  for (const [answer, raw] of [[-3, '-3'], [-3, '\u22123'], [3, '+3'], [0.5, '.5'], [5, '5.'], [0.0012, '1.2e-3'], [1200, '1.2E3'],
    [-0.5, '-1/2'], [-0.5, '1 / -2'], [1 / 3, '1/3'], [2, 2]]) assert.equal(ok(answer, raw), true, `${raw} is ${answer}`);
  assert.equal(ok(0.333, '1/3', 0.001), true);
  assert.equal(ok(0.333, '1/3', 0.0001), false);
  assert.equal(ok(5, '5', 0), true);
});

test('a wrong answer is published as wrong, from the question, and is not mastery', async () => {
  const { w, got } = await boot();
  answer(w, 'v1', 1, 7);
  assert.deepEqual(got, [answerEvent('v1:2', 'wrong')]);
});

test('answering every v1 question right publishes each answer, then one mastery', async () => {
  const { w, got } = await boot();
  answer(w, 'v1', 0, 0);
  answerAllV1(w);
  assert.deepEqual(got, [
    answerEvent('v1:1', 'wrong'), answerEvent('v1:1', 'correct'), answerEvent('v1:2', 'correct'),
    answerEvent('v1:3', 'correct'), masteryEvent('v1'),
  ]);
  check(w, 'v1', 2);
  assert.deepEqual(got.slice(5), [answerEvent('v1:3', 'correct')], 're-checking after mastery is an answer, not mastery');
});

test('a quiz whose tier is already mastered re-asserts it silently', async () => {
  const { w, got } = await boot({ c1: { v1: true, hard: false, expert: false } });
  answerAllV1(w);
  assert.deepEqual(got.map((d) => d.kind), ['quiz-answer', 'quiz-answer', 'quiz-answer']);
});

test('the hard tier publishes its own answers and mastery', async () => {
  const { w, got } = await boot({ c1: { v1: true, hard: false, expert: false } });
  w.document.querySelector('[data-role="unlock-hard"]').click();
  answer(w, 'hard', 0, 1);
  answer(w, 'hard', 0, 0);
  assert.deepEqual(got, [answerEvent('hard:1', 'wrong', 'hard'), answerEvent('hard:1', 'correct', 'hard'), masteryEvent('hard')]);
});

// Makes the page's storage refuse writes until the returned function is called.
function fillStorage(w) {
  const proto = w.Storage.prototype, setItem = proto.setItem;
  proto.setItem = () => { throw new w.DOMException('full', 'QuotaExceededError'); };
  return () => { proto.setItem = setItem; };
}

for (const [how, retry] of [
  ['"Save again"', (w, tier) => w.document.querySelector(`[data-role="${tier}-tier"] [data-role="save-again"]`).click()],
  ['checking an answer again', (w, tier) => check(w, tier, 0)],
]) {
  test(`a tier whose save failed says so and is saved once by ${how}`, async () => {
    const virtualConsole = new VirtualConsole();
    const { w, got } = await boot({}, { virtualConsole });
    const masteries = () => got.filter((d) => d.kind === 'mastery');
    const badge = () => w.document.querySelector('[data-role="badge"]').textContent;
    const tier = (t) => w.document.querySelector(`[data-role="${t}-tier"]`).textContent;

    let restore = fillStorage(w);
    answerAllV1(w);
    assert.match(tier('v1'), /could not save your progress/);
    assert.equal(w.document.querySelector('[data-role="v1-tier"] [data-role="numin"]').value, '2', 'the answers stay');
    retry(w, 'v1');
    assert.match(tier('v1'), /could not save your progress/, 'a retry that fails still says so');
    assert.deepEqual([masteries(), badge(), w.MVProgress.isMastered('c1', 'v1')], [[], '', false]);
    assert.equal(w.document.querySelector('[data-role="unlock-hard"]'), null);

    restore();
    retry(w, 'v1');
    assert.deepEqual(masteries(), [masteryEvent('v1')]);
    assert.match(badge(), /mastered/);
    assert.equal(w.MVProgress.isMastered('c1', 'v1'), true);
    assert.doesNotMatch(tier('v1'), /could not save/);
    assert.match(tier('v1'), /progress is saved/);

    w.document.querySelector('[data-role="unlock-hard"]').click();
    restore = fillStorage(w);
    answer(w, 'hard', 0, 0);
    assert.match(tier('hard'), /could not save your progress/);
    restore();
    retry(w, 'hard');
    check(w, 'hard', 0);
    assert.deepEqual(masteries(), [masteryEvent('v1'), masteryEvent('hard')]);
    assert.match(badge(), /hard-tier mastered/);
  });
}

test('MVProgress itself publishes nothing: mastery restored from elsewhere is not an outcome', async () => {
  const { w, got } = await boot();
  w.MVProgress.setMastered('c1', 'v1', true);
  w.MVProgress.setMastered('other', 'expert', true);
  assert.deepEqual(got, []);
  assert.equal(w.MVProgress.isMastered('c1', 'v1'), true);
});

test('a listener that throws does not stop the quiz grading or recording mastery', async () => {
  const virtualConsole = new VirtualConsole();
  const reported = [];
  virtualConsole.on('jsdomError', (e) => reported.push(e.message));
  const { w } = await boot({}, { virtualConsole });
  w.document.addEventListener('mv:outcome', () => { throw new Error('broken listener'); });
  answerAllV1(w);
  assert.match(qDiv(w, 'v1', 2).querySelector('[data-role="fb"]').textContent, /correct/);
  assert.equal(w.MVProgress.isMastered('c1', 'v1'), true);
  assert.ok(reported.length >= 1, 'the listener error is reported, not swallowed');
});

test('a construction question draws its background, and a marker sized to its viewBox', async () => {
  const { w } = await boot();
  const draw = (q) => {
    const bank = { type: 'construction', q: 'place it', explain: 'there', target: { kind: 'point', x: 0.5, y: -0.5, tolerance: 0.1 }, ...q };
    w.document.body.innerHTML = '<div class="quiz" data-concept="c2"></div>';
    w.MVQuizBank.t2 = { quizzes: { c2: { title: 'c', questions: [bank] } } };
    return w.MVQuiz.init('t2').then(() => w.document.querySelector('[data-role="cons-svg"]'));
  };
  const small = await draw({ viewBox: '-1.2 -1.2 2.4 2.4', background: '<circle class="unit" r="1"/>' });
  const marker = small.querySelector('[data-role="cons-marker"]');
  assert.ok(Math.abs(+marker.getAttribute('r') - 0.084) < 1e-9, 'the marker is 3.5% of the width');
  assert.equal(small.querySelector('[data-role="cons-bg"] .unit')?.getAttribute('r'), '1');
  assert.equal(w.document.querySelector('[data-role="cons-x"]').textContent, '0.00');
  const usual = await draw({ viewBox: '0 0 100 100' });
  assert.equal(usual.querySelector('[data-role="cons-marker"]').getAttribute('r'), '3.5');
  assert.equal(usual.querySelector('[data-role="cons-bg"]').childElementCount, 0);
});

test('a hint taken from the explanation ends with a sentence, not inside a formula', async () => {
  const { w } = await boot();
  const cut = w.MVQuiz._firstSentence;
  assert.equal(cut('The bound is $x^3/3! \\le 1$ here. So it is small.'), 'The bound is $x^3/3! \\le 1$ here.');
  assert.equal(cut('It costs \\$5. That is a lot of money.'), '');
  assert.equal(cut('A sentence with $x$ in it. And more.'), 'A sentence with $x$ in it.');
});
