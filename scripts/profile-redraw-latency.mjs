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

/** Measure time from dispatching an action until the browser completes a paint cycle (2 rAFs). */
async function measurePaint(page, action) {
  const t0 = await page.evaluate(() => performance.now());
  await action();
  return page.evaluate((start) => new Promise((done) => {
    requestAnimationFrame(() => requestAnimationFrame(() => done(performance.now() - start)));
  }), t0);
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
        step: Number(el.step || 1),
      }));
      for (const frac of [0.25, 0.5, 0.75]) {
        const val = bounds.min + (bounds.max - bounds.min) * frac;
        const ms = await measurePaint(page, () => slider.evaluate((el, v) => {
          el.value = String(v);
          el.dispatchEvent(new Event('input', { bubbles: true }));
        }, val));
        samples.push({ inputType: 'slider', page: slug, widgetId, ms });
      }
    }

    // 2. Buttons
    const btn = widget.locator('button:not([disabled])').filter({ visible: true }).first();
    if (await btn.count()) {
      const ms = await measurePaint(page, () => btn.click());
      samples.push({ inputType: 'button', page: slug, widgetId, ms });
    }

    // 3. Pointer drag + pointercancel safety on live figure boards
    const board = widget.locator('.mv-board').first();
    if (await board.count() && await board.isVisible()) {
      const box = await board.boundingBox();
      if (box && box.width > 40 && box.height > 40) {
        const mark = board.locator('[tabindex="0"][data-mark], [data-mark]').first();
        const markBox = (await mark.count()) ? await mark.boundingBox() : null;
        const startX = markBox ? markBox.x + markBox.width / 2 : box.x + box.width * 0.45;
        const startY = markBox ? markBox.y + markBox.height / 2 : box.y + box.height * 0.5;
        await page.mouse.move(startX, startY);
        await page.mouse.down();
        for (const dx of [18, 36, 54]) {
          const ms = await measurePaint(page, () => page.mouse.move(startX + dx, startY));
          samples.push({ inputType: 'pointer-drag', page: slug, widgetId, ms });
        }
        await page.mouse.up();

        // Dispatch a pointerdown -> pointermove -> pointercancel -> post-cancel pointermove
        // sequence on the actual handle (or board center) and verify that post-cancel
        // pointermove causes no DOM mutation on the board.
        const cancelResult = await board.evaluate((host, pt) => new Promise((done) => {
          const make = (type, x, y, buttons) => new PointerEvent(type, {
            bubbles: true, cancelable: true, isPrimary: true, pointerId: 99, button: 0, buttons, clientX: x, clientY: y,
          });
          host.dispatchEvent(make('pointerdown', pt.x, pt.y, 1));
          host.dispatchEvent(make('pointermove', pt.x + 20, pt.y, 1));
          host.dispatchEvent(make('pointercancel', pt.x + 20, pt.y, 0));
          requestAnimationFrame(() => requestAnimationFrame(() => {
            const before = host.innerHTML;
            host.dispatchEvent(make('pointermove', pt.x + 60, pt.y, 1));
            requestAnimationFrame(() => requestAnimationFrame(() => {
              const after = host.innerHTML;
              done({
                ok: before === after,
                detail: before === after ? 'no mutation after pointercancel' : 'board mutated after pointercancel',
              });
            }));
          }));
        }), { x: startX, y: startY });
        pointerCancelChecks.push({ page: slug, widgetId, ...cancelResult });
      }

      // 4. Keyboard arrow handling on focusable marks
      const handle = board.locator('[tabindex="0"]').first();
      if (await handle.count() && await handle.isVisible()) {
        await handle.focus();
        for (const key of ['ArrowRight', 'ArrowLeft']) {
          const ms = await measurePaint(page, () => page.keyboard.press(key));
          samples.push({ inputType: 'keyboard', page: slug, widgetId, ms });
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
