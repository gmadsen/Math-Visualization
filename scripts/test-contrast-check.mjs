#!/usr/bin/env node
// ABOUTME: Real-browser unit test for scripts/lib/contrast-check.mjs: hand-built fixtures whose contrast is known,
// ABOUTME: asserting which text the check flags (HTML, SVG and canvas text, text over canvases and other SVGs, hidden text).
//
// Runs in Firefox, the reader's browser, and in Chromium: test-browser-smoke.mjs
// applies the check in both. Needs real browsers, so it is not a rebuild step.

import { chromium, firefox } from 'playwright';
import { readabilityReport } from './lib/contrast-check.mjs';
import { canvasRecorderInitScript } from './lib/canvas-recorder.mjs';

const FIXTURE = `<!DOCTYPE html><html><head><style>
  html,body{background:#fdfcfa;color:#1a2130;margin:0}
  .dark{background:#0f1218;color:#e8ecf1;padding:4px}
  .tint{background:rgba(0,0,0,.5)}
  .fade{opacity:.15}
  .hidden{display:none}
  .sr{position:absolute;width:1px;height:1px;overflow:hidden;clip:rect(0 0 0 0)}
  .grad{background:linear-gradient(#000,#111);color:#eee}
  .over{position:relative;width:300px;height:60px;margin:4px 0}
  .over canvas,.over svg{position:absolute;left:0;top:0;width:300px;height:60px}
  .over span{position:absolute;left:10px;top:20px;color:#e8ecf1}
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
  <!-- Figures other text is drawn over: what is painted under the text decides, not the nearest CSS background. -->
  <div class="over dark"><canvas id="cv-bright" width="300" height="60" data-fill="#fdfcfa"></canvas><span id="html-bad-on-canvas">light label on a bright canvas</span></div>
  <div class="over"><canvas id="cv-dark" width="300" height="60" data-fill="#0f1218"></canvas><span id="html-ok-on-canvas" style="color:#e8ecf1">light label on a dark canvas</span></div>
  <div class="over dark"><canvas id="gl-bright" width="300" height="60" data-gl="0.99,0.99,0.98"></canvas><span id="html-bad-on-webgl">light label on a bright WebGL scene</span></div>
  <div class="over"><canvas id="gl-dark" width="300" height="60" data-gl="0.06,0.07,0.09"></canvas><span id="html-ok-on-webgl" style="color:#e8ecf1">light label on a dark WebGL scene</span></div>
  <div class="over dark"><svg viewBox="0 0 300 60" width="300" height="60"><rect width="300" height="60" fill="#fdfcfa"/></svg><span id="html-bad-on-svg">light label on a bright SVG</span></div>
  <div class="over"><svg viewBox="0 0 300 60" width="300" height="60"><rect width="300" height="60" fill="#0f1218"/></svg><span id="html-ok-on-svg" style="color:#e8ecf1">light label on a dark SVG</span></div>
  <div class="over dark"><canvas width="300" height="60" data-fill="#fdfcfa"></canvas><svg viewBox="0 0 300 60" width="300" height="60"><text id="svg-bad-over-canvas" x="10" y="35" fill="#e8ecf1">SVG label over a bright canvas</text></svg></div>
  <div class="over"><canvas width="300" height="60" data-fill="#0f1218"></canvas><svg viewBox="0 0 300 60" width="300" height="60"><text id="svg-ok-over-canvas" x="10" y="35" fill="#e8ecf1">SVG label over a dark canvas</text></svg></div>
  <!-- Text drawn on a 2D canvas (recorded by lib/canvas-recorder.mjs): its fill against the pixels around it. -->
  <canvas id="cv-text" width="600" height="120" style="width:300px;height:60px"></canvas>
  <script>
    for (const c of document.querySelectorAll('canvas[data-fill]')) { const x = c.getContext('2d'); x.fillStyle = c.dataset.fill; x.fillRect(0, 0, c.width, c.height); }
    for (const c of document.querySelectorAll('canvas[data-gl]')) { const g = c.getContext('webgl'); const [r, gg, b] = c.dataset.gl.split(',').map(Number); g.clearColor(r, gg, b, 1); g.clear(g.COLOR_BUFFER_BIT); }
    const t = document.getElementById('cv-text').getContext('2d');
    t.scale(2, 2);
    t.fillStyle = '#0f1218'; t.fillRect(0, 0, 150, 60);
    t.font = '14px sans-serif';
    t.fillStyle = '#e8ecf1'; t.fillText('light on dark', 8, 35);
    t.fillStyle = '#1f2430'; t.fillText('dark on dark', 8, 52);
    t.fillStyle = '#ffffff'; t.fillText('white on page', 170, 35);
    t.fillStyle = '#1a2130'; t.fillText('ink on page', 170, 52);
  </script>
</body></html>`;

const EXPECT_FLAGGED = ['bad-white', 'bad-dark-on-dark', 'bad-on-alpha', 'bad-faded', 'svg-bad-on-page', 'svg-bad-on-circle', 'fo-bad-on-page', 'svg-bad-on-wide-cell',
  'html-bad-on-canvas', 'html-bad-on-webgl', 'html-bad-on-svg', 'svg-bad-over-canvas', 'cv-text::dark on dark', 'cv-text::white on page'];
const EXPECT_CLEAN = ['ok-ink', 'ok-on-dark', 'skip-hidden', 'skip-sr', 'skip-emoji', 'skip-sep', 'ok-on-gradient', 'svg-ok-on-rect', 'svg-ok-halo', 'fo-ok-on-rect', 'svg-ok-caption-over-dot',
  'html-ok-on-canvas', 'html-ok-on-webgl', 'html-ok-on-svg', 'svg-ok-over-canvas', 'cv-text::light on dark', 'cv-text::ink on page'];
// Without the recorder a canvas's pixels and text draws are unknown: text over
// one is reported as not judged, never as readable or unreadable.
const EXPECT_UNJUDGED_WITHOUT_RECORDER = ['html-bad-on-canvas', 'html-ok-on-canvas', 'html-bad-on-webgl', 'html-ok-on-webgl', 'svg-bad-over-canvas', 'svg-ok-over-canvas'];

// A hit is keyed by its element id; text drawn on a canvas by canvas id and string.
const keyOf = (h) => (h.canvasText ? `${h.id}::${h.text}` : h.id);

const problems = [];
for (const [name, engine] of [['firefox', firefox], ['chromium', chromium]]) {
  const browser = await engine.launch();
  // Headless Chromium loses the first WebGL context a fresh browser creates
  // (it shows blank on screen too), so one is spent before the fixtures.
  const warm = await browser.newPage();
  await warm.evaluate(() => document.createElement('canvas').getContext('webgl'));
  await warm.waitForTimeout(300);
  await warm.close();
  for (const withRecorder of [true, false]) {
    const page = await browser.newPage();
    if (withRecorder) await page.addInitScript(canvasRecorderInitScript);
    // An init script runs on navigation, not on setContent.
    await page.route('http://fixture.test/**', (r) => r.fulfill({ contentType: 'text/html; charset=utf-8', body: FIXTURE }));
    await page.goto('http://fixture.test/');
    const { hits, unjudged } = await readabilityReport(page);
    await page.close();
    const label = withRecorder ? name : `${name} without the recorder`;
    const flagged = new Set(hits.map(keyOf));
    const noRecorderSkip = withRecorder ? new Set() : new Set([...EXPECT_UNJUDGED_WITHOUT_RECORDER, ...EXPECT_FLAGGED.filter((k) => k.startsWith('cv-text::'))]);
    for (const id of EXPECT_FLAGGED) if (!noRecorderSkip.has(id) && !flagged.has(id)) problems.push(`${label}: expected #${id} to be flagged, it was not`);
    for (const id of EXPECT_CLEAN) if (flagged.has(id)) problems.push(`${label}: #${id} flagged but should not be: ${JSON.stringify(hits.find((h) => keyOf(h) === id))}`);
    for (const h of hits) if (!h.id) problems.push(`${label}: unexpected hit without an id: ${JSON.stringify(h)}`);
    for (const id of noRecorderSkip) if (flagged.has(id)) problems.push(`${label}: #${id} judged although its canvas cannot be read`);
    const unseen = new Set(unjudged.map((u) => u.id));
    if (withRecorder && unjudged.length) problems.push(`${label}: nothing should be unjudged, got ${JSON.stringify(unjudged)}`);
    if (!withRecorder) for (const id of EXPECT_UNJUDGED_WITHOUT_RECORDER) if (!unseen.has(id)) problems.push(`${label}: expected #${id} to be reported not judged`);
  }
  await browser.close();
}

if (problems.length) {
  console.error(`test-contrast-check: ${problems.length} problem(s):\n  ${problems.join('\n  ')}`);
  process.exit(1);
}
console.log(`test-contrast-check: ok in Firefox and Chromium (${EXPECT_FLAGGED.length} flagged, ${EXPECT_CLEAN.length} clean, ${EXPECT_UNJUDGED_WITHOUT_RECORDER.length} not judged without the recorder, as expected)`);
