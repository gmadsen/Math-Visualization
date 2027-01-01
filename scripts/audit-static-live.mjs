#!/usr/bin/env node
// ABOUTME: Compares every widget's plain static fallback (JS disabled) with its pre-interaction first live frame in
// ABOUTME: Playwright (#637 item 5): detects missing labels, premature answer reveals, mount failures, and layout shifts.
//
// Usage:
//   node scripts/audit-static-live.mjs --only real-analysis,linear-algebra
//   node scripts/audit-static-live.mjs --root /tmp/mv-site --only mobius-transformations --viewport 390x844 --fail
//   node scripts/audit-static-live.mjs --only real-analysis --browser chromium --json

import { dirname, resolve } from 'node:path';
import { fileURLToPath } from 'node:url';
import { chromium, firefox } from 'playwright';
import { blockExternalRequests } from './lib/block-external.mjs';
import { storySlugs } from './lib/site-files.mjs';
import { startStaticServer } from './lib/static-server.mjs';
import {
  compareWidgetFrames,
  DEFAULT_THRESHOLDS,
  formatStaticLiveMarkdown,
  resolveTargetPath,
  summarizeStaticLiveReport,
} from './lib/static-live-compare.mjs';

const repoRoot = resolve(dirname(fileURLToPath(import.meta.url)), '..');
const DEFAULT_SLUGS = ['real-analysis', 'linear-algebra', 'mobius-transformations'];

function usage() {
  console.log(`Usage: node scripts/audit-static-live.mjs [options]

Options:
  --only <slugs>         Comma-separated topic/story slugs (default: ${DEFAULT_SLUGS.join(',')})
  --root <dir>           Site root directory (default: repo root)
  --browser <name>       Playwright browser: firefox (default) or chromium
  --viewport <WxH>       Viewport dimensions (default: 1280x900)
  --max-shift-px <n>     Height shift threshold in px (default: ${DEFAULT_THRESHOLDS.maxHeightShiftPx})
  --fail                 Exit 1 if any findings are reported
  --json                 Output raw JSON report
  --help, -h             Show this help`);
}

function parseArgs(argv) {
  const opts = {
    slugs: DEFAULT_SLUGS,
    root: repoRoot,
    browser: 'firefox',
    viewport: { width: 1280, height: 900 },
    maxHeightShiftPx: DEFAULT_THRESHOLDS.maxHeightShiftPx,
    fail: false,
    json: false,
  };
  const need = (flag, idx) => {
    if (idx >= argv.length || argv[idx].startsWith('--')) {
      console.error(`${flag} requires a value`);
      process.exit(2);
    }
    return argv[idx];
  };
  for (let i = 0; i < argv.length; i++) {
    const a = argv[i];
    if (a === '--only') opts.slugs = need(a, ++i).split(',').map((s) => s.trim().replace(/\.html$/, '')).filter(Boolean);
    else if (a === '--root') opts.root = resolve(need(a, ++i));
    else if (a === '--browser') opts.browser = need(a, ++i);
    else if (a === '--viewport') {
      const m = /^(\d+)x(\d+)$/i.exec(need(a, ++i));
      if (!m || Number(m[1]) < 240 || Number(m[2]) < 240) {
        console.error('--viewport expects WxH (e.g. 1280x900 or 390x844)');
        process.exit(2);
      }
      opts.viewport = { width: Number(m[1]), height: Number(m[2]) };
    } else if (a === '--max-shift-px') {
      opts.maxHeightShiftPx = Number(need(a, ++i));
      if (!Number.isFinite(opts.maxHeightShiftPx) || opts.maxHeightShiftPx < 0) {
        console.error('--max-shift-px must be a non-negative number');
        process.exit(2);
      }
    } else if (a === '--fail') opts.fail = true;
    else if (a === '--json') opts.json = true;
    else if (a === '--help' || a === '-h') { usage(); process.exit(0); }
    else { console.error(`unknown argument: ${a}`); process.exit(2); }
  }
  if (!opts.slugs.length) {
    console.error('--only requires at least one slug');
    process.exit(2);
  }
  if (opts.browser !== 'firefox' && opts.browser !== 'chromium') {
    console.error(`--browser must be "firefox" or "chromium", got "${opts.browser}"`);
    process.exit(2);
  }
  return opts;
}

async function snapshotWidgets(page, slug) {
  return page.evaluate((pageSlug) => {
    const isVisible = (el) => {
      if (!el || el.hidden) return false;
      if (typeof el.checkVisibility === 'function' && !el.checkVisibility({ checkOpacity: true, checkVisibilityCSS: true })) {
        return false;
      }
      const st = getComputedStyle(el);
      if (st.display === 'none' || st.visibility === 'hidden' || Number(st.opacity) === 0) return false;
      const r = el.getBoundingClientRect();
      return r.width > 0 && r.height > 0;
    };

    const snaps = {};
    for (const w of document.querySelectorAll('.widget[id]')) {
      const widgetId = w.id;
      const wr = w.getBoundingClientRect();
      const figEl = w.querySelector('.mv-board, svg.mv-static, .fig-plate, svg, canvas');
      const fr = figEl ? figEl.getBoundingClientRect() : { width: 0, height: 0 };

      const labels = [];
      for (const el of w.querySelectorAll('svg text, .JXGtext, .mv-label, .mv-name, .mv-tick, .mv-stage-names > *')) {
        if (isVisible(el)) {
          const txt = (el.textContent || '').trim();
          if (txt) labels.push(txt);
        }
      }

      const hasMetTarget = Boolean(
        w.querySelector('[data-state="met"], [data-met="true"], .mv-targets[data-state="conceded"]'),
      );
      const visibleReveals = [];
      const hiddenRevealTexts = [];
      for (const commitBox of w.querySelectorAll('.mv-commit[data-state="revealed"]')) {
        const out = commitBox.querySelector('.mv-commit-out');
        const txt = ((out && out.textContent) || commitBox.textContent || '').trim() || 'revealed';
        if (isVisible(out || commitBox)) visibleReveals.push(txt);
        else hiddenRevealTexts.push(txt);
      }
      for (const marked of w.querySelectorAll('.mv-choices.is-marked')) {
        if (marked.closest('.mv-commit[data-state="revealed"]')) continue;
        const txt = (marked.textContent || '').trim() || 'marked';
        if (isVisible(marked)) visibleReveals.push(txt);
        else hiddenRevealTexts.push(txt);
      }
      for (const rev of w.querySelectorAll('[data-role="reveal"], .mv-predict-reveal, .mv-answer')) {
        const txt = (rev.textContent || '').trim();
        if (!txt) continue;
        if (isVisible(rev)) visibleReveals.push(txt);
        else hiddenRevealTexts.push(txt);
      }

      snaps[widgetId] = {
        slug: pageSlug,
        widgetId,
        figure: w.getAttribute('data-figure') || '',
        figureState: w.getAttribute('data-figure-state') || '',
        widgetWidth: wr.width,
        widgetHeight: wr.height,
        figureWidth: fr.width,
        figureHeight: fr.height,
        overflowPx: Math.max(0, w.scrollWidth - w.clientWidth),
        labels,
        hasMetTarget,
        visibleReveals,
        hiddenRevealTexts,
        visibleText: w.innerText || w.textContent || '',
      };
    }
    return snaps;
  }, slug);
}

async function main() {
  const opts = parseArgs(process.argv.slice(2));
  const server = await startStaticServer(opts.root);
  const browserType = opts.browser === 'chromium' ? chromium : firefox;
  let browser;
  try {
    browser = await browserType.launch();
    const staticCtx = await browser.newContext({ viewport: opts.viewport, javaScriptEnabled: false });
    const liveCtx = await browser.newContext({ viewport: opts.viewport, javaScriptEnabled: true });
    await blockExternalRequests(staticCtx, server.origin);
    await blockExternalRequests(liveCtx, server.origin);
    const staticPage = await staticCtx.newPage();
    const livePage = await liveCtx.newPage();

    const storySet = new Set(storySlugs(repoRoot));
    const results = [];
    for (const slug of opts.slugs) {
      const relPath = resolveTargetPath(slug, storySet);
      const url = `${server.origin}/${relPath}`;
      const staticRes = await staticPage.goto(url, { waitUntil: 'load' });
      if (!staticRes || staticRes.status() >= 400) {
        throw new Error(`failed to load ${relPath} in static mode (HTTP ${staticRes ? staticRes.status() : 'none'})`);
      }
      const staticSnaps = await snapshotWidgets(staticPage, slug);

      const liveRes = await livePage.goto(url, { waitUntil: 'networkidle' });
      if (!liveRes || liveRes.status() >= 400) {
        throw new Error(`failed to load ${relPath} in live mode (HTTP ${liveRes ? liveRes.status() : 'none'})`);
      }
      await livePage.waitForTimeout(300);
      const liveSnaps = await snapshotWidgets(livePage, slug);

      const ids = [...new Set([...Object.keys(staticSnaps), ...Object.keys(liveSnaps)])];
      for (const id of ids) {
        if (!staticSnaps[id]) continue;
        results.push(compareWidgetFrames(staticSnaps[id], liveSnaps[id] || null, {
          maxHeightShiftPx: opts.maxHeightShiftPx,
        }));
      }
    }

    const report = summarizeStaticLiveReport(results);
    if (opts.json) console.log(JSON.stringify(report, null, 2));
    else process.stdout.write(formatStaticLiveMarkdown(report));
    if (opts.fail && report.totalFindings > 0) process.exitCode = 1;
  } finally {
    if (browser) await browser.close();
    await server.close();
  }
}

main().catch((err) => {
  console.error(`audit-static-live: ${err.message || err}`);
  process.exit(1);
});
