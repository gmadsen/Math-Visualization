#!/usr/bin/env node
// ABOUTME: Unit and fixture tests for scripts/lib/deep-links.mjs, scripts/validate-deep-links.mjs, and
// ABOUTME: concepts/migrations.json (#637 item 13), plus a live validation check over the real repository.

import assert from 'node:assert/strict';
import { mkdirSync, mkdtempSync, rmSync, writeFileSync } from 'node:fs';
import { tmpdir } from 'node:os';
import { dirname, join, resolve } from 'node:path';
import { fileURLToPath } from 'node:url';
import { test } from 'node:test';
import { extractAnchorHrefs, extractElementIds, resolveAlias, validateDeepLinks } from './lib/deep-links.mjs';

const repoRoot = resolve(dirname(fileURLToPath(import.meta.url)), '..');

function makeFixture(mutate = () => {}) {
  const dir = mkdtempSync(join(tmpdir(), 'mvnb-deeplinks-'));
  const write = (rel, content) => {
    const p = join(dir, rel);
    mkdirSync(dirname(p), { recursive: true });
    writeFileSync(p, content);
  };
  write('index.html', '<!doctype html><html><body><a href="./alpha.html#intro">Alpha</a><a href="./topics.html#algebra">Algebra</a><a href="./stories/arc.html#s1">Story</a></body></html>');
  write('topics.html', '<!doctype html><html><body><main id="top"></main></body></html>');
  write('content/alpha.json', JSON.stringify({ topic: 'alpha' }));
  write('build/pages/alpha.html', '<!doctype html><html><body><section id="intro"><a href="#details">More</a></section><section id="details"><a href="./index.html">Home</a></section></body></html>');
  write('stories/arc.json', JSON.stringify({
    slug: 'arc',
    title: 'Arc Story',
    heading: 'Arc Story',
    legacyFile: 'capstone-arc-story.html',
  }));
  write('build/stories/arc.html', '<!doctype html><html><body><section id="s1"><a href="../alpha.html#intro">Alpha</a></section></body></html>');
  write('sections/algebra.html', '<!doctype html><html><head><script>location.replace("../topics.html#algebra");</script></head><body><a href="../topics.html#algebra">Algebra</a></body></html>');
  write('concepts/index.json', JSON.stringify({ topics: ['alpha'] }));
  write('concepts/sections.json', JSON.stringify({ sections: [{ id: 'algebra', title: 'Algebra', topics: ['alpha'] }] }));
  write('concepts/alpha.json', JSON.stringify({ topic: 'alpha', concepts: [{ id: 'alpha-core', title: 'Core', anchor: 'intro', prereqs: [] }] }));
  write('concepts/migrations.json', JSON.stringify({ version: 1, pages: {}, fragments: {}, concepts: {} }));
  mutate(write, dir);
  return dir;
}

test('extractElementIds and extractAnchorHrefs ignore comments, scripts, and data-*-id attributes', () => {
  const html = `
    <!-- <a href="./dead.html#x" id="commented"></a> -->
    <script>const s = '<a href="./fake.html#y" id="in-script"></a>';</script>
    <section id="real-sec"><a data-concept-id="not-an-anchor" data-href="./ignored.html" href="./alpha.html#real-sec">Go</a></section>
  `;
  assert.deepEqual([...extractElementIds(html)], ['real-sec']);
  assert.deepEqual(extractAnchorHrefs(html), ['./alpha.html#real-sec']);
});

test('resolveAlias follows multi-hop chains and detects cycles and self-loops', () => {
  assert.deepEqual(resolveAlias({ a: 'b', b: 'c' }, 'a'), { target: 'c', chain: ['a', 'b', 'c'], cycle: false, selfLoop: false });
  const cyc = resolveAlias({ a: 'b', b: 'a' }, 'a');
  assert.equal(cyc.cycle, true);
  assert.equal(cyc.selfLoop, false);
  const self = resolveAlias({ x: 'x' }, 'x');
  assert.equal(self.cycle, true);
  assert.equal(self.selfLoop, true);
});

test('validateDeepLinks passes on a clean fixture with working redirect files (including multi-hop chains) and runtime fragment migrations', () => {
  const dir = makeFixture((write) => {
    write('concepts/migrations.json', JSON.stringify({
      version: 1,
      pages: {
        'older-alpha.html': 'old-alpha.html',
        'old-alpha.html': 'alpha.html',
      },
      fragments: {
        'alpha.html#old-intro': '#intro',
        'old-alpha.html#legacy-sec': 'alpha.html#details',
        'old-alpha.html#shorthand-intro': '#intro',
        'old-alpha.html#hop1': 'alpha.html#hop2',
        'old-alpha.html#hop2': 'alpha.html#intro',
      },
      concepts: { 'alpha-v0': 'alpha-core' },
    }));
    // Real redirect files on disk preserving query + hash at each hop
    write('older-alpha.html', '<!doctype html><html><head><script>location.replace("./old-alpha.html" + location.search + location.hash);</script></head><body><a href="./old-alpha.html">Old Alpha</a></body></html>');
    write('old-alpha.html', '<!doctype html><html><head><script>location.replace("./alpha.html" + location.search + location.hash);</script></head><body><a href="./alpha.html">Alpha</a></body></html>');
    // Runtime fragment migration loaded by alpha.html alongside js/progress.js
    write('js/progress.js', '// progress stub');
    write('concepts/pages/alpha.js', 'window.__MVConcepts = { migrations: { fragments: { "alpha.html#old-intro": "#intro", "old-alpha.html#legacy-sec": "alpha.html#details", "alpha.html#legacy-sec": "alpha.html#details", "old-alpha.html#shorthand-intro": "#intro", "alpha.html#shorthand-intro": "#intro", "old-alpha.html#hop1": "alpha.html#hop2", "alpha.html#hop1": "alpha.html#hop2", "old-alpha.html#hop2": "alpha.html#intro", "alpha.html#hop2": "alpha.html#intro" } } };\n');
    write('build/pages/alpha.html', '<!doctype html><html><head><script src="./js/progress.js"></script><script src="./concepts/pages/alpha.js"></script></head><body><section id="intro"><a href="#details">More</a></section><section id="details"><a href="./index.html">Home</a></section></body></html>');
    write('index.html', '<!doctype html><html><body>' +
      '<a href="./older-alpha.html#intro">Two-hop moved</a>' +
      '<a href="./old-alpha.html#legacy-sec">Legacy moved</a>' +
      '<a href="./old-alpha.html#shorthand-intro">Shorthand moved</a>' +
      '<a href="./old-alpha.html#hop1">Chained legacy frag</a>' +
      '<a href="./alpha.html#old-intro">Legacy frag</a>' +
      '<a href="./capstone-arc-story.html#s1">Legacy story</a>' +
      '<a href="./sections/algebra.html">Legacy section</a>' +
      '<a href="./topics.html#algebra">Section</a>' +
      '</body></html>');
  });
  try {
    const ok = validateDeepLinks(dir);
    assert.deepEqual(ok.errors, []);
    assert.equal(ok.storyRedirects, 1);
    assert.equal(ok.sectionRedirects, 1);
    assert.equal(ok.legacyLinks.length, 11);
    assert.ok(ok.legacyLinks.some((l) => l.href === './old-alpha.html#hop1' && l.kind === 'fragment' && l.resolvedTo === 'alpha.html#intro'));

    const strict = validateDeepLinks(dir, { failOnLegacyLinks: true });
    assert.equal(strict.errors.length, 11);
    assert.ok(strict.errors.some((e) => e.includes('sections/algebra.html') && e.includes('topics.html#algebra')));
  } finally {
    rmSync(dir, { recursive: true, force: true });
  }
});

test('validateDeepLinks refuses to certify migration links lacking a redirect file, prefix-mismatched redirects, redirected-page shadowing, or missing runtime fragment mappings', () => {
  const dir = makeFixture((write) => {
    write('concepts/migrations.json', JSON.stringify({
      version: 1,
      pages: {
        'ghost-old.html': 'alpha.html',
        'prefix-old.html': 'alpha.html',
        'old-shadow.html': 'alpha.html',
        'old-conflict.html': 'alpha.html',
      },
      fragments: {
        'alpha.html#old-intro': '#intro',
        'alpha.html#unreferenced-old': '#intro', // no internal link points here, yet external bookmarks still need runtime support
        'old-shadow.html#intro': 'alpha.html#details', // shadows live id="intro" on redirected canonical page alpha.html
        'old-conflict.html#clash': 'alpha.html#details',
        'alpha.html#clash': '#intro',
      },
      concepts: {},
    }));
    write('prefix-old.html', '<!doctype html><html><head><script>location.replace("./alpha.html-missing" + location.search + location.hash);</script></head><body><a href="./alpha.html-missing">Wrong</a></body></html>');
    write('old-shadow.html', '<!doctype html><html><head><script>location.replace("./alpha.html" + location.search + location.hash);</script></head><body><a href="./alpha.html">Alpha</a></body></html>');
    write('old-conflict.html', '<!doctype html><html><head><script>location.replace("./alpha.html" + location.search + location.hash);</script></head><body><a href="./alpha.html">Alpha</a></body></html>');
    write('index.html', '<!doctype html><html><body>' +
      '<a href="./ghost-old.html">Missing redirect</a>' +
      '<a href="./prefix-old.html#intro">Prefix mismatch</a>' +
      '<a href="./alpha.html#old-intro">No runtime map</a>' +
      '</body></html>');
  });
  try {
    const res = validateDeepLinks(dir);
    const joined = res.errors.join('\n');
    assert.match(joined, /migrations\.pages: legacy page "ghost-old\.html" has no redirect file on disk/);
    assert.match(joined, /migrations\.pages: "prefix-old\.html" exists on disk but does not redirect to "alpha\.html"/);
    assert.match(joined, /migrations\.fragments: "old-shadow\.html#intro" shadows an active id="intro" on alpha\.html/);
    assert.match(joined, /collide on "alpha\.html#clash" with conflicting destinations/);
    assert.match(joined, /targets missing page "ghost-old\.html"/);
    assert.match(joined, /migrations\.fragments: "alpha\.html#old-intro" -> alpha\.html#intro is not loaded at runtime by alpha\.html/);
    assert.match(joined, /migrations\.fragments: "alpha\.html#unreferenced-old" -> alpha\.html#intro is not loaded at runtime by alpha\.html/);
  } finally {
    rmSync(dir, { recursive: true, force: true });
  }
});

test('validateDeepLinks inspects deployed story redirects on disk in --root built-site mode', () => {
  const repo = makeFixture();
  const site = mkdtempSync(join(tmpdir(), 'mvnb-built-site-'));
  const put = (rel, content) => {
    const p = join(site, rel);
    mkdirSync(dirname(p), { recursive: true });
    writeFileSync(p, content);
  };
  try {
    put('index.html', '<!doctype html><html><body><a href="./capstone-arc-story.html#s1">Legacy story</a></body></html>');
    put('topics.html', '<!doctype html><html><body></body></html>');
    put('alpha.html', '<!doctype html><html><body><section id="intro"></section></body></html>');
    put('stories/arc.html', '<!doctype html><html><body><section id="s1"></section></body></html>');

    // Missing deployed capstone-arc-story.html and sections/algebra.html must fail
    const missing = validateDeepLinks(repo, { rootDir: site });
    const missingMsg = missing.errors.join('\n');
    assert.match(missingMsg, /story legacyFile capstone-arc-story\.html: deployed redirect file is missing/);
    assert.match(missingMsg, /section redirect sections\/algebra\.html: deployed redirect file is missing/);
    assert.match(missingMsg, /targets missing page "capstone-arc-story\.html"/);

    // Malformed deployed redirect (drops hash) must fail
    put('sections/algebra.html', '<!doctype html><html><head><meta http-equiv="refresh" content="0; url=../topics.html#algebra"></head><body><a href="../topics.html#algebra">Algebra</a></body></html>');
    put('capstone-arc-story.html', '<!doctype html><html><head><meta http-equiv="refresh" content="0; url=./stories/arc.html"></head><body><a href="./stories/arc.html">Arc</a></body></html>');
    const badHash = validateDeepLinks(repo, { rootDir: site });
    assert.match(badHash.errors.join('\n'), /deployed redirect does not preserve query\/fragment/);

    // Valid deployed story & section redirects pass
    put('capstone-arc-story.html', '<!doctype html><html><head><script>location.replace("./stories/arc.html" + location.search + location.hash);</script></head><body><a href="./stories/arc.html">Arc</a></body></html>');
    const ok = validateDeepLinks(repo, { rootDir: site });
    assert.deepEqual(ok.errors, []);
  } finally {
    rmSync(repo, { recursive: true, force: true });
    rmSync(site, { recursive: true, force: true });
  }
});

test('validateDeepLinks catches broken pages, broken fragments, bad section redirects, and invalid migrations', () => {
  const dir = makeFixture((write) => {
    write('index.html', '<!doctype html><html><body>' +
      '<a href="./missing.html">Dead page</a>' +
      '<a href="./alpha.html#nope">Dead fragment</a>' +
      '<a href="#missing-local">Dead local</a>' +
      '<a href="/alpha.html">Root abs</a>' +
      '</body></html>');
    write('sections/bad.html', '<!doctype html><html><head><script>location.replace("../topics.html#no-such-field");</script></head><body></body></html>');
    write('concepts/migrations.json', JSON.stringify({
      version: 1,
      pages: { 'a.html': 'b.html', 'b.html': 'a.html', 'alpha.html': 'index.html' },
      fragments: {
        'alpha.html#intro': '#details', // shadows live id="intro"
        'alpha.html#bad-target': 'alpha.html#nonexistent',
      },
      concepts: {
        'alpha-core': 'alpha-other', // shadows live canonical concept id
        'old-missing': 'does-not-exist',
      },
    }));
  });
  try {
    const res = validateDeepLinks(dir);
    const joined = res.errors.join('\n');
    assert.match(joined, /targets missing page "missing\.html"/);
    assert.match(joined, /unresolved fragment #nope on alpha\.html/);
    assert.match(joined, /unresolved fragment #missing-local on index\.html/);
    assert.match(joined, /points outside the site or uses a root-absolute path/);
    assert.match(joined, /unknown section topics\.html#no-such-field/);
    assert.match(joined, /migrations\.pages: cycle detected/);
    assert.match(joined, /migrations\.pages: legacy page "alpha\.html" has no redirect file on disk/);
    assert.match(joined, /migrations\.fragments: "alpha\.html#intro" shadows an active id="intro"/);
    assert.match(joined, /migrations\.fragments: "alpha\.html#bad-target" resolves to missing fragment #nonexistent/);
    assert.match(joined, /migrations\.concepts: legacy key "alpha-core" is still an active canonical concept id/);
    assert.match(joined, /migrations\.concepts: "old-missing" resolves to unknown canonical concept id "does-not-exist"/);
  } finally {
    rmSync(dir, { recursive: true, force: true });
  }
});

test('build-concepts-bundle emits migrations (including story legacyFile redirects) and js/progress.js auto-migrates on late bundle load and hashchange', async () => {
  const { execFileSync } = await import('node:child_process');
  const { readFileSync } = await import('node:fs');
  const { JSDOM } = await import('jsdom');
  const dir = makeFixture((write) => {
    write('concepts/capstones.json', JSON.stringify({ capstones: [] }));
    write('concepts/migrations.json', JSON.stringify({
      version: 1,
      pages: { 'old-alpha.html': 'alpha.html' },
      fragments: {
        'alpha.html#old-intro': '#intro',
        'old-alpha.html#legacy-sec': 'alpha.html#details',
        'capstone-arc-story.html#old-s1': 'stories/arc.html#s1',
      },
      concepts: { 'alpha-v0': 'alpha-core' },
    }));
  });
  try {
    execFileSync(process.execPath, [join(repoRoot, 'scripts', 'build-concepts-bundle.mjs')], {
      env: { ...process.env, MV_REPO_ROOT: dir },
      encoding: 'utf8',
    });
    const bundleCode = readFileSync(join(dir, 'concepts', 'bundle.js'), 'utf8');
    const pageCode = readFileSync(join(dir, 'concepts', 'pages', 'alpha.js'), 'utf8');
    const storyPageCode = readFileSync(join(dir, 'concepts', 'pages', 'story-arc.js'), 'utf8');
    const progressCode = readFileSync(join(repoRoot, 'js', 'progress.js'), 'utf8');

    const bundleWin = {};
    new Function('window', bundleCode)(bundleWin);
    assert.deepEqual(bundleWin.__MVConcepts.migrations.concepts, { 'alpha-v0': 'alpha-core' });
    assert.equal(bundleWin.__MVConcepts.migrations.fragments['alpha.html#old-intro'], '#intro');
    assert.equal(bundleWin.__MVConcepts.migrations.fragments['alpha.html#legacy-sec'], 'alpha.html#details');
    // Story legacyFile redirects must expand onto the canonical story page key
    assert.equal(bundleWin.__MVConcepts.migrations.fragments['stories/arc.html#old-s1'], 'stories/arc.html#s1');

    const storyWin = {};
    new Function('window', storyPageCode)(storyWin);
    assert.equal(storyWin.__MVConcepts.migrations.fragments['stories/arc.html#old-s1'], 'stories/arc.html#s1');

    // Simulate deferred/late bundle load (e.g. topics.html where readyState is
    // 'interactive' or index.html where bundle.js is injected after load):
    // wait until DOM is ready, load progress.js FIRST without __MVConcepts,
    // then evaluate pageCode later — auto-migration must run immediately on
    // assignment without any manual applyMigrations() call.
    const dom = new JSDOM(
      '<!doctype html><html data-root="./"><body><section id="intro"></section><section id="details"></section></body></html>',
      { runScripts: 'outside-only', url: 'https://mv.test/alpha.html#old-intro' },
    );
    const { window } = dom;
    if (window.document.readyState === 'loading') {
      await new Promise((done) => window.document.addEventListener('DOMContentLoaded', done, { once: true }));
    }
    window.localStorage.setItem('mvnb.progress.v1', JSON.stringify({ 'alpha-v0': { v1: true, hard: true, at: 42 } }));
    const scrolled = [];
    for (const id of ['intro', 'details']) {
      window.document.getElementById(id).scrollIntoView = () => scrolled.push(id);
    }
    window.eval(progressCode);
    // Before bundle loads, legacy key is still present
    assert.equal('alpha-v0' in window.MVProgress.load(), true);
    // Bundle loads later (as deferred or dynamically injected script)
    window.eval(pageCode);

    // Assigning window.__MVConcepts immediately migrates both concept key and initial legacy hash
    assert.equal(window.MVProgress.isMastered('alpha-core', 'hard'), true);
    assert.equal('alpha-v0' in window.MVProgress.load(), false);
    assert.equal(window.location.hash, '#intro');
    assert.deepEqual(scrolled, ['intro']);

    // Subsequent in-page hashchange to another legacy alias resolves live
    window.history.pushState(null, '', '#legacy-sec');
    window.dispatchEvent(new window.Event('hashchange'));
    assert.equal(window.location.hash, '#details');
    assert.deepEqual(scrolled, ['intro', 'details']);
    window.close();

    // Story page after legacyFile redirect preserving #old-s1 resolves live via story-arc.js
    const storyDom = new JSDOM(
      '<!doctype html><html data-root="../"><body><section id="s1"></section></body></html>',
      { runScripts: 'outside-only', url: 'https://mv.test/stories/arc.html#old-s1' },
    );
    if (storyDom.window.document.readyState === 'loading') {
      await new Promise((done) => storyDom.window.document.addEventListener('DOMContentLoaded', done, { once: true }));
    }
    const storyScrolled = [];
    storyDom.window.document.getElementById('s1').scrollIntoView = () => storyScrolled.push('s1');
    storyDom.window.eval(progressCode);
    storyDom.window.eval(storyPageCode);
    assert.equal(storyDom.window.location.hash, '#s1');
    assert.deepEqual(storyScrolled, ['s1']);
    storyDom.window.close();

    // Cross-page fragment migration must preserve location.search (e.g. ?tour=...&stop=...)
    const crossDom = new JSDOM(
      '<!doctype html><html data-root="./"><body></body></html>',
      { runScripts: 'outside-only', url: 'https://mv.test/alpha.html?tour=foundations&stop=2#moved-elsewhere' },
    );
    if (crossDom.window.document.readyState === 'loading') {
      await new Promise((done) => crossDom.window.document.addEventListener('DOMContentLoaded', done, { once: true }));
    }
    const replaced = [];
    // Stub location.replace on a custom harness call via applyMigrations
    const loc = { pathname: '/alpha.html', search: '?tour=foundations&stop=2', hash: '#moved-elsewhere', replace: (u) => replaced.push(u) };
    crossDom.window.eval(progressCode.replace(/location\.replace/g, 'window.__mvReplace').replace(/location\.search/g, 'window.__mvSearch'));
    crossDom.window.__mvReplace = loc.replace;
    crossDom.window.__mvSearch = loc.search;
    crossDom.window.MVProgress.applyMigrations({ fragments: { 'alpha.html#moved-elsewhere': 'beta.html#dest' } });
    assert.deepEqual(replaced, ['./beta.html?tour=foundations&stop=2#dest']);
    crossDom.window.close();
  } finally {
    rmSync(dir, { recursive: true, force: true });
  }
});

test('search.html loads concepts/migrations.json and migrates legacy mastery keys before taking its mastery snapshot', async () => {
  const { readFileSync } = await import('node:fs');
  const { JSDOM } = await import('jsdom');
  const searchHtml = readFileSync(join(repoRoot, 'search.html'), 'utf8');
  const progressCode = readFileSync(join(repoRoot, 'js', 'progress.js'), 'utf8');
  const mindmapCoreCode = readFileSync(join(repoRoot, 'js', 'mindmap-core.js'), 'utf8');
  // Strip external <script src=...> tags so we control exact script execution order in JSDOM
  const stripped = searchHtml.replace(/<script\b[^>]*\bsrc=[^>]*><\/script>/gi, '');
  const dom = new JSDOM(stripped, {
    runScripts: 'dangerously',
    url: 'https://mv.test/search.html?q=alpha',
    beforeParse(win) {
      win.localStorage.setItem('mvnb.progress.v1', JSON.stringify({ 'alpha-v0': { v1: true, at: 50 } }));
      win.fetch = async (url) => {
        if (String(url).includes('search-index.json')) {
          return {
            ok: true,
            json: async () => [
              { type: 'topic', topic: 'alpha', title: 'Alpha Topic', url: 'alpha.html', text: 'alpha' },
              { type: 'concept', id: 'alpha-core', topic: 'alpha', title: 'Alpha Core', url: 'alpha.html#c1', prereqs: [], text: 'alpha core' },
              { type: 'concept', id: 'alpha-next', topic: 'alpha', title: 'Alpha Next', url: 'alpha.html#c2', prereqs: ['alpha-core'], text: 'alpha next' },
            ],
          };
        }
        if (String(url).includes('concepts/migrations.json')) {
          return {
            ok: true,
            json: async () => ({ version: 1, pages: {}, fragments: {}, concepts: { 'alpha-v0': 'alpha-core' } }),
          };
        }
        if (String(url).includes('search-questions.json')) {
          return { ok: true, json: async () => ({}) };
        }
        return { ok: false, status: 404 };
      };
      win.eval(mindmapCoreCode);
      win.eval(progressCode);
    },
  });
  // Allow async load() microtasks to resolve and render ?q=alpha
  await new Promise((r) => setTimeout(r, 40));
  const { window } = dom;
  assert.equal(window.MVProgress.isMastered('alpha-core', 'v1'), true);
  assert.equal('alpha-v0' in window.MVProgress.load(), false);
  const text = window.document.getElementById('results').textContent;
  assert.match(text, /✓ mastered/);
  assert.match(text, /● ready to learn/);
  assert.doesNotMatch(text, /\blocked\b/);
  window.close();
});

test('real repository has zero broken deep links, fragments, redirects, or invalid migrations', () => {
  const res = validateDeepLinks(repoRoot, { failOnLegacyLinks: true });
  assert.deepEqual(res.errors, [], res.errors.join('\n'));
  assert.ok(res.pagesScanned >= 300, `expected >= 300 pages, saw ${res.pagesScanned}`);
  assert.ok(res.totalLinks >= 10000, `expected >= 10000 internal links, saw ${res.totalLinks}`);
  assert.ok(res.storyRedirects >= 10, `expected >= 10 story redirects, saw ${res.storyRedirects}`);
  assert.ok(res.sectionRedirects >= 10, `expected >= 10 section redirects, saw ${res.sectionRedirects}`);
});
