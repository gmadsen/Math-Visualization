// ABOUTME: Counts, for each lab cell, the vendored bytes it loads (as shipped and gzipped) and the lines of our own
// ABOUTME: code it runs (inline script and style, its bundled source, the shared maths), and for originals the widget's.
//
//   node lab/drawing-libraries/src/stats.mjs > lab/drawing-libraries/stats.json
import { readFileSync, readdirSync } from 'node:fs';
import { gzipSync } from 'node:zlib';
import { dirname, join, resolve } from 'node:path';
import { fileURLToPath } from 'node:url';

const lab = resolve(dirname(fileURLToPath(import.meta.url)), '..');
const cells = join(lab, 'cells');
// Our own source behind a bundled cell (the bundle itself is vendor output, counted as bytes).
const BUNDLE_SRC = { 'plot-mafs': 'src/mafs-plot.jsx', 'surface-three': 'src/three-surface.js' };
// The library code inside a bundle, measured by bundling an empty use of the same imports is not attempted:
// a bundle's bytes are reported whole (library + our few lines, minified).

// Non-blank lines that are not only a comment.
function loc(text) {
  return text.split('\n').filter((l) => { const t = l.trim(); return t && !t.startsWith('//') && !t.startsWith('/*') && !t.startsWith('*') && !t.startsWith('<!--'); }).length;
}

const out = [];
for (const f of readdirSync(cells).filter((f) => f.endsWith('.html')).sort()) {
  const id = f.replace(/\.html$/, '');
  const html = readFileSync(join(cells, f), 'utf8');
  const vendor = [...html.matchAll(/(?:src|href)="\.\.\/vendor\/([^"]+)"/g)].map((m) => m[1]);
  const files = vendor.map((v) => {
    const buf = readFileSync(join(lab, 'vendor', v));
    return { file: v, bytes: buf.length, gzip: gzipSync(buf).length };
  });
  // Inline <script> and <style>, minus the tikz SVG (generated, counted as bytes below).
  const inline = [...html.replace(/<!-- tikz:begin -->[^]*<!-- tikz:end -->/, '').matchAll(/<(script|style)(?![^>]*\bsrc=)[^>]*>([^]*?)<\/\1>/g)].map((m) => m[2]).join('\n');
  // Cell-local shared files (the maths each rebuild shares, the theme glue).
  const local = [...html.matchAll(/<script src="([a-z-]+\.js)"/g)].map((m) => m[1]).filter((s) => s !== 'cell.js' && s !== 'katex-boot.js');
  let ours = loc(inline), shared = 0;
  for (const s of local) shared += loc(readFileSync(join(cells, s), 'utf8'));
  if (BUNDLE_SRC[id]) ours += loc(readFileSync(join(lab, BUNDLE_SRC[id]), 'utf8'));
  const tikz = html.match(/<!-- tikz:begin -->([^]*)<!-- tikz:end -->/);
  if (tikz) files.push({ file: '(inline tikz-cd SVG with embedded fonts)', bytes: Buffer.byteLength(tikz[1]), gzip: gzipSync(tikz[1]).length });
  out.push({ id, files, bytes: files.reduce((a, x) => a + x.bytes, 0), gzip: files.reduce((a, x) => a + x.gzip, 0), ownLines: ours, sharedLines: shared, sharedFiles: local });
}
process.stdout.write(JSON.stringify(out, null, 1) + '\n');
