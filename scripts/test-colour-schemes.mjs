#!/usr/bin/env node
// ABOUTME: Unit test for css/colour-schemes.css: each scheme, dark and light, keeps every text/background token pair
// ABOUTME: readable, each accent in its name's hue band, and the colour-blind scheme's accents apart under simulation.
//
// It reads the token values straight from the stylesheets: the default dark
// palette (css/topic.css and css/notebook.css :root), the light theme
// (css/theme-light.css) and each scheme block, layered as the cascade layers
// them. The browser smoke test checks rendered pages; this checks the palette
// itself, every pair, in a few milliseconds. `--report` prints every ratio.
//
// The default scheme is held to the colour-name rules (hue bands, blue bluer
// than cyan) like every scheme, since its accents are the ones the prose was
// written against; its contrast pairs are reported, not failed.

import { readFileSync } from 'node:fs';
import { dirname, join } from 'node:path';
import { fileURLToPath } from 'node:url';

const root = join(dirname(fileURLToPath(import.meta.url)), '..');
const css = (f) => readFileSync(join(root, 'css', f), 'utf8').replace(/\/\*[\s\S]*?\*\//g, '');
const REPORT = process.argv.includes('--report');

// The declarations of the first rule whose selector is exactly `selector`.
function block(text, selector) {
  const at = text.indexOf(selector + ' {') >= 0 ? text.indexOf(selector + ' {') : text.indexOf(selector + '{');
  if (at < 0) throw new Error(`no rule ${selector}`);
  const body = text.slice(text.indexOf('{', at) + 1, text.indexOf('}', at));
  const out = {};
  for (const m of body.matchAll(/(--[\w-]+)\s*:\s*([^;]+);/g)) out[m[1]] = m[2].trim();
  return out;
}

const darkBase = { ...block(css('topic.css'), ':root'), ...block(css('notebook.css'), ':root') };
const lightBase = { ...darkBase, ...block(css('theme-light.css'), 'html[data-theme="light"]') };
const schemesCss = css('colour-schemes.css');
const SCHEMES = [...new Set([...schemesCss.matchAll(/html\[data-scheme="([\w-]+)"\]/g)].map((m) => m[1]))];

const palettes = { 'default dark': darkBase, 'default light': lightBase };
for (const s of SCHEMES) {
  palettes[`${s} dark`] = { ...darkBase, ...block(schemesCss, `html[data-scheme="${s}"]:not([data-theme])`) };
  palettes[`${s} light`] = { ...lightBase, ...block(schemesCss, `html[data-scheme="${s}"][data-theme="light"]`) };
}

function rgb(value) {
  const hex = /^#([0-9a-f]{3}|[0-9a-f]{6})$/i.exec(value);
  if (!hex) return null;
  const h = hex[1].length === 3 ? [...hex[1]].map((c) => c + c).join('') : hex[1];
  return [0, 2, 4].map((i) => parseInt(h.slice(i, i + 2), 16));
}
const lin = (c) => { c /= 255; return c <= 0.04045 ? c / 12.92 : ((c + 0.055) / 1.055) ** 2.4; };
const luminance = ([r, g, b]) => 0.2126 * lin(r) + 0.7152 * lin(g) + 0.0722 * lin(b);
function ratio(a, b) {
  const [hi, lo] = [luminance(a), luminance(b)].sort((x, y) => y - x);
  return (hi + 0.05) / (lo + 0.05);
}
const blend = (a, b, t) => a.map((v, i) => v * t + b[i] * (1 - t));
function hsl([r, g, b]) {
  const [R, G, B] = [r / 255, g / 255, b / 255];
  const max = Math.max(R, G, B), min = Math.min(R, G, B), d = max - min, l = (max + min) / 2;
  if (d === 0) return { h: 0, s: 0, l };
  const h = max === R ? ((G - B) / d + 6) % 6 : max === G ? (B - R) / d + 2 : (R - G) / d + 4;
  return { h: h * 60, s: d / (1 - Math.abs(2 * l - 1)), l };
}

const ACCENTS = ['yellow', 'orange', 'pink', 'green', 'cyan', 'blue', 'violet'];
// Text a reader reads as body copy must clear 4.5:1; everything else the 3:1
// the browser smoke test holds every page's text to.
const BODY = [
  ['--ink', '--bg'], ['--ink', '--panel'], ['--ink', '--panel2'], ['--ink', '--inset'],
  ['--heading', '--bg'], ['--heading', '--panel'], ['--lede-ink', '--bg'],
  ['--readout-ink', '--inset'], ['--code-ink', '--code-bg'],
  ['--note-ink', '--note-bg'], ['--ok-ink', '--ok-bg'], ['--bad-ink', '--bad-bg'],
];
const OTHER = [
  ...['--bg', '--panel', '--panel2', '--inset'].map((bg) => ['--mute', bg]),
  ...ACCENTS.flatMap((a) => ['--bg', '--panel', '--panel2'].map((bg) => [`--${a}`, bg])),
  ...ACCENTS.map((a) => ['--on-accent', `--${a}`]),
  ['--green-soft', '--ok-bg'], ['--pink-soft', '--bad-bg'], ['--yellow-soft', '--tint-yellow'],
  ...['--tint-yellow', '--tint-blue', '--tint-violet', '--tint-neutral', '--hover'].map((bg) => ['--ink', bg]),
];

// Hue bands (HSL degrees) in which each accent still reads as its name. Blue
// and cyan overlap, so within a palette blue must also sit bluer than cyan.
const BANDS = {
  yellow: [[40, 66]], orange: [[18, 42]], pink: [[318, 360], [0, 6]], green: [[80, 170]],
  cyan: [[165, 196]], blue: [[185, 240]], violet: [[248, 300]],
};

// Colour-vision simulation: Machado, Oliveira & Fernandes (2009), severity 1,
// applied in linear RGB; distance in OKLab.
const CVD = {
  protan: [[0.152286, 1.052583, -0.204868], [0.114503, 0.786281, 0.099216], [-0.003882, -0.048116, 1.051998]],
  deutan: [[0.367322, 0.860646, -0.227968], [0.280085, 0.672501, 0.047413], [-0.011820, 0.042940, 0.968881]],
  tritan: [[1.255528, -0.076749, -0.178779], [-0.078411, 0.930809, 0.147602], [0.004733, 0.691367, 0.303900]],
};
function oklab([r, g, b], m) {
  let v = [lin(r), lin(g), lin(b)];
  if (m) v = m.map((row) => Math.min(1, Math.max(0, row[0] * v[0] + row[1] * v[1] + row[2] * v[2])));
  const l = Math.cbrt(0.4122214708 * v[0] + 0.5363325363 * v[1] + 0.0514459929 * v[2]);
  const mm = Math.cbrt(0.2119034982 * v[0] + 0.6806995451 * v[1] + 0.1073969566 * v[2]);
  const s = Math.cbrt(0.0883024619 * v[0] + 0.2817188376 * v[1] + 0.6299787005 * v[2]);
  return [0.2104542553 * l + 0.7936177850 * mm - 0.0040720468 * s,
    1.9779984951 * l - 2.4285922050 * mm + 0.4505937099 * s,
    0.0259040371 * l + 0.7827717662 * mm - 0.8086757660 * s];
}
// The closest pair of accents under a deficiency: [distance, pair].
function closestPair(p, m) {
  let best = [Infinity, ''];
  for (let i = 0; i < ACCENTS.length; i++) {
    for (let j = i + 1; j < ACCENTS.length; j++) {
      const [a, b] = [oklab(rgb(p[`--${ACCENTS[i]}`]), m), oklab(rgb(p[`--${ACCENTS[j]}`]), m)];
      const d = Math.hypot(a[0] - b[0], a[1] - b[1], a[2] - b[2]);
      if (d < best[0]) best = [d, `${ACCENTS[i]}/${ACCENTS[j]}`];
    }
  }
  return best;
}

let failures = 0;
const advisories = [];
// `always`: fail the default scheme too, not just report it.
function problem(name, msg, always) {
  if (name.startsWith('default') && !always) advisories.push(`${name}: ${msg}`);
  else { failures++; console.error(`FAIL ${name}: ${msg}`); }
}

if (SCHEMES.length < 2) { failures++; console.error(`FAIL found only ${SCHEMES.length} scheme(s) in css/colour-schemes.css`); }

// A scheme restates tokens the default defines; it never invents one.
for (const m of schemesCss.matchAll(/(--[\w-]+)\s*:/g)) {
  if (!(m[1] in lightBase)) { failures++; console.error(`FAIL colour-schemes.css sets ${m[1]}, which is not a palette or role token`); }
}

for (const [name, p] of Object.entries(palettes)) {
  for (const [list, min] of [[BODY, 4.5], [OTHER, 3]]) {
    for (const [fg, bg] of list) {
      const a = rgb(p[fg]), b = rgb(p[bg]);
      if (!a || !b) { failures++; console.error(`FAIL ${name}: ${fg} (${p[fg]}) or ${bg} (${p[bg]}) is not a hex colour`); continue; }
      const r = ratio(a, b);
      if (REPORT) console.log(`${name.padEnd(16)} ${fg} on ${bg}`.padEnd(52) + r.toFixed(2));
      if (r < min) problem(name, `${fg} ${p[fg]} on ${bg} ${p[bg]} is ${r.toFixed(2)}:1, under ${min}:1`);
    }
  }
  // Two pairings pages make themselves: an accent as text on a wash of itself
  // (a search hit, a tinted cell; 28% is the strongest with accent text), and
  // a disabled button, its ink at half strength.
  const washed = [
    ...ACCENTS.flatMap((a) => ['--bg', '--panel'].map((bg) => [`--${a} on its 28% wash over ${bg}`, rgb(p[`--${a}`]), blend(rgb(p[`--${a}`]), rgb(p[bg]), 0.28)])),
    ['half-strength --ink on --panel2', blend(rgb(p['--ink']), rgb(p['--panel2']), 0.5), rgb(p['--panel2'])],
  ];
  for (const [what, fg, bg] of washed) {
    const r = ratio(fg, bg);
    if (REPORT) console.log(`${name.padEnd(16)} ${what}`.padEnd(52) + r.toFixed(2));
    if (r < 3.05) problem(name, `${what} is ${r.toFixed(2)}:1, under 3.05:1`);
  }
  for (const a of ACCENTS) {
    const { h, s } = hsl(rgb(p[`--${a}`]));
    if (!BANDS[a].some(([lo, hi]) => h >= lo && h <= hi) || s < 0.3) {
      problem(name, `--${a} ${p[`--${a}`]} (hue ${h.toFixed(0)}°, saturation ${s.toFixed(2)}) does not read as ${a}`, true);
    }
  }
  if (hsl(rgb(p['--blue'])).h <= hsl(rgb(p['--cyan'])).h + 8) problem(name, `--blue ${p['--blue']} is not bluer than --cyan ${p['--cyan']}`, true);
}

// The colour-blind scheme must separate its accents better than the default
// does, under each deficiency, in both themes.
if (SCHEMES.includes('distinct')) {
  for (const theme of ['dark', 'light']) {
    for (const [kind, m] of Object.entries(CVD)) {
      const [dd, dp] = closestPair(palettes[`default ${theme}`], m);
      const [sd, sp] = closestPair(palettes[`distinct ${theme}`], m);
      if (REPORT) console.log(`${theme} ${kind}: closest accents default ${dp} ${dd.toFixed(3)}, distinct ${sp} ${sd.toFixed(3)}`);
      if (sd <= dd) { failures++; console.error(`FAIL distinct ${theme} under ${kind}: closest accents ${sp} ${sd.toFixed(3)} apart, no better than the default's ${dp} ${dd.toFixed(3)}`); }
    }
  }
}

for (const a of advisories) console.log(`note (default, not failed) ${a}`);
if (failures) { console.error(`test-colour-schemes: ${failures} failure(s)`); process.exit(1); }
console.log(`test-colour-schemes: ${SCHEMES.length} schemes × dark/light, ${BODY.length + OTHER.length} pairs each, all pass`);
