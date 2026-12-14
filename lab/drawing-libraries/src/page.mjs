// ABOUTME: Fills the generated parts of ../index.html (cell captions and the comparison table) from stats.json and
// ABOUTME: measurements.json plus the researched facts below, so every number on the page is the measured one.
//
//   node lab/drawing-libraries/src/page.mjs
import { readFileSync, writeFileSync } from 'node:fs';
import { dirname, join, resolve } from 'node:path';
import { fileURLToPath } from 'node:url';

const lab = resolve(dirname(fileURLToPath(import.meta.url)), '..');
const stats = Object.fromEntries(JSON.parse(readFileSync(join(lab, 'stats.json'), 'utf8')).map((s) => [s.id, s]));
const meas = Object.fromEntries(JSON.parse(readFileSync(join(lab, 'measurements.json'), 'utf8')).map((m) => [m.id, m]));

// Release facts from the npm registry (`npm view <pkg> time version license`, 2026-12-13): latest stable version,
// its date, and the number of stable releases in the 12 months before 2026-12-13.
const LIBS = {
  'original-tex': { name: 'original (KaTeX array)', ver: '—', rel: '—', cadence: '—', lic: '—', req: 'already on every page' },
  original: { name: 'original (hand-written SVG)', ver: '—', rel: '—', cadence: '—', lic: '—', req: 'plain script; the notebook\'s page helpers' },
  jsxgraph: { name: 'JSXGraph', ver: '1.14.4', rel: '2026-12-04', cadence: '9 / yr', lic: 'MIT or LGPL-3.0+', req: 'plain script (UMD) or ES module' },
  mafs: { name: 'Mafs', ver: '0.21.0', rel: '2024-10-20', cadence: '0 / yr', lic: 'MIT', req: 'React 18+, a bundler (JSX)' },
  'function-plot': { name: 'function-plot', ver: '1.26.1', rel: '2026-12-07', cadence: '6 / yr', lic: 'MIT', req: 'plain script (UMD)' },
  d3: { name: 'D3', ver: '7.9.2', rel: '2026-11-03', cadence: '2 / yr', lic: 'ISC', req: 'plain script (UMD) or ES module' },
  plot: { name: 'Observable Plot', ver: '0.6.19', rel: '2026-11-05', cadence: '2 / yr', lic: 'ISC', req: 'plain script (UMD, after d3) or ES module' },
  chartjs: { name: 'Chart.js', ver: '4.6.3', rel: '2026-12-06', cadence: '3 / yr', lic: 'MIT', req: 'plain script (UMD) or ES module' },
  cytoscape: { name: 'Cytoscape.js', ver: '3.35.1', rel: '2026-12-09', cadence: '11 / yr', lic: 'MIT', req: 'plain script (UMD) or ES module' },
  dagre: { name: 'dagre (@dagrejs) + our SVG', ver: '3.1.5', rel: '2026-12-11', cadence: '9 / yr', lic: 'MIT', req: 'plain script (IIFE) or ES module' },
  katex: { name: 'KaTeX CD environment', ver: '0.16.11 (latest 0.19.1)', rel: '2026-10-23 (0.19.1)', cadence: '35 / yr', lic: 'MIT', req: 'already on every page' },
  tikz: { name: 'tikz-cd → SVG at build time', ver: 'TeX Live 2023, dvisvgm 3.2.1', rel: '—', cadence: '—', lic: 'LPPL (tikz-cd), GPL (dvisvgm, build only)', req: 'TeX at build time; nothing at run time' },
  three: { name: 'Three.js', ver: '0.187.0', rel: '2026-10-30', cadence: '9 / yr', lic: 'MIT', req: 'ES modules only: a bundler, or an import map (not over file://)' },
  plotly: { name: 'Plotly (gl3d bundle)', ver: '4.3.1', rel: '2026-11-27', cadence: '12 / yr', lic: 'MIT', req: 'plain script (UMD)' },
};
// Per cell: which library, and the judgements that need a person: bug classes (I = impossible by construction,
// U = unlikely, the library handles it, L = left to us), themes and the teaching hook.
const CELLS = [
  { id: 'plot-original', lib: 'original', classes: 'frame L · axes L (none drawn) · overlap L · drag n/a (slider only) · touch n/a · keys slider only · name: template', themes: 'tokens in attributes: all three', teach: '—' },
  { id: 'plot-jsxgraph', lib: 'jsxgraph', classes: 'frame U for marks (clipped to the board), L for HTML labels · axes I · overlap L · drag U · touch U · keys U (opt-in tabindex) · name U (board title)', themes: 'var(--token) passed as colours works: all three with no redraw', teach: 'commit: reads glider.X(), hears drag/keymove events, sets with moveTo. Nothing patched.' },
  { id: 'plot-mafs', lib: 'mafs', classes: 'frame U (SVG viewport clips; off-screen tick labels trip our gate) · axes I · overlap L · drag U · touch U · keys U (on by default) · name L', themes: 'its --mafs-* custom properties mapped to tokens: all three', teach: 'not wrapped. State lives in React hooks: an outside controller needs it lifted into props or a store.' },
  { id: 'plot-function-plot', lib: 'function-plot', classes: 'frame U · axes I · overlap L · drag: none (tangent follows hover only) · touch broken (throws) · keys none · name L', themes: 'strokes take var(); derived fills and text do not (d3-color makes them black): CSS overrides on its classes', teach: 'not wrapped' },
  { id: 'plot-d3', lib: 'd3', classes: 'frame L (clipPath by hand) · axes U (d3-axis) · overlap L · drag U (d3-drag) · touch U · keys L · name L', themes: 'var() in attributes: all three', teach: 'not wrapped (state is ours, so as easy as the original)' },
  { id: 'hist-original', lib: 'original', classes: 'frame L · axes L (none drawn) · overlap L · legend by hand · name: template', themes: 'all three', teach: '—' },
  { id: 'hist-plot', lib: 'plot', classes: 'frame U (scales) · axes I · legend I · overlap L (axis label hits the last ticks) · name U (ariaLabel)', themes: 'var() as range colours and style: all three', teach: 'commit: the state (n) is ours, Plot only redraws; reveal sets n. Trivial.' },
  { id: 'hist-d3', lib: 'd3', classes: 'frame L · axes U · legend L · overlap L · name L', themes: 'all three', teach: 'not wrapped' },
  { id: 'hist-chartjs', lib: 'chartjs', classes: 'frame: unmeasurable (canvas) · axes I · legend I · bars drawn at the wrong width (no width option on a linear axis) · name L', themes: 'canvas: colours resolved by script and re-applied on every switch', teach: 'not wrapped' },
  { id: 'graph-original', lib: 'original', classes: 'frame L · overlap L · touch U (pointer events) · keys: own handler · name: template', themes: 'all three', teach: 'targets (already on the page)' },
  { id: 'graph-cytoscape', lib: 'cytoscape', classes: 'frame U (fit/zoom) but unmeasurable (canvas) · overlap U (label backgrounds) · touch U · keys none: added HTML buttons · name L', themes: 'canvas: style rebuilt from resolved colours on every switch', teach: 'targets: unchanged; taps call our model, the model rebuilds the elements' },
  { id: 'graph-dagre', lib: 'dagre', classes: 'frame I (viewBox = layout box) · overlap U (label space reserved) · layout moves objects on every edit · self-loops drawn wrong · touch, keys, name L', themes: 'all three (our SVG)', teach: 'targets: unchanged' },
  { id: 'cd-original', lib: 'original-tex', classes: 'array hack: arrows do not meet their objects', themes: 'all three', teach: '—' },
  { id: 'cd-katex', lib: 'katex', classes: 'only horizontal and vertical arrows (@ followed by < > A V = | .), no diagonals, hooks, corners or curved arrows; display mode only', themes: 'all three (text colour)', teach: 'n/a (static)' },
  { id: 'cd-tikz', lib: 'tikz', classes: 'any diagram tikz-cd can draw; labels placed by TeX · name L (aria-label by hand)', themes: 'black mapped to currentColor: all three', teach: 'n/a (static)' },
  { id: 'surface-original', lib: 'original', classes: 'frame L · legend at hard-coded coords, 10-unit font · touch U · keys none · name: template', themes: 'mesh edge colour is a hex literal; else tokens', teach: '—' },
  { id: 'surface-three', lib: 'three', classes: 'frame unmeasurable (WebGL) · touch U (OrbitControls) · keys U (Shift + arrows) · name L', themes: 'transparent canvas on a token background; line colours resolved per switch', teach: 'commit: reads the camera and raycasts the point under the cross, hears the controls\' end event, sets the camera and material. Nothing patched.' },
  { id: 'surface-plotly', lib: 'plotly', classes: 'frame U (own layout) · colour bar I · hover I · touch U · keys none · name L', themes: 'colours resolved per switch', teach: 'not wrapped' },
];

const kb = (n) => (n >= 1e6 ? (n / 1048576).toFixed(2) + ' MB' : Math.round(n / 1024) + ' KB');
// Bytes the cell adds beyond what every notebook page already loads (KaTeX).
function libBytes(id) {
  const fs = stats[id].files.filter((f) => !f.file.startsWith('katex-'));
  return { bytes: fs.reduce((a, f) => a + f.bytes, 0), gzip: fs.reduce((a, f) => a + f.gzip, 0) };
}
const yesno = (v) => (v === true ? 'yes' : v === false ? 'no' : v === undefined ? 'n/a' : v);

function measured(id) {
  const m = meas[id];
  const blind = m.canvases ? ' (canvas: not seen)' : '';
  const cuts = m.cutLabels.length + m.cutMarks.length;
  const parts = [
    `cut off: ${cuts}${m.cutLabels.length ? ` (${m.cutLabels.map((c) => c.text).join(', ')})` : ''}${m.htmlCut.length ? `; HTML labels out: ${m.htmlCut.map((h) => `${h.text} ${h.out}px`).join(', ')}` : ''}${blind}`,
    `overlaps: ${m.overlaps.length}`,
    `low contrast d/l/c: ${m.contrast.dark.length}/${m.contrast.light.length}/${m.contrast.contrast.length}${blind}`,
    `smallest text: ${m.minFont ?? '—'} px`,
    `touch on the figure: ${yesno(m.touch)}`, `keys on the figure: ${yesno(m.keyboard)}`,
    `errors: ${m.errors.length}`,
  ];
  return parts.join('<br>');
}

const esc = (s) => String(s).replace(/&/g, '&amp;').replace(/</g, '&lt;');
const rows = CELLS.map((c) => {
  const L = LIBS[c.lib], b = libBytes(c.id), s = stats[c.id];
  const size = b.bytes ? `${kb(b.bytes)} / ${kb(b.gzip)}` : '0 (KaTeX only)';
  return `<tr><th scope="row">${esc(c.id)}</th><td>${esc(L.name)}<br><span class="m">${esc(L.ver)}</span></td><td>${esc(L.rel)}<br><span class="m">${esc(L.cadence)}</span></td>`
    + `<td>${esc(L.lic)}</td><td>${esc(L.req)}</td><td class="n">${size}</td><td class="n">${s.ownLines} + ${s.sharedLines}</td>`
    + `<td>${esc(c.classes)}</td><td>${measured(c.id)}</td><td>${esc(c.themes)}</td><td>${esc(c.teach)}</td></tr>`;
});
const table = `<table class="cmp">
<thead><tr><th>cell</th><th>library, version</th><th>released; stable releases in 12 months</th><th>licence</th><th>requires</th><th>shipped (minified / gzip), beyond KaTeX</th><th>our lines: own + shared maths</th><th>bug classes (I impossible, U unlikely, L left to us)</th><th>measured (load + control extremes; three themes)</th><th>themes</th><th>teaching hook</th></tr></thead>
<tbody>
${rows.join('\n')}
</tbody></table>`;

let html = readFileSync(join(lab, 'index.html'), 'utf8');
html = html.replace(/<!-- gen:table -->[^]*?<!-- \/gen:table -->/, `<!-- gen:table -->\n${table}\n<!-- /gen:table -->`);
html = html.replace(/<figcaption data-cell="([a-z0-9-]+)">[^]*?<\/figcaption>/g, (_, id) => {
  const c = CELLS.find((x) => x.id === id), L = LIBS[c.lib], b = libBytes(id);
  const size = b.bytes ? `${kb(b.bytes)} minified, ${kb(b.gzip)} gzipped` : 'no new bytes';
  return `<figcaption data-cell="${id}"><strong>${esc(L.name)}</strong>${L.ver === "—" ? "" : " " + esc(L.ver)} · ${size}</figcaption>`;
});
writeFileSync(join(lab, 'index.html'), html);
console.log('index.html: table and', CELLS.length, 'captions written');
