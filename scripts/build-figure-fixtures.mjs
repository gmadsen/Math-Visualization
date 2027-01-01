#!/usr/bin/env node
// ABOUTME: Builds and validates the adopted figure-family fixture gallery (#637 item 6) across near-empty, ordinary,
// ABOUTME: crowded, and degenerate stress cases at desktop and mobile widths, with optional offline HTML gallery output.
//
// Usage:
//   node scripts/build-figure-fixtures.mjs
//   node scripts/build-figure-fixtures.mjs --out /tmp/figure-fixtures.html --fail
//   node scripts/build-figure-fixtures.mjs --family plane-scene,cells-board --widths 640,360 --json

import { writeFileSync } from 'node:fs';
import { resolve } from 'node:path';
import {
  DEFAULT_WIDTHS,
  evaluateAllFixtures,
  FAMILIES,
  formatFixtureMarkdown,
  renderFixtureGalleryHtml,
} from './lib/figure-fixture-gallery.mjs';

function usage() {
  console.log(`Usage: node scripts/build-figure-fixtures.mjs [options]

Options:
  --family <list>    Comma-separated families (default: ${FAMILIES.map((f) => f.id).join(',')})
  --widths <list>    Comma-separated pixel widths (default: ${DEFAULT_WIDTHS.join(',')})
  --out <path>       Write self-contained offline HTML fixture gallery to <path>
  --fail             Exit 1 if any fixture reports an invariant issue
  --json             Output JSON summary (without raw SVG strings unless --include-svg)
  --include-svg      Include raw SVG markup in --json output
  --help, -h         Show this help`);
}

function parseArgs(argv) {
  const opts = {
    families: FAMILIES.map((f) => f.id),
    widths: DEFAULT_WIDTHS,
    out: null,
    fail: false,
    json: false,
    includeSvg: false,
  };
  const validFamilies = new Set(FAMILIES.map((f) => f.id));
  const need = (flag, idx) => {
    if (idx >= argv.length || argv[idx].startsWith('--')) {
      console.error(`${flag} requires a value`);
      process.exit(2);
    }
    return argv[idx];
  };
  for (let i = 0; i < argv.length; i++) {
    const a = argv[i];
    if (a === '--family') {
      opts.families = need(a, ++i).split(',').map((s) => s.trim()).filter(Boolean);
      const unknown = opts.families.filter((f) => !validFamilies.has(f));
      if (unknown.length) {
        console.error(`unknown figure family: ${unknown.join(', ')} (valid: ${[...validFamilies].join(', ')})`);
        process.exit(2);
      }
    } else if (a === '--widths') {
      opts.widths = need(a, ++i).split(',').map((s) => Number(s.trim()));
      if (!opts.widths.length || opts.widths.some((w) => !Number.isFinite(w) || w < 240)) {
        console.error('--widths requires comma-separated pixel widths >= 240');
        process.exit(2);
      }
    } else if (a === '--out') opts.out = resolve(need(a, ++i));
    else if (a === '--fail') opts.fail = true;
    else if (a === '--json') opts.json = true;
    else if (a === '--include-svg') opts.includeSvg = true;
    else if (a === '--help' || a === '-h') { usage(); process.exit(0); }
    else { console.error(`unknown argument: ${a}`); process.exit(2); }
  }
  return opts;
}

const opts = parseArgs(process.argv.slice(2));
const report = evaluateAllFixtures({ families: opts.families, widths: opts.widths });

if (opts.out) {
  writeFileSync(opts.out, renderFixtureGalleryHtml(report));
}

if (opts.json) {
  const out = opts.includeSvg
    ? report
    : { ...report, results: report.results.map(({ svg, ...rest }) => ({ ...rest, svgBytes: svg.length })) };
  console.log(JSON.stringify(out, null, 2));
} else {
  process.stdout.write(formatFixtureMarkdown(report));
  if (opts.out) console.log(`Wrote offline fixture gallery: ${opts.out}`);
}

if (opts.fail && report.totalIssues > 0) process.exit(1);
