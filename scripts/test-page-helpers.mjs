#!/usr/bin/env node
// ABOUTME: Unit tests for js/page-helpers.js, the globals every topic page's widget scripts call.
// ABOUTME: Runs the real file (and the pinned KaTeX auto-render) in jsdom; setMathHTML, and playback on the widgets that use it.
//
// setMathHTML(el, html) has two regimes a widget hits in practice: its first
// render runs while the page parses, before the deferred KaTeX scripts load
// (the TeX must survive for the template's page-wide pass), and every later
// render runs with KaTeX present (the TeX must come out typeset, with the
// page's macros).

import { readFileSync } from 'node:fs';
import { dirname, join } from 'node:path';
import { fileURLToPath, pathToFileURL } from 'node:url';
import assert from 'node:assert/strict';
import { test } from 'node:test';

import { readTopicPage } from './lib/site-files.mjs';

const scriptsDir = dirname(fileURLToPath(import.meta.url));
const repoRoot = join(scriptsDir, '..');
const { JSDOM } = await import(pathToFileURL(join(scriptsDir, 'node_modules', 'jsdom', 'lib', 'api.js')).href);

const HELPERS = readFileSync(join(repoRoot, 'js', 'page-helpers.js'), 'utf8');
const KATEX_DIST = join(scriptsDir, 'node_modules', 'katex', 'dist');
const KATEX = readFileSync(join(KATEX_DIST, 'katex.min.js'), 'utf8');
const AUTO_RENDER = readFileSync(join(KATEX_DIST, 'contrib', 'auto-render.min.js'), 'utf8');

function boot({ katex }) {
  const dom = new JSDOM('<!doctype html><body><div id="out"></div></body>', { runScripts: 'outside-only' });
  const w = dom.window;
  w.eval('window.MVKatexMacros = { "\\\\Gal": "\\\\operatorname{Gal}" };');
  if (katex) { w.eval(KATEX); w.eval(AUTO_RENDER); }
  w.eval(HELPERS);
  return w;
}

test('setMathHTML before KaTeX loads leaves the TeX for the page-wide pass', () => {
  const w = boot({ katex: false });
  const out = w.document.getElementById('out');
  w.eval(`setMathHTML(document.getElementById('out'), 'order $\\\\ell^n$ and <strong>more</strong>')`);
  assert.equal(out.textContent, 'order $\\ell^n$ and more');
  assert.equal(out.querySelector('strong').textContent, 'more');
  assert.equal(out.querySelector('.katex'), null);
});

test('setMathHTML with KaTeX typesets inline maths and keeps the HTML around it', () => {
  const w = boot({ katex: true });
  const out = w.document.getElementById('out');
  w.eval(`setMathHTML(document.getElementById('out'), '<strong>b</strong> is $\\\\mathbb{Z}_\\\\ell^\\\\times$ now')`);
  assert.equal(out.querySelector('strong').textContent, 'b');
  const k = out.querySelectorAll('.katex');
  assert.equal(k.length, 1);
  assert.equal(k[0].querySelector('annotation').textContent, '\\mathbb{Z}_\\ell^\\times');
  assert.ok(!out.textContent.includes('$'), `raw delimiter left: ${out.textContent}`);
});

test('setMathHTML uses the page macros (MVKatexMacros)', () => {
  const w = boot({ katex: true });
  const out = w.document.getElementById('out');
  w.eval(`setMathHTML(document.getElementById('out'), '$\\\\Gal(K/\\\\mathbb{Q})$')`);
  assert.equal(out.querySelector('.katex-error'), null, out.innerHTML.slice(0, 200));
  // \operatorname renders its name upright as one mop span: "Gal" survives as text.
  assert.ok(out.querySelector('.katex-html').textContent.startsWith('Gal('), out.querySelector('.katex-html').textContent);
});

test('setMathHTML replaces earlier content instead of appending', () => {
  const w = boot({ katex: true });
  const out = w.document.getElementById('out');
  w.eval(`setMathHTML(document.getElementById('out'), '$a$'); setMathHTML(document.getElementById('out'), '$b$')`);
  assert.equal(out.querySelectorAll('.katex').length, 1);
  assert.equal(out.querySelector('annotation').textContent, 'b');
});

test('the other helpers still load: SVG builds namespaced elements', () => {
  // A top-level const lives only in the eval that declared it, so build the
  // element in the same script as the helpers, as a page's inline script would.
  const w = new JSDOM('<!doctype html><body></body>', { runScripts: 'outside-only' }).window;
  const el = w.eval(HELPERS + `\n;SVG('circle', { r: 3 })`);
  assert.equal(el.namespaceURI, 'http://www.w3.org/2000/svg');
  assert.equal(el.getAttribute('r'), '3');
});

// playback: the clock, the frame rate, the viewport and the tab are all driven by hand.
function stage(html, script, hz) {
  const dom = new JSDOM(`<!doctype html><body>${html}</body>`, { runScripts: 'outside-only' });
  const w = dom.window;
  let now = 0, id = 0, frames = new Map(), hidden = false, observers = [];
  w.requestAnimationFrame = (fn) => { frames.set(++id, fn); return id; };
  w.cancelAnimationFrame = (k) => { frames.delete(k); };
  w.IntersectionObserver = class {
    constructor(cb) { this.cb = cb; }
    observe() { observers.push(this); }
    disconnect() { observers = observers.filter((o) => o !== this); }
  };
  Object.defineProperty(w.document, 'hidden', { get: () => hidden });
  w.eval(HELPERS + '\n' + script);
  return {
    w, $: (s) => w.document.querySelector(s), loops: () => frames.size,
    run(ms, rate = hz) {
      for (let k = Math.round(ms * rate / 1000); k > 0; k--) {
        now += 1000 / rate;
        const due = [...frames.values()];
        frames = new Map();
        for (const fn of due) fn(now);
      }
    },
    inView(v) { for (const o of [...observers]) o.cb([{ isIntersecting: v }]); },
    hide(v) { hidden = v; w.document.dispatchEvent(new w.Event('visibilitychange')); },
    input(sel, v) { const e = this.$(sel); e.value = v; e.dispatchEvent(new w.Event('input', { bubbles: true })); },
  };
}
// The widget as its page ships it: markup and driving script from the rendered page.
function pageWidget(topic, id, hz = 60) {
  const doc = new JSDOM(readTopicPage(repoRoot, topic)).window.document;
  const control = doc.querySelector(`#${id} input[type=range]`).id;
  const script = [...doc.querySelectorAll('script:not([src])')].find((s) => s.textContent.includes(control) && s.textContent.includes('playback('));
  return stage(doc.getElementById(id).outerHTML, script.textContent, hz);
}
// Two small figures that use playback in its two ways: smooth motion, and steps with an end and a reset.
const EXAMPLES = [
  {
    name: 'smooth motion', at: (s) => +s.$('#pos').value,
    html: '<div id="w"><svg id="fig"></svg><input type="range" id="pos" min="0" max="1000" value="0"><button id="go">play</button></div>',
    script: `let x = 0;
      playback($('#go'), { figure: $('#fig'), slider: $('#pos'), frame: (dt) => { x = Math.min(1000, x + 40 * dt); $('#pos').value = x; return x < 1000; } });`,
  },
  {
    name: 'steps', at: (s) => +s.$('#out').textContent,
    html: '<div id="w"><svg id="fig"></svg><span id="out">0</span><button id="go">play</button><button id="reset">reset</button></div>',
    script: `let n = 0;
      const show = (k) => { n = k; $('#out').textContent = n; };
      const player = playback($('#go'), { figure: $('#fig'), every: 40, onStart: () => { if (n >= 140) show(0); }, step: () => { show(n + 1); return n < 140; } });
      $('#reset').addEventListener('click', () => { player.pause(); show(0); });`,
  },
];
for (const { name, html, script, at } of EXAMPLES) {
  const play = '#go';
  test(`playback, ${name}: the same distance in the same time at 60 and 120 Hz`, () => {
    const [a, b] = [60, 120].map((hz) => {
      const s = stage(html, script, hz), from = at(s);
      s.$(play).click(); s.run(800);
      return at(s) - from;
    });
    assert.ok(a > 10, `moved only ${a}`);
    assert.ok(Math.abs(a - b) <= 1, `${a} at 60 Hz, ${b} at 120 Hz`);
  });
  test(`playback, ${name}: holds off screen and in a hidden tab, goes on without a jump, and keeps a pause`, () => {
    const s = stage(html, script, 60);
    s.$(play).click(); s.run(200);
    for (const [leave, back] of [[() => s.inView(false), () => s.inView(true)], [() => s.hide(true), () => s.hide(false)]]) {
      const left = at(s);
      leave(); s.run(5000);
      assert.equal(at(s), left);
      assert.match(s.$(play).textContent, /pause/);
      back(); s.run(50);
      assert.ok(at(s) - left <= 3, `jumped from ${left} to ${at(s)}`);
      s.run(200);
      assert.ok(at(s) > left);
    }
    s.$(play).click();
    const paused = at(s);
    s.inView(false); s.hide(true); s.hide(false); s.inView(true); s.run(1000);
    assert.equal(at(s), paused);
    assert.equal(s.loops(), 0);
  });
}
test('playback, steps: stops at the end, and reset stops it at the start', () => {
  const { html, script, at } = EXAMPLES[1], s = stage(html, script, 60);
  s.$('#go').click(); s.run(7000);
  assert.deepEqual([at(s), s.$('#go').textContent, s.loops()], [140, 'play', 0]);
  s.$('#go').click(); s.run(400);
  assert.ok(at(s) > 5 && at(s) < 15, `replays from the start, at ${at(s)}`);
  s.$('#reset').click(); s.run(1000);
  assert.deepEqual([at(s), s.$('#go').textContent, s.loops()], [0, 'play', 0]);
});

// A figure with a slider that shows the position of the playback: its value goes from −100 to max.
const sliderFigure = (step, max) => stage(
  `<div id="w-run"><input type="range" id="run-t" min="-100" max="${max}" value="-100"><button id="run-play">play</button></div>`,
  `{ const s = document.getElementById('run-t');
     playback(document.getElementById('run-play'), { figure: document.getElementById('w-run'), slider: s, every: 60,
       onStart(){ if(+s.value >= ${max}) s.value = -100; },
       step(){ s.value = Math.min(${max}, +s.value + ${step}); return +s.value < ${max}; } }); }`, 60);
for (const { step, max } of [{ step: 1, max: 110 }, { step: 2, max: 100 }]) {
  test(`playback with a slider, in steps of ${step}: moving the slider pauses it there, and play goes on from there`, () => {
    const s = sliderFigure(step, max), slider = '#run-t', play = '#run-play';
    const at = () => +s.$(slider).value;
    for (const v of [10, max - step]) {
      s.$(play).click(); s.run(500);
      assert.equal(s.$(play).textContent, 'pause');
      s.input(slider, v);
      assert.deepEqual([at(), s.$(play).textContent, s.loops()], [v, 'play', 0]);
      s.run(1000);
      assert.equal(at(), v);
      s.$(play).click();
      assert.equal(s.loops(), 1);
      s.run(100);
      assert.equal(at(), v + step);
      s.$(play).click();
    }
    s.$(play).click(); s.run(100);
    s.$(slider).dispatchEvent(new s.w.Event('pointerdown'));
    assert.equal(s.$(play).textContent, 'play', 'taking hold of the slider pauses before it moves');
    s.input(slider, max);
    s.$(play).click(); s.run(100);
    assert.ok(at() < 0, 'play at the end starts again');
    s.run(20000);
    assert.deepEqual([at(), s.$(play).textContent, s.loops()], [max, 'play', 0]);
  });
}

test('dragSurface sets touch-action:none and prevents single-finger touchmove scroll without blocking two-finger pinch', () => {
  const s = stage('<svg id="fig"></svg>', 'dragSurface($("#fig"));', 60);
  const svg = s.$('#fig');
  assert.equal(svg.style.touchAction, 'none');
  const one = new s.w.Event('touchmove', { bubbles: true, cancelable: true });
  one.touches = [{ clientX: 20, clientY: 30 }];
  svg.dispatchEvent(one);
  assert.equal(one.defaultPrevented, true, 'single-finger touchmove is prevented');

  const two = new s.w.Event('touchmove', { bubbles: true, cancelable: true });
  two.touches = [{ clientX: 20, clientY: 30 }, { clientX: 60, clientY: 70 }];
  svg.dispatchEvent(two);
  assert.equal(two.defaultPrevented, false, 'two-finger pinch touchmove is not prevented');
});
