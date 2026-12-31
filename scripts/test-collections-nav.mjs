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
import { storyPages } from './lib/site-files.mjs';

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

test('Search preserves live typed #q query in returnHref even when location.search is empty or stale', () => {
  // Typed from bare search.html
  const dom1 = bootPage(
    'https://example.test/search.html',
    '<input type="search" id="q" value="galois group"><section id="results"><a href="./galois.html#main">Galois</a></section>',
  );
  const hit1 = dom1.window.document.querySelector('#results a');
  hit1.addEventListener('click', (e) => e.preventDefault());
  hit1.click();
  const h1 = JSON.parse(dom1.window.sessionStorage.getItem('mvnb.collectionHandoff'));
  assert.equal(h1.returnHref, './search.html?q=galois+group');

  // Edited after arriving with ?q=prime
  const dom2 = bootPage(
    'https://example.test/search.html?q=prime',
    '<input type="search" id="q" value="cohomology"><section id="results"><a href="./sheaf-cohomology.html">Sheaf cohomology</a></section>',
  );
  const hit2 = dom2.window.document.querySelector('#results a');
  hit2.addEventListener('click', (e) => e.preventDefault());
  hit2.click();
  const h2 = JSON.parse(dom2.window.sessionStorage.getItem('mvnb.collectionHandoff'));
  assert.equal(h2.returnHref, './search.html?q=cohomology');
});

test('delayed async collection render restores focus and scroll via MutationObserver after > 60 ms', async () => {
  const scrollCalls = [];
  const dom = new JSDOM(
    '<!doctype html><html><body><main><h2 id="gl-title">Analysis</h2><ul class="gl-grid"></ul></main></body></html>',
    { url: 'https://example.test/gallery.html#analysis', runScripts: 'outside-only' },
  );
  dom.window.scrollTo = (x, y) => scrollCalls.push([x, y]);
  dom.window.sessionStorage.setItem('mvnb.collectionReturn', JSON.stringify({
    page: 'gallery.html',
    itemHref: './real-analysis.html#w-mvt',
    scrollY: 420,
  }));
  vm.runInContext(scriptSrc, dom.getInternalVMContext());
  dom.window.document.dispatchEvent(new dom.window.Event('DOMContentLoaded'));

  // Simulate gallery/<field>.js taking 120 ms to render links into main.
  await new Promise((r) => setTimeout(r, 120));
  const link = dom.window.document.createElement('a');
  link.href = './real-analysis.html#w-mvt';
  link.textContent = 'Mean value theorem';
  dom.window.document.querySelector('.gl-grid').appendChild(link);

  // MutationObserver delivers asynchronously on microtask turn.
  await new Promise((r) => setTimeout(r, 20));
  assert.equal(dom.window.document.activeElement, link, 'focus restored after delayed render');
  assert.deepEqual(scrollCalls, [[0, 420]], 'scrollY restored after delayed render');
});

test('Escape in the open menu stays there even when the page listens after it, as Themes and Tours do', () => {
  const dom = bootPage('https://example.test/tags.html#duality', '<section class="hero"><h1>Themes</h1></section>');
  const { document, KeyboardEvent } = dom.window;
  let closed = 0;
  document.addEventListener('keydown', (e) => {
    if (e.key === 'Escape' && !document.querySelector('.mv-col-trigger[aria-expanded="true"]')) closed++;
  }, true);
  const escape = () => document.dispatchEvent(new KeyboardEvent('keydown', { key: 'Escape', bubbles: true, cancelable: true }));
  document.querySelector('.mv-col-trigger').click();
  escape();
  assert.equal(document.getElementById('mv-col-panel').hidden, true);
  assert.equal(closed, 0, 'Escape closed the menu and the theme behind it');
  escape();
  assert.equal(closed, 1);
});

test('a lesson opened in a new tab or window leaves no way back for a later visit', () => {
  for (const key of ['ctrlKey', 'metaKey', 'shiftKey']) {
    const dom = bootPage('https://example.test/search.html?q=prime', '<a href="./galois.html#main">Galois</a>');
    const a = dom.window.document.querySelector('main > a');
    a.addEventListener('click', (e) => e.preventDefault());
    a.dispatchEvent(new dom.window.MouseEvent('click', { bubbles: true, cancelable: true, [key]: true }));
    assert.equal(dom.window.sessionStorage.getItem('mvnb.collectionHandoff'), null, key);
  }
});

test('the way back from a theme names it', () => {
  const label = (shown) => {
    const dom = bootPage('https://example.test/tags.html#duality',
      `<section class="tag-detail${shown ? ' shown' : ''}"><h2 id="td-title">Duality</h2><a href="./galois.html#main">Galois</a></section>`);
    const a = dom.window.document.querySelector('.tag-detail a');
    a.addEventListener('click', (e) => e.preventDefault());
    a.click();
    return JSON.parse(dom.window.sessionStorage.getItem('mvnb.collectionHandoff')).label;
  };
  assert.equal(label(true), 'Back to the Duality theme');
  assert.equal(label(false), 'Back to Themes');
  assert.match(readFileSync(join(repoRoot, 'tags.html'), 'utf8'), /class="tag-detail"[^>]*>[\s\S]*id="td-title"/);
});

test('a story shows the way back from its directory, and is not taken for the topic of the same slug', () => {
  const dom = bootPage('https://example.test/notes/open-problems.html', '<a href="./stories/bsd.html#s1">BSD</a>');
  const a = dom.window.document.querySelector('main > a');
  a.addEventListener('click', (e) => e.preventDefault());
  a.click();
  const handoff = dom.window.sessionStorage.getItem('mvnb.collectionHandoff');
  assert.equal(JSON.parse(handoff).destPage, 'stories/bsd.html');
  const backOn = (url) => {
    const at = new JSDOM('<!doctype html><html><body><main></main></body></html>', { url, runScripts: 'outside-only' });
    at.window.sessionStorage.setItem('mvnb.collectionHandoff', handoff);
    vm.runInContext(scriptSrc, at.getInternalVMContext());
    at.window.document.dispatchEvent(new at.window.Event('DOMContentLoaded'));
    return at.window.document.querySelector('.mv-return-link')?.href;
  };
  assert.equal(backOn('https://example.test/notes/stories/bsd.html'), 'https://example.test/notes/open-problems.html');
  assert.equal(backOn('https://example.test/notes/bsd.html'), undefined);
});

test('every story can show the way back to the collection that linked to it', () => {
  for (const { name, path } of storyPages(repoRoot)) assert.match(readFileSync(path, 'utf8'), /js\/collections-nav\.js/, name);
});

test('tags.html Escape handler does not close selected theme while Collections menu is open', () => {
  const tagsHtml = readFileSync(join(repoRoot, 'tags.html'), 'utf8');
  assert.ok(
    tagsHtml.includes('.mv-col-trigger[aria-expanded="true"]'),
    'tags.html exempts open Collections switcher from its capture-phase Escape listener',
  );

  // Simulate tags.html capture listener registered BEFORE deferred collections-nav.js.
  const dom = new JSDOM(
    '<!doctype html><html><body><main><section class="hero"><h1>Themes</h1></section></main></body></html>',
    { url: 'https://example.test/tags.html#duality', runScripts: 'outside-only' },
  );
  let themeClosed = 0;
  dom.window.document.addEventListener('keydown', (e) => {
    if (e.key === 'Escape' && !dom.window.document.querySelector('nav.toc .toc-more [aria-expanded="true"], .toc-more-btn[aria-expanded="true"], .mv-col-trigger[aria-expanded="true"]')) {
      themeClosed++;
    }
  }, true);

  vm.runInContext(scriptSrc, dom.getInternalVMContext());
  dom.window.document.dispatchEvent(new dom.window.Event('DOMContentLoaded'));

  const trigger = dom.window.document.querySelector('.mv-col-trigger');
  const panel = dom.window.document.getElementById('mv-col-panel');
  trigger.click();
  assert.equal(panel.hidden, false);

  // First Escape closes only Collections, leaving the selected theme open.
  dom.window.document.dispatchEvent(new dom.window.KeyboardEvent('keydown', { key: 'Escape', bubbles: true }));
  assert.equal(panel.hidden, true);
  assert.equal(themeClosed, 0, 'theme must remain open when Escape dismisses Collections');

  // Second Escape closes the theme as normal.
  dom.window.document.dispatchEvent(new dom.window.KeyboardEvent('keydown', { key: 'Escape', bubbles: true }));
  assert.equal(themeClosed, 1, 'subsequent Escape closes theme once Collections is dismissed');
});
