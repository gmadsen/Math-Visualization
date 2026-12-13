#!/usr/bin/env node
// ABOUTME: Unit tests for js/page-helpers.js, the globals every topic page's widget scripts call.
// ABOUTME: Runs the real file (and the pinned KaTeX auto-render) in jsdom; focus is setMathHTML.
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
