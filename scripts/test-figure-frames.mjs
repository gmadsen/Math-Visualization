#!/usr/bin/env node
// ABOUTME: Real-browser fixtures for lib/figure-frames.mjs and lib/canvas-recorder.mjs: which HTML labels over a figure,
// ABOUTME: canvas text draws and SVG labels the W6 cut-off check sees and judges, and which canvases it reports unjudged.
//
// Runs in Firefox and Chromium. Needs real browsers, so it is not a rebuild step.

import assert from 'node:assert/strict';
import { chromium, firefox } from 'playwright';
import { canvasRecorderInitScript } from './lib/canvas-recorder.mjs';
import { figureFramesInitScript } from './lib/figure-frames.mjs';
import { frameCuts } from './lib/widget-design-rules.mjs';

const FIXTURE = `<!DOCTYPE html><html><head><style>
  body { margin: 0; font: 13px sans-serif; }
  .fig { position: relative; width: 400px; height: 200px; margin: 20px; }
  .fig svg, .fig canvas { display: block; width: 400px; height: 200px; }
  .clip { overflow: hidden; }
  .lbl { position: absolute; white-space: nowrap; }
</style></head><body>
<div id="jsx" class="fig clip"><svg viewBox="0 0 400 200"><rect width="400" height="200" fill="#222"/></svg>
  <div class="lbl" style="left: 370px; top: 40px">tangent at a</div>
  <div class="lbl" style="left: 20px; top: 40px">inside</div>
  <div class="lbl" style="left: 300px; top: 194px"><span class="katex"><span>x</span><span><span>2</span></span></span></div>
</div>
<div id="jsxclip" class="fig"><svg viewBox="0 0 400 200"></svg><div class="lbl" style="left: 370px; top: 40px; clip-path: rect(-40px 30px 160px -370px)">clipped by its own clip-path</div></div>
<div id="spill" class="fig"><svg viewBox="0 0 400 200"></svg><div class="lbl" style="left: -30px; top: 80px">spilt label</div></div>
<div id="widget" style="position: relative; width: 600px; padding-bottom: 60px">
  <svg viewBox="0 0 400 200" width="400" height="200"></svg>
  <p>in-flow caption well below the figure, wider than it is and past its right edge too</p>
  <div class="lbl" style="left: 450px; top: 20px">a tooltip beside the figure</div>
</div>
<div id="svgcut" class="fig"><svg viewBox="0 0 400 200"><text x="380" y="50" font-size="14">svg cut</text></svg></div>
<div id="cv" class="fig"><canvas width="800" height="400"></canvas></div>
<div id="cvredraw" class="fig"><canvas width="400" height="200"></canvas></div>
<div id="cvresize" class="fig"><canvas width="400" height="200"></canvas></div>
<div id="cvatlas" class="fig"><canvas width="400" height="200"></canvas></div>
<div id="gl" class="fig"><canvas width="400" height="200"></canvas></div>
<script>
  const c = document.querySelector('#cv canvas').getContext('2d');
  c.scale(2, 2);
  c.font = '12px sans-serif';
  c.fillStyle = '#ddd';
  c.fillText('10 cubed', 380, 100);      // runs past the right edge
  c.fillText('fine', 20, 100);
  // A widget that redraws: the first frame's label is past the edge, the
  // second frame clears the canvas and draws inside. Only the second counts.
  const r = document.querySelector('#cvredraw canvas').getContext('2d');
  r.font = '12px sans-serif';
  r.fillText('old frame', 390, 100);
  r.fillStyle = '#123456'; r.fillRect(0, 0, 400, 200);
  r.fillStyle = '#eee'; r.fillText('new frame', 20, 100);
  r.fillText('kept by a translucent wash', 330, 150);
  r.fillStyle = 'rgba(0,0,0,0.2)'; r.fillRect(0, 0, 400, 200);
  const z = document.querySelector('#cvresize canvas');
  const zc = z.getContext('2d'); zc.font = '12px sans-serif'; zc.fillText('gone on resize', 380, 100);
  z.width = 400;
  document.querySelector('#gl canvas').getContext('webgl');
  // Labels drawn once into a texture atlas (an OffscreenCanvas, as Cytoscape
  // does) and stamped onto the visible canvas with drawImage.
  const atlas = new OffscreenCanvas(256, 64);
  const ac = atlas.getContext('2d');
  ac.font = '20px sans-serif'; ac.fillStyle = '#fff';
  ac.fillText('stamped node label', 4, 24);
  ac.fillText('never stamped', 4, 56);
  document.querySelector('#cvatlas canvas').getContext('2d').drawImage(atlas, 0, 0, 256, 32, 300, 80, 256, 32);
</script>
</body></html>`;

function cutsOf(result) {
  return frameCuts(result.recs.map((rec) => ({ state: 'load', rec })));
}

const problems = [];
for (const [name, engine] of [['firefox', firefox], ['chromium', chromium]]) {
  const browser = await engine.launch();
  try {
    for (const withRecorder of [true, false]) {
      const page = await browser.newPage({ viewport: { width: 900, height: 1800 } });
      if (withRecorder) await page.addInitScript(canvasRecorderInitScript);
      await page.addInitScript(figureFramesInitScript);
      await page.route('http://fixture.test/**', (r) => r.fulfill({ contentType: 'text/html; charset=utf-8', body: FIXTURE }));
      await page.goto('http://fixture.test/');
      const got = await page.evaluate(() => Object.fromEntries(['jsx', 'jsxclip', 'spill', 'widget', 'svgcut', 'cv', 'cvredraw', 'cvresize', 'cvatlas', 'gl']
        .map((id) => [id, window.__mvFigureFrames(document.getElementById(id))])));
      await page.close();
      const check = (what, fn) => { try { fn(); } catch (err) { problems.push(`${name}${withRecorder ? '' : ' (no recorder)'}: ${what}: ${err.message.replace(/\s+/g, ' ')}`); } };
      const labels = (id) => cutsOf(got[id]).labels.map((e) => `${e.tag}:${e.text}${e.spills ? ':spills' : ''}`).sort();

      check('SVG labels are judged as before', () => assert.deepEqual(labels('svgcut'), ['text:svg cut']));
      check('HTML labels clipped by their figure box are cut; a formula counts once', () => assert.deepEqual(labels('jsx'), ['html-text:tangent at a', 'html-text:x2']));
      check('an HTML label clipped by its own clip-path (as JSXGraph clips each label to the board) is cut', () => assert.deepEqual(labels('jsxclip'), ['html-text:clipped by its own clip-path']));
      check('an HTML label no container clips spills', () => assert.deepEqual(labels('spill'), ['html-text:spilt label:spills']));
      check('in-flow text and a tooltip beside the figure are not labels', () => assert.deepEqual(labels('widget'), []));
      check('WebGL canvas is listed unjudged', () => assert.deepEqual(got.gl.unjudged.map((u) => u.kind), [withRecorder ? 'webgl' : 'no recorder']));
      if (withRecorder) {
        check('canvas text past the bitmap is cut, in CSS px under a 2× backing store', () => {
          assert.deepEqual(labels('cv'), ['canvas-text:10 cubed']);
          assert.equal(got.cv.recs[0].frame.w, 400);
        });
        check('a redraw leaves only the current frame', () => assert.deepEqual(labels('cvredraw'), ['canvas-text:kept by a translucent wash']));
        check('text stamped from an atlas canvas by drawImage is seen where it lands', () => assert.deepEqual(labels('cvatlas'), ['canvas-text:stamped node label']));
        check('a resize clears the records', () => assert.deepEqual(labels('cvresize'), []));
        check('2D canvases are judged', () => assert.deepEqual([...got.cv.unjudged, ...got.cvredraw.unjudged], []));
      } else {
        check('2D canvases without the recorder are listed unjudged', () => assert.deepEqual(got.cv.unjudged.map((u) => u.kind), ['no recorder']));
        check('without the recorder no canvas text is seen', () => assert.deepEqual(labels('cv'), []));
      }
    }
  } finally {
    await browser.close();
  }
}

if (problems.length) {
  console.error(`test-figure-frames: ${problems.length} problem(s):\n  ${problems.join('\n  ')}`);
  process.exit(1);
}
console.log('test-figure-frames: ok in Firefox and Chromium');
