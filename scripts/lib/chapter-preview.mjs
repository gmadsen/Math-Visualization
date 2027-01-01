// ABOUTME: Core logic for the local multi-width chapter preview workbench (#637 item 3): target resolution,
// ABOUTME: anchor discovery, reproducible starting-state workbench HTML, and HTTP route handler over static-server.

import { existsSync, readFileSync } from 'node:fs';
import { join, resolve } from 'node:path';
import { servedPages, startStaticServer } from './static-server.mjs';
import { storyPagePath, topicPagePath } from './site-files.mjs';

export const DEFAULT_WIDTHS = Object.freeze([375, 768, 1280]);
export const THEMES = Object.freeze(['dark', 'light', 'contrast']);
export const STATES = Object.freeze(['fresh', 'keep']);
export const PREVIEW_ROUTE = '/__preview__';

const MIN_WIDTH = 240;
const MAX_WIDTH = 2560;
const MAX_VIEWPORTS = 6;

const WIDTH_LABELS = new Map([
  [375, 'Phone'],
  [768, 'Tablet'],
  [1280, 'Desktop'],
]);

export function escapeHtml(str) {
  return String(str)
    .replaceAll('&', '&amp;')
    .replaceAll('<', '&lt;')
    .replaceAll('>', '&gt;')
    .replaceAll('"', '&quot;')
    .replaceAll("'", '&#39;');
}

export function safeJsonForScript(value) {
  return JSON.stringify(value)
    .replaceAll('<', '\\u003c')
    .replaceAll('>', '\\u003e')
    .replaceAll('&', '\\u0026')
    .replaceAll('\u2028', '\\u2028')
    .replaceAll('\u2029', '\\u2029');
}

/** Parse a comma-separated viewport width list like "375,768,1280". */
export function parseWidths(spec) {
  if (spec == null || String(spec).trim() === '') return [...DEFAULT_WIDTHS];
  const parts = Array.isArray(spec) ? spec : String(spec).split(',');
  const out = [];
  const seen = new Set();
  for (const raw of parts) {
    const trimmed = String(raw).trim();
    if (!trimmed) continue;
    if (!/^\d+$/.test(trimmed)) {
      throw new Error(`Invalid width "${trimmed}": expected an integer pixel width between ${MIN_WIDTH} and ${MAX_WIDTH}`);
    }
    const n = Number(trimmed);
    if (n < MIN_WIDTH || n > MAX_WIDTH) {
      throw new Error(`Width ${n}px out of range (${MIN_WIDTH}–${MAX_WIDTH})`);
    }
    if (!seen.has(n)) {
      seen.add(n);
      out.push(n);
    }
  }
  if (!out.length) throw new Error('At least one viewport width is required');
  if (out.length > MAX_VIEWPORTS) {
    throw new Error(`Too many viewports (${out.length}); maximum is ${MAX_VIEWPORTS}`);
  }
  return out;
}

export function parseTheme(theme) {
  const value = theme == null || String(theme).trim() === '' ? 'dark' : String(theme).trim().toLowerCase();
  if (!THEMES.includes(value)) {
    throw new Error(`Invalid theme "${theme}": expected one of ${THEMES.join(', ')}`);
  }
  return value;
}

export function parseStateMode(state) {
  const value = state == null || String(state).trim() === '' ? 'fresh' : String(state).trim().toLowerCase();
  if (!STATES.includes(value)) {
    throw new Error(`Invalid state mode "${state}": expected one of ${STATES.join(', ')}`);
  }
  return value;
}

export function parseMasteredIds(spec) {
  if (spec == null || String(spec).trim() === '') return [];
  const parts = Array.isArray(spec) ? spec : String(spec).split(',');
  const out = [];
  const seen = new Set();
  for (const raw of parts) {
    const id = String(raw).trim();
    if (!id) continue;
    if (!/^[a-zA-Z0-9._:-]+$/.test(id)) {
      throw new Error(`Invalid mastered concept ID "${id}"`);
    }
    if (!seen.has(id)) {
      seen.add(id);
      out.push(id);
    }
  }
  return out;
}

export function sanitizeAnchor(anchor) {
  if (anchor == null) return '';
  const cleaned = String(anchor).trim().replace(/^#/, '');
  if (!cleaned) return '';
  if (!/^[a-zA-Z0-9._:-]+$/.test(cleaned)) {
    throw new Error(`Invalid anchor "${anchor}": expected an HTML element ID`);
  }
  return cleaned;
}

function viewportLabel(width) {
  if (WIDTH_LABELS.has(width)) return `${width}px — ${WIDTH_LABELS.get(width)}`;
  if (width < 520) return `${width}px — Narrow`;
  if (width < 1024) return `${width}px — Medium`;
  return `${width}px — Wide`;
}

/**
 * Resolve a chapter/story/page target against `rootDir` (checkout or built site).
 * Rejects path traversal, external URLs, and unknown pages.
 */
export function resolvePreviewTarget(rootDir, rawTarget) {
  const root = resolve(rootDir);
  if (!rawTarget || typeof rawTarget !== 'string' || !rawTarget.trim()) {
    throw new Error('Target chapter, story, or HTML page is required (for example: category-theory or stories/waves)');
  }
  const trimmed = rawTarget.trim();
  if (/^[a-zA-Z][a-zA-Z0-9+.-]*:/.test(trimmed) || trimmed.startsWith('//')) {
    throw new Error(`External URL not allowed as preview target: "${trimmed}"`);
  }
  const hashIdx = trimmed.indexOf('#');
  const rawPath = (hashIdx === -1 ? trimmed : trimmed.slice(0, hashIdx)).replace(/^\/+/, '');
  const anchorFromTarget = hashIdx === -1 ? '' : sanitizeAnchor(trimmed.slice(hashIdx + 1));

  if (!rawPath || rawPath.includes('..') || rawPath.includes('\\')) {
    throw new Error(`Invalid preview target "${rawTarget}"`);
  }

  const served = new Set(servedPages(root));
  const candidates = [];

  // 1. Exact served HTML path (e.g., index.html, category-theory.html, stories/waves.html, sections/algebra.html)
  if (served.has(rawPath)) {
    candidates.push({
      pagePath: rawPath,
      kind: rawPath.startsWith('stories/') ? 'story' : (existsSync(join(root, 'content', rawPath.replace(/\.html$/, '.json'))) ? 'topic' : 'page'),
      slug: rawPath.startsWith('stories/') ? rawPath.slice('stories/'.length, -'.html'.length) : rawPath.replace(/\.html$/, ''),
      needsRender: false,
    });
  }

  // 2. Topic slug or <slug>.html (e.g., category-theory or category-theory.html)
  if (!rawPath.includes('/')) {
    const topicSlug = rawPath.replace(/\.html$/, '');
    const htmlName = `${topicSlug}.html`;
    const contentFile = join(root, 'content', `${topicSlug}.json`);
    if (served.has(htmlName)) {
      candidates.push({
        pagePath: htmlName,
        kind: existsSync(contentFile) ? 'topic' : 'page',
        slug: topicSlug,
        needsRender: false,
      });
    } else if (existsSync(contentFile)) {
      candidates.push({
        pagePath: htmlName,
        kind: 'topic',
        slug: topicSlug,
        needsRender: !existsSync(topicPagePath(root, topicSlug)),
      });
    }
  }

  // 3. Story target (stories/<slug>, stories/<slug>.html, or bare <slug> when matching stories/<slug>.json)
  const storySlug = rawPath.startsWith('stories/')
    ? rawPath.slice('stories/'.length).replace(/\.html$/, '')
    : (!rawPath.includes('/') ? rawPath.replace(/\.html$/, '') : null);
  if (storySlug && !storySlug.includes('/')) {
    const storyHtml = `stories/${storySlug}.html`;
    const storySource = join(root, 'stories', `${storySlug}.json`);
    if (served.has(storyHtml)) {
      candidates.push({
        pagePath: storyHtml,
        kind: 'story',
        slug: storySlug,
        needsRender: false,
      });
    } else if (existsSync(storySource)) {
      candidates.push({
        pagePath: storyHtml,
        kind: 'story',
        slug: storySlug,
        needsRender: !existsSync(storyPagePath(root, storySlug)),
      });
    }
  }

  if (!candidates.length) {
    const near = [...served]
      .filter((p) => p.toLowerCase().includes(rawPath.toLowerCase().replace(/\.html$/, '')))
      .slice(0, 5);
    const hint = near.length ? ` Did you mean: ${near.join(', ')}?` : '';
    throw new Error(`Unknown preview target "${rawTarget}".${hint}`);
  }

  const chosen = candidates[0];
  return {
    ...chosen,
    urlPath: `/${chosen.pagePath}`,
    anchorFromTarget,
  };
}

function stripTags(html) {
  return String(html || '').replace(/<[^>]+>/g, '').replace(/\s+/g, ' ').trim();
}

function extractAnchorsFromHtml(html) {
  const out = [];
  const seen = new Set();
  const push = (id, label, kind) => {
    if (!id || seen.has(id)) return;
    seen.add(id);
    out.push({ id, label: label || id, kind });
  };

  // Match section/concept/widget opening tags without consuming subsequent elements.
  const re = /<(section|div|article|h2|h3)\b[^>]*\bid="([a-zA-Z0-9._:-]+)"[^>]*>/gi;
  let m;
  while ((m = re.exec(html))) {
    const tag = m[1].toLowerCase();
    const id = m[2];
    const snippet = html.slice(re.lastIndex, re.lastIndex + 400);
    if (id.startsWith('c-') || id.startsWith('w-') || tag === 'section') {
      const heading = tag === 'h2' || tag === 'h3'
        ? snippet.match(/^([\s\S]*?)<\/h[23]>/i)
        : snippet.match(/<h[23][^>]*>([\s\S]*?)<\/h[23]>/i);
      const label = heading ? stripTags(heading[1]) : id;
      const kind = id.startsWith('c-') ? 'concept' : id.startsWith('w-') ? 'widget' : 'section';
      push(id, label, kind);
    }
  }
  return out;
}

function sectionHeading(sec) {
  if (sec.heading || sec.title || sec.navLabel) return stripTags(sec.heading || sec.title || sec.navLabel);
  for (const blk of sec.blocks || []) {
    if (blk.type === 'raw' && typeof blk.html === 'string') {
      const m = blk.html.match(/<h[23][^>]*>([\s\S]*?)<\/h[23]>/i);
      if (m) return stripTags(m[1]);
    }
  }
  return sec.id || '';
}

function widgetAnchorOf(blk) {
  if (blk?.type !== 'widget') return null;
  const id = blk.params?.widgetId || blk.params?.id || blk.id;
  if (!id || typeof id !== 'string') return null;
  const label = stripTags(blk.params?.title || blk.title || id);
  return { id, label: label || id, kind: 'widget' };
}

/**
 * Discover navigable concept/section/widget anchors for a preview target.
 * Uses source JSON in a checkout when present, falling back to scanning served HTML.
 */
export function extractTargetAnchors(rootDir, target) {
  const root = resolve(rootDir);
  if (target.kind === 'topic') {
    const contentPath = join(root, 'content', `${target.slug}.json`);
    if (existsSync(contentPath)) {
      try {
        const doc = JSON.parse(readFileSync(contentPath, 'utf8'));
        const out = [];
        const seen = new Set();
        const add = (id, label, kind) => {
          if (!id || seen.has(id)) return;
          seen.add(id);
          out.push({ id, label: label || id, kind });
        };
        for (const sec of doc.sections || []) {
          if (sec.id) add(sec.id, sectionHeading(sec), sec.id.startsWith('c-') ? 'concept' : 'section');
          for (const blk of sec.blocks || []) {
            const w = widgetAnchorOf(blk);
            if (w) add(w.id, w.label, w.kind);
          }
        }
        return out;
      } catch {
        // Fall back to HTML extraction if content JSON cannot be read.
      }
    }
  }
  if (target.kind === 'story') {
    const storyPath = join(root, 'stories', `${target.slug}.json`);
    if (existsSync(storyPath)) {
      try {
        const doc = JSON.parse(readFileSync(storyPath, 'utf8'));
        const out = [];
        const seen = new Set();
        const add = (id, label, kind) => {
          if (!id || seen.has(id)) return;
          seen.add(id);
          out.push({ id, label: label || id, kind });
        };
        for (const sec of doc.sections || []) {
          if (sec.id) add(sec.id, sectionHeading(sec), 'section');
          for (const blk of sec.blocks || []) {
            const w = widgetAnchorOf(blk);
            if (w) add(w.id, w.label, w.kind);
          }
        }
        return out;
      } catch {
        // Fall back to HTML extraction.
      }
    }
  }

  const candidateFiles = target.kind === 'topic'
    ? [topicPagePath(root, target.slug), join(root, target.pagePath)]
    : target.kind === 'story'
      ? [storyPagePath(root, target.slug), join(root, target.pagePath)]
      : [join(root, target.pagePath)];
  for (const file of candidateFiles) {
    if (existsSync(file)) {
      return extractAnchorsFromHtml(readFileSync(file, 'utf8'));
    }
  }
  return [];
}

/** Build a reproducible preview URL for the given options. */
export function buildPreviewUrl(origin, opts) {
  const params = new URLSearchParams();
  params.set('target', opts.target.pagePath);
  params.set('theme', opts.theme);
  params.set('widths', opts.widths.join(','));
  params.set('state', opts.state);
  if (opts.anchor) params.set('anchor', opts.anchor);
  if (opts.mastered?.length) params.set('mastered', opts.mastered.join(','));
  if (opts.grayscale) params.set('grayscale', '1');
  return `${origin}${PREVIEW_ROUTE}?${params.toString()}`;
}

/** Render the self-contained offline multi-width preview workbench HTML. */
export function renderPreviewHtml({
  target,
  widths,
  theme,
  state,
  anchor = '',
  mastered = [],
  grayscale = false,
  anchors = [],
}) {
  const config = {
    pagePath: target.pagePath,
    urlPath: target.urlPath,
    widths,
    theme,
    state,
    anchor,
    mastered,
    grayscale: Boolean(grayscale),
  };
  const directHref = anchor ? `${target.urlPath}#${encodeURIComponent(anchor)}` : target.urlPath;
  const anchorOptions = [
    `<option value="">Top of page</option>`,
    ...anchors.map((a) => {
      const prefix = a.kind === 'widget' ? '[widget] ' : a.kind === 'concept' ? '[concept] ' : '';
      const selected = a.id === anchor ? ' selected' : '';
      return `<option value="${escapeHtml(a.id)}"${selected}>${escapeHtml(prefix + a.label)} (#${escapeHtml(a.id)})</option>`;
    }),
  ];
  if (anchor && !anchors.some((a) => a.id === anchor)) {
    anchorOptions.push(`<option value="${escapeHtml(anchor)}" selected>#${escapeHtml(anchor)}</option>`);
  }

  const themeButtons = THEMES.map((mode) => {
    const active = mode === theme ? ' aria-pressed="true"' : ' aria-pressed="false"';
    const label = mode[0].toUpperCase() + mode.slice(1);
    return `<button type="button" class="pv-btn pv-theme" data-theme-choice="${mode}"${active}>${label}</button>`;
  }).join('');

  const viewportMarkup = widths.map((w, idx) => `
    <section class="pv-pane" data-viewport-index="${idx}" data-width="${w}">
      <header class="pv-pane-head">
        <span class="pv-pane-title">${escapeHtml(viewportLabel(w))}</span>
        <a class="pv-open-link" href="${escapeHtml(directHref)}" target="_blank" rel="noopener">Open bare page ↗</a>
      </header>
      <div class="pv-frame-wrap" style="width:${w}px">
        <iframe
          class="pv-frame"
          title="${escapeHtml(`${target.pagePath} at ${w}px`)}"
          width="${w}"
          height="820"
          data-width="${w}"
        ></iframe>
      </div>
    </section>
  `).join('\n');

  const htmlThemeAttr = theme === 'light' || theme === 'contrast' ? ` data-theme="${theme}"` : '';

  return `<!DOCTYPE html>
<html lang="en"${htmlThemeAttr}>
<head>
<meta charset="utf-8" />
<meta name="viewport" content="width=device-width,initial-scale=1" />
<title>Preview · ${escapeHtml(target.pagePath)}</title>
<style>
  :root {
    --pv-bg: #12141a;
    --pv-surface: #1b1f29;
    --pv-border: #32394a;
    --pv-ink: #eef1f7;
    --pv-mute: #9aa4b8;
    --pv-accent: #7aa2f7;
    --pv-accent-ink: #0f1320;
  }
  :root[data-theme="light"] {
    --pv-bg: #f4f5f7;
    --pv-surface: #ffffff;
    --pv-border: #cfd6e3;
    --pv-ink: #1a202c;
    --pv-mute: #546075;
    --pv-accent: #2563eb;
    --pv-accent-ink: #ffffff;
  }
  :root[data-theme="contrast"] {
    --pv-bg: #000000;
    --pv-surface: #0a0a0a;
    --pv-border: #ffffff;
    --pv-ink: #ffffff;
    --pv-mute: #d8d8d8;
    --pv-accent: #ffd400;
    --pv-accent-ink: #000000;
  }
  * { box-sizing: border-box; }
  body {
    margin: 0;
    background: var(--pv-bg);
    color: var(--pv-ink);
    font: 14px/1.45 system-ui, -apple-system, BlinkMacSystemFont, "Segoe UI", sans-serif;
  }
  .pv-bar {
    position: sticky;
    top: 0;
    z-index: 10;
    display: flex;
    flex-wrap: wrap;
    align-items: center;
    gap: 10px 14px;
    padding: 10px 16px;
    background: var(--pv-surface);
    border-bottom: 1px solid var(--pv-border);
  }
  .pv-target {
    font-weight: 700;
    font-family: ui-monospace, SFMono-Regular, Menlo, monospace;
    font-size: 13px;
  }
  .pv-group {
    display: inline-flex;
    align-items: center;
    gap: 6px;
  }
  .pv-label {
    color: var(--pv-mute);
    font-size: 12px;
  }
  .pv-btn, .pv-select {
    font: inherit;
    font-size: 13px;
    padding: 5px 10px;
    border-radius: 6px;
    border: 1px solid var(--pv-border);
    background: var(--pv-bg);
    color: var(--pv-ink);
    cursor: pointer;
  }
  .pv-btn[aria-pressed="true"] {
    background: var(--pv-accent);
    color: var(--pv-accent-ink);
    border-color: var(--pv-accent);
    font-weight: 600;
  }
  .pv-select { max-width: 300px; }
  .pv-status {
    margin-left: auto;
    color: var(--pv-mute);
    font-size: 12px;
  }
  .pv-stage {
    display: flex;
    align-items: flex-start;
    gap: 20px;
    padding: 18px 20px 32px;
    overflow-x: auto;
  }
  .pv-pane {
    flex: 0 0 auto;
    display: flex;
    flex-direction: column;
    gap: 8px;
  }
  .pv-pane-head {
    display: flex;
    align-items: center;
    justify-content: space-between;
    gap: 12px;
    padding: 0 2px;
  }
  .pv-pane-title {
    font-weight: 600;
    font-size: 13px;
  }
  .pv-open-link {
    color: var(--pv-accent);
    font-size: 12px;
    text-decoration: none;
  }
  .pv-open-link:hover { text-decoration: underline; }
  .pv-frame-wrap {
    box-sizing: content-box;
    border: 1px solid var(--pv-border);
    border-radius: 10px;
    overflow: hidden;
    background: var(--pv-surface);
    resize: vertical;
    min-height: 480px;
    height: 820px;
  }
  .pv-frame {
    display: block;
    width: 100%;
    height: 100%;
    border: 0;
    background: transparent;
  }
  body.pv-grayscale .pv-frame {
    filter: grayscale(1);
  }
</style>
</head>
<body${grayscale ? ' class="pv-grayscale"' : ''}>
  <header class="pv-bar" role="region" aria-label="Chapter preview controls">
    <span class="pv-target">${escapeHtml(target.pagePath)}</span>
    <div class="pv-group" role="group" aria-label="Theme">
      <span class="pv-label">Theme</span>
      ${themeButtons}
    </div>
    <div class="pv-group">
      <label class="pv-label" for="pv-anchor">Anchor</label>
      <select id="pv-anchor" class="pv-select">${anchorOptions.join('')}</select>
    </div>
    <div class="pv-group">
      <button type="button" id="pv-grayscale" class="pv-btn" aria-pressed="${grayscale ? 'true' : 'false'}">Grayscale</button>
      <button type="button" id="pv-reset" class="pv-btn">Reset starting state</button>
    </div>
    <span id="pv-status" class="pv-status" aria-live="polite"></span>
  </header>
  <main class="pv-stage">
    ${viewportMarkup}
  </main>
<script>
(function () {
  var CONFIG = ${safeJsonForScript(config)};
  var currentTheme = CONFIG.theme;
  var currentAnchor = CONFIG.anchor;
  var currentGrayscale = CONFIG.grayscale;
  var frames = Array.prototype.slice.call(document.querySelectorAll('.pv-frame'));
  var openLinks = Array.prototype.slice.call(document.querySelectorAll('.pv-open-link'));
  var themeButtons = Array.prototype.slice.call(document.querySelectorAll('.pv-theme'));
  var anchorSelect = document.getElementById('pv-anchor');
  var grayscaleBtn = document.getElementById('pv-grayscale');
  var resetBtn = document.getElementById('pv-reset');
  var statusEl = document.getElementById('pv-status');

  var initialStorageSnapshot = null;

  function snapshotMvStorage() {
    var snap = { local: [], session: [] };
    try {
      var pairs = [[window.localStorage, snap.local], [window.sessionStorage, snap.session]];
      for (var s = 0; s < pairs.length; s++) {
        var store = pairs[s][0];
        var list = pairs[s][1];
        for (var i = 0; i < store.length; i++) {
          var k = store.key(i);
          if (k && k.indexOf('mvnb.') === 0) list.push([k, store.getItem(k)]);
        }
      }
    } catch (_) {}
    return snap;
  }

  function clearMvStorage() {
    try {
      var stores = [window.localStorage, window.sessionStorage];
      for (var s = 0; s < stores.length; s++) {
        var store = stores[s];
        var keys = [];
        for (var i = 0; i < store.length; i++) {
          var k = store.key(i);
          if (k && k.indexOf('mvnb.') === 0) keys.push(k);
        }
        for (var j = 0; j < keys.length; j++) store.removeItem(keys[j]);
      }
    } catch (_) {}
  }

  function restoreMvStorage(snap) {
    clearMvStorage();
    if (!snap) return;
    try {
      var pairs = [[window.localStorage, snap.local], [window.sessionStorage, snap.session]];
      for (var s = 0; s < pairs.length; s++) {
        var store = pairs[s][0];
        var list = pairs[s][1];
        for (var i = 0; i < list.length; i++) {
          if (list[i][1] != null) store.setItem(list[i][0], list[i][1]);
        }
      }
    } catch (_) {}
  }

  function applyStoragePreset(themeMode, masteredList) {
    try {
      if (themeMode === 'light' || themeMode === 'contrast') {
        window.localStorage.setItem('mvnb.theme', themeMode);
      } else {
        window.localStorage.removeItem('mvnb.theme');
      }
      if (masteredList && masteredList.length) {
        var progress = {};
        for (var i = 0; i < masteredList.length; i++) {
          progress[masteredList[i]] = { v1: true, hard: false, expert: false };
        }
        window.localStorage.setItem('mvnb.progress.v1', JSON.stringify(progress));
      }
    } catch (_) {}
  }

  function applyShellTheme(mode) {
    if (mode === 'light' || mode === 'contrast') {
      document.documentElement.setAttribute('data-theme', mode);
    } else {
      document.documentElement.removeAttribute('data-theme');
    }
    for (var i = 0; i < themeButtons.length; i++) {
      themeButtons[i].setAttribute('aria-pressed', themeButtons[i].getAttribute('data-theme-choice') === mode ? 'true' : 'false');
    }
  }

  function applyFrameTheme(frame, mode) {
    try {
      var w = frame.contentWindow;
      if (w && w.MVTheme && typeof w.MVTheme.set === 'function') {
        w.MVTheme.set(mode);
      } else if (w && w.document && w.document.documentElement) {
        if (mode === 'light' || mode === 'contrast') w.document.documentElement.setAttribute('data-theme', mode);
        else w.document.documentElement.removeAttribute('data-theme');
      }
    } catch (_) {}
  }

  function frameSrc(anchor, cacheBust) {
    var base = CONFIG.urlPath + (cacheBust ? '?pv=' + cacheBust : '');
    return anchor ? base + '#' + encodeURIComponent(anchor) : base;
  }

  function updateUrl() {
    try {
      var u = new URL(window.location.href);
      u.searchParams.set('target', CONFIG.pagePath);
      u.searchParams.set('theme', currentTheme);
      u.searchParams.set('widths', CONFIG.widths.join(','));
      u.searchParams.set('state', CONFIG.state);
      if (currentAnchor) u.searchParams.set('anchor', currentAnchor);
      else u.searchParams.delete('anchor');
      if (CONFIG.mastered.length) u.searchParams.set('mastered', CONFIG.mastered.join(','));
      else u.searchParams.delete('mastered');
      if (currentGrayscale) u.searchParams.set('grayscale', '1');
      else u.searchParams.delete('grayscale');
      window.history.replaceState(null, '', u.pathname + u.search);
    } catch (_) {}
  }

  function setStatus(msg) {
    if (statusEl) statusEl.textContent = msg;
  }

  function loadFrames(cacheBust) {
    var href = frameSrc(currentAnchor, cacheBust);
    var bareHref = frameSrc(currentAnchor, '');
    for (var i = 0; i < openLinks.length; i++) openLinks[i].setAttribute('href', bareHref);
    for (var j = 0; j < frames.length; j++) frames[j].setAttribute('src', href);
  }

  function setTheme(mode) {
    currentTheme = mode;
    applyShellTheme(mode);
    applyStoragePreset(mode, null);
    for (var i = 0; i < frames.length; i++) applyFrameTheme(frames[i], mode);
    updateUrl();
    setStatus('Theme: ' + mode);
  }

  function jumpToAnchor(anchor) {
    currentAnchor = anchor;
    var bareHref = frameSrc(anchor, '');
    for (var i = 0; i < openLinks.length; i++) openLinks[i].setAttribute('href', bareHref);
    for (var j = 0; j < frames.length; j++) {
      try {
        var w = frames[j].contentWindow;
        if (w && w.document) {
          if (!anchor) {
            w.scrollTo(0, 0);
          } else {
            var el = w.document.getElementById(anchor);
            if (el) el.scrollIntoView({ behavior: 'auto', block: 'start' });
            else w.location.hash = '#' + encodeURIComponent(anchor);
          }
        }
      } catch (_) {}
    }
    updateUrl();
    setStatus(anchor ? 'Jumped to #' + anchor : 'Top of page');
  }

  function resetStartingState() {
    currentTheme = CONFIG.theme;
    currentAnchor = CONFIG.anchor;
    currentGrayscale = CONFIG.grayscale;
    if (anchorSelect) anchorSelect.value = currentAnchor;
    document.body.classList.toggle('pv-grayscale', currentGrayscale);
    if (grayscaleBtn) grayscaleBtn.setAttribute('aria-pressed', currentGrayscale ? 'true' : 'false');
    applyShellTheme(currentTheme);
    if (CONFIG.state === 'keep') {
      restoreMvStorage(initialStorageSnapshot);
      applyStoragePreset(currentTheme, CONFIG.mastered.length ? CONFIG.mastered : null);
    } else {
      clearMvStorage();
      applyStoragePreset(currentTheme, CONFIG.mastered);
    }
    updateUrl();
    loadFrames(String(Date.now()));
    var stateSummary = CONFIG.state === 'keep'
      ? 'preserved storage'
      : (CONFIG.mastered.length ? CONFIG.mastered.length + ' mastered' : 'fresh storage');
    setStatus('Starting state restored (' + currentTheme + ', ' + stateSummary + ')');
  }

  for (var i = 0; i < frames.length; i++) {
    frames[i].addEventListener('load', (function (frame) {
      return function () { applyFrameTheme(frame, currentTheme); };
    })(frames[i]));
  }

  for (var t = 0; t < themeButtons.length; t++) {
    themeButtons[t].addEventListener('click', function () {
      setTheme(this.getAttribute('data-theme-choice'));
    });
  }

  if (anchorSelect) {
    anchorSelect.addEventListener('change', function () {
      jumpToAnchor(this.value);
    });
  }

  if (grayscaleBtn) {
    grayscaleBtn.addEventListener('click', function () {
      currentGrayscale = !currentGrayscale;
      document.body.classList.toggle('pv-grayscale', currentGrayscale);
      grayscaleBtn.setAttribute('aria-pressed', currentGrayscale ? 'true' : 'false');
      updateUrl();
      setStatus(currentGrayscale ? 'Grayscale on' : 'Grayscale off');
    });
  }

  if (resetBtn) {
    resetBtn.addEventListener('click', resetStartingState);
  }

  // Initial reproducible bootstrap before mounting any iframe.
  if (CONFIG.state === 'fresh') {
    clearMvStorage();
    applyStoragePreset(currentTheme, CONFIG.mastered);
  } else {
    initialStorageSnapshot = snapshotMvStorage();
    applyStoragePreset(currentTheme, CONFIG.mastered.length ? CONFIG.mastered : null);
  }
  applyShellTheme(currentTheme);
  loadFrames('');
  setStatus('Ready · ' + CONFIG.widths.join(' / ') + 'px · ' + CONFIG.state + ' state');
})();
</script>
</body>
</html>
`;
}

/**
 * Start a local preview server backed by scripts/lib/static-server.mjs with the
 * multi-width `/__preview__` route mounted alongside the served site.
 */
export async function startChapterPreviewServer({
  rootDir,
  target,
  widths = DEFAULT_WIDTHS,
  theme = 'dark',
  state = 'fresh',
  anchor = '',
  mastered = [],
  grayscale = false,
  port = 0,
  host = '127.0.0.1',
}) {
  const root = resolve(rootDir);
  const defaultTarget = typeof target === 'string' ? resolvePreviewTarget(root, target) : target;
  const defaultWidths = parseWidths(widths);
  const defaultTheme = parseTheme(theme);
  const defaultState = parseStateMode(state);
  const defaultAnchor = sanitizeAnchor(anchor || defaultTarget.anchorFromTarget || '');
  const defaultMastered = parseMasteredIds(mastered);
  const defaultGrayscale = Boolean(grayscale);

  const server = await startStaticServer(root, {
    port,
    host,
    beforeStatic(req, res, url) {
      if (url.pathname !== PREVIEW_ROUTE && url.pathname !== `${PREVIEW_ROUTE}/`) return false;
      if (req.method !== 'GET' && req.method !== 'HEAD') {
        res.writeHead(405, { 'content-type': 'text/plain' }).end('method not allowed');
        return true;
      }
      try {
        const qTarget = url.searchParams.get('target');
        const activeTarget = qTarget ? resolvePreviewTarget(root, qTarget) : defaultTarget;
        if (activeTarget.needsRender) {
          throw new Error(`Page "${activeTarget.pagePath}" is not rendered yet; run node scripts/build-pages.mjs first.`);
        }
        const activeWidths = url.searchParams.has('widths') ? parseWidths(url.searchParams.get('widths')) : defaultWidths;
        const activeTheme = url.searchParams.has('theme') ? parseTheme(url.searchParams.get('theme')) : defaultTheme;
        const activeState = url.searchParams.has('state') ? parseStateMode(url.searchParams.get('state')) : defaultState;
        const activeAnchor = url.searchParams.has('anchor')
          ? sanitizeAnchor(url.searchParams.get('anchor'))
          : (qTarget ? activeTarget.anchorFromTarget : defaultAnchor);
        const activeMastered = url.searchParams.has('mastered')
          ? parseMasteredIds(url.searchParams.get('mastered'))
          : defaultMastered;
        const activeGrayscale = url.searchParams.has('grayscale')
          ? ['1', 'true', 'yes'].includes(String(url.searchParams.get('grayscale')).toLowerCase())
          : defaultGrayscale;

        const anchors = extractTargetAnchors(root, activeTarget);
        const html = renderPreviewHtml({
          target: activeTarget,
          widths: activeWidths,
          theme: activeTheme,
          state: activeState,
          anchor: activeAnchor,
          mastered: activeMastered,
          grayscale: activeGrayscale,
          anchors,
        });
        const buf = Buffer.from(html, 'utf8');
        res.writeHead(200, {
          'content-type': 'text/html; charset=utf-8',
          'content-length': buf.length,
          'cache-control': 'no-store',
        });
        if (req.method === 'HEAD') res.end();
        else res.end(buf);
      } catch (err) {
        res.writeHead(400, { 'content-type': 'text/plain; charset=utf-8' }).end(String(err?.message || err));
      }
      return true;
    },
  });

  const previewUrl = buildPreviewUrl(server.origin, {
    target: defaultTarget,
    widths: defaultWidths,
    theme: defaultTheme,
    state: defaultState,
    anchor: defaultAnchor,
    mastered: defaultMastered,
    grayscale: defaultGrayscale,
  });
  const directUrl = defaultAnchor
    ? `${server.origin}${defaultTarget.urlPath}#${encodeURIComponent(defaultAnchor)}`
    : `${server.origin}${defaultTarget.urlPath}`;

  return {
    ...server,
    target: defaultTarget,
    previewUrl,
    directUrl,
  };
}
