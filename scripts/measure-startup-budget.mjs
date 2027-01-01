#!/usr/bin/env node
// ABOUTME: Read-only CLI measuring cold offline startup payloads (raw and gzipped) across served pages broken down
// ABOUTME: by asset bucket (html, graph, search, quizzes, widgets, math, vendor, scripts, styles, changelogs) (#637 item 9).
//
// Usage:
//   node scripts/measure-startup-budget.mjs [options]
//
// Examples:
//   node scripts/measure-startup-budget.mjs
//   node scripts/measure-startup-budget.mjs --root /tmp/mv-site
//   node scripts/measure-startup-budget.mjs --only index.html,category-theory,search.html
//   node scripts/measure-startup-budget.mjs --forbid-topic-bundle --max-home-gz 100
//   node scripts/measure-startup-budget.mjs --json

import { dirname, resolve } from 'node:path';
import { fileURLToPath } from 'node:url';
import {
  evaluateBudgets,
  formatStartupMarkdown,
  measureSiteStartup,
} from './lib/startup-budget.mjs';

const repoRoot = resolve(dirname(fileURLToPath(import.meta.url)), '..');

const HELP = `Usage: node scripts/measure-startup-budget.mjs [options]

Measures cold offline startup payload bytes (raw and gzipped) across served pages,
including transitive ES module imports and static data fetches, broken down by
asset bucket (html, graph, search, quizzes, widgets, math, vendor, scripts, styles,
changelogs).

Options:
  --root <dir>                  Measure a built site or alternate checkout (default: repo root)
  --only <a,b,...>              Measure only the listed pages or slugs
  --json                        Output machine-readable JSON instead of Markdown
  --max-home-gz <KB>            Fail (exit 1) if index.html cold startup exceeds <KB> gzipped
  --max-topic-gz <KB>           Fail (exit 1) if any topic page exceeds <KB> gzipped
  --max-topic-median-gz <KB>    Fail (exit 1) if median topic page exceeds <KB> gzipped
  --forbid-topic-bundle         Fail (exit 1) if any topic page loads concepts/bundle.js
  -h, --help                    Show this help text
`;

function parsePositiveKb(flag, raw) {
  const n = Number(raw);
  if (!Number.isFinite(n) || n <= 0) throw new Error(`${flag} requires a positive number in KB, got "${raw}"`);
  return n;
}

export function parseCliArgs(argv) {
  const opts = {
    rootDir: repoRoot,
    only: null,
    json: false,
    budgets: {
      maxHomeGzKb: null,
      maxTopicGzKb: null,
      maxTopicMedianGzKb: null,
      forbidTopicBundle: false,
    },
    help: false,
  };
  for (let i = 0; i < argv.length; i++) {
    const a = argv[i];
    if (a === '-h' || a === '--help') {
      opts.help = true;
      continue;
    }
    if (a === '--json') {
      opts.json = true;
      continue;
    }
    if (a === '--forbid-topic-bundle') {
      opts.budgets.forbidTopicBundle = true;
      continue;
    }
    const nextVal = (flag) => {
      if (i + 1 >= argv.length) throw new Error(`${flag} requires a value`);
      return argv[++i];
    };
    if (a === '--root') opts.rootDir = resolve(nextVal(a));
    else if (a === '--only') opts.only = nextVal(a).split(',').map((s) => s.trim()).filter(Boolean);
    else if (a === '--max-home-gz') opts.budgets.maxHomeGzKb = parsePositiveKb(a, nextVal(a));
    else if (a === '--max-topic-gz') opts.budgets.maxTopicGzKb = parsePositiveKb(a, nextVal(a));
    else if (a === '--max-topic-median-gz') opts.budgets.maxTopicMedianGzKb = parsePositiveKb(a, nextVal(a));
    else throw new Error(`Unknown argument: ${a}`);
  }
  return opts;
}

function main() {
  let opts;
  try {
    opts = parseCliArgs(process.argv.slice(2));
  } catch (err) {
    console.error(`measure-startup-budget: ${err.message}`);
    process.exit(2);
  }
  if (opts.help) {
    process.stdout.write(HELP);
    return;
  }

  const report = measureSiteStartup(opts.rootDir, { only: opts.only });
  const failures = evaluateBudgets(report, opts.budgets);

  if (opts.json) {
    process.stdout.write(JSON.stringify({ ...report, failures }, null, 2) + '\n');
  } else {
    process.stdout.write(formatStartupMarkdown(report));
    if (failures.length) {
      process.stderr.write('\nBudget failures:\n');
      for (const f of failures) process.stderr.write(`  - ${f}\n`);
    }
  }
  process.exit(failures.length ? 1 : 0);
}

if (process.argv[1] && resolve(process.argv[1]) === fileURLToPath(import.meta.url)) {
  main();
}
