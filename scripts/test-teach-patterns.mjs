#!/usr/bin/env node
// ABOUTME: Unit tests for the teaching-pattern runtimes: js/widget-teach.js (MVTeach), js/widget-finsets.js
// ABOUTME: (MVFinSets) and the faded-worked-example `ask` steps of js/widget-proof-scrubber.js, run in jsdom.

import { readFileSync } from 'node:fs';
import { dirname, join } from 'node:path';
import { fileURLToPath, pathToFileURL } from 'node:url';
import assert from 'node:assert/strict';
import { test } from 'node:test';

const scriptsDir = dirname(fileURLToPath(import.meta.url));
const repoRoot = join(scriptsDir, '..');
const { JSDOM } = await import(pathToFileURL(join(scriptsDir, 'node_modules', 'jsdom', 'lib', 'api.js')).href);
const src = (f) => readFileSync(join(repoRoot, 'js', f), 'utf8');

function boot(...files) {
  const dom = new JSDOM('<!doctype html><body><div id="h"></div><svg id="s" viewBox="0 0 400 300"><title>fig</title></svg></body>', { runScripts: 'outside-only' });
  const w = dom.window;
  for (const f of ['page-helpers.js', ...files]) w.eval(src(f));
  return w;
}
const btns = (w, sel) => [...w.document.querySelectorAll(sel)];
const visible = (b) => !b.hidden;

test('commit: reveal is disabled until the reader commits; the answer is computed at reveal time', () => {
  const w = boot('widget-teach.js');
  let shown = null, hidden = 0, answer = 2;
  const api = w.MVTeach.commit('#h', {
    prompt: 'how many?',
    options: [{ value: 1, label: 'one' }, { value: 2, label: 'two' }, { value: 3, label: 'three' }],
    answer: () => answer,
    explain: (a) => `it is ${a}`,
    onReveal: (a, c) => { shown = [a, c]; },
    onHide: () => { hidden++; },
  });
  const reveal = w.document.querySelector('.mv-commit-reveal');
  assert.equal(reveal.disabled, true);
  assert.equal(shown, null);
  btns(w, '.mv-choice')[0].click();
  assert.equal(reveal.disabled, false);
  answer = 3; // the figure changed after the commit: the reveal must use the new state
  reveal.click();
  assert.deepEqual(shown, [3, 1]);
  assert.equal(api.revealed, true);
  const opts = btns(w, '.mv-choice');
  assert.ok(opts[0].classList.contains('is-wrong'));
  assert.ok(opts[2].classList.contains('is-answer'));
  assert.match(opts[2].textContent, /answer/);
  assert.match(w.document.querySelector('.mv-commit-out').textContent, /Not what you predicted\. it is 3/);
  // picking after the reveal does nothing
  opts[1].click();
  assert.equal(api.committed, 1);
  api.reset();
  assert.equal(hidden, 1);
  assert.equal(api.revealed, false);
  assert.equal(w.document.querySelector('.mv-commit-reveal').disabled, true);
});

test('commit: "just show me" reveals without a commitment and says nothing about a prediction', () => {
  const w = boot('widget-teach.js');
  let got = 'unset';
  w.MVTeach.commit('#h', { prompt: 'q', options: [{ value: 'a', label: 'a' }, { value: 'b', label: 'b' }], answer: () => 'b', explain: () => 'because', onReveal: (a, c) => { got = c; } });
  const skip = btns(w, '.mv-linkbtn').find((b) => /show me/.test(b.textContent));
  assert.ok(visible(skip));
  skip.click();
  assert.equal(got, null);
  assert.equal(w.document.querySelector('.mv-commit-out').textContent, 'because');
});

test('commit: a figure gesture can be the commitment (no options)', () => {
  const w = boot('widget-teach.js');
  const api = w.MVTeach.commit('#h', { prompt: 'tap the elements', commitHint: 'tap dots', answer: () => 'a,b', explain: () => '', describe: (v) => `you chose ${v}` });
  assert.equal(w.document.querySelector('.mv-commit-reveal').disabled, true);
  api.commit('a,b');
  assert.equal(w.document.querySelector('.mv-commit-out').textContent, 'you chose a,b');
  api.reveal();
  assert.ok(w.document.querySelector('.mv-commit').classList.contains('is-right'));
});

test('targets: verdicts come from the check on the current state, with the reason when unmet', () => {
  const w = boot('widget-teach.js');
  const st = { n: 0 };
  const api = w.MVTeach.targets('#h', {
    state: () => st,
    targets: [
      { goal: 'make n = 2', check: (s) => s.n === 2 || `n is ${s.n}`, why: 'two it is' },
      { goal: 'make n negative', check: () => 'n cannot go below 0', impossible: true, why: 'n counts things' },
    ],
  });
  const status = () => w.document.querySelector('.mv-targets-status').textContent;
  assert.match(status(), /Not yet: n is 0/);
  st.n = 2; api.update();
  assert.match(status(), /Done\. two it is/);
  assert.deepEqual(api.done, [true, false]);
  const next = w.document.querySelector('.mv-targets-next');
  assert.ok(visible(next));
  next.click();
  assert.equal(api.index, 1);
  assert.match(status(), /Not yet: n cannot go below 0/);
  btns(w, '.mv-linkbtn').find((b) => /impossible/.test(b.textContent)).click();
  assert.match(status(), /Right: it cannot be done\. n counts things/);
});

test('targets: calling a possible goal impossible is answered, not accepted', () => {
  const w = boot('widget-teach.js');
  const st = { n: 0 };
  w.MVTeach.targets('#h', { state: () => st, targets: [{ goal: 'g', check: (s) => s.n === 1 || 'n is not 1', hint: 'add one' }] });
  btns(w, '.mv-linkbtn').find((b) => /impossible/.test(b.textContent)).click();
  assert.match(w.document.querySelector('.mv-targets-status').textContent, /It can be done\. add one Now: n is not 1/);
});

test('targets: an impossible goal whose check passes, or a check returning false, is a bug and throws', () => {
  const w = boot('widget-teach.js');
  assert.throws(() => w.MVTeach.targets('#h', { state: () => 0, targets: [{ goal: 'g', check: () => true, impossible: true }] }), /marked impossible/);
  assert.throws(() => w.MVTeach.targets('#h', { state: () => 0, targets: [{ goal: 'g', check: () => false }] }), /must return true or a non-empty string/);
});

test('targets: onSelect runs after the new goal is checked, so a redraw shows that goal\'s marks', () => {
  const w = boot('widget-teach.js');
  const log = [];
  const api = w.MVTeach.targets('#h', {
    state: () => null,
    targets: [
      { goal: 'a', check: () => { log.push('check a'); return true; }, why: '' },
      { goal: 'b', setup: () => log.push('setup b'), check: () => { log.push('check b'); return 'no'; }, why: '' },
    ],
    onSelect: (i) => log.push('draw ' + i),
  });
  log.length = 0;
  api.select(1);
  assert.deepEqual(log, ['setup b', 'check b', 'draw 1']);
});

// A button that hides itself, or is replaced, hands its focus on: otherwise the
// next Tab starts again from the top of the page.
test('commit: focus stays in the panel through reveal and "ask again", also when the widget rebuilds the panel', () => {
  for (const rebuild of [false, true]) {
    const w = boot('widget-teach.js'), d = w.document, host = d.getElementById('h');
    const build = () => {
      host.innerHTML = '';
      w.MVTeach.commit(host, { prompt: 'q', options: [{ value: 1, label: 'a' }, { value: 2, label: 'b' }], answer: () => 1, onHide: () => { if (rebuild) build(); } });
    };
    build();
    btns(w, '.mv-choice')[0].click();
    const press = (sel) => { const b = d.querySelector(sel); b.focus(); b.click(); };
    press('.mv-commit-reveal');
    assert.equal(d.activeElement, d.querySelector('.mv-commit-again'));
    press('.mv-commit-again');
    assert.ok(host.contains(d.activeElement) && !d.activeElement.hidden, `rebuild ${rebuild}: focus left the panel`);
    d.activeElement.blur();
    const at = d.activeElement;
    build();
    assert.equal(d.activeElement, at, 'a rebuild the reader did not ask for takes no focus');
  }
});

test('targets: calling a goal impossible and going to the next goal keep the focus on a button that shows', () => {
  const w = boot('widget-teach.js'), d = w.document;
  w.MVTeach.targets('#h', { state: () => 0, targets: [
    { goal: 'no', impossible: true, check: () => 'never' }, { goal: 'yes', check: () => 'not yet' }] });
  const [imp, next] = [d.querySelector('.mv-linkbtn'), d.querySelector('.mv-targets-next')];
  imp.focus(); imp.click();
  assert.equal(d.activeElement, next);
  next.click();
  assert.equal(d.activeElement, imp);
  imp.click();
  assert.equal(d.activeElement, btns(w, '.mv-target-tab')[1]);
});

test('boundary: records the crossing once and keeps it after returning inside', () => {
  const w = boot('widget-teach.js');
  const st = { x: 1 };
  const api = w.MVTeach.boundary('#h', { label: 'P', state: () => st, value: (s) => s.x, check: (s) => s.x <= 3 || `x = ${s.x} > 3` });
  let r = api.update();
  assert.equal(r.ok, true);
  st.x = 3; api.update();
  st.x = 4; r = api.update();
  assert.equal(r.ok, false);
  assert.equal(r.firstBad, 4);
  assert.equal(r.lastGood, 3);
  st.x = 6; r = api.update();
  assert.equal(r.firstBad, 4, 'pushing further does not move the mark');
  assert.equal(w.document.querySelector('.mv-boundary').dataset.state, 'fails');
  st.x = 2; api.update();
  assert.match(w.document.querySelector('.mv-boundary-msg').textContent, /Broke between 3 and 4: x = 4 > 3/);
});

test('contrast: one draw function paints every pane and the pane titles survive a redraw', () => {
  const w = boot('widget-teach.js');
  let k = 0;
  const api = w.MVTeach.contrast('#h', {
    viewBox: '0 0 100 100',
    cases: [{ label: 'left', v: 1 }, { label: 'right', v: 2 }],
    draw: (g, c) => { const t = w.document.createElementNS('http://www.w3.org/2000/svg', 'text'); t.textContent = String(c.v * k); g.appendChild(t); },
    caption: (c) => `case ${c.v}`,
  });
  k = 5; api.redraw();
  const panes = btns(w, '.mv-contrast-pane');
  assert.equal(panes.length, 2);
  assert.equal(panes[1].querySelector('g text').textContent, '10');
  assert.equal(panes[0].querySelector('svg > title').textContent, 'left');
  assert.equal(panes[1].querySelector('.mv-contrast-cap').textContent, 'case 2');
});

test('finsets: tap a source element, then its new image; keyboard does the same; the <title> survives', () => {
  const w = boot('widget-finsets.js');
  const svg = w.document.getElementById('s');
  const edits = [];
  const fig = w.MVFinSets.figure(svg, {
    sets: { A: { x: 60, y: 40, elems: ['a', 'b'], anchor: 'right' }, B: { x: 260, y: 40, elems: ['1', '2', '3'], anchor: 'left' } },
    maps: [{ id: 'f', from: 'A', to: 'B', values: [0, 2], editable: true, label: 'f' }],
    onEdit: (m, i, v) => edits.push([m, i, v]),
  });
  fig.draw();
  const key = (k) => svg.querySelector(`[data-key="${k}"]`);
  const click = (k) => key(k).dispatchEvent(new w.MouseEvent('click', { bubbles: true }));
  assert.equal(svg.querySelectorAll('path.mvfs-arrow').length, 2);
  assert.match(key('A:1').getAttribute('aria-label'), /f sends b to 3/);
  assert.equal(key('B:0'), null, 'targets are inert until a source is picked up');
  click('A:1');
  assert.deepEqual(JSON.parse(JSON.stringify(fig.held)), { set: 'A', i: 1 });
  assert.match(key('B:0').getAttribute('aria-label'), /set f of b to 1/);
  click('B:0');
  assert.deepEqual(fig.values('f'), [0, 0]);
  assert.equal(fig.held, null);
  key('A:0').dispatchEvent(new w.KeyboardEvent('keydown', { key: 'Enter', bubbles: true }));
  key('B:1').dispatchEvent(new w.KeyboardEvent('keydown', { key: ' ', bubbles: true }));
  assert.deepEqual(fig.values('f'), [1, 0]);
  assert.deepEqual(edits, [['f', 1, 0], ['f', 0, 1]]);
  click('A:0'); click('A:0');
  assert.equal(fig.held, null, 'tapping the picked element again puts it down');
  assert.equal(svg.querySelector('title').textContent, 'fig');
});

test('finsets: with two editable maps out of one set, the target set decides which map changes', () => {
  const w = boot('widget-finsets.js');
  const svg = w.document.getElementById('s');
  const fig = w.MVFinSets.figure(svg, {
    sets: { C: { x: 200, y: 40, elems: ['c'] }, A: { x: 60, y: 40, elems: ['a1', 'a2'] }, B: { x: 340, y: 40, elems: ['b1', 'b2'] } },
    maps: [{ id: 'f', from: 'C', to: 'A', values: [0], editable: true }, { id: 'g', from: 'C', to: 'B', values: [0], editable: true }],
  });
  fig.draw();
  const click = (k) => svg.querySelector(`[data-key="${k}"]`).dispatchEvent(new w.MouseEvent('click', { bubbles: true }));
  click('C:0'); click('B:1');
  assert.deepEqual([fig.values('f'), fig.values('g')], [[0], [1]]);
  click('C:0'); click('A:1');
  assert.deepEqual([fig.values('f'), fig.values('g')], [[1], [1]]);
});

test('finsets: a value of -1 draws no arrow', () => {
  const w = boot('widget-finsets.js');
  const svg = w.document.getElementById('s');
  const fig = w.MVFinSets.figure(svg, {
    sets: { A: { x: 60, y: 40, elems: ['a', 'b'] }, B: { x: 260, y: 40, elems: ['1'], row: true } },
    maps: [{ id: 'f', from: 'A', to: 'B', values: [-1, 0] }],
  });
  fig.draw();
  assert.equal(svg.querySelectorAll('path.mvfs-arrow').length, 1);
});

test('proof-scrubber ask: an asked step is withheld and blocks navigation until answered', () => {
  const w = boot('widget-teach.js', 'widget-proof-scrubber.js');
  const api = w.MVProofScrubber.init('#h', {
    steps: [
      { title: 'given', body: 'first body', svgInner: '<circle id="c0"/>' },
      { title: 'next', body: 'second body', svgInner: '<circle id="c1"/>', ask: { prompt: 'what next?', options: ['x', 'y'], answer: 1, why: 'because y' } },
      { title: 'end', body: 'third body' },
    ],
  });
  api.setStep(2);
  assert.equal(api.step, 1, 'cannot pass the unanswered step');
  const body = () => w.document.querySelector('.ps-step-body').textContent;
  assert.equal(body(), '');
  assert.match(w.document.querySelector('.ps-ask-q').textContent, /what next\?/);
  assert.ok(w.document.querySelector('#c0'), 'diagram shows the previous step');
  assert.equal(w.document.querySelector('#c1'), null);
  btns(w, '.mv-choice')[0].click();
  assert.match(body(), /second body/);
  assert.match(w.document.querySelector('.ps-ask .ps-why').textContent, /because y/);
  assert.ok(w.document.querySelector('#c1'));
  const marked = btns(w, '.mv-choice');
  assert.ok(marked[0].classList.contains('is-wrong'));
  assert.ok(marked[1].classList.contains('is-answer'));
  api.setStep(2);
  assert.equal(api.step, 2);
});

// The scrubber's timer, driven by hand: advance(ms) runs what falls due.
function scrubberWithClock(steps) {
  const w = boot('widget-teach.js', 'widget-proof-scrubber.js');
  let now = 0, id = 0;
  const due = new Map();
  w.setTimeout = (fn, ms) => { due.set(++id, { fn, at: now + ms }); return id; };
  w.clearTimeout = (k) => { due.delete(k); };
  const advance = (ms) => {
    const end = now + ms;
    for (;;) {
      const next = [...due].filter(([, t]) => t.at <= end).sort((a, b) => a[1].at - b[1].at)[0];
      if (!next) break;
      due.delete(next[0]);
      now = next[1].at;
      next[1].fn();
    }
    now = end;
  };
  const api = w.MVProofScrubber.init('#h', { autoplayMs: 1000, steps });
  const play = w.document.querySelector('.ps-play');
  return { w, api, play, advance, pending: () => due.size, label: () => play.getAttribute('aria-label') };
}
const ASKED = [
  { title: 'one', body: 'b1' },
  { title: 'two', body: 'b2' },
  { title: 'three', body: 'b3', ask: { prompt: 'q3', options: ['x', 'y'], answer: 1, why: 'because y' } },
  { title: 'four', body: 'b4' },
  { title: 'five', body: 'b5' },
];
const showMe = (w) => btns(w, '.ps-ask .mv-linkbtn').find((b) => /show me/.test(b.textContent));

for (const [how, delay, answer] of [
  ['a fast answer', 10, (w) => btns(w, '.mv-choice')[1].click()],
  ['a slow answer', 5000, (w) => btns(w, '.mv-choice')[0].click()],
  ['"just show me"', 10, (w) => showMe(w).click()],
]) {
  test(`proof-scrubber play: stops on arriving at a question and stays after ${how}`, () => {
    const { w, api, play, advance, pending, label } = scrubberWithClock(ASKED);
    play.click();
    assert.equal(label(), 'Pause');
    advance(2000);
    assert.equal(api.step, 2);
    assert.deepEqual([label(), play.textContent, play.disabled, pending()], ['Play', '▶ play', true, 0]);
    advance(delay);
    answer(w);
    assert.deepEqual([label(), play.disabled], ['Play', false]);
    advance(20000);
    assert.equal(api.step, 2, 'the reasons stay until the reader goes on');
    play.click();
    advance(1000);
    assert.deepEqual([api.step, label()], [3, 'Pause']);
    advance(1000);
    assert.deepEqual([api.step, label(), play.disabled, pending()], [4, 'Play', false, 0], 'stops on arriving at the last step');
    // replay goes through the answered question to the end
    play.click();
    assert.equal(api.step, 0);
    advance(4000);
    assert.deepEqual([api.step, label()], [4, 'Play']);
  });
}

test('proof-scrubber play: pausing and scrubbing cancel the timer', () => {
  const { w, api, play, advance, pending, label } = scrubberWithClock(ASKED);
  play.click(); advance(500); play.click();
  assert.deepEqual([label(), pending()], ['Play', 0]);
  advance(5000);
  assert.equal(api.step, 0);
  play.click(); advance(500);
  const slider = w.document.querySelector('input[type=range]');
  slider.value = '1';
  slider.dispatchEvent(new w.Event('input'));
  assert.deepEqual([api.step, label(), pending()], [1, 'Play', 0]);
  advance(5000);
  assert.equal(api.step, 1);
  api.play(); api.play();
  assert.equal(pending(), 1, 'starting twice keeps one timer');
  advance(1000);
  api.play();
  assert.deepEqual([label(), play.disabled, pending()], ['Play', true, 0], 'play cannot start on an unanswered question');
});

test('proof-scrubber play: a focused play button hands its focus to the question it stops at', () => {
  const { w, play, advance } = scrubberWithClock(ASKED);
  play.focus(); play.click(); advance(2000);
  assert.equal(w.document.activeElement, w.document.querySelector('.ps-ask-q'));
});

for (const [how, act, verdict, describedBy] of [
  ['right', (w) => btns(w, '.mv-choice')[1], 'Right.', /^\s*because y$/],
  ['wrong', (w) => btns(w, '.mv-choice')[0], 'Not that one.', /^y.*because y$/],
  ['shown', showMe, 'Here is the answer.', /^y.*because y$/],
]) {
  test(`proof-scrubber ask: focus lands on the feedback, then "next step" (${how})`, () => {
    const { w, api, play } = scrubberWithClock(ASKED);
    const d = w.document;
    api.setStep(2);
    const b = act(w);
    b.focus(); b.click();
    const fb = d.querySelector('.ps-feedback');
    assert.equal(d.activeElement, fb);
    const text = (attr) => fb.getAttribute(attr).split(' ').map((id) => d.getElementById(id).textContent).join(' ');
    assert.equal(text('aria-labelledby'), verdict);
    assert.match(text('aria-describedby'), describedBy);
    assert.ok(btns(w, '.mv-choice').every((c) => c.tabIndex === -1), 'settled options are out of the tab order');
    const next = d.querySelector('.ps-next');
    assert.ok(fb.compareDocumentPosition(next) & w.Node.DOCUMENT_POSITION_FOLLOWING);
    next.focus(); next.click();
    assert.equal(api.step, 3);
    assert.equal(d.activeElement, d.querySelector('.ps-step-title'));
    // coming back by its chip keeps focus there and shows the same feedback
    const chip = btns(w, '.ps-chip')[2];
    chip.focus(); chip.click();
    assert.equal(d.activeElement, chip);
    assert.equal(d.querySelector('.ps-verdict').textContent, verdict);
    assert.equal(play.disabled, false);
  });
}

// Outcome events (widgets/README.md § "Outcome events"): each pattern
// publishes what the reader did as a bubbling `mv:outcome` from its panel.
function outcomes(w) {
  const h = w.document.getElementById('h');
  const widget = w.document.createElement('div');
  widget.className = 'widget';
  widget.id = 'w-t';
  h.replaceWith(widget);
  widget.appendChild(h);
  const got = [];
  w.document.addEventListener('mv:outcome', (e) => got.push(JSON.parse(JSON.stringify(e.detail))));
  return got;
}

test('commit publishes one prediction per reveal: correct, wrong, or shown without a commitment', () => {
  const w = boot('widget-teach.js');
  const got = outcomes(w);
  const api = w.MVTeach.commit('#h', { prompt: 'q', options: [{ value: 1, label: 'one' }, { value: 2, label: 'two' }], answer: () => 2, explain: () => '' });
  btns(w, '.mv-choice')[0].click();
  assert.deepEqual(got, [], 'committing is not an outcome');
  api.reveal();
  api.reveal();
  assert.deepEqual(got, [{ kind: 'prediction', widget: 'w-t', item: 'w-t', outcome: 'wrong' }]);
  api.reset();
  assert.equal(got.length, 1, 'asking again is not an outcome');
  btns(w, '.mv-choice')[1].click();
  w.document.querySelector('.mv-commit-reveal').click();
  api.reset();
  btns(w, '.mv-linkbtn').find((b) => /show me/.test(b.textContent)).click();
  assert.deepEqual(got.map((d) => d.outcome), ['wrong', 'correct', 'shown']);
});

test('targets publish a goal once, when it is first met or rightly called impossible', () => {
  const w = boot('widget-teach.js');
  const got = outcomes(w);
  const st = { n: 0 };
  const api = w.MVTeach.targets('#h', {
    state: () => st,
    targets: [
      { goal: 'make n = 2', check: (s) => s.n === 2 || 'no', why: '' },
      { goal: 'make n = 5', check: (s) => s.n === 5 || 'no', hint: 'go on', why: '' },
      { goal: 'make n negative', check: () => 'no', impossible: true, why: '' },
    ],
  });
  api.update();
  assert.deepEqual(got, [], 'an unmet goal is not an outcome');
  st.n = 2; api.update(); api.update();
  st.n = 0; api.update(); st.n = 2; api.update();
  assert.deepEqual(got, [{ kind: 'goal', widget: 'w-t', item: 'w-t#1', outcome: 'met' }]);
  api.select(1); api.concede();
  assert.equal(got.length, 1, 'calling a possible goal impossible meets nothing');
  api.select(2); api.concede(); api.update();
  api.select(0);
  assert.deepEqual(got.map((d) => d.item), ['w-t#1', 'w-t#3']);
});

test('proof-scrubber ask publishes a prediction for the step: right, wrong, or shown', () => {
  const w = boot('widget-teach.js', 'widget-proof-scrubber.js');
  const got = outcomes(w);
  // On a page the scrubber's container is the widget itself (it adds the class).
  const api = w.MVProofScrubber.init('#w-t', {
    steps: [
      { title: 'given', body: 'b0' },
      { title: 'next', body: 'b1', ask: { prompt: 'what next?', options: ['x', 'y'], answer: 1 } },
      { title: 'then', body: 'b2', ask: { prompt: 'and then?', options: ['x', 'y'], answer: 0 } },
    ],
  });
  api.setStep(1);
  assert.deepEqual(got, [], 'reaching an asked step is not an outcome');
  btns(w, '.ps-ask .mv-choice')[0].click();
  assert.deepEqual(got, [{ kind: 'prediction', widget: 'w-t', item: 'w-t#2', outcome: 'wrong' }]);
  api.setStep(2);
  btns(w, '.ps-ask .mv-linkbtn').find((b) => /show me/.test(b.textContent)).click();
  api.setStep(1); api.setStep(2);
  assert.deepEqual(got.map((d) => [d.item, d.outcome]), [['w-t#2', 'wrong'], ['w-t#3', 'shown']], 'revisiting an answered step publishes nothing');
});
