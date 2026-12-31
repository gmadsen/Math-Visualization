#!/usr/bin/env node
// ABOUTME: Unit tests for the figures page's build: the rules for the hand-written list and the files made from it
// ABOUTME: (scripts/lib/gallery.mjs), and the pictures drawn from a page's widgets (scripts/lib/figure-snapshot.mjs).

import { dirname, join } from 'node:path';
import { fileURLToPath } from 'node:url';
import assert from 'node:assert/strict';
import { test } from 'node:test';
import { galleryFiles, featuredPicture, galleryIssues, MAX_FIGURES } from './lib/gallery.mjs';
import { pictureWidgets } from './lib/figure-snapshot.mjs';

const repoRoot = join(dirname(fileURLToPath(import.meta.url)), '..');
const sections = [
  { id: 'one', title: 'One & only', color: 'b', topics: ['a', 'b'] },
  { id: 'two', title: 'Two', color: 'y', topics: ['c'] },
];
const fig = (topic, widget, over = {}) => ({ topic, widget, name: 'A name', note: 'Do this.', ...over });
const list = (one, two = [fig('c', 'w')]) => ({ fields: [{ field: 'one', figures: one }, { field: 'two', figures: two }] });

test('a sound list has no issues', () => {
  assert.deepEqual(galleryIssues(list([fig('a', 'w'), fig('b', 'w')]), sections), []);
});

test('each way a list can be wrong is reported', () => {
  const only = (gallery, re) => {
    const issues = galleryIssues(gallery, sections);
    assert.equal(issues.length, 1, issues.join('\n'));
    assert.match(issues[0], re);
  };
  only(list([fig('a', 'w'), fig('a', 'w')]), /a#w is listed twice/);
  only(list([fig('c', 'x')]), /"c" is not a topic of one/);
  only(list([]), /one: 0 figures/);
  only(list(Array.from({ length: MAX_FIGURES + 1 }, (_, i) => fig('a', `w${i}`))), /13 figures/);
  only(list([fig('a', 'w', { note: '' })]), /no note/);
  only(list([fig('a', 'w', { note: 'x'.repeat(101) })]), /101 characters/);
  only(list([fig('a', 'w', { name: 'The $\\zeta$ function' })]), /plain text/);
  only({ fields: list([fig('a', 'w')]).fields.reverse() }, /in its order/);
});

test('the picture on the home page shows the plane without its text', () => {
  const svg = '<svg viewBox="0 0 640 300" width="640" height="300"><path d="M0 0"/><text x="1" y="2">+1</text><circle r="9"/></svg>';
  assert.equal(featuredPicture(svg), '<svg viewBox="44 4 292 292"><path d="M0 0"/><circle r="9"/></svg>');
});

test('the files: each field in its own, the first of each on the opening view', () => {
  const gallery = list([fig('a', 'w'), fig('b', 'v')]);
  const pictures = new Map([['a#w', '<svg id="1"/>'], ['b#v', '<svg id="2"/>'], ['c#w', '<svg id="3"/>']]);
  const files = galleryFiles({ gallery, sections, titleOf: (t) => t.toUpperCase(), pictures });
  assert.deepEqual([...files.keys()], ['start.js', 'featured.js', 'one.js', 'two.js']);
  const window = {};
  // In any order: the opening view may load after a field's own file.
  for (const name of ['two.js', 'featured.js', 'start.js', 'one.js']) new Function('window', files.get(name))(window);
  const g = window.__MV_GALLERY;
  assert.deepEqual(g.fields, [['one', 'One & only', 'b', 2], ['two', 'Two', 'y', 1]]);
  assert.deepEqual(g.start.map((f) => f[0]), ['a', 'c']);
  assert.deepEqual(g.featured, ['a', 'w', 'A name', 'Do this.', 'A', '<svg id="1"/>']);
  assert.deepEqual(g.byField.one[1], ['b', 'v', 'A name', 'Do this.', 'B', '<svg id="2"/>']);
});

const page = (widget, script = '', css = '') => `<!doctype html><html><head><style>${css}</style></head><body>
  <div class="widget" id="w-t"><div class="hd"><div class="ttl">T</div><div class="hint">H</div></div>${widget}</div>
  <script>${script}</script></body></html>`;
const draw = async (html, ids = ['w-t']) => pictureWidgets(html, ids, { repoRoot, prefix: 'topic' });

test('a picture is what the widget\'s own script draws, without what only the live figure needs', async () => {
  const [w] = await draw(page(
    '<svg viewBox="0 0 10 10"></svg><svg id="big" viewBox="0 0 300 200" class="x" tabindex="0" role="img" aria-label="l"><title>t</title></svg>',
    `var s=document.getElementById('big');
     s.insertAdjacentHTML('beforeend','<defs><marker id="arr"></marker></defs><path data-k="1" onclick="x()" style="cursor:grab" d="M0.123456 1" marker-end="url(#arr)"></path><use href="#arr"></use>');`));
  assert.equal(w.svg,
    '<svg id="topic-w-t-big" viewBox="0 0 300 200" aria-hidden="true" width="300" height="200">'.replace('id="topic-w-t-big" ', '') +
    '<defs><marker id="topic-w-t-arr"></marker></defs><path d="M0.12 1" marker-end="url(#topic-w-t-arr)"></path><use href="#topic-w-t-arr"></use></svg>');
});

test('the topic\'s own css is written onto the elements it styles, under their own style', async () => {
  const [w] = await draw(page('<svg viewBox="0 0 30 20"><circle class="dot" r="1"></circle><circle class="dot" r="2" style="fill: blue"></circle></svg>',
    '', '.dot{fill:red} .dot:hover{fill:green} .other{fill:pink}'));
  assert.match(w.svg, /r="1" style="fill: red;?"/);
  assert.match(w.svg, /r="2" style="fill: blue;?"/);
});

test('a widget that samples draws the same picture every time', async () => {
  const html = page('<svg id="s" viewBox="0 0 30 20"></svg>', 'document.getElementById("s").innerHTML="<text>"+Math.random()+"</text>";');
  assert.equal((await draw(html))[0].svg, (await draw(html))[0].svg);
});

test('a figure with no svg has no picture, and an unknown id is left out', async () => {
  const drawn = await draw(page('<canvas></canvas>'), ['w-t', 'w-none']);
  assert.equal(drawn.length, 1);
  assert.equal(drawn[0].svg, null);
  assert.equal(drawn[0].canvas, true);
});
