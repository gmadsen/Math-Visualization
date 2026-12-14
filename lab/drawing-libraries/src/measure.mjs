// ABOUTME: Measures every lab cell in headless Chromium with the repo's own checks: the widget audit's frame cut-off test
// ABOUTME: (frameCuts) at load and at each control's extremes, the contrast check in three themes, touch, keyboard, names.
//
//   node lab/drawing-libraries/src/measure.mjs [--only id,id] > lab/drawing-libraries/measurements.json
//
// One browser, one page at a time; the static server runs in this process.
import { chromium } from '../../../scripts/node_modules/playwright/index.mjs';
import { startStaticServer } from '../../../scripts/lib/static-server.mjs';
import { frameCuts } from '../../../scripts/lib/widget-design-rules.mjs';
import { findUnreadableText } from '../../../scripts/lib/contrast-check.mjs';
import { dirname, resolve } from 'node:path';
import { fileURLToPath } from 'node:url';

const repo = resolve(dirname(fileURLToPath(import.meta.url)), '../../..');
const C = 'lab/drawing-libraries/cells/';

// fig: the figure's container. drag: where a touch drag starts (a selector for the handle, or 'center') and
// how far it moves. key: what to focus and which keys to press. taps: points (fractions of the figure box).
export const CELLS = [
  { id: 'plot-original', fig: '#mvt-svg', drag: { at: 'center', dx: 80 }, key: { sel: '#mvt-svg', keys: ['ArrowRight'] } },
  { id: 'plot-jsxgraph', fig: '#mvt-board', drag: { sel: 'ellipse[fill="var(--yellow)"]', dx: 80 }, key: { sel: 'ellipse[fill="var(--yellow)"]', keys: ['ArrowRight'] } },
  { id: 'plot-mafs', fig: '.MafsView', drag: { sel: '.mafs-movable-point', dx: 80 }, key: { sel: '.mafs-movable-point', keys: ['ArrowRight'] } },
  { id: 'plot-function-plot', fig: '#mvt-plot', drag: { at: 'center', dx: 80 }, key: { sel: '#mvt-plot', keys: ['ArrowRight'] } },
  { id: 'plot-d3', fig: '#mvt-svg', drag: { sel: '.handle', dx: 80 }, key: { sel: '.handle', keys: ['ArrowRight'] } },
  { id: 'hist-original', fig: '#dml-svg' },
  { id: 'hist-plot', fig: '#dml-fig' },
  { id: 'hist-d3', fig: '#dml-svg' },
  { id: 'hist-chartjs', fig: '#dml-box' },
  { id: 'graph-original', fig: '#cat-svg', taps: [[0.205, 0.256], [0.205, 0.744]], key: { sel: '#cat-svg .cat-ob', keys: ['Enter', 'Tab', 'Tab', 'Tab', 'Enter'] } },
  { id: 'graph-cytoscape', fig: '#cat-cy', taps: [[0.205, 0.256], [0.205, 0.744]], key: { sel: '#cat-cy', keys: ['Enter'] } },
  { id: 'graph-dagre', fig: '#cat-svg', tapSel: ['#cat-svg .ob:nth-of-type(1)', '#cat-svg .ob:nth-of-type(4)'], key: { sel: '#cat-svg .ob', keys: ['Enter', 'Tab', 'Tab', 'Tab', 'Enter'] } },
  { id: 'cd-original', fig: 'main' },
  { id: 'cd-katex', fig: 'main' },
  { id: 'cd-tikz', fig: '.cd' },
  { id: 'surface-original', fig: '#kh-svg', drag: { at: 'center', dx: 90 }, key: { sel: '#kh-svg', keys: ['ArrowRight'] } },
  { id: 'surface-three', fig: '#kh-view', drag: { at: 'center', dx: 90 }, key: { sel: '#kh-view canvas', keys: ['Shift+ArrowRight', 'Shift+ArrowRight', 'Shift+ArrowRight'] } },
  { id: 'surface-plotly', fig: '#kh-plot', drag: { at: 'center', dx: 90 }, key: { sel: '#kh-plot', keys: ['ArrowRight'] } },
];

// In-page: the frame records of the widget audit (scripts/audit-widget-design.mjs overflow()), for every SVG in the
// figure, plus the same test for HTML text drawn over the figure (labels some libraries render as HTML), plus facts.
function inPage(figSel) {
  const fig = document.querySelector(figSel);
  const noPaint = (v) => !v || v === 'none' || v === 'transparent' || /rgba\([^)]*,\s*0\)$/.test(v);
  const r1 = (x) => Math.round(x * 2) / 2;
  const out = [];
  const svgs = [...fig.querySelectorAll('svg'), ...(fig.tagName === 'svg' ? [fig] : [])]
    .filter((f) => !(f.parentElement && f.parentElement.closest('svg')) && f.checkVisibility());
  for (const f of svgs) {
    const fr = f.getBoundingClientRect();
    if (fr.width < 60 || fr.height < 40) continue;
    const fs = getComputedStyle(f), px = (k) => parseFloat(fs[k]) || 0;
    const x0 = fr.left + px('borderLeftWidth') + px('paddingLeft'), y0 = fr.top + px('borderTopWidth') + px('paddingTop');
    const W = fr.right - px('borderRightWidth') - px('paddingRight') - x0, H = fr.bottom - px('borderBottomWidth') - px('paddingBottom') - y0;
    for (const el of f.querySelectorAll('text, circle, ellipse, rect, polygon, path, line, polyline, image, use')) {
      const r = el.getBoundingClientRect();
      if (!r.width && !r.height) continue;
      const box = { l: r1(r.left - x0), t: r1(r.top - y0), r: r1(r.right - x0), b: r1(r.bottom - y0) };
      if (box.l >= -1 && box.t >= -1 && box.r <= W + 1 && box.b <= H + 1) continue;
      let clipped = false;
      for (let e = el; e && e !== f; e = e.parentElement) {
        const es = getComputedStyle(e);
        if ((e !== el && e.tagName === 'svg' && es.overflow !== 'visible') || es.clipPath !== 'none' || e.hasAttribute('mask') || (es.maskImage && es.maskImage !== 'none')) { clipped = true; break; }
      }
      const s = getComputedStyle(el), tag = el.tagName;
      const painted = tag === 'image' || tag === 'use' || (!noPaint(s.fill) && +s.fillOpacity > 0) || (!noPaint(s.stroke) && +s.strokeOpacity > 0 && parseFloat(s.strokeWidth) > 0);
      out.push({ tag, text: tag === 'text' ? el.textContent.replace(/\s+/g, ' ').trim().slice(0, 40) : '', box, frame: { w: r1(W), h: r1(H) },
        visible: el.checkVisibility({ opacityProperty: true, visibilityProperty: true }), painted, clipped,
        inDefs: !!el.closest('defs, clipPath, mask, marker, pattern, symbol') });
    }
  }
  // HTML text over the figure, judged against the figure container's box (it clips them or lets them spill).
  const fr = fig.getBoundingClientRect();
  const html = [];
  for (const el of fig.querySelectorAll('div, span, label')) {
    if (el.closest('svg') || el.children.length || !el.textContent.trim() || !el.checkVisibility({ opacityProperty: true, visibilityProperty: true })) continue;
    const r = el.getBoundingClientRect();
    if (!r.width) continue;
    const o = Math.max(fr.left - r.left, r.right - fr.right, fr.top - r.top, r.bottom - fr.bottom);
    if (o > 3) html.push({ text: el.textContent.trim().slice(0, 40), out: Math.round(o) });
  }
  // Smallest rendered font of visible figure text (SVG: font size times the screen scale).
  let minFont = Infinity;
  for (const el of fig.querySelectorAll('text, tspan, div, span, .katex')) {
    if (!el.textContent.trim() || !el.checkVisibility({ opacityProperty: true, visibilityProperty: true })) continue;
    if (el.children.length && !(el instanceof SVGElement)) continue;
    // KaTeX's struts and spacers carry tiny font sizes; judge a formula by its root.
    if (el.closest('.katex') && !el.classList.contains('katex')) continue;
    let size = parseFloat(getComputedStyle(el).fontSize);
    if (el instanceof SVGGraphicsElement) { const m = el.getScreenCTM(); if (m) size *= Math.hypot(m.a, m.b); }
    if (size > 0) minFont = Math.min(minFont, size);
  }
  // Label overlap: pairs of visible text boxes (SVG text, HTML leaf text) that share more than a third of the
  // smaller box. Not a check the repo has; added here because overlap is one of the bug classes being compared.
  const boxes = [];
  for (const el of fig.querySelectorAll('text, div, span')) {
    if (!el.textContent.trim() || (el.children.length && !(el instanceof SVGElement)) || el.closest('.katex-mathml')) continue;
    if (!el.checkVisibility({ opacityProperty: true, visibilityProperty: true })) continue;
    if (el.closest('.katex') && el.closest('.katex') !== el && !el.classList.contains('katex')) continue;
    const r = el.getBoundingClientRect();
    if (r.width && r.height) boxes.push({ t: el.textContent.trim().slice(0, 24), r });
  }
  const overlaps = [];
  for (let i = 0; i < boxes.length; i++) for (let j = i + 1; j < boxes.length; j++) {
    const a = boxes[i].r, b = boxes[j].r;
    if (a.left <= b.left && a.right >= b.right && a.top <= b.top && a.bottom >= b.bottom) continue; // nested
    if (b.left <= a.left && b.right >= a.right && b.top <= a.top && b.bottom >= a.bottom) continue;
    const iw = Math.min(a.right, b.right) - Math.max(a.left, b.left), ih = Math.min(a.bottom, b.bottom) - Math.max(a.top, b.top);
    if (iw > 0 && ih > 0 && iw * ih > Math.min(a.width * a.height, b.width * b.height) / 3) overlaps.push(boxes[i].t + ' / ' + boxes[j].t);
  }
  const canvases = fig.querySelectorAll('canvas').length;
  const named = [fig, ...fig.querySelectorAll('svg, canvas, [role=img]')].some((e) =>
    e.getAttribute('aria-label') || e.getAttribute('aria-labelledby') || (e.tagName === 'svg' && e.querySelector(':scope > title')?.textContent.trim()))
    || !!fig.closest('[role=img][aria-label]') || !!fig.querySelector('.katex-mathml math');
  const focusable = [...fig.querySelectorAll('[tabindex], a[href], button, input, select')].filter((e) => e.tabIndex >= 0).length;
  return { recs: out, html, overlaps, minFont: minFont === Infinity ? null : Math.round(minFont * 10) / 10, canvases, named, focusable };
}

// Drive control i to its n-th extreme (as the widget audit's extreme()): sliders to min and max, selects through
// their options. 'end' when there is no n-th state.
function extreme([i, n]) {
  const els = [...document.querySelectorAll('.widget input[type=range], .widget select')];
  const el = els[i];
  if (!el) return 'none';
  const fire = () => { el.dispatchEvent(new Event('input', { bubbles: true })); el.dispatchEvent(new Event('change', { bubbles: true })); };
  if (el.type === 'range') { if (n > 1) return 'end'; el.value = n ? el.max : el.min; fire(); return el.id + '=' + el.value; }
  if (n >= Math.min(el.options.length, 12)) return 'end';
  el.selectedIndex = n; fire(); return el.id + '=' + el.value;
}

async function settle(page, ms = 250) { await page.evaluate((t) => new Promise((r) => requestAnimationFrame(() => requestAnimationFrame(() => setTimeout(r, t)))), ms); }

async function measureCell(browser, origin, cell) {
  const res = { id: cell.id, errors: [], external: [] };
  const ctx = await browser.newContext({ viewport: { width: 860, height: 1000 }, hasTouch: true });
  const page = await ctx.newPage();
  page.on('pageerror', (e) => res.errors.push('pageerror: ' + e.message));
  page.on('console', (m) => { if (m.type() === 'error') res.errors.push('console: ' + m.text()); });
  page.on('requestfailed', (r) => res.errors.push('requestfailed: ' + r.url()));
  await page.route('**/*', (route) => {
    const u = route.request().url();
    if (u.startsWith(origin) || u.startsWith('data:') || u.startsWith('blob:')) return route.continue();
    res.external.push(u); return route.abort();
  });
  const url = (theme) => `${origin}/${C}${cell.id}.html${theme ? '?theme=' + theme : ''}`;

  // Frame check over load + extremes, the way audit-widget-design.mjs does it.
  await page.goto(url(), { waitUntil: 'load' });
  await settle(page, 600);
  const first = await page.evaluate(inPage, cell.fig);
  const cands = first.recs.map((rec) => ({ state: 'load', rec }));
  const htmlCut = first.html.map((h) => ({ ...h, state: 'load' }));
  const overlaps = new Set(first.overlaps);
  let states = 1;
  for (let i = 0; i < 6; i++) {
    let n = 0;
    for (;; n++) {
      const s = await page.evaluate(extreme, [i, n]);
      if (s === 'none' || s === 'end') break;
      await settle(page);
      const m = await page.evaluate(inPage, cell.fig);
      states++;
      cands.push(...m.recs.map((rec) => ({ state: s, rec })));
      htmlCut.push(...m.html.map((h) => ({ ...h, state: s })));
      m.overlaps.forEach((o) => overlaps.add(o));
    }
    if (n === 0) break;
  }
  const cuts = frameCuts(cands);
  Object.assign(res, { minFont: first.minFont, canvases: first.canvases, named: first.named, focusable: first.focusable, states,
    cutLabels: cuts.labels, cutMarks: cuts.marks, patternMarks: cuts.patternMarks,
    htmlCut: [...new Map(htmlCut.map((h) => [h.text, h])).values()], overlaps: [...overlaps] });

  // Contrast in each theme, at load.
  res.contrast = {};
  for (const theme of ['dark', 'light', 'contrast']) {
    await page.goto(url(theme === 'dark' ? '' : theme), { waitUntil: 'load' });
    await settle(page, 600);
    res.contrast[theme] = (await findUnreadableText(page)).map((h) => `${h.text.slice(0, 30)} (${h.ratio.toFixed(2)})`);
  }

  // Touch: a real touch drag (CDP touch events, so the page sees pointerType "touch"), judged by whether the figure
  // or the readout changed. Taps for the graph widgets.
  await page.goto(url(), { waitUntil: 'load' });
  await settle(page, 600);
  const snap = async () => [await page.locator(cell.fig).first().screenshot(), await page.evaluate(() => document.querySelector('.widget')?.innerText || '')];
  const changed = (a, b) => !a[0].equals(b[0]) || a[1] !== b[1];
  const cdp = await ctx.newCDPSession(page);
  const touch = async (type, x, y) => cdp.send('Input.dispatchTouchEvent', { type, touchPoints: type === 'touchEnd' ? [] : [{ x, y }] });
  if (cell.drag || cell.taps || cell.tapSel) {
    const before = await snap();
    const box = await page.locator(cell.fig).first().boundingBox();
    if (cell.drag) {
      let x = box.x + box.width / 2, y = box.y + box.height / 2;
      if (cell.drag.sel) { const b = await page.locator(cell.drag.sel).first().boundingBox(); if (b) { x = b.x + b.width / 2; y = b.y + b.height / 2; } }
      await touch('touchStart', x, y);
      for (let k = 1; k <= 10; k++) { await touch('touchMove', x + cell.drag.dx * k / 10, y + 8 * k / 10); await page.waitForTimeout(16); }
      await touch('touchEnd');
    } else {
      const pts = cell.taps ? cell.taps.map(([fx, fy]) => [box.x + fx * box.width, box.y + fy * box.height])
        : await Promise.all(cell.tapSel.map(async (s) => { const b = await page.locator(s).first().boundingBox(); return [b.x + b.width / 2, b.y + b.height / 2]; }));
      for (const [x, y] of pts) { await touch('touchStart', x, y); await touch('touchEnd'); await page.waitForTimeout(80); }
    }
    await settle(page);
    res.touch = changed(before, await snap());
  }

  // Keyboard: focus the handle (or figure) and press keys; judged the same way.
  if (cell.key) {
    await page.goto(url(), { waitUntil: 'load' });
    await settle(page, 600);
    const before = await snap();
    const ok = await page.evaluate((s) => { const e = document.querySelector(s); if (!e) return false; e.focus(); return document.activeElement === e; }, cell.key.sel);
    for (const k of cell.key.keys) await page.keyboard.press(k);
    await settle(page);
    res.keyboard = ok ? changed(before, await snap()) : 'not focusable';
  }
  await ctx.close();
  return res;
}

const only = process.argv.includes('--only') ? process.argv[process.argv.indexOf('--only') + 1].split(',') : null;
const srv = await startStaticServer(repo);
const browser = await chromium.launch();
const results = [];
try {
  for (const cell of CELLS) {
    if (only && !only.includes(cell.id)) continue;
    process.stderr.write(cell.id + '\n');
    results.push(await measureCell(browser, srv.origin, cell));
  }
} finally {
  await browser.close();
  await srv.close();
}
process.stdout.write(JSON.stringify(results, null, 1) + '\n');
