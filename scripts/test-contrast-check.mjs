#!/usr/bin/env node
// ABOUTME: Real-browser unit test for scripts/lib/contrast-check.mjs: hand-built fixtures whose contrast is known,
// ABOUTME: asserting which text the check flags (HTML and SVG text, alpha layers, opacity, hidden and decorative text).
//
// Runs in Firefox, the reader's browser, and in Chromium: test-browser-smoke.mjs
// applies the check in both. Needs real browsers, so it is not a rebuild step.

import { chromium, firefox } from 'playwright';
import { findUnreadableText } from './lib/contrast-check.mjs';

const FIXTURE = `<!DOCTYPE html><html><head><style>
  html,body{background:#fdfcfa;color:#1a2130;margin:0}
  .dark{background:#0f1218;color:#e8ecf1;padding:4px}
  .tint{background:rgba(0,0,0,.5)}
  .fade{opacity:.15}
  .hidden{display:none}
  .sr{position:absolute;width:1px;height:1px;overflow:hidden;clip:rect(0 0 0 0)}
  .grad{background:linear-gradient(#000,#111);color:#eee}
</style></head><body>
  <p id="ok-ink">dark ink on paper</p>
  <h2 id="bad-white" style="color:#fff">white heading on paper</h2>
  <div class="dark"><span id="ok-on-dark">light text on a dark panel</span>
    <span id="bad-dark-on-dark" style="color:#1a2130">dark text on a dark panel</span></div>
  <div class="tint"><span id="bad-on-alpha" style="color:#555">grey on half-black over paper</span></div>
  <p class="fade" id="bad-faded">almost transparent text</p>
  <p class="hidden" id="skip-hidden" style="color:#fff">hidden white text</p>
  <span class="sr" id="skip-sr" style="color:#fff">screen-reader text</span>
  <p id="skip-emoji" style="color:#fff">📖</p>
  <p><span id="skip-sep" style="color:#eee">·</span></p>
  <div class="grad"><span id="ok-on-gradient">light text on a dark gradient</span></div>
  <svg viewBox="0 0 200 100" width="200" height="100">
    <rect x="0" y="0" width="100" height="100" fill="#0f1218"/>
    <text id="svg-ok-on-rect" x="10" y="50" fill="#ffffff">on rect</text>
    <text id="svg-bad-on-page" x="120" y="50" fill="#ffffff">on page</text>
    <text id="svg-ok-halo" x="120" y="80" fill="#ffffff" stroke="#000" stroke-width="3" paint-order="stroke">halo</text>
  </svg>
  <svg viewBox="0 0 100 100" width="100" height="100">
    <g transform="translate(50,0)"><circle cx="0" cy="50" r="40" fill="#fdfcfa"/></g>
    <rect x="0" y="0" width="100" height="100" fill="#0f1218" fill-opacity="0"/>
    <text id="svg-bad-on-circle" x="35" y="55" fill="#eeeeee">c</text>
  </svg>
  <svg viewBox="0 0 200 60" width="200" height="60">
    <rect x="0" y="0" width="100" height="60" fill="#0f1218"/>
    <foreignObject x="10" y="10" width="80" height="40"><div id="fo-ok-on-rect" style="color:#fff">node A</div></foreignObject>
    <foreignObject x="110" y="10" width="80" height="40"><div id="fo-bad-on-page" style="color:#fff">node B</div></foreignObject>
  </svg>
  <svg viewBox="0 0 400 60" width="400" height="60" style="background:#0f1218">
    <circle cx="200" cy="30" r="5" fill="#ffd866"/>
    <text id="svg-ok-caption-over-dot" x="200" y="34" text-anchor="middle" font-size="14" fill="#e8ecf1">a long caption whose centre sits on a dot</text>
    <rect x="0" y="40" width="400" height="20" fill="#ffd866"/>
    <text id="svg-bad-on-wide-cell" x="200" y="55" text-anchor="middle" font-size="12" fill="#e8ecf1">a caption across a bright cell</text>
  </svg>
</body></html>`;

const EXPECT_FLAGGED = ['bad-white', 'bad-dark-on-dark', 'bad-on-alpha', 'bad-faded', 'svg-bad-on-page', 'svg-bad-on-circle', 'fo-bad-on-page', 'svg-bad-on-wide-cell'];
const EXPECT_CLEAN = ['ok-ink', 'ok-on-dark', 'skip-hidden', 'skip-sr', 'skip-emoji', 'skip-sep', 'ok-on-gradient', 'svg-ok-on-rect', 'svg-ok-halo', 'fo-ok-on-rect', 'svg-ok-caption-over-dot'];

const problems = [];
for (const [name, engine] of [['firefox', firefox], ['chromium', chromium]]) {
  const browser = await engine.launch();
  const page = await browser.newPage();
  await page.setContent(FIXTURE);
  const hits = await findUnreadableText(page);
  await browser.close();

  const flaggedIds = new Set(hits.map((h) => h.id));
  for (const id of EXPECT_FLAGGED) if (!flaggedIds.has(id)) problems.push(`${name}: expected #${id} to be flagged, it was not`);
  for (const id of EXPECT_CLEAN) if (flaggedIds.has(id)) problems.push(`${name}: #${id} flagged but should not be: ${JSON.stringify(hits.find((h) => h.id === id))}`);
  for (const h of hits) if (!h.id) problems.push(`${name}: unexpected hit without an id: ${JSON.stringify(h)}`);
}

if (problems.length) {
  console.error(`test-contrast-check: ${problems.length} problem(s):\n  ${problems.join('\n  ')}`);
  process.exit(1);
}
console.log(`test-contrast-check: ok in Firefox and Chromium (${EXPECT_FLAGGED.length} flagged, ${EXPECT_CLEAN.length} clean as expected)`);
