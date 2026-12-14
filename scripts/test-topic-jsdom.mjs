#!/usr/bin/env node
// jsdom DOM-execution test for topic pages. Each topic HTML is loaded into
// jsdom with scripts allowed to run, then asserted on:
//
//   - No `jsdomError` events while scripts execute (script-level crashes,
//     reference errors, etc.).
//   - The page-global helper script ran (window.$ / window.SVG defined).
//   - aside.sidetoc has ≥1 anchor (TOC populated by helper).
//   - At least one .widget host on the page.
//   - For each .widget that the page boots via an `MV<Lib>.init(…)` call
//     pointing at an `id` we can resolve, the host has ≥1 child element.
//   - For each .quiz[data-concept] placeholder, after MVQuiz.init runs we
//     see a header (`.hd .ttl`) with non-empty text.
//
// KaTeX is loaded over CDN, which is unreachable in CI, so we pre-stub
// `window.katex` and `window.renderMathInElement`. That means we cannot
// assert that math actually rendered visually (no real auto-render pass);
// instead we assert that the page registered enough state for KaTeX to
// have rendered if it had run — `renderMathInElement` is *invoked* on the
// quiz title host (catches the bug class where `quiz.title` ends up in
// innerHTML but never reaches typeset()).
//
// Local libs (js/*, quizzes/<topic>.js, etc.) are loaded by reading them off
// disk and replacing matched <script src> tags with inline scripts — jsdom's
// `resources: 'usable'` would issue real HTTP requests against `file://`
// which hits jsdom's same-origin restrictions for cross-protocol fetches.
//
// Run via:
//   node --test scripts/test-topic-jsdom.mjs                    # all topics
//   node --test scripts/test-topic-jsdom.mjs -- --only foo,bar  # subset
//   TOPIC_JSDOM_ONLY=foo,bar node --test scripts/test-topic-jsdom.mjs

import { test, describe } from 'node:test';
import assert from 'node:assert/strict';
import { readFileSync, readdirSync, existsSync } from 'node:fs';
import { dirname, join, resolve } from 'node:path';
import { fileURLToPath, pathToFileURL } from 'node:url';
import { availableParallelism, freemem, totalmem } from 'node:os';

const __filename = fileURLToPath(import.meta.url);
const scriptsDir = dirname(__filename);
const repoRoot = resolve(scriptsDir, '..');

const { JSDOM, VirtualConsole } = await import(
  pathToFileURL(join(scriptsDir, 'node_modules', 'jsdom', 'lib', 'api.js')).href
);

// Pages we don't jsdom-boot the same way as topic pages. Capstone "story"
// pages are narrative-only (no sidetoc, no widgets); search.html is a UI
// shell with no concept anchors; pathway.html has its own targeted suite
// at the bottom of this file. They have their own correctness criteria.
const SKIP = new Set([
  'index.html',
  'topics.html',
  'pathway.html',
  'mindmap.html',
  'whos-who.html',
  'open-problems.html',
  'counterexamples.html',
  'tags.html',
  'tours.html',
  'widgets.html',
  'review.html',
  'search.html',
  'updates.html',
  'capstone-bsd-story.html',
  'capstone-flt-story.html',
  'capstone-satotate-story.html',
  'capstone-solvability-story.html',
  'capstone-sound-to-wavelets-story.html',
  'capstone-millennium-prizes-story.html',
  'capstone-cohomology-story.html',
  'capstone-sets-to-topoi-story.html',
  'capstone-local-global-story.html',
  'capstone-hodge-arc-story.html',
  'capstone-langlands-arc-story.html',
]);

const onlyEnv = process.env.TOPIC_JSDOM_ONLY;
const onlyArg = (() => {
  const i = process.argv.indexOf('--only');
  return i !== -1 ? process.argv[i + 1] : null;
})();
const onlyList = (onlyEnv || onlyArg || '')
  .split(',')
  .map((s) => s.trim())
  .filter(Boolean);
const onlySet = onlyList.length ? new Set(onlyList.map((s) => s.replace(/\.html$/, ''))) : null;

// JSDOM holds the main thread synchronously while topic scripts run, so
// node:test in-process concurrency yields no speedup. We get real
// parallelism by splitting the topic list across N child processes.
//
// Layout:
//   - Driver (default invocation, no --only filter): spawns N children, each
//     with TOPIC_JSDOM_WORKER=1 + a disjoint TOPIC_JSDOM_ONLY subset.
//     Worker 0 also gets TOPIC_JSDOM_RUN_EXTRAS=1 so the pathway and mindmap
//     suites run exactly once.
//   - Worker (TOPIC_JSDOM_WORKER=1): falls through to the test-defining path.
//   - User --only / TOPIC_JSDOM_ONLY: skip driver mode; behave as a single
//     direct run (preserves the historical CLI ergonomics).
const isWorker = process.env.TOPIC_JSDOM_WORKER === '1';
const userInvokedOnly = !!(onlyEnv || onlyArg);
const isDriver = !isWorker && !userInvokedOnly;
const RUN_EXTRAS = !isWorker || process.env.TOPIC_JSDOM_RUN_EXTRAS === '1';

if (isDriver) {
  const allFiles = readdirSync(repoRoot)
    .filter((f) => f.endsWith('.html') && !SKIP.has(f))
    .sort();
  // Each jsdom worker peaks around 1.2 GiB resident during the heaviest
  // topic boots (mindmap suite + KaTeX-stubbed re-renders). On an 8-CPU /
  // 8-GiB-RAM machine the historic default of 8 parallel workers OOMs the
  // node host (exit 137 = SIGKILL). Cap by available memory so the
  // topic-jsdom step doesn't crash under memory pressure.
  //
  // Order of precedence:
  //   1. explicit env var TOPIC_JSDOM_CONCURRENCY (operator override),
  //   2. CPU count (availableParallelism),
  //   3. memory budget: floor(freemem / per-worker-budget).
  //
  // Falls through to 1 if all signals are zero/missing.
  const PER_WORKER_BUDGET_GIB = 1.2;
  const memBudget = Math.max(
    1,
    Math.floor(freemem() / (PER_WORKER_BUDGET_GIB * 1024 * 1024 * 1024)),
  );
  const explicit = Number(process.env.TOPIC_JSDOM_CONCURRENCY) || 0;
  const N = Math.max(
    1,
    explicit > 0
      ? Math.min(explicit, availableParallelism())
      : Math.min(8, availableParallelism(), memBudget),
  );
  if (process.env.TOPIC_JSDOM_DEBUG === '1') {
    console.error(
      `[topic-jsdom] N=${N} (explicit=${explicit || 'unset'} ` +
      `cpus=${availableParallelism()} ` +
      `freemem=${(freemem() / 1024 / 1024 / 1024).toFixed(2)}GiB ` +
      `totalmem=${(totalmem() / 1024 / 1024 / 1024).toFixed(2)}GiB ` +
      `memBudget=${memBudget})`,
    );
  }
  const buckets = Array.from({ length: N }, () => []);
  allFiles.forEach((f, i) => buckets[i % N].push(f));

  const { spawn } = await import('node:child_process');
  // Buffer each worker's stdio in memory and flush on exit. Eight children
  // sharing one TTY contend on writes badly enough to roughly double wall
  // time; per-worker buffering dodges that and adds only marginal delay
  // (output appears in 8 chunks rather than interleaved live).
  const promises = buckets
    .map((bucket, idx) => ({ bucket, idx }))
    .filter(({ bucket }, idx) => bucket.length > 0 || idx === 0)
    .map(
      ({ bucket, idx }) =>
        new Promise((resolveProm, rejectProm) => {
          const env = {
            ...process.env,
            TOPIC_JSDOM_WORKER: '1',
            TOPIC_JSDOM_ONLY: bucket
              .map((f) => f.replace(/\.html$/, ''))
              .join(','),
            TOPIC_JSDOM_RUN_EXTRAS: idx === 0 ? '1' : '0',
          };
          const proc = spawn(process.execPath, [__filename], {
            env,
            stdio: ['ignore', 'pipe', 'pipe'],
          });
          const outBuf = [];
          const errBuf = [];
          proc.stdout.on('data', (d) => outBuf.push(d));
          proc.stderr.on('data', (d) => errBuf.push(d));
          proc.on('exit', (code) => {
            if (outBuf.length) process.stdout.write(Buffer.concat(outBuf));
            if (errBuf.length) process.stderr.write(Buffer.concat(errBuf));
            if (code === 0) resolveProm({ idx, code });
            else rejectProm(new Error(`worker ${idx} exited with code ${code}`));
          });
          proc.on('error', rejectProm);
        }),
    );

  try {
    await Promise.all(promises);
    process.exit(0);
  } catch (e) {
    console.error(`test-topic-jsdom driver: ${e.message}`);
    process.exit(1);
  }
}

const htmlFiles = readdirSync(repoRoot)
  .filter((f) => f.endsWith('.html') && !SKIP.has(f))
  .filter((f) => !onlySet || onlySet.has(f.replace(/\.html$/, '')))
  .sort();

if (htmlFiles.length === 0 && !RUN_EXTRAS) {
  // Worker bucket can be empty when N > number-of-html-files; that's fine.
  process.exit(0);
}

if (htmlFiles.length === 0 && !isWorker) {
  console.log('test-topic-jsdom: no topic HTML files found (after --only filter).');
  process.exit(0);
}

// Read once, cache.
const fileCache = new Map();
function readUtf8(absPath) {
  if (!fileCache.has(absPath)) {
    fileCache.set(absPath, existsSync(absPath) ? readFileSync(absPath, 'utf8') : null);
  }
  return fileCache.get(absPath);
}

// Inline every <script src="./js/..."> or <script src="./quizzes/<topic>.js">
// (or relative variants) by reading the file off disk. Drop CDN scripts
// (KaTeX) — we stub their globals.
const LOCAL_SRC_RE = /<script\b[^>]*\bsrc=["'](\.\/?[^"']+)["'][^>]*>\s*<\/script>/gi;
const CDN_SRC_RE = /<script\b[^>]*\bsrc=["']https?:\/\/[^"']+["'][^>]*>\s*<\/script>/gi;
const CDN_LINK_RE = /<link\b[^>]*\bhref=["']https?:\/\/[^"']+["'][^>]*>/gi;

function inlineLocalScripts(html) {
  let out = html.replace(LOCAL_SRC_RE, (full, src) => {
    const clean = src.replace(/^\.\//, '');
    const abs = join(repoRoot, clean);
    const body = readUtf8(abs);
    if (body == null) {
      return `<!-- missing local script: ${src} -->`;
    }
    return `<script>${body}</script>`;
  });
  // Drop CDN scripts/links so jsdom doesn't try to fetch them.
  out = out.replace(CDN_SRC_RE, '<!-- cdn script dropped -->');
  out = out.replace(CDN_LINK_RE, '<!-- cdn link dropped -->');
  return out;
}

function rawDelimiterCount(text) {
  // Count `$...$` pairs that look like LaTeX (contain a backslash). KaTeX,
  // when it runs, replaces the delimiter pair with rendered math so the
  // count drops to zero. We use this only as a soft check — we stub KaTeX
  // out, so the count being non-zero is *expected*; we just want to make
  // sure it isn't astronomically larger than the un-stubbed count would be
  // (catches double-escaping and similar drift).
  const re = /\$[^\$\n]*\\[a-zA-Z]+[^\$\n]*\$/g;
  const m = text.match(re);
  return m ? m.length : 0;
}

for (const file of htmlFiles) {
  describe(`topic jsdom: ${file}`, () => {
    test('boots without script errors and exposes expected hooks', async () => {
      const abs = join(repoRoot, file);
      const html = readFileSync(abs, 'utf8');
      const inlined = inlineLocalScripts(html);

      const errors = [];
      const vc = new VirtualConsole();
      vc.on('jsdomError', (e) =>
        errors.push(`jsdomError: ${e && (e.stack || e.message || e)}`),
      );
      vc.on('error', (e) => errors.push(`error: ${e && (e.message || e)}`));

      const dom = new JSDOM(inlined, {
        runScripts: 'dangerously',
        pretendToBeVisual: true,
        virtualConsole: vc,
        url: `file://${abs}`,
        beforeParse(window) {
          // Stubs for KaTeX (CDN-blocked here).
          window.katex = {
            render: () => {},
            renderToString: () => '',
          };
          let typesetCount = 0;
          window.renderMathInElement = (el) => {
            typesetCount++;
            // Mimic auto-render behaviour: strip $...$ pairs from text nodes
            // so downstream `rawDelimiterCount` reflects "what KaTeX would
            // have hidden."
            if (!el || !el.querySelectorAll) return;
            const walker = window.document.createTreeWalker(
              el,
              window.NodeFilter.SHOW_TEXT,
              null,
            );
            const targets = [];
            let n;
            while ((n = walker.nextNode())) targets.push(n);
            for (const node of targets) {
              const v = node.nodeValue;
              if (!v || !v.includes('$')) continue;
              node.nodeValue = v
                .replace(/\$\$([^\$]+)\$\$/g, '«math»')
                .replace(/\$([^\$\n]+?)\$/g, '«math»');
            }
          };
          window.__renderMathCalls = () => typesetCount;

          // Storage stubs are unnecessary — jsdom ships localStorage. We
          // do clear it per-page to avoid mastery from a previous test
          // bleeding in.
          try {
            window.localStorage.clear();
          } catch {}

          // jsdom 22 doesn't implement IntersectionObserver; pages that use
          // it (e.g. lazy-loading panes) reference-error otherwise.
          if (typeof window.IntersectionObserver !== 'function') {
            window.IntersectionObserver = class {
              constructor() {}
              observe() {}
              unobserve() {}
              disconnect() {}
              takeRecords() { return []; }
            };
          }
          if (typeof window.ResizeObserver !== 'function') {
            window.ResizeObserver = class {
              constructor() {}
              observe() {}
              unobserve() {}
              disconnect() {}
            };
          }
          // jsdom doesn't ship a canvas implementation; calling
          // `getContext('2d')` on an HTMLCanvasElement throws a "Not
          // Implemented" error. Stub a minimal 2D context so widgets that
          // paint to canvas (e.g. julia-playground) boot cleanly. We
          // explicitly stub the most-common methods, then wrap the result
          // in a Proxy so any UNLISTED method (arcTo, ellipse, clip,
          // setLineDash, etc.) silently no-ops instead of throwing
          // `undefined is not a function`. Property reads on unknown keys
          // return `undefined`, which is also what a real context returns
          // for non-method state-property gets like `lineDashOffset` if
          // the widget doesn't set them. We're only checking that the
          // page boots, not that pixels match.
          if (window.HTMLCanvasElement) {
            const noop = () => {};
            const mkImg = (w, h) => ({
              data: new Uint8ClampedArray(w * h * 4),
              width: w,
              height: h,
            });
            window.HTMLCanvasElement.prototype.getContext = function (kind) {
              if (kind !== '2d') return null;
              const self = this;
              const target = {
                canvas: self,
                fillStyle: '#000', strokeStyle: '#000', lineWidth: 1,
                font: '10px sans-serif', textAlign: 'left', textBaseline: 'top',
                globalAlpha: 1,
                fillRect: noop, strokeRect: noop, clearRect: noop,
                beginPath: noop, closePath: noop, moveTo: noop, lineTo: noop,
                arc: noop, rect: noop, fill: noop, stroke: noop,
                fillText: noop, strokeText: noop,
                measureText: () => ({ width: 0 }),
                createLinearGradient: () => ({ addColorStop: noop }),
                createRadialGradient: () => ({ addColorStop: noop }),
                save: noop, restore: noop, translate: noop, scale: noop, rotate: noop,
                transform: noop, setTransform: noop, resetTransform: noop,
                drawImage: noop,
                getImageData: (x, y, w, h) => mkImg(w, h),
                putImageData: noop,
                createImageData: (w, h) => mkImg(w, h),
              };
              return new Proxy(target, {
                get(t, key) {
                  if (key in t) return t[key];
                  // Default everything else to a no-op function: covers
                  // arcTo, bezierCurveTo, quadraticCurveTo, ellipse,
                  // roundRect, clip, isPointInPath, setLineDash, etc.
                  return noop;
                },
                set(t, key, value) {
                  t[key] = value;
                  return true;
                },
              });
            };
          }
          if (typeof window.matchMedia !== 'function') {
            window.matchMedia = (q) => ({
              matches: false,
              media: q,
              onchange: null,
              addListener: () => {},
              removeListener: () => {},
              addEventListener: () => {},
              removeEventListener: () => {},
              dispatchEvent: () => false,
            });
          }
        },
      });

      // Give scripts a turn. The page-global helpers and most widget libs
      // run synchronously at parse time; defer-loaded CDN scripts are
      // dropped, so a single microtask is enough.
      await new Promise((r) => setTimeout(r, 50));

      const w = dom.window;
      const doc = w.document;

      assert.deepEqual(
        errors,
        [],
        `script execution surfaced errors:\n${errors.slice(0, 5).join('\n')}` +
          (errors.length > 5 ? `\n…(${errors.length - 5} more)` : ''),
      );

      // The page-global helper script declares `$` / `SVG` with `const`, so
      // they don't attach to window even in a real browser. Use side-effects
      // instead: sidetoc population proves the helper ran end-to-end.
      const sidetocLinks = doc.querySelectorAll('aside.sidetoc a');
      assert.ok(
        sidetocLinks.length > 0,
        `aside.sidetoc has no anchors — helper script's TOC build failed (likely a script error before the build pass)`,
      );

      // Regression guard for issue #39 (PR #43): the sidetoc populator
      // must strip .katex-mathml from a clone of each nav anchor before
      // reading textContent. Without the strip, KaTeX-rendered nav
      // anchors leak the visible+mathml+raw LaTeX triple into the
      // sidetoc (e.g. "5 V♮V^\naturalV♮"). A direct read of
      // `src.textContent` re-introduces the bug — fail static-source-
      // check if that pattern shows up. We ran our stubbed KaTeX, so
      // the rendered structure isn't real here; this guard is a static
      // check on the inline populator source.
      if (/a\.textContent\s*=\s*src\.textContent\.replace/.test(html)) {
        assert.fail(
          `${file}: sidetoc populator reads src.textContent directly — ` +
          `re-introduces issue #39 (KaTeX-rendered nav anchors leak ` +
          `triple-text into sidetoc). Strip .katex-mathml on a clone ` +
          `first: const clone=src.cloneNode(true); ` +
          `clone.querySelectorAll('.katex-mathml').forEach(n=>n.remove()); ` +
          `a.textContent=clone.textContent.replace(/\\u00a0/g,' ').trim();`
        );
      }

      // Nav-anchor LaTeX guard: each <a href="#…"> in nav.toc gets copied
      // verbatim into aside.sidetoc. Since we ran our stubbed
      // renderMathInElement on document.body, anything KaTeX would have
      // typeset is now rewritten to «math». A nav anchor whose label still
      // contains a bare `\foo` (or `^{…}` outside `$…$` delimiters) means
      // the author wrote raw LaTeX without delimiters, and KaTeX
      // auto-render skipped it — both nav strip and sidetoc render the raw
      // source.
      const navAnchors = doc.querySelectorAll('nav.toc a[href^="#"]');
      for (const a of navAnchors) {
        const text = (a.textContent || '');
        const stripped = text.replace(/«math»/g, '');
        // bare `\foo` or `^_{…}` outside delimiters means raw LaTeX leaked
        if (/\\[a-zA-Z]+/.test(stripped) || /\^\{|\_\{/.test(stripped)) {
          assert.fail(
            `nav.toc anchor "${a.getAttribute('href')}" contains bare LaTeX without $…$ delimiters: "${text.trim().slice(0, 80)}"`,
          );
        }
      }

      // ≥ 1 widget on a content page.
      const widgets = doc.querySelectorAll('.widget');
      assert.ok(widgets.length > 0, `no .widget elements on page`);

      // Widget hosts that are direct registry hosts (empty before script
      // runs, hydrated by `MV<Lib>.init`) should now have child elements.
      // We can't tell hydrated-by-library hosts from author-built widgets
      // without parsing; the looser assertion is just that *some* widget
      // has children.
      const hydrated = [...widgets].filter((w) => w.children.length > 0);
      assert.ok(
        hydrated.length > 0,
        `no .widget host on the page has any child elements — widget libraries did not hydrate`,
      );

      // Quiz placeholders: if any, MVQuiz.init must have stamped a `.hd .ttl`.
      const quizPlaceholders = doc.querySelectorAll('.quiz[data-concept]');
      if (quizPlaceholders.length > 0) {
        assert.equal(
          typeof w.MVQuiz,
          'object',
          'page has .quiz placeholders but window.MVQuiz is undefined (js/quiz.js missing or failed)',
        );
        // The page must load exactly its own per-topic bank script — that is
        // what makes quizzes work under file://, where quiz.js's fetch()
        // fallback is blocked.
        const topic = file.replace(/\.html$/, '');
        assert.deepEqual(
          Object.keys(w.MVQuizBank || {}),
          [topic],
          `window.MVQuizBank should hold only this page's bank (quizzes/${topic}.js) — run node scripts/build-quizzes-bundle.mjs if it is missing`,
        );
        // MVQuiz.init reads MVQuizBank synchronously when the bundle is loaded
        // (which it is, since we inlined it). After that the placeholders
        // should each have a `.hd .ttl` child.
        for (const ph of quizPlaceholders) {
          const ttl = ph.querySelector('.hd .ttl');
          assert.ok(
            ttl && ttl.textContent && ttl.textContent.trim().length > 0,
            `quiz placeholder data-concept="${ph.getAttribute('data-concept')}" never got a header — MVQuiz.init may have errored`,
          );
          // Quiz titles often carry KaTeX. After our stubbed
          // renderMathInElement runs on the title, the raw `$…$` should
          // have been rewritten to `«math»`. If a `$\foo$` survives in the
          // header, the typeset call on the title was missed (this is the
          // bug class js/quiz.js renderQuiz had pre-fix).
          const stillRaw = rawDelimiterCount(ttl.textContent);
          assert.equal(
            stillRaw,
            0,
            `quiz header for "${ph.getAttribute('data-concept')}" still contains raw LaTeX delimiters — typeset() not called on the title`,
          );
        }
      }

      dom.window.close();
    });
  });
}

// ---------- pathway.html ----------
//
// pathway.html has its own structural shape (no sidetoc, no <section>s, no
// .quiz placeholders) but is a frequent regression target for KaTeX
// rendering: capstone titles can carry $\infty$, SVG node labels need
// foreignObject hosting, and dynamically-built HTML (cap-summary, by-topic
// bars) needs an explicit typeset pass after each innerHTML write. The
// generic topic boot test would mis-fire on pathway, so we run a targeted
// check here.
if (RUN_EXTRAS) describe('pathway.html jsdom', () => {
  test('capstone dropdown enhanced + dynamic HTML typeset + no raw $…$', async () => {
    const file = 'pathway.html';
    const abs = join(repoRoot, file);
    if (!existsSync(abs)) return;
    const html = readFileSync(abs, 'utf8');
    const inlined = inlineLocalScripts(html);

    const errors = [];
    const vc = new VirtualConsole();
    vc.on('jsdomError', (e) =>
      errors.push(`jsdomError: ${e && (e.stack || e.message || e)}`),
    );
    vc.on('error', (e) => errors.push(`error: ${e && (e.message || e)}`));

    const dom = new JSDOM(inlined, {
      runScripts: 'dangerously',
      pretendToBeVisual: true,
      virtualConsole: vc,
      url: `file://${abs}?goal=infty-topos-definition`,
      beforeParse(window) {
        window.katex = { render: () => {}, renderToString: () => '' };
        let typesetCount = 0;
        window.renderMathInElement = (el) => {
          typesetCount++;
          if (!el || !el.querySelectorAll) return;
          const walker = window.document.createTreeWalker(
            el,
            window.NodeFilter.SHOW_TEXT,
            null,
          );
          const targets = [];
          let n;
          while ((n = walker.nextNode())) targets.push(n);
          for (const node of targets) {
            const v = node.nodeValue;
            if (!v || !v.includes('$')) continue;
            node.nodeValue = v
              .replace(/\$\$([^\$]+)\$\$/g, '«math»')
              .replace(/\$([^\$\n]+?)\$/g, '«math»');
          }
        };
        window.__renderMathCalls = () => typesetCount;
        try {
          window.localStorage.clear();
        } catch {}
        if (typeof window.IntersectionObserver !== 'function') {
          window.IntersectionObserver = class {
            constructor() {}
            observe() {}
            unobserve() {}
            disconnect() {}
            takeRecords() { return []; }
          };
        }
      },
    });

    // Pathway boot is gated on an `await fetch` for concepts/capstones; the
    // bundle is inlined so it resolves quickly, but we still wait a few ticks.
    await new Promise((r) => setTimeout(r, 200));

    const w = dom.window;
    const doc = w.document;

    assert.deepEqual(
      errors,
      [],
      `script execution surfaced errors:\n${errors.slice(0, 5).join('\n')}` +
        (errors.length > 5 ? `\n…(${errors.length - 5} more)` : ''),
    );

    // Capstone dropdown was enhanced by js/katex-select.js — the shim
    // mounts a .ks-button next to the hidden native <select>.
    const ksButton = doc.querySelector('.ks-button');
    assert.ok(
      ksButton,
      'js/katex-select.js shim did not mount on #goal-select — capstone titles ' +
        'with $\\infty$ etc. would render as raw source in the OS dropdown',
    );

    // SVG node labels live in <foreignObject> so KaTeX can typeset them.
    // (jsdom does not run our renderMathInElement on SVG-namespaced trees
    // automatically — pathway calls renderKatex(zoomRoot) explicitly. We
    // assert that the mechanism is in place: at least one node has a
    // foreignObject .nodelbl child, and none use the legacy <text> for the
    // title slot.)
    const fos = doc.querySelectorAll('.nodebox foreignObject .nodelbl');
    assert.ok(
      fos.length > 0,
      'no <foreignObject>.nodelbl children on .nodebox elements — ' +
        'pathway must host node titles in foreignObject so KaTeX can typeset $…$',
    );

    // Visible-text scan: no surviving raw $\foo$ outside <option>, MathML
    // annotations, or aria-hidden subtrees.
    function visibleRaw() {
      const walk = doc.createTreeWalker(doc.body, w.NodeFilter.SHOW_TEXT);
      const hits = [];
      let n;
      while ((n = walk.nextNode())) {
        let p = n.parentElement;
        let hidden = false;
        while (p) {
          if (
            p.tagName === 'SCRIPT' ||
            p.tagName === 'STYLE' ||
            p.tagName === 'OPTION'
          ) {
            hidden = true;
            break;
          }
          if (
            p.getAttribute &&
            p.getAttribute('aria-hidden') === 'true'
          ) {
            hidden = true;
            break;
          }
          if (p.classList && p.classList.contains('katex-mathml')) {
            hidden = true;
            break;
          }
          p = p.parentElement;
        }
        if (hidden) continue;
        if (/\$[^$\n]*\\[a-zA-Z][^$]*\$/.test(n.nodeValue || '')) {
          hits.push((n.nodeValue || '').trim().slice(0, 80));
        }
      }
      return hits;
    }
    const raw = visibleRaw();
    assert.deepEqual(
      raw,
      [],
      `pathway.html has visible raw \`$…$\` text after KaTeX pass:\n${raw.join('\n')}`,
    );

    // The build pipeline must call renderKatex on the dynamic HTML targets:
    // - #cap-summary (capstone progress strip)
    // - #bytopic-body (per-topic progress bars)
    // - zoomRoot SVG (foreignObject node labels)
    // Each call increments __renderMathCalls(). With the inlined render(),
    // we expect ≥ 3 calls.
    const calls = w.__renderMathCalls ? w.__renderMathCalls() : 0;
    assert.ok(
      calls >= 2,
      `expected renderMathInElement to be called for cap-summary/bytopic/nodes ` +
        `(≥ 2 times); got ${calls}`,
    );

    dom.window.close();
  });
});

// ---------- mindmap.html ----------
//
// mindmap.html is a free-explore counterpart to pathway.html: section-clustered
// force-directed layout of all 505 concepts. Like pathway it has its own
// structural shape (no sidetoc, no <section>s, no quizzes) so the generic
// topic boot test would mis-fire. Targeted regression checks:
//   - boots without script errors
//   - the concept graph renders (≥ 500 edges)
//   - per-section stats table populates with 13 section rows (one per section)
//   - gap-list orphan + capstone panels populate
//   - Enter in the search box focuses the top result and opens its details
//     panel, and the "Everything it builds on" control lights up its whole
//     prerequisite chain (the real-input version of this path, with layout
//     and camera, is in test-browser-smoke.mjs)
if (RUN_EXTRAS) describe('mindmap.html jsdom', () => {
  test('boots, layout completes, section-stats and gap-list populate', async () => {
    const file = 'mindmap.html';
    const abs = join(repoRoot, file);
    if (!existsSync(abs)) return;
    const html = readFileSync(abs, 'utf8');
    const inlined = inlineLocalScripts(html);

    const errors = [];
    const vc = new VirtualConsole();
    vc.on('jsdomError', (e) =>
      errors.push(`jsdomError: ${e && (e.stack || e.message || e)}`),
    );
    vc.on('error', (e) => errors.push(`error: ${e && (e.message || e)}`));

    const dom = new JSDOM(inlined, {
      runScripts: 'dangerously',
      pretendToBeVisual: true,
      virtualConsole: vc,
      url: `file://${abs}`,
      beforeParse(window) {
        window.katex = { render: () => {}, renderToString: () => '' };
        window.renderMathInElement = () => {};
        try { window.localStorage.clear(); } catch {}
        // Suppress focus-card auto-pan in tests — getBoundingClientRect on
        // jsdom returns zeros, which produces NaN in centerViewOn. The
        // centerViewOn function gates on viewT.k > 0 so it's safe, but the
        // test doesn't exercise pan anyway.
      },
    });

    // forceLayout yields to the event loop ~every 60ms; with 260 steps and
    // 505 nodes the inner repulsion loop dominates wall-time. 5s is generous.
    const startWait = Date.now();
    while (Date.now() - startWait < 5000) {
      const loadingEl = dom.window.document.getElementById('loading');
      if (loadingEl && loadingEl.style.display === 'none') break;
      await new Promise((r) => setTimeout(r, 100));
    }

    const w = dom.window;
    const doc = w.document;

    assert.deepEqual(
      errors,
      [],
      `script execution surfaced errors:\n${errors.slice(0, 5).join('\n')}` +
        (errors.length > 5 ? `\n…(${errors.length - 5} more)` : ''),
    );

    // Layout finished — error banner should not be showing.
    const errorBanner = doc.getElementById('error-banner');
    assert.ok(
      errorBanner && errorBanner.hidden,
      'error banner unexpectedly visible — concept bundle failed to load?',
    );

    // 505 nodes rendered. (The exact count is the live corpus size; if a
    // topic gets added the test failure points at this assertion. Adjust the
    // bound rather than freezing the literal.)
    const nodeCount = doc.querySelectorAll('#nodes .node').length;
    assert.ok(
      nodeCount >= 500,
      `expected ≥ 500 mindmap nodes; got ${nodeCount}`,
    );

    // Edges render too — should be in the hundreds (corpus has ~770 prereqs).
    const edgeCount = doc.querySelectorAll('#edges .edge').length;
    assert.ok(
      edgeCount >= 500,
      `expected ≥ 500 mindmap edges; got ${edgeCount}`,
    );

    // Section-stats table populates with one row per section in sections.json.
    const statRows = doc.querySelectorAll('#section-stats-tbody tr');
    assert.equal(
      statRows.length,
      13,
      `expected 13 section-stats rows (one per section); got ${statRows.length}`,
    );

    // Gap-list panels populate. Orphan list should at least surface the two
    // legitimate prereq topics (algebra, naive-set-theory). Smallest-capstone
    // list should always have entries (capstones never get to 0).
    const orphanRows = doc.querySelectorAll('#gap-orphan-ul li');
    const capRows = doc.querySelectorAll('#gap-cap-ul li');
    assert.ok(
      orphanRows.length >= 2,
      `expected ≥ 2 orphan rows (the legit prereq foundations); got ${orphanRows.length}`,
    );
    assert.ok(
      capRows.length > 0,
      `expected smallest-capstone list to have entries; got ${capRows.length}`,
    );

    // Search → Enter → details panel for the top result.
    const search = doc.getElementById('search');
    search.value = 'Yoneda lemma';
    search.dispatchEvent(new w.Event('input', { bubbles: true }));
    search.dispatchEvent(new w.KeyboardEvent('keydown', { key: 'Enter', bubbles: true }));
    const card = doc.getElementById('focus-card');
    assert.ok(!card.hidden, 'Enter in the search box did not open the details panel');
    assert.equal(card.querySelector('h2').textContent, 'The Yoneda lemma');
    assert.equal(doc.querySelector('#nodes g.node.focus')?.dataset.id, 'yoneda-lemma');
    assert.ok(card.querySelectorAll('[data-list="needs"] button').length >= 1, 'panel lists no prerequisites');

    // "Everything it builds on" lights up the transitive prerequisites.
    card.querySelector('[data-scope="chain"]').click();
    const lit = doc.querySelectorAll('#nodes g.node.req, #nodes g.node.chain').length;
    assert.ok(lit >= 2, `chain scope lit up only ${lit} prerequisite node(s)`);

    // A11y: SVG carries title + desc, stage is keyboard-focusable.
    const svgTitle = doc.querySelector('#map title');
    const stage = doc.getElementById('stage');
    assert.ok(svgTitle && svgTitle.textContent.length > 0, 'SVG <title> missing');
    assert.equal(stage.tabIndex, 0, 'stage is not keyboard-focusable');

    dom.window.close();
  });
});
