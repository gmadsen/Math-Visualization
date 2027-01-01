#!/usr/bin/env node
// ABOUTME: Unit and HTTP integration tests for scripts/lib/chapter-preview.mjs and scripts/preview-chapter.mjs (#637 item 3).

import assert from 'node:assert/strict';
import { execFileSync } from 'node:child_process';
import { mkdtempSync, mkdirSync, rmSync, writeFileSync } from 'node:fs';
import { tmpdir } from 'node:os';
import { dirname, join, resolve } from 'node:path';
import { test } from 'node:test';
import { fileURLToPath } from 'node:url';
import {
  DEFAULT_WIDTHS,
  PREVIEW_ROUTE,
  buildPreviewUrl,
  extractTargetAnchors,
  parseMasteredIds,
  parseStateMode,
  parseTheme,
  parseWidths,
  resolvePreviewTarget,
  sanitizeAnchor,
  startChapterPreviewServer,
} from './lib/chapter-preview.mjs';
import { ensureTargetRendered, parseCliArgs } from './preview-chapter.mjs';
import { storyPagePath, storyPagesDir, topicPagePath, topicPagesDir } from './lib/site-files.mjs';

const scriptsDir = dirname(fileURLToPath(import.meta.url));
const cliPath = resolve(scriptsDir, 'preview-chapter.mjs');

function makeFixtures() {
  const base = mkdtempSync(join(tmpdir(), 'mvnb-chapter-preview-'));
  const checkout = join(base, 'checkout');
  mkdirSync(join(checkout, 'content'), { recursive: true });
  mkdirSync(join(checkout, 'stories'), { recursive: true });
  mkdirSync(join(checkout, 'css'), { recursive: true });
  mkdirSync(topicPagesDir(checkout), { recursive: true });
  mkdirSync(storyPagesDir(checkout), { recursive: true });

  writeFileSync(join(checkout, 'index.html'), '<!doctype html><title>Home</title>');
  writeFileSync(join(checkout, 'css', 'topic.css'), 'body{}');
  writeFileSync(join(checkout, 'content', 'galois.json'), JSON.stringify({
    topic: 'galois',
    title: 'Galois theory',
    sections: [
      {
        id: 'c-fields',
        blocks: [
          { type: 'raw', html: '<section id="c-fields"><h2>1. Field extensions</h2><p>Prose.</p>' },
          { type: 'widget', slug: 'button-stepper', params: { widgetId: 'w-tower', title: 'Tower explorer' } },
        ],
      },
      { id: 'c-aut', blocks: [{ type: 'raw', html: '<section id="c-aut"><h2>2. Automorphisms</h2>' }] },
    ],
  }));
  writeFileSync(topicPagePath(checkout, 'galois'), '<!doctype html><h1>Galois</h1><section id="c-fields"><h2>Field extensions</h2></section>');

  // Unbuilt topic: content JSON exists, rendered HTML does not yet.
  writeFileSync(join(checkout, 'content', 'unbuilt.json'), JSON.stringify({
    slug: 'unbuilt',
    title: 'Unbuilt topic',
    sections: [{ id: 'c-intro', heading: 'Intro', blocks: [] }],
  }));

  writeFileSync(join(checkout, 'stories', 'waves.json'), JSON.stringify({
    slug: 'waves',
    title: 'Waves',
    sections: [{ id: 'sec-1', heading: 'Superposition' }],
  }));
  writeFileSync(storyPagePath(checkout, 'waves'), '<!doctype html><h1>Waves</h1><section id="sec-1"><h2>Superposition</h2></section>');

  // Built site: no content/ or stories/ JSON, only built HTML at root and stories/.
  const built = join(base, 'built');
  mkdirSync(join(built, 'stories'), { recursive: true });
  writeFileSync(join(built, 'index.html'), '<!doctype html><title>Site</title>');
  writeFileSync(
    join(built, 'galois.html'),
    '<!doctype html><section id="c-fields"><h2>Field extensions</h2></section><div id="w-tower"><h3>Tower explorer</h3></div>',
  );
  writeFileSync(join(built, 'stories', 'waves.html'), '<!doctype html><section id="sec-1"><h2>Superposition</h2></section>');

  return { base, checkout, built };
}

test('option parsers validate widths, theme, state, mastered IDs, and anchors', () => {
  assert.deepEqual(parseWidths(''), [...DEFAULT_WIDTHS]);
  assert.deepEqual(parseWidths('375, 768, 1280, 768'), [375, 768, 1280]);
  assert.throws(() => parseWidths('100'), /out of range/);
  assert.throws(() => parseWidths('3000'), /out of range/);
  assert.throws(() => parseWidths('abc'), /Invalid width/);
  assert.throws(() => parseWidths('300,400,500,600,700,800,900'), /Too many viewports/);

  assert.equal(parseTheme(''), 'dark');
  assert.equal(parseTheme('Light'), 'light');
  assert.equal(parseTheme('contrast'), 'contrast');
  assert.throws(() => parseTheme('sepia'), /Invalid theme/);

  assert.equal(parseStateMode(''), 'fresh');
  assert.equal(parseStateMode('keep'), 'keep');
  assert.throws(() => parseStateMode('dirty'), /Invalid state/);

  assert.deepEqual(parseMasteredIds('c1, c2, c1'), ['c1', 'c2']);
  assert.throws(() => parseMasteredIds('bad<id>'), /Invalid mastered/);

  assert.equal(sanitizeAnchor('#c-fields'), 'c-fields');
  assert.throws(() => sanitizeAnchor('<script>alert(1)</script>'), /Invalid anchor/);
});

test('resolvePreviewTarget and extractTargetAnchors work on both checkout and built site', async () => {
  const { base, checkout, built } = makeFixtures();
  try {
    const topic = resolvePreviewTarget(checkout, 'galois#c-fields');
    assert.equal(topic.kind, 'topic');
    assert.equal(topic.pagePath, 'galois.html');
    assert.equal(topic.urlPath, '/galois.html');
    assert.equal(topic.anchorFromTarget, 'c-fields');
    assert.equal(topic.needsRender, false);

    const topicAnchors = extractTargetAnchors(checkout, topic);
    assert.deepEqual(topicAnchors.map((a) => [a.id, a.kind]), [
      ['c-fields', 'concept'],
      ['w-tower', 'widget'],
      ['c-aut', 'concept'],
    ]);

    const unbuilt = resolvePreviewTarget(checkout, 'unbuilt');
    assert.equal(unbuilt.kind, 'topic');
    assert.equal(unbuilt.needsRender, true);
    const unbuiltHtml = resolvePreviewTarget(checkout, 'unbuilt.html');
    assert.equal(unbuiltHtml.kind, 'topic');
    assert.equal(unbuiltHtml.needsRender, true);
    await assert.rejects(() => ensureTargetRendered(checkout, unbuilt, { noBuild: true }), /--no-build/);

    const story = resolvePreviewTarget(checkout, 'stories/waves');
    assert.equal(story.kind, 'story');
    assert.equal(story.pagePath, 'stories/waves.html');
    assert.deepEqual(extractTargetAnchors(checkout, story).map((a) => a.id), ['sec-1']);

    const bareStory = resolvePreviewTarget(checkout, 'waves');
    assert.equal(bareStory.pagePath, 'stories/waves.html');

    const builtTopic = resolvePreviewTarget(built, 'galois');
    assert.equal(builtTopic.pagePath, 'galois.html');
    assert.equal(builtTopic.needsRender, false);
    assert.deepEqual(extractTargetAnchors(built, builtTopic).map((a) => a.id), ['c-fields', 'w-tower']);

    // Security & invalid targets.
    assert.throws(() => resolvePreviewTarget(checkout, 'https://evil.example/a.html'), /External URL/);
    assert.throws(() => resolvePreviewTarget(checkout, '//evil.example/a.html'), /External URL/);
    assert.throws(() => resolvePreviewTarget(checkout, 'javascript:alert(1)'), /External URL/);
    assert.throws(() => resolvePreviewTarget(checkout, '../etc/passwd'), /Invalid preview target/);
    assert.throws(() => resolvePreviewTarget(checkout, 'nonexistent-topic'), /Unknown preview target/);
  } finally {
    rmSync(base, { recursive: true, force: true });
  }
});

test('startChapterPreviewServer serves three-width workbench, target pages, query overrides, and rejects bad inputs', async () => {
  const { base, checkout } = makeFixtures();
  const server = await startChapterPreviewServer({
    rootDir: checkout,
    target: 'galois',
    theme: 'light',
    widths: [375, 768, 1280],
    state: 'fresh',
    anchor: 'c-fields',
    mastered: ['groups-basics'],
  });

  try {
    // 1. Default workbench URL returns 200 HTML with all three viewports, theme buttons, anchors, and storage reset.
    assert.ok(server.previewUrl.startsWith(`${server.origin}${PREVIEW_ROUTE}?`));
    const res = await fetch(server.previewUrl);
    assert.equal(res.status, 200);
    assert.match(res.headers.get('content-type') || '', /text\/html/);
    const html = await res.text();
    assert.ok(html.includes('data-width="375"'), 'phone 375px pane rendered');
    assert.ok(html.includes('data-width="768"'), 'tablet 768px pane rendered');
    assert.ok(html.includes('data-width="1280"'), 'desktop 1280px pane rendered');
    assert.ok(html.includes('data-theme-choice="dark"'));
    assert.ok(html.includes('data-theme-choice="light" aria-pressed="true"'));
    assert.ok(html.includes('data-theme-choice="contrast"'));
    assert.ok(html.includes('value="c-fields" selected'));
    assert.ok(html.includes('value="w-tower"'));
    assert.ok(html.includes('mvnb.progress.v1'));
    assert.ok(html.includes('Reset starting state'));

    // 2. Query override switches target to story, custom widths, contrast theme, and grayscale mode.
    const storyUrl = buildPreviewUrl(server.origin, {
      target: resolvePreviewTarget(checkout, 'stories/waves'),
      widths: [375, 1024],
      theme: 'contrast',
      state: 'keep',
      anchor: 'sec-1',
      grayscale: true,
    });
    const storyRes = await fetch(storyUrl);
    assert.equal(storyRes.status, 200);
    const storyHtml = await storyRes.text();
    assert.ok(storyHtml.includes('data-theme="contrast"'));
    assert.ok(storyHtml.includes('class="pv-grayscale"'));
    assert.ok(storyHtml.includes('data-width="1024"'));
    assert.ok(!storyHtml.includes('data-width="1280"'));
    assert.ok(storyHtml.includes('stories/waves.html'));

    // 3. Target pages and static assets are served normally; missing assets remain 404.
    const pageRes = await fetch(`${server.origin}/galois.html`);
    assert.equal(pageRes.status, 200);
    assert.match(await pageRes.text(), /<h1>Galois<\/h1>/);
    const storyPageRes = await fetch(`${server.origin}/stories/waves.html`);
    assert.equal(storyPageRes.status, 200);
    assert.equal((await fetch(`${server.origin}/does-not-exist.html`)).status, 404);

    // 4. HEAD succeeds with empty body; POST is rejected with 405.
    const headRes = await fetch(server.previewUrl, { method: 'HEAD' });
    assert.equal(headRes.status, 200);
    assert.equal(await headRes.text(), '');
    const postRes = await fetch(server.previewUrl, { method: 'POST' });
    assert.equal(postRes.status, 405);

    // 5. Untrusted / malformed query parameters fail cleanly with 400 and never reflect raw HTML.
    for (const badQuery of [
      'target=https://evil.example/x.html',
      'target=../etc/passwd',
      'target=unknown-chapter',
      'target=unbuilt',
      'anchor=%3Cscript%3Ealert(1)%3C/script%3E',
      'widths=50',
      'theme=neon',
    ]) {
      const badRes = await fetch(`${server.origin}${PREVIEW_ROUTE}?${badQuery}`);
      assert.equal(badRes.status, 400, `expected 400 for ${badQuery}, got ${badRes.status}`);
    }
  } finally {
    await server.close();
    rmSync(base, { recursive: true, force: true });
  }
});

test('CLI arg parser and --help handle options and errors cleanly', () => {
  const parsed = parseCliArgs([
    'category-theory#c-functor',
    '--widths', '375,800,1440',
    '--theme', 'contrast',
    '--state', 'keep',
    '--mastered', 'c1,c2',
    '--grayscale',
    '--port', '4173',
  ]);
  assert.equal(parsed.target, 'category-theory#c-functor');
  assert.deepEqual(parsed.widths, [375, 800, 1440]);
  assert.equal(parsed.theme, 'contrast');
  assert.equal(parsed.state, 'keep');
  assert.deepEqual(parsed.mastered, ['c1', 'c2']);
  assert.equal(parsed.grayscale, true);
  assert.equal(parsed.port, 4173);

  assert.throws(() => parseCliArgs(['--unknown']), /Unknown option/);
  assert.throws(() => parseCliArgs(['galois', '--port', '99999']), /Invalid port/);

  const helpOut = execFileSync(process.execPath, [cliPath, '--help'], { encoding: 'utf8' });
  assert.match(helpOut, /Usage: node scripts\/preview-chapter\.mjs/);
  assert.match(helpOut, /--widths/);
  assert.match(helpOut, /--theme/);
  assert.match(helpOut, /--state/);
});

test('workbench CSS preserves exact viewport widths and Reset restores keep-mode vs fresh-mode storage', async () => {
  const { JSDOM } = await import('jsdom');
  const { renderPreviewHtml } = await import('./lib/chapter-preview.mjs');

  const keepHtml = renderPreviewHtml({
    target: { pagePath: 'galois.html', urlPath: '/galois.html' },
    widths: [375, 768, 1600],
    theme: 'light',
    state: 'keep',
    anchor: 'c-fields',
    mastered: [],
    grayscale: false,
    anchors: [{ id: 'c-fields', label: 'Fields', kind: 'concept' }],
  });
  assert.match(keepHtml, /\.pv-frame-wrap\s*\{[^}]*box-sizing:\s*content-box;/, 'frame wrapper must use content-box so borders do not shrink viewport width');

  // Keep mode: preserve pre-existing mvnb.* storage across Reset starting state.
  const keepDom = new JSDOM(keepHtml, {
    url: 'http://127.0.0.1:4173/__preview__?target=galois.html&state=keep&theme=light',
    runScripts: 'dangerously',
    beforeParse(window) {
      window.localStorage.setItem('mvnb.progress.v1', JSON.stringify({ c0: { v1: true, hard: false, expert: false } }));
      window.localStorage.setItem('mvnb.display', '{"scale":1.1}');
      window.sessionStorage.setItem('mvnb.tourHandoff', 'tour-1');
    },
  });
  try {
    const { window } = keepDom;
    assert.equal(window.localStorage.getItem('mvnb.display'), '{"scale":1.1}');
    assert.equal(window.sessionStorage.getItem('mvnb.tourHandoff'), 'tour-1');
    // Simulate mid-session mutations (theme change, grayscale toggle on/off, progress overwrite, extra session key).
    window.document.querySelector('[data-theme-choice="contrast"]').click();
    window.document.getElementById('pv-grayscale').click();
    assert.equal(new URL(window.location.href).searchParams.get('grayscale'), '1');
    window.document.getElementById('pv-grayscale').click();
    assert.equal(new URL(window.location.href).searchParams.get('grayscale'), '0');
    window.document.getElementById('pv-grayscale').click();
    window.document.getElementById('pv-anchor').value = '';
    window.document.getElementById('pv-anchor').dispatchEvent(new window.Event('change'));
    assert.equal(new URL(window.location.href).searchParams.has('anchor'), true);
    assert.equal(new URL(window.location.href).searchParams.get('anchor'), '');
    window.localStorage.setItem('mvnb.progress.v1', '{}');
    window.localStorage.removeItem('mvnb.display');
    window.sessionStorage.setItem('mvnb.lucky.last', 'foo');
    // Reset restores the startup keep-mode snapshot instead of wiping preserved storage.
    window.document.getElementById('pv-reset').click();
    assert.equal(window.localStorage.getItem('mvnb.progress.v1'), JSON.stringify({ c0: { v1: true, hard: false, expert: false } }));
    assert.equal(window.localStorage.getItem('mvnb.display'), '{"scale":1.1}');
    assert.equal(window.sessionStorage.getItem('mvnb.tourHandoff'), 'tour-1');
    assert.equal(window.sessionStorage.getItem('mvnb.lucky.last'), null);
    assert.equal(window.localStorage.getItem('mvnb.theme'), 'light');
    assert.equal(window.document.body.classList.contains('pv-grayscale'), false);
    assert.equal(new URL(window.location.href).searchParams.get('grayscale'), '0');
    assert.equal(new URL(window.location.href).searchParams.get('anchor'), 'c-fields');
  } finally {
    keepDom.window.close();
  }

  // Fresh mode: clear pre-existing mvnb.* storage on load and on Reset, re-seeding mastered preset.
  const freshHtml = renderPreviewHtml({
    target: { pagePath: 'galois.html', urlPath: '/galois.html' },
    widths: [375, 768, 1280],
    theme: 'dark',
    state: 'fresh',
    anchor: '',
    mastered: ['c1'],
    grayscale: false,
    anchors: [],
  });
  const freshDom = new JSDOM(freshHtml, {
    url: 'http://127.0.0.1:4173/__preview__?target=galois.html&state=fresh&theme=dark&mastered=c1',
    runScripts: 'dangerously',
    beforeParse(window) {
      window.localStorage.setItem('mvnb.display', '{"scale":1.2}');
    },
  });
  try {
    const { window } = freshDom;
    assert.equal(window.localStorage.getItem('mvnb.display'), null);
    assert.equal(window.localStorage.getItem('mvnb.progress.v1'), JSON.stringify({ c1: { v1: true, hard: false, expert: false } }));
    window.localStorage.setItem('mvnb.display', '{"scale":1.5}');
    window.localStorage.setItem('mvnb.progress.v1', '{}');
    window.document.getElementById('pv-reset').click();
    assert.equal(window.localStorage.getItem('mvnb.display'), null);
    assert.equal(window.localStorage.getItem('mvnb.progress.v1'), JSON.stringify({ c1: { v1: true, hard: false, expert: false } }));
  } finally {
    freshDom.window.close();
  }
});
