#!/usr/bin/env node
// ABOUTME: Moves every slider, menu and button of every topic page's widgets in headless Chromium and lists formulas that
// ABOUTME: came out wrong (raw TeX, a KaTeX error, a page error). A review tool, about ten minutes for all pages; not in CI.
//
//   node scripts/sweep-widget-formulas.mjs                    every topic page of the checkout (rebuild first)
//   node scripts/sweep-widget-formulas.mjs --only a,b         these pages
//   node scripts/sweep-widget-formulas.mjs --root <dir>       a built site
// Exits 1 if anything is listed. A slider gets its least, greatest and middle value, a menu each entry (at most 12), and
// at most 25 buttons per widget are pressed once, in their order.

import { dirname, resolve } from 'node:path';
import { fileURLToPath } from 'node:url';
import { chromium } from 'playwright';
import { startStaticServer } from './lib/static-server.mjs';
import { topicSlugs } from './lib/site-files.mjs';

const repoRoot = resolve(dirname(fileURLToPath(import.meta.url)), '..');
const arg = (name) => { const i = process.argv.indexOf(name); return i < 0 ? null : process.argv[i + 1]; };
const queue = arg('--only') ? arg('--only').split(',') : topicSlugs(repoRoot);
const total = queue.length;
const PAGE_LIMIT_MS = 90000;

/** Runs in the page: the widgets one after the other. */
async function drive() {
  const bad = new Map();
  const nap = () => new Promise((r) => setTimeout(r, 25));
  const look = (widget, how) => {
    const found = [...widget.querySelectorAll('.katex-error')].map((e) => `KaTeX error: ${e.textContent.slice(0, 120)}`);
    const walker = document.createTreeWalker(widget, NodeFilter.SHOW_TEXT);
    for (let n = walker.nextNode(); n; n = walker.nextNode()) {
      if (n.parentElement.closest('script,style,.katex,code,pre,textarea,option,title,desc')) continue;
      // A TeX command in the text, or a pair of dollar signs with one or with a TeX sign between them.
      if (/\\[a-zA-Z]{2,}|\$[^$]*[\\^_{][^$]*\$|\bNaN\b|\[object /.test(n.data)) found.push(`raw: ${n.data.trim().slice(0, 120)}`);
    }
    for (const f of found) { const key = `${widget.id || widget.className}\t${f}`; if (!bad.has(key)) bad.set(key, how); }
  };
  const send = (el, value) => { el.value = value; for (const type of ['input', 'change']) el.dispatchEvent(new Event(type, { bubbles: true })); };
  for (const widget of document.querySelectorAll('.widget')) {
    look(widget, 'at load');
    for (const el of widget.querySelectorAll('input[type=range]')) {
      const old = el.value, lo = +(el.min || 0), hi = +(el.max || 100);
      for (const v of [lo, hi, (lo + hi) / 2]) { send(el, v); await nap(); look(widget, `${el.id || 'slider'} = ${el.value}`); }
      send(el, old);
    }
    for (const el of widget.querySelectorAll('select')) for (const o of [...el.options].slice(0, 12)) { send(el, o.value); await nap(); look(widget, `${el.id || 'menu'} = ${o.value}`); }
    for (const el of [...widget.querySelectorAll('button')].slice(0, 25)) {
      if (!el.isConnected || el.disabled) continue;
      el.click(); await nap(); look(widget, `after the button "${el.textContent.trim().slice(0, 30)}"`);
    }
  }
  return [...bad].map(([key, how]) => `${key}\t${how}`);
}

const server = await startStaticServer(arg('--root') ? resolve(arg('--root')) : repoRoot);
const browser = await chromium.launch();
const context = await browser.newContext({ viewport: { width: 1280, height: 900 } });
let faults = 0;
const report = (slug, line) => { faults++; console.log(`${slug}\t${line}`); };

async function worker() {
  while (queue.length) {
    const slug = queue.shift();
    const page = await context.newPage();
    page.on('pageerror', (e) => report(slug, `page error: ${e.message.slice(0, 200)}`));
    page.on('dialog', (d) => d.dismiss());
    let timer;
    try {
      await page.goto(`${server.origin}/${slug}.html`);
      await page.waitForTimeout(1200);
      const late = new Promise((_, reject) => { timer = setTimeout(() => reject(new Error('took too long')), PAGE_LIMIT_MS); });
      for (const line of await Promise.race([page.evaluate(drive), late])) report(slug, line);
    } catch (e) {
      report(slug, `not finished: ${e.message.split('\n')[0]}`);
    } finally { clearTimeout(timer); }
    await page.close();
  }
}
await Promise.all([1, 2, 3].map(worker));
await browser.close();
await server.close();
console.log(`sweep-widget-formulas: ${total} page(s), ${faults} fault(s)`);
process.exit(faults ? 1 : 0);
