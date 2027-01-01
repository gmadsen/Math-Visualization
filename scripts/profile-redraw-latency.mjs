#!/usr/bin/env node
// ABOUTME: Profiles interactive widget redraw latency by input type (pointer-drag, slider, button, keyboard) in
// ABOUTME: headless Firefox or Chromium and verifies pointercancel leaves no active drag on live figure boards.
//
// Usage:
//   node scripts/profile-redraw-latency.mjs --only real-analysis,mobius-transformations
//   node scripts/profile-redraw-latency.mjs --only linear-algebra --browser chromium --max-p95-ms 80
//   node scripts/profile-redraw-latency.mjs --root /tmp/mv-site --only real-analysis --json

import { dirname, resolve } from 'node:path';
import { fileURLToPath } from 'node:url';
import { chromium, firefox } from 'playwright';
import { blockExternalRequests } from './lib/block-external.mjs';
import { formatLatencyMarkdown, summarizeLatencyReport } from './lib/redraw-latency.mjs';
import { startStaticServer } from './lib/static-server.mjs';

const repoRoot = resolve(dirname(fileURLToPath(import.meta.url)), '..');
const DEFAULT_SLUGS = ['real-analysis', 'linear-algebra', 'mobius-transformations'];

function usage() {
  console.log(`Usage: node scripts/profile-redraw-latency.mjs [options]

Options:
  --only <slugs>         Comma-separated topic slugs (default: ${DEFAULT_SLUGS.join(',')})
  --root <dir>           Site root directory (default: repo root)
  --browser <name>       Playwright browser: firefox (default) or chromium
  --max-p95-ms <ms>      Fail (exit 1) if any input type's p95 exceeds <ms>
  --json                 Print raw JSON report instead of Markdown
  --help, -h             Show this help`);
}

function parseArgs(argv) {
  const opts = {
    slugs: DEFAULT_SLUGS,
    root: repoRoot,
    browser: 'firefox',
    maxP95Ms: null,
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
    else if (a === '--max-p95-ms') opts.maxP95Ms = Number(need(a, ++i));
    else if (a === '--json') opts.json = true;
    else if (a === '--help' || a === '-h') { usage(); process.exit(0); }
    else { console.error(`unknown argument: ${a}`); process.exit(2); }
  }
  if (!opts.slugs.length) {
    console.error('--only requires at least one page slug');
    process.exit(2);
  }
  if (opts.browser !== 'firefox' && opts.browser !== 'chromium') {
    console.error(`--browser must be "firefox" or "chromium", got "${opts.browser}"`);
    process.exit(2);
  }
  if (opts.maxP95Ms !== null && (!Number.isFinite(opts.maxP95Ms) || opts.maxP95Ms <= 0)) {
    console.error('--max-p95-ms must be a positive number');
    process.exit(2);
  }
  return opts;
}

/**
 * Measure input-dispatch-to-paint latency strictly inside the browser.
 * Installs a capture-phase listener on `window` for `eventType` before invoking
 * `action()`. `t0` is stamped when the browser actually dispatches the event
 * (excluding Playwright IPC and actionability waits) and stops after two
 * animation frames (paint boundary). Returns `null` if the event never fires.
 */
async function measureInputPaint(page, eventType, action) {
  const token = await page.evaluate((type) => {
    const id = (window.__mvLatSeq = (window.__mvLatSeq || 0) + 1);
    const map = (window.__mvLatPending = window.__mvLatPending || new Map());
    let settled = false;
    let timer = null;
    let onEvent;
    const entry = {
      promise: null,
      armTimeout: () => {
        if (settled || timer !== null) return;
        timer = setTimeout(() => entry.cancel(), 1500);
      },
      cancel: () => {},
    };
    entry.promise = new Promise((resolve) => {
      const finish = (value) => {
        if (settled) return;
        settled = true;
        if (timer !== null) {
          clearTimeout(timer);
          timer = null;
        }
        window.removeEventListener(type, onEvent, true);
        resolve(value);
      };
      entry.cancel = () => finish(null);
      onEvent = () => {
        const t0 = performance.now();
        window.removeEventListener(type, onEvent, true);
        requestAnimationFrame(() => requestAnimationFrame(() => finish(performance.now() - t0)));
      };
      window.addEventListener(type, onEvent, { capture: true, once: true });
    });
    map.set(id, entry);
    return id;
  }, eventType);

  try {
    await action();
  } catch (err) {
    await page.evaluate((id) => {
      const entry = window.__mvLatPending?.get(id);
      window.__mvLatPending?.delete(id);
      entry?.cancel();
    }, token).catch(() => {});
    throw err;
  }

  return page.evaluate((id) => {
    const entry = window.__mvLatPending?.get(id);
    window.__mvLatPending?.delete(id);
    if (!entry) return null;
    entry.armTimeout();
    return entry.promise;
  }, token);
}

const DRAG_HANDLE_SEL = '.mv-handle[tabindex="0"], [data-handle][tabindex="0"], [tabindex="0"]:not(.mv-hit)';

async function handleCenter(locator) {
  if (!(await locator.count()) || !(await locator.isVisible())) return null;
  const box = await locator.boundingBox();
  if (!box || box.width <= 0 || box.height <= 0) return null;
  return { x: box.x + box.width / 2, y: box.y + box.height / 2 };
}

async function profilePage(page, origin, slug) {
  const samples = [];
  const pointerCancelChecks = [];
  await page.goto(`${origin}/${slug}.html`, { waitUntil: 'networkidle' });
  await page.waitForTimeout(200);

  const widgets = page.locator('.widget[id]');
  const count = await widgets.count();
  for (let i = 0; i < count; i++) {
    const widget = widgets.nth(i);
    const widgetId = (await widget.getAttribute('id')) || `widget-${i}`;
    await widget.scrollIntoViewIfNeeded();

    // 1. Sliders
    const slider = widget.locator('input[type="range"]').first();
    if (await slider.count() && await slider.isVisible()) {
      const bounds = await slider.evaluate((el) => ({
        min: Number(el.min || 0),
        max: Number(el.max || 100),
      }));
      for (const frac of [0.25, 0.5, 0.75]) {
        const val = bounds.min + (bounds.max - bounds.min) * frac;
        const ms = await measureInputPaint(page, 'input', () => slider.evaluate((el, v) => {
          el.value = String(v);
          el.dispatchEvent(new Event('input', { bubbles: true }));
        }, val));
        if (typeof ms === 'number') samples.push({ inputType: 'slider', page: slug, widgetId, ms });
      }
    }

    // 2. Buttons
    const btn = widget.locator('button:not([disabled])').filter({ visible: true }).first();
    if (await btn.count()) {
      const ms = await measureInputPaint(page, 'click', () => btn.click());
      if (typeof ms === 'number') samples.push({ inputType: 'button', page: slug, widgetId, ms });
    }

    // 3. Pointer drag + pointercancel safety on live figure boards with actual draggable handles
    const board = widget.locator('.mv-board').first();
    if (await board.count() && await board.isVisible()) {
      const handle = board.locator(DRAG_HANDLE_SEL).first();
      const startPt = await handleCenter(handle);
      if (startPt) {
        const beforeDragHtml = await board.evaluate((el) => el.innerHTML);
        const dragSamples = [];
        await page.mouse.move(startPt.x, startPt.y);
        await page.mouse.down();
        for (const dx of [18, 36, 54]) {
          const ms = await measureInputPaint(page, 'pointermove', () => page.mouse.move(startPt.x + dx, startPt.y));
          if (typeof ms === 'number') dragSamples.push({ inputType: 'pointer-drag', page: slug, widgetId, ms });
        }
        await page.mouse.up();
        const afterDragHtml = await board.evaluate((el) => el.innerHTML);
        // Only accept drag latency samples if the drag actually moved the figure.
        if (afterDragHtml !== beforeDragHtml) {
          samples.push(...dragSamples);
        }

        // Recompute the handle's current center after the drag moved it, verify a fresh
        // drag actually starts before canceling, then verify neither the canceled queued
        // move nor a subsequent post-cancel pointermove mutates the board.
        const cancelPt = await handleCenter(handle);
        if (cancelPt) {
          const cancelResult = await board.evaluate((host, pt) => new Promise((done) => {
            const make = (type, x, y, buttons) => new PointerEvent(type, {
              bubbles: true, cancelable: true, isPrimary: true, pointerId: 99, button: 0, buttons, clientX: x, clientY: y,
            });
            const initial = host.innerHTML;
            host.dispatchEvent(make('pointerdown', pt.x, pt.y, 1));
            host.dispatchEvent(make('pointermove', pt.x - 24, pt.y + 10, 1));
            requestAnimationFrame(() => requestAnimationFrame(() => {
              const duringDrag = host.innerHTML;
              if (duringDrag === initial) {
                host.dispatchEvent(make('pointercancel', pt.x - 24, pt.y + 10, 0));
                done({ ok: false, detail: 'drag did not start on handle before pointercancel' });
                return;
              }
              // Queue an unrendered move and cancel in the same frame.
              host.dispatchEvent(make('pointermove', pt.x - 48, pt.y + 20, 1));
              host.dispatchEvent(make('pointercancel', pt.x - 48, pt.y + 20, 0));
              requestAnimationFrame(() => requestAnimationFrame(() => {
                const afterCancel = host.innerHTML;
                if (afterCancel !== duringDrag) {
                  done({ ok: false, detail: 'pending frame was not discarded on pointercancel' });
                  return;
                }
                host.dispatchEvent(make('pointermove', pt.x - 84, pt.y + 30, 1));
                requestAnimationFrame(() => requestAnimationFrame(() => {
                  const afterPostMove = host.innerHTML;
                  done({
                    ok: afterPostMove === afterCancel,
                    detail: afterPostMove === afterCancel
                      ? 'drag started, pending frame discarded, and no mutation after pointercancel'
                      : 'board mutated after pointercancel',
                  });
                }));
              }));
            }));
          }), cancelPt);
          pointerCancelChecks.push({ page: slug, widgetId, ...cancelResult });
        }

        // 4. Keyboard arrow handling on focusable handle
        await handle.focus();
        for (const key of ['ArrowRight', 'ArrowLeft']) {
          const ms = await measureInputPaint(page, 'keydown', () => page.keyboard.press(key));
          if (typeof ms === 'number') samples.push({ inputType: 'keyboard', page: slug, widgetId, ms });
        }
      }
    }
  }
  return { samples, pointerCancelChecks };
}

async function main() {
  const opts = parseArgs(process.argv.slice(2));
  const server = await startStaticServer(opts.root);
  const browserType = opts.browser === 'chromium' ? chromium : firefox;
  let browser;
  try {
    browser = await browserType.launch();
    const context = await browser.newContext({ viewport: { width: 1280, height: 900 } });
    const page = await context.newPage();
    await blockExternalRequests(page, server.origin);

    const allSamples = [];
    const allCancelChecks = [];
    for (const slug of opts.slugs) {
      const { samples, pointerCancelChecks } = await profilePage(page, server.origin, slug);
      allSamples.push(...samples);
      allCancelChecks.push(...pointerCancelChecks);
    }

    const report = summarizeLatencyReport(allSamples, {
      pointerCancelChecks: allCancelChecks,
      maxP95Ms: opts.maxP95Ms,
    });
    if (opts.json) console.log(JSON.stringify(report, null, 2));
    else process.stdout.write(formatLatencyMarkdown(report));
    if (report.failures.length) process.exitCode = 1;
  } finally {
    if (browser) await browser.close();
    await server.close();
  }
}

main().catch((err) => {
  console.error(`profile-redraw-latency: ${err.message || err}`);
  process.exit(1);
});
