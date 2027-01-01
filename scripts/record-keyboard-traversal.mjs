#!/usr/bin/env node
// ABOUTME: Records a real Tab keyboard traversal on dense SVG pages in Playwright (#637 item 11) and verifies
// ABOUTME: widget controls remain discoverable, named, trap-free, and unburied by decorative SVG elements.
//
// Usage:
//   node scripts/record-keyboard-traversal.mjs --only mobius-transformations,linear-algebra
//   node scripts/record-keyboard-traversal.mjs --root /tmp/mv-site --only real-analysis --max-steps 300 --fail
//   node scripts/record-keyboard-traversal.mjs --only mobius-transformations --out /tmp/kb-recording.json

import { writeFileSync } from 'node:fs';
import { dirname, resolve } from 'node:path';
import { fileURLToPath } from 'node:url';
import { chromium, firefox } from 'playwright';
import { blockExternalRequests } from './lib/block-external.mjs';
import {
  analyzeKeyboardTraversal,
  classifyTabStep,
  formatKeyboardMarkdown,
  summarizeKeyboardReport,
} from './lib/keyboard-traversal.mjs';
import { storySlugs } from './lib/site-files.mjs';
import { startStaticServer } from './lib/static-server.mjs';

const repoRoot = resolve(dirname(fileURLToPath(import.meta.url)), '..');
const DEFAULT_SLUGS = ['mobius-transformations', 'linear-algebra', 'real-analysis'];

function resolvePagePath(rawSlug, storySet) {
  const clean = String(rawSlug || '').trim().replace(/^\.\//, '').replace(/\.html$/, '');
  if (!clean) return '';
  if (clean.startsWith('stories/')) return `${clean}.html`;
  if (storySet.has(clean)) return `stories/${clean}.html`;
  return `${clean}.html`;
}

function usage() {
  console.log(`Usage: node scripts/record-keyboard-traversal.mjs [options]

Options:
  --only <slugs>       Comma-separated topic/story slugs (default: ${DEFAULT_SLUGS.join(',')})
  --root <dir>         Site root directory (default: repo root)
  --browser <name>     Playwright browser: firefox (default) or chromium
  --max-steps <n>      Maximum Tab presses per page (default: 300)
  --out <path>         Write full raw recordings JSON to <path>
  --fail               Exit 1 if any findings are reported
  --json               Print JSON summary instead of Markdown
  --help, -h           Show this help`);
}

function parseArgs(argv) {
  const opts = {
    slugs: DEFAULT_SLUGS,
    root: repoRoot,
    browser: 'firefox',
    maxSteps: 300,
    out: null,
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
    else if (a === '--max-steps') {
      opts.maxSteps = Number(need(a, ++i));
      if (!Number.isInteger(opts.maxSteps) || opts.maxSteps < 10) {
        console.error('--max-steps must be an integer >= 10');
        process.exit(2);
      }
    } else if (a === '--out') opts.out = resolve(need(a, ++i));
    else if (a === '--fail') opts.fail = true;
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

async function recordPage(page, origin, slug, relPath, maxSteps) {
  const res = await page.goto(`${origin}/${relPath}`, { waitUntil: 'networkidle' });
  if (!res || res.status() >= 400) {
    throw new Error(`failed to load ${relPath} (HTTP ${res ? res.status() : 'none'})`);
  }
  await page.waitForTimeout(250);

  // Assign stable in-memory WeakMap IDs and catalog every visible widget control.
  const meta = await page.evaluate(() => {
    const ids = new WeakMap();
    let seq = 1;
    const idOf = (el) => {
      if (!el) return 0;
      if (!ids.has(el)) ids.set(el, seq++);
      return ids.get(el);
    };
    window.__mvKbIdOf = idOf;

    const isVisible = (el) => {
      if (!el || el.hidden) return false;
      if (typeof el.checkVisibility === 'function' && !el.checkVisibility({ checkOpacity: true, checkVisibilityCSS: true })) {
        return false;
      }
      const r = el.getBoundingClientRect();
      return r.width > 0 && r.height > 0;
    };

    const nameOf = (el) => {
      const aria = el.getAttribute('aria-label');
      if (aria && aria.trim()) return aria.trim();
      const labelledBy = el.getAttribute('aria-labelledby');
      if (labelledBy) {
        const joined = labelledBy.split(/\s+/).map((id) => document.getElementById(id)?.textContent?.trim() || '').filter(Boolean).join(' ');
        if (joined) return joined;
      }
      if (el.id) {
        const lbl = document.querySelector(`label[for="${CSS.escape(el.id)}"]`);
        if (lbl && lbl.textContent?.trim()) return lbl.textContent.trim();
      }
      const wrappingLabel = el.closest('label');
      if (wrappingLabel && wrappingLabel.textContent?.trim()) return wrappingLabel.textContent.trim();
      const tag = el.tagName.toLowerCase();
      if (tag !== 'input' && tag !== 'select' && tag !== 'textarea') {
        const txt = (el.textContent || '').replace(/\s+/g, ' ').trim();
        if (txt) return txt.slice(0, 80);
      }
      return (el.getAttribute('title') || el.getAttribute('placeholder') || '').trim();
    };
    window.__mvKbNameOf = nameOf;

    const SVG_SEL = 'svg path, svg line, svg rect, svg circle, svg ellipse, svg polygon, svg polyline, svg text';
    const CONTROL_SEL = 'button:not([disabled]), input:not([disabled]):not([type="hidden"]), select:not([disabled]), textarea:not([disabled]), a[href], .mv-handle[tabindex="0"], .mv-hit[tabindex="0"], [role="button"][tabindex="0"], [role="slider"][tabindex="0"]';

    const widgets = [];
    for (const w of document.querySelectorAll('.widget[id]')) {
      const controls = [];
      for (const el of w.querySelectorAll(CONTROL_SEL)) {
        if (!isVisible(el)) continue;
        controls.push({
          nodeId: idOf(el),
          tag: el.tagName.toLowerCase(),
          role: el.getAttribute('role') || '',
          label: nameOf(el),
          inSvg: Boolean(el.closest('svg')),
        });
      }
      widgets.push({
        widgetId: w.id,
        svgElementCount: w.querySelectorAll(SVG_SEL).length,
        controls,
      });
    }

    const totalPageFocusable = [...document.querySelectorAll(CONTROL_SEL)].filter(isVisible).length;
    return {
      svgElementCount: document.querySelectorAll(SVG_SEL).length,
      totalPageFocusable,
      widgets,
    };
  });

  // Start at top of document and press Tab repeatedly until wrap or maxSteps.
  await page.evaluate(() => {
    if (document.activeElement && typeof document.activeElement.blur === 'function') {
      document.activeElement.blur();
    }
    document.body.focus?.();
  });

  const tabOrder = [];
  let trapped = false;
  let trapWidgetId = null;
  let trapDetail = '';
  let wrapped = false;

  for (let step = 1; step <= maxSteps; step++) {
    await page.keyboard.press('Tab');
    const info = await page.evaluate(() => {
      const el = document.activeElement;
      if (!el || el === document.body || el === document.documentElement) {
        return { isBody: true };
      }
      const isVisiblePaint = (val) => Boolean(val && val !== 'none' && val !== 'transparent' && val !== 'rgba(0, 0, 0, 0)');
      const st = getComputedStyle(el);
      const inSvg = Boolean(el.closest('svg'));
      const hasOutline = st.outlineStyle !== 'none' && parseFloat(st.outlineWidth || '0') > 0;
      const hasShadow = Boolean(st.boxShadow && st.boxShadow !== 'none');
      const hasFilter = Boolean(st.filter && st.filter !== 'none');
      // Range inputs (css/notebook.css) render their focus ring on the thumb pseudo-element.
      const hasRangeThumbCue = el.tagName === 'INPUT' && el.type === 'range' &&
        ['::-webkit-slider-thumb', '::-moz-range-thumb'].some((pseudo) => {
          try {
            const pst = getComputedStyle(el, pseudo);
            return Boolean(
              (pst.boxShadow && pst.boxShadow !== 'none') ||
              (pst.outlineStyle !== 'none' && parseFloat(pst.outlineWidth || '0') > 0),
            );
          } catch {
            return false;
          }
        });
      // SVG controls show focus via their own stroke (.mv-handle), a child ring/pad
      // (.mv-hit > .mv-ring, .mv-cell > .mv-cell-pad, .mv-link > rect), or an
      // adjacent sibling .drag-ring (widgets/draggable-points-2d).
      const hasOwnSvgStroke = inSvg && isVisiblePaint(st.stroke) && parseFloat(st.strokeWidth || '0') >= 2.5;
      const hasChildSvgCue = inSvg && [...el.querySelectorAll('.mv-ring, .mv-cell-pad, .drag-ring, rect')].some((child) => {
        const cst = getComputedStyle(child);
        return (isVisiblePaint(cst.stroke) && parseFloat(cst.strokeWidth || '0') > 0) || isVisiblePaint(cst.fill);
      });
      const sib = inSvg ? el.nextElementSibling : null;
      const sibSt = sib && sib.classList?.contains('drag-ring') ? getComputedStyle(sib) : null;
      const hasSiblingRing = Boolean(sibSt && isVisiblePaint(sibSt.stroke) && parseFloat(sibSt.strokeWidth || '0') > 0);
      return {
        isBody: false,
        nodeId: window.__mvKbIdOf(el),
        widgetId: el.closest('.widget')?.id || null,
        tag: el.tagName.toLowerCase(),
        role: el.getAttribute('role') || '',
        label: window.__mvKbNameOf(el),
        inSvg,
        hasFocusCue: hasOutline || hasShadow || hasFilter || hasRangeThumbCue || hasOwnSvgStroke || hasChildSvgCue || hasSiblingRing,
      };
    });

    if (info.isBody) {
      if (tabOrder.length > 0) { wrapped = true; break; }
      continue;
    }

    const decision = classifyTabStep(tabOrder, info, meta.totalPageFocusable);
    if (decision.action === 'wrapped') {
      wrapped = true;
      break;
    }
    if (decision.action === 'trapped') {
      trapped = true;
      trapWidgetId = decision.trapWidgetId;
      trapDetail = `${decision.trapDetail} at step ${step}`;
      break;
    }

    tabOrder.push({ step, ...info });
  }

  return {
    slug,
    svgElementCount: meta.svgElementCount,
    totalTabSteps: tabOrder.length,
    truncated: !wrapped && !trapped && tabOrder.length >= maxSteps,
    trapped,
    trapWidgetId,
    trapDetail,
    tabOrder,
    widgets: meta.widgets,
  };
}

async function main() {
  const opts = parseArgs(process.argv.slice(2));
  const server = await startStaticServer(opts.root);
  const browserType = opts.browser === 'chromium' ? chromium : firefox;
  let browser;
  try {
    browser = await browserType.launch();
    const ctx = await browser.newContext({ viewport: { width: 1280, height: 900 } });
    await blockExternalRequests(ctx, server.origin);
    const page = await ctx.newPage();

    const storySet = new Set(storySlugs(repoRoot));
    const recordings = [];
    const analyses = [];
    for (const slug of opts.slugs) {
      const relPath = resolvePagePath(slug, storySet);
      const rec = await recordPage(page, server.origin, slug, relPath, opts.maxSteps);
      recordings.push(rec);
      analyses.push(analyzeKeyboardTraversal(rec));
    }

    const report = summarizeKeyboardReport(analyses);
    if (opts.out) {
      writeFileSync(opts.out, `${JSON.stringify({ recordings, report }, null, 2)}\n`);
    }
    if (opts.json) console.log(JSON.stringify(report, null, 2));
    else process.stdout.write(formatKeyboardMarkdown(report));
    if (opts.fail && report.totalFindings > 0) process.exitCode = 1;
  } finally {
    if (browser) await browser.close();
    await server.close();
  }
}

main().catch((err) => {
  console.error(`record-keyboard-traversal: ${err.message || err}`);
  process.exit(1);
});
