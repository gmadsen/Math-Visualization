# Vendored libraries for the drawing-library lab

Every byte the lab page loads comes from this directory or from the notebook's own `css/` and `js/`. Nothing is fetched from a CDN. Files are copied unchanged from the npm package tarball named below (`npm pack <name>@<version>`), except `built/`, which is our bundler output.

| file | package @ version | file in the package | licence |
|---|---|---|---|
| `jsxgraph-1.14.4/jsxgraphcore.js`, `jsxgraph.css` | `jsxgraph@1.14.4` | `distrib/` | MIT or LGPL-3.0-or-later (used under MIT; `LICENSE.MIT`) |
| `function-plot-1.26.1/function-plot.js` | `function-plot@1.26.1` | `dist/function-plot.js` (UMD, minified, bundles its d3 parts) | MIT |
| `d3-7.9.2/d3.min.js` | `d3@7.9.2` | `dist/d3.min.js` | ISC |
| `plot-0.6.19/plot.umd.min.js` | `@observablehq/plot@0.6.19` | `dist/plot.umd.min.js` (needs `d3.min.js` loaded first) | ISC |
| `chartjs-4.6.3/chart.umd.min.js` | `chart.js@4.6.3` | `dist/chart.umd.min.js` | MIT |
| `cytoscape-3.35.1/cytoscape.min.js` | `cytoscape@3.35.1` | `dist/cytoscape.min.js` | MIT |
| `dagre-3.1.5/dagre.min.js` | `@dagrejs/dagre@3.1.5` | `dist/dagre.min.js` | MIT |
| `plotly-gl3d-4.3.1/plotly-gl3d.min.js` | `plotly.js-gl3d-dist-min@4.3.1` | `plotly-gl3d.min.js` (the 3D-only partial bundle) | MIT |
| `katex-0.16.11/katex.min.js`, `katex.min.css`, `auto-render.min.js`, `fonts/*.woff2` | `katex@0.16.11` (the version the notebook pins in `scripts/package.json`) | `dist/`, `dist/contrib/`, `dist/fonts/` (WOFF2 only: every browser that runs the notebook takes the first `src` in KaTeX's `@font-face`, which is WOFF2) | MIT |
| `built/mafs-plot.js`, `built/mafs-plot.css` | our `src/mafs-plot.jsx` bundled with `mafs@0.21.0`, `react@19.3.1`, `react-dom@19.3.1` (and Mafs's own dependencies, which include `katex@0.16.x` and `@use-gesture/react`) | esbuild output | MIT (all inputs) |
| `built/three-surface.js` | our `src/three-surface.js` bundled with `three@0.187.0` (core and `examples/jsm/controls/OrbitControls.js`) | esbuild output | MIT |

Each directory holds the package's licence file.

## Rebuilding `built/`

The exact inputs are pinned in `../src/package.json` and `../src/package-lock.json`.

```bash
cd lab/drawing-libraries/src
npm ci                 # esbuild 0.28.2, mafs, react, react-dom, three
node build.mjs         # writes ../vendor/built/*.js|css and inlines the tikz-cd SVG into ../cells/cd-tikz.html
```

The tikz-cd diagram is built separately, because it needs TeX (`latex` and `dvisvgm` 3.x on the path): `sh lab/drawing-libraries/src/tikz-cd/build.sh`, then `node build.mjs` to inline it.

`../src/extract-originals.mjs` regenerates the baseline cells (`../cells/*-original.html`) from `content/*.json` with the notebook's own renderer; it needs `npm ci --prefix scripts` at the repo root.
