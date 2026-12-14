// ABOUTME: Builds the lab rebuilds that need a bundler into ../vendor/built/: the Mafs (React) plot and the
// ABOUTME: Three.js surface, each one minified IIFE (so the cell loads it with a plain <script>, also over file://).
import { build } from 'esbuild';

const common = { bundle: true, minify: true, format: 'iife', target: 'es2020', legalComments: 'none', logLevel: 'info' };
await build({ ...common, entryPoints: ['mafs-plot.jsx'], outdir: '../vendor/built', jsx: 'automatic',
  define: { 'process.env.NODE_ENV': '"production"' } });
await build({ ...common, entryPoints: ['three-surface.js'], outdir: '../vendor/built' });

// The tikz-cd diagram: inline the SVG built by tikz-cd/build.sh into its cell (an <img> could not take
// currentColor from the page), dropping the XML prolog and the fixed pt size so CSS sizes it.
import { readFileSync, writeFileSync } from 'node:fs';
const svg = readFileSync('tikz-cd/subobject-classifier.svg', 'utf8')
  .replace(/^<\?xml[^>]*>\s*/, '').replace(/<!--[^]*?-->\s*/, '')
  .replace(/ width='[^']*' height='[^']*'/, " aria-hidden='true'");
const cell = '../cells/cd-tikz.html';
writeFileSync(cell, readFileSync(cell, 'utf8').replace(/<!-- tikz:begin -->[^]*<!-- tikz:end -->/, `<!-- tikz:begin -->\n${svg.trim()}\n<!-- tikz:end -->`));
