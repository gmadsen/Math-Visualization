#!/usr/bin/env node
// ABOUTME: Whole-corpus before/after visual regression tool: `capture` fingerprints every page in headless Chromium,
// ABOUTME: `compare` diffs two captures (layout boxes, computed styles, text, SVG content, globals, errors) and reports.
//
// Purpose: prove that a refactor of the shared page shell (head, inline CSS,
// helper scripts, nav, footer) changed nothing a reader can see. Capture a
// baseline on the pre-refactor tree, capture again on the candidate tree,
// then `compare`. Not part of CI or the rebuild chain — it takes minutes.
//
// Run `node scripts/rebuild.mjs` first: the tool serves whatever is on disk,
// including the generated data bundles (concepts/bundle.js, quizzes/bundle.js,
// search-index.json, …), which may be untracked build outputs. Needs network
// access to cdn.jsdelivr.net (KaTeX).
//
// Usage:
//   node scripts/visual-snapshot.mjs capture <outDir> [--only a,b] [--concurrency N]
//   node scripts/visual-snapshot.mjs compare <baselineDir> <candidateDir> [--max N]
//
// Pages captured: every topic (content/<slug>.json → <slug>.html), every other
// root-level *.html (meta pages, capstone stories), and sections/*.html.
//
// Per page, `capture` writes <outDir>/<name>.json.gz (fingerprint) and
// <outDir>/<name>.png (first viewport only, for human spot checks), where
// <name> is the page path with '/' replaced by '__'. The fingerprint holds:
//   - title, <meta> tags, window globals beyond a blank page's (name → typeof)
//   - console errors, page errors, failed requests
//   - a digest of body.innerText
//   - for every element in <body> (script/style/template/noscript subtrees
//     skipped): a structural path, tag, id, classes, bounding box (px,
//     rounded), a fixed set of computed styles, its own direct text (long
//     text as a prefix + digest), href for links, and for <svg> a digest of its serialized children
//     (so script-drawn widget content is covered).
//
// Determinism: every page runs with a fixed viewport (1280×900, DPR 1), dark
// colour scheme, prefers-reduced-motion: reduce, CSS animations/transitions
// disabled, a seeded Math.random, and Playwright's fake clock (Date,
// performance.now, timers and requestAnimationFrame) paused at a fixed
// instant and advanced by a fixed amount after load — so rAF/timer-driven
// animations stop in the same state every run. What still varies is listed
// in NOISE_MASK below; two captures of an unmodified tree must compare clean.

import { createHash } from 'node:crypto';
import { execFileSync } from 'node:child_process';
import { existsSync, mkdirSync, readFileSync, readdirSync, writeFileSync } from 'node:fs';
import { dirname, join, resolve } from 'node:path';
import { fileURLToPath } from 'node:url';
import { gunzipSync, gzipSync } from 'node:zlib';
import { chromium } from 'playwright';
import { startStaticServer } from './lib/static-server.mjs';

const repoRoot = resolve(dirname(fileURLToPath(import.meta.url)), '..');

const VIEWPORT = { width: 1280, height: 900 };
// Arbitrary but fixed: every capture sees the same "now".
const FIXED_TIME = Date.parse('2026-01-15T12:00:00Z');
const RANDOM_SEED = 0x9e3779b9;
const NAV_TIMEOUT_MS = 60000;
// Fake-clock time advanced after load, in two halves with a real-time pause
// between them so async work (fetches, fonts, workers) that resolves in real
// time can schedule its timers before the second half runs.
const CLOCK_RUN_MS = 1500;
const DEFAULT_CONCURRENCY = 6;
const FORMAT_VERSION = 1;

// Computed styles recorded per element. Chosen to catch a lost or changed CSS
// rule: colours, borders, typography, box model, visibility, SVG paint.
const STYLE_PROPS = [
  'color', 'background-color', 'background-image',
  'border-top-color', 'border-right-color', 'border-bottom-color', 'border-left-color',
  'border-top-width', 'border-right-width', 'border-bottom-width', 'border-left-width',
  'border-top-style', 'border-right-style', 'border-bottom-style', 'border-left-style',
  'border-radius',
  'font-family', 'font-size', 'font-weight', 'font-style', 'line-height', 'letter-spacing',
  'text-align', 'text-decoration-line', 'text-transform', 'white-space',
  'display', 'position', 'opacity', 'visibility', 'overflow-x', 'overflow-y', 'z-index',
  'padding-top', 'padding-right', 'padding-bottom', 'padding-left',
  'margin-top', 'margin-right', 'margin-bottom', 'margin-left',
  'box-shadow', 'cursor',
  'fill', 'stroke', 'stroke-width',
];

// Residual nondeterminism, as narrow as possible. Each entry ignores
// differences on elements whose page matches `page` and whose structural path
// matches `path` (and, with `subtree: true`, everything beneath it). Never
// mask a whole page. Populated from repeated captures of an unmodified tree.
const NOISE_MASK = [];

// ---------------------------------------------------------------------------
// Page discovery

function listPages() {
  const topics = readdirSync(join(repoRoot, 'content'))
    .filter((f) => f.endsWith('.json'))
    .map((f) => `${f.slice(0, -5)}.html`)
    .sort();
  const topicSet = new Set(topics);
  const meta = readdirSync(repoRoot)
    .filter((f) => f.endsWith('.html') && !topicSet.has(f))
    .sort();
  const sections = existsSync(join(repoRoot, 'sections'))
    ? readdirSync(join(repoRoot, 'sections')).filter((f) => f.endsWith('.html')).sort().map((f) => `sections/${f}`)
    : [];
  return [...topics, ...meta, ...sections];
}

const fileNameFor = (page) => page.replace(/\//g, '__').replace(/\.html$/, '');

// ---------------------------------------------------------------------------
// In-page code

// Runs before any page script: deterministic Math.random (mulberry32).
function seedRandomInitScript(seed) {
  let a = seed >>> 0;
  Math.random = function random() {
    a = (a + 0x6d2b79f5) >>> 0;
    let t = a;
    t = Math.imul(t ^ (t >>> 15), t | 1);
    t ^= t + Math.imul(t ^ (t >>> 7), t | 61);
    return ((t ^ (t >>> 14)) >>> 0) / 4294967296;
  };
}

const KILL_MOTION_CSS = `*,*::before,*::after{animation:none!important;transition:none!important;caret-color:transparent!important}`;

// Collects the fingerprint inside the page. Must be self-contained.
function fingerprintInPage({ styleProps, blankGlobals }) {
  const fnv = (s) => {
    let h = 0x811c9dc5;
    for (let i = 0; i < s.length; i++) {
      h ^= s.charCodeAt(i);
      h = Math.imul(h, 0x01000193);
    }
    return (h >>> 0).toString(16).padStart(8, '0');
  };
  const SKIP = new Set(['SCRIPT', 'STYLE', 'TEMPLATE', 'NOSCRIPT']);
  const styles = [];
  const styleIndex = new Map();
  const elements = [];

  function walk(el, path) {
    // Per-tag sibling counters, kept in one pass: plotting widgets can hold
    // tens of thousands of same-tag siblings, so a per-child backwards scan
    // would be quadratic.
    const seen = new Map();
    for (const child of el.children) {
      const tag = child.tagName.toLowerCase();
      const nth = (seen.get(tag) || 0) + 1;
      seen.set(tag, nth);
      if (SKIP.has(child.tagName)) continue;
      const p = `${path}>${child.id ? `${tag}#${child.id}` : `${tag}:${nth}`}`;
      const cs = getComputedStyle(child);
      const styleKey = styleProps.map((k) => cs.getPropertyValue(k)).join('\u0001');
      let si = styleIndex.get(styleKey);
      if (si === undefined) {
        si = styles.length;
        styles.push(styleKey);
        styleIndex.set(styleKey, si);
      }
      const r = child.getBoundingClientRect();
      let ownText = '';
      for (const n of child.childNodes) if (n.nodeType === 3) ownText += n.data;
      ownText = ownText.replace(/\s+/g, ' ').trim();
      const isSvg = child.tagName.toLowerCase() === 'svg';
      elements.push([
        p,
        typeof child.className === 'string' ? child.className : child.getAttribute('class') || '',
        Math.round(r.x + scrollX), Math.round(r.y + scrollY), Math.round(r.width), Math.round(r.height),
        si,
        // Short text verbatim (readable diffs); long text as prefix + digest.
        ownText.length <= 60 ? ownText : `${ownText.slice(0, 48)}…#${fnv(ownText)}`,
        child.tagName === 'A' ? child.getAttribute('href') || '' : '',
        isSvg ? fnv(child.innerHTML) : '',
      ]);
      walk(child, p);
    }
  }
  walk(document.body, 'body');

  const globals = {};
  for (const name of Object.getOwnPropertyNames(window)) {
    if (blankGlobals.includes(name)) continue;
    let t;
    try { t = typeof window[name]; } catch { t = 'unreadable'; }
    globals[name] = t;
  }

  return {
    title: document.title,
    metas: [...document.querySelectorAll('meta')].map((m) =>
      [...m.attributes].map((a) => `${a.name}=${a.value}`).join(' ')),
    globals,
    textDigest: fnv(document.body.innerText),
    styles,
    elements,
  };
}

// ---------------------------------------------------------------------------
// capture

async function newDeterministicContext(browser) {
  const context = await browser.newContext({
    viewport: VIEWPORT,
    deviceScaleFactor: 1,
    colorScheme: 'dark',
    reducedMotion: 'reduce',
  });
  await context.addInitScript(seedRandomInitScript, RANDOM_SEED);
  await context.clock.install({ time: FIXED_TIME });
  // Paused before navigation: no timer or rAF fires until we advance the
  // clock explicitly, so frame counts don't depend on load speed.
  await context.clock.pauseAt(FIXED_TIME);
  return context;
}

async function blankGlobalsOf(browser) {
  const context = await newDeterministicContext(browser);
  const page = await context.newPage();
  await page.setContent('<!doctype html><html><head></head><body></body></html>');
  const names = await page.evaluate(() => Object.getOwnPropertyNames(window));
  await context.close();
  return names;
}

async function capturePage(browser, origin, pageName, outDir, blankGlobals) {
  const context = await newDeterministicContext(browser);
  const page = await context.newPage();
  const errors = [];
  page.on('pageerror', (e) => errors.push(`pageerror: ${e.message}`));
  page.on('console', (m) => { if (m.type() === 'error') errors.push(`console.error: ${m.text()}`); });
  page.on('requestfailed', (r) => errors.push(`request failed: ${r.url().replace(origin, '')} (${r.failure()?.errorText})`));
  page.on('response', (r) => { if (r.status() >= 400) errors.push(`HTTP ${r.status()}: ${r.url().replace(origin, '')}`); });

  const t0 = Date.now();
  let navError = null;
  try {
    await page.goto(`${origin}/${pageName}`, { waitUntil: 'load', timeout: NAV_TIMEOUT_MS });
  } catch (err) {
    navError = err.message.split('\n')[0];
    errors.push(`navigation: ${navError}`);
  }
  await page.addStyleTag({ content: KILL_MOTION_CSS }).catch(() => {});
  await page.evaluate(() => document.fonts.ready).catch(() => {});
  await page.clock.runFor(CLOCK_RUN_MS / 2);
  await page.waitForTimeout(250);
  await page.evaluate(() => document.fonts.ready).catch(() => {});
  await page.clock.runFor(CLOCK_RUN_MS / 2);
  await page.evaluate(() => document.fonts.ready).catch(() => {});
  await page.waitForTimeout(150);

  let fp;
  try {
    fp = await page.evaluate(fingerprintInPage, { styleProps: STYLE_PROPS, blankGlobals });
  } catch (err) {
    fp = { title: '', metas: [], globals: {}, textDigest: '', styles: [], elements: [] };
    errors.push(`fingerprint: ${err.message.split('\n')[0]}`);
  }
  const name = fileNameFor(pageName);
  await page.evaluate(() => window.scrollTo(0, 0)).catch(() => {});
  await page.screenshot({ path: join(outDir, `${name}.png`), fullPage: false, animations: 'disabled' }).catch((err) => {
    errors.push(`screenshot: ${err.message.split('\n')[0]}`);
  });
  await context.close();

  const record = { version: FORMAT_VERSION, page: pageName, styleProps: STYLE_PROPS, errors, ...fp };
  writeFileSync(join(outDir, `${name}.json.gz`), gzipSync(JSON.stringify(record)));
  return { page: pageName, ms: Date.now() - t0, elements: fp.elements.length, errors: errors.length };
}

function gitHead() {
  try {
    return execFileSync('git', ['rev-parse', 'HEAD'], { cwd: repoRoot, encoding: 'utf8' }).trim();
  } catch {
    return null;
  }
}

async function capture(outDir, { only, concurrency }) {
  mkdirSync(outDir, { recursive: true });
  let pages = listPages();
  if (only) pages = pages.filter((p) => only.includes(p) || only.includes(p.replace(/\.html$/, '')));
  if (!pages.length) throw new Error('no pages selected');

  const t0 = Date.now();
  const server = await startStaticServer(repoRoot);
  const browser = await chromium.launch({ headless: true });
  const blankGlobals = await blankGlobalsOf(browser);

  const queue = [...pages];
  const done = [];
  await Promise.all(Array.from({ length: concurrency }, async () => {
    while (queue.length) {
      const p = queue.shift();
      const r = await capturePage(browser, server.origin, p, outDir, blankGlobals);
      done.push(r);
      const flag = r.errors ? `  (${r.errors} error event(s) recorded)` : '';
      console.log(`[${String(done.length).padStart(3)}/${pages.length}] ${p}  ${r.elements} elements, ${r.ms} ms${flag}`);
    }
  }));

  const manifest = {
    version: FORMAT_VERSION,
    capturedAt: new Date().toISOString(),
    gitHead: gitHead(),
    browser: `chromium ${browser.version()}`,
    viewport: VIEWPORT,
    fixedTime: new Date(FIXED_TIME).toISOString(),
    randomSeed: RANDOM_SEED,
    pages,
  };
  writeFileSync(join(outDir, 'manifest.json'), JSON.stringify(manifest, null, 2) + '\n');
  await browser.close();
  await server.close();
  console.log(`\ncaptured ${pages.length} pages to ${outDir} in ${((Date.now() - t0) / 1000).toFixed(1)}s`);
}

// ---------------------------------------------------------------------------
// compare

function loadCapture(dir) {
  const manifestPath = join(dir, 'manifest.json');
  if (!existsSync(manifestPath)) throw new Error(`${dir}: no manifest.json — not a capture directory`);
  const manifest = JSON.parse(readFileSync(manifestPath, 'utf8'));
  return { manifest, read: (page) => JSON.parse(gunzipSync(readFileSync(join(dir, `${fileNameFor(page)}.json.gz`)))) };
}

function masksFor(page) {
  return NOISE_MASK.filter((m) => (typeof m.page === 'string' ? m.page === page : m.page.test(page)));
}

function isMasked(masks, path) {
  return masks.some((m) => m.path.test(path) || (m.subtree && [...path.matchAll(/>/g)].some((x) => m.path.test(path.slice(0, x.index)))));
}

function diffPage(a, b) {
  const diffs = [];
  const masks = masksFor(a.page);
  if (a.title !== b.title) diffs.push(`<title>: ${JSON.stringify(a.title)} → ${JSON.stringify(b.title)}`);
  const metaA = new Set(a.metas), metaB = new Set(b.metas);
  for (const m of metaA) if (!metaB.has(m)) diffs.push(`<meta> removed: ${m}`);
  for (const m of metaB) if (!metaA.has(m)) diffs.push(`<meta> added: ${m}`);
  for (const [g, t] of Object.entries(a.globals)) {
    if (!(g in b.globals)) diffs.push(`window.${g} (${t}) no longer defined`);
    else if (b.globals[g] !== t) diffs.push(`window.${g}: typeof ${t} → ${b.globals[g]}`);
  }
  for (const [g, t] of Object.entries(b.globals)) if (!(g in a.globals)) diffs.push(`window.${g} (${t}) newly defined`);
  const errA = new Set(a.errors), errB = new Set(b.errors);
  for (const e of errB) if (!errA.has(e)) diffs.push(`new error: ${e}`);
  for (const e of errA) if (!errB.has(e)) diffs.push(`error gone: ${e}`);

  const props = a.styleProps;
  const mapB = new Map(b.elements.map((e) => [e[0], e]));
  const seenA = new Set();
  let elementDiffs = 0;
  for (const ea of a.elements) {
    const path = ea[0];
    seenA.add(path);
    if (isMasked(masks, path)) continue;
    const eb = mapB.get(path);
    if (!eb) {
      diffs.push(`${path}: element missing in candidate`);
      elementDiffs++;
      continue;
    }
    const local = [];
    if (ea[1] !== eb[1]) local.push(`class: "${ea[1]}" → "${eb[1]}"`);
    if (ea[2] !== eb[2] || ea[3] !== eb[3] || ea[4] !== eb[4] || ea[5] !== eb[5]) {
      local.push(`box: (${ea.slice(2, 6).join(',')}) → (${eb.slice(2, 6).join(',')})`);
    }
    if (ea[6] !== eb[6] || a.styles[ea[6]] !== b.styles[eb[6]]) {
      const sa = a.styles[ea[6]].split('\u0001'), sb = b.styles[eb[6]].split('\u0001');
      props.forEach((p, i) => { if (sa[i] !== sb[i]) local.push(`${p}: ${sa[i]} → ${sb[i]}`); });
    }
    if (ea[7] !== eb[7]) local.push(`text: ${JSON.stringify(ea[7])} → ${JSON.stringify(eb[7])}`);
    if (ea[8] !== eb[8]) local.push(`href: ${ea[8]} → ${eb[8]}`);
    if (ea[9] !== eb[9]) local.push('svg content changed');
    if (local.length) {
      elementDiffs++;
      for (const l of local) diffs.push(`${path}: ${l}`);
    }
  }
  for (const eb of b.elements) {
    if (!seenA.has(eb[0]) && !isMasked(masks, eb[0])) {
      diffs.push(`${eb[0]}: element added in candidate`);
      elementDiffs++;
    }
  }
  // The page-wide text digest also covers text that moved between elements;
  // only report it when no element-level difference already explains it.
  if (a.textDigest !== b.textDigest && elementDiffs === 0 && masks.length === 0) diffs.push('page text (body.innerText) changed');
  return diffs;
}

function compare(baseDir, candDir, { max }) {
  const base = loadCapture(baseDir);
  const cand = loadCapture(candDir);
  const pagesA = new Set(base.manifest.pages), pagesB = new Set(cand.manifest.pages);
  const all = [...new Set([...pagesA, ...pagesB])].sort();
  let identical = 0;
  const different = [];
  for (const page of all) {
    if (!pagesB.has(page)) { different.push([page, ['page missing from candidate capture']]); continue; }
    if (!pagesA.has(page)) { different.push([page, ['page not in baseline capture']]); continue; }
    const diffs = diffPage(base.read(page), cand.read(page));
    if (diffs.length) different.push([page, diffs]);
    else identical++;
  }
  for (const [page, diffs] of different) {
    console.log(`\nDIFF ${page}  (${diffs.length} difference(s))`);
    for (const d of diffs.slice(0, max)) console.log(`    ${d}`);
    if (diffs.length > max) console.log(`    … ${diffs.length - max} more`);
  }
  console.log(`\nvisual-snapshot compare: ${all.length} pages compared, ${identical} identical, ${different.length} different`);
  if (NOISE_MASK.length) console.log(`(noise mask: ${NOISE_MASK.length} entr${NOISE_MASK.length === 1 ? 'y' : 'ies'} applied — see NOISE_MASK in scripts/visual-snapshot.mjs)`);
  return different.length === 0;
}

// ---------------------------------------------------------------------------

function usage(code) {
  console.log([
    'usage:',
    '  node scripts/visual-snapshot.mjs capture <outDir> [--only a,b] [--concurrency N]',
    '  node scripts/visual-snapshot.mjs compare <baselineDir> <candidateDir> [--max N]',
    '',
    'Run `node scripts/rebuild.mjs` first so generated bundles on disk are fresh.',
  ].join('\n'));
  process.exit(code);
}

async function main() {
  const argv = process.argv.slice(2);
  const [cmd, ...rest] = argv;
  const positional = [];
  const opts = { only: null, concurrency: DEFAULT_CONCURRENCY, max: 15 };
  for (let i = 0; i < rest.length; i++) {
    if (rest[i] === '--only') opts.only = rest[++i].split(',').map((s) => s.trim());
    else if (rest[i] === '--concurrency') opts.concurrency = Math.max(1, parseInt(rest[++i], 10));
    else if (rest[i] === '--max') opts.max = Math.max(1, parseInt(rest[++i], 10));
    else if (rest[i] === '--help' || rest[i] === '-h') usage(0);
    else positional.push(rest[i]);
  }
  if (cmd === 'capture' && positional.length === 1) {
    await capture(resolve(positional[0]), opts);
  } else if (cmd === 'compare' && positional.length === 2) {
    const ok = compare(resolve(positional[0]), resolve(positional[1]), opts);
    process.exit(ok ? 0 : 1);
  } else {
    usage(cmd === '--help' || cmd === '-h' ? 0 : 2);
  }
}

await main();
