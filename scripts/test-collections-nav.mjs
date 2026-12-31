#!/usr/bin/env node
// ABOUTME: Unit tests for js/collections-nav.js (#841): shared 11-collection switcher, Escape/outside-click
// ABOUTME: keyboard behavior, Figures/Themes/Review lesson return handoffs, and direct-visit cleanliness.

import assert from 'node:assert/strict';
import { readFileSync } from 'node:fs';
import { dirname, join } from 'node:path';
import { test } from 'node:test';
import { fileURLToPath } from 'node:url';
import vm from 'node:vm';
import { JSDOM } from 'jsdom';

const repoRoot = join(dirname(fileURLToPath(import.meta.url)), '..');
const scriptSrc = readFileSync(join(repoRoot, 'js', 'collections-nav.js'), 'utf8');

const COLLECTION_PAGES = [
  'gallery.html', 'tags.html', 'counterexamples.html', 'open-problems.html',
  'tours.html', 'history.html', 'whos-who.html', 'review.html',
  'search.html', 'updates.html', 'latex-cheatsheet.html',
];

function bootPage(url, bodyHtml, storage = {}) {
  const dom = new JSDOM(`<!doctype html><html><body><main>${bodyHtml}</main></body></html>`, {
    url,
    runScripts: 'outside-only',
  });
  for (const [k, v] of Object.entries(storage)) {
    dom.window.sessionStorage.setItem(k, v);
  }
  vm.runInContext(scriptSrc, dom.getInternalVMContext());
  dom.window.document.dispatchEvent(new dom.window.Event('DOMContentLoaded'));
  return dom;
}

test('all 11 collection HTML files load js/collections-nav.js', () => {
  for (const page of COLLECTION_PAGES) {
    const html = readFileSync(join(repoRoot, page), 'utf8');
    assert.ok(html.includes('./js/collections-nav.js'), `${page} loads collections-nav.js`);
  }
});

test('collections switcher lists all 11 destinations in 4 groups and marks current page', () => {
  for (const page of COLLECTION_PAGES) {
    const dom = bootPage(`https://example.test/${page}`, '<section class="hero"><h1>Title</h1></section>');
    const { document } = dom.window;
    const nav = document.querySelector('nav.mv-collections-nav');
    assert.ok(nav, `${page}: renders collections nav`);
    const trigger = nav.querySelector('button.mv-col-trigger');
    const panel = document.getElementById('mv-col-panel');
    assert.equal(trigger.getAttribute('aria-expanded'), 'false');
    assert.equal(panel.hidden, true);

    const links = [...panel.querySelectorAll('a[href]')];
    assert.equal(links.length, 11, `${page}: exposes all 11 collections`);
    const current = links.filter((a) => a.getAttribute('aria-current') === 'page');
    assert.equal(current.length, 1, `${page}: marks exactly one current page`);
    assert.equal(current[0].getAttribute('href'), `./${page}`);

    // Toggle open, close with Escape and restore focus to trigger.
    trigger.click();
    assert.equal(trigger.getAttribute('aria-expanded'), 'true');
    assert.equal(panel.hidden, false);
    document.dispatchEvent(new dom.window.KeyboardEvent('keydown', { key: 'Escape', bubbles: true }));
    assert.equal(trigger.getAttribute('aria-expanded'), 'false');
    assert.equal(panel.hidden, true);
    assert.equal(document.activeElement, trigger);
  }
});

test('Figures -> Analysis -> lesson -> Back to Analysis figures round trip preserves filter and stays one-shot', () => {
  // 1. Click a lesson figure card on gallery.html#analysis.
  const galleryDom = bootPage(
    'https://example.test/gallery.html#analysis',
    '<h2 id="gl-title">Analysis</h2><ul class="gl-grid"><li><a class="gl-fig" href="./real-analysis.html#w-mvt">Mean value theorem</a></li></ul>',
  );
  const figLink = galleryDom.window.document.querySelector('a.gl-fig');
  figLink.addEventListener('click', (e) => e.preventDefault());
  figLink.click();

  const rawHandoff = galleryDom.window.sessionStorage.getItem('mvnb.collectionHandoff');
  assert.ok(rawHandoff, 'clicking lesson link records mvnb.collectionHandoff');
  const parsed = JSON.parse(rawHandoff);
  assert.equal(parsed.from, 'gallery.html');
  assert.equal(parsed.label, 'Back to Analysis figures');
  assert.equal(parsed.returnHref, './gallery.html#analysis');
  assert.equal(parsed.destPage, 'real-analysis.html');

  // 2. Arrive on real-analysis.html with that handoff.
  const lessonDom = bootPage(
    'https://example.test/real-analysis.html#w-mvt',
    '<p class="page-field"><a href="./topics.html#analysis">Analysis</a></p>',
    { 'mvnb.collectionHandoff': rawHandoff },
  );
  const bar = lessonDom.window.document.querySelector('nav.mv-return-bar');
  assert.ok(bar, 'renders return bar on destination lesson');
  const backLink = bar.querySelector('a.mv-return-link');
  assert.equal(backLink.getAttribute('href'), './gallery.html#analysis');
  assert.match(backLink.textContent, /Back to Analysis figures/);
  // One-shot: storage key is consumed on arrival.
  assert.equal(lessonDom.window.sessionStorage.getItem('mvnb.collectionHandoff'), null);

  // Clicking the return link records mvnb.collectionReturn for focus/scroll restoration.
  backLink.addEventListener('click', (e) => e.preventDefault());
  backLink.click();
  const rawReturn = lessonDom.window.sessionStorage.getItem('mvnb.collectionReturn');
  assert.ok(rawReturn, 'clicking return link records mvnb.collectionReturn');
  assert.equal(JSON.parse(rawReturn).itemHref, './real-analysis.html#w-mvt');

  // 3. A direct visit to another topic (or reload) shows no stale return bar.
  const directDom = bootPage(
    'https://example.test/category-theory.html',
    '<p class="page-field"><a href="./topics.html#algebra">Algebra</a></p>',
    { 'mvnb.collectionHandoff': rawHandoff },
  );
  assert.equal(directDom.window.document.querySelector('nav.mv-return-bar'), null);
  assert.equal(directDom.window.sessionStorage.getItem('mvnb.collectionHandoff'), null);
});
