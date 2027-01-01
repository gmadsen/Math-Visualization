#!/usr/bin/env node
// ABOUTME: Validates widgets/representations.json against live content/, concepts/, and scripts/ (#637 item 7),
// ABOUTME: and derives live registered-vs-used widget counts without hardcoded numbers.

import { dirname, resolve } from 'node:path';
import { fileURLToPath } from 'node:url';
import { formatRepresentationMarkdown, validateRepresentationManifest } from './lib/representation-manifest.mjs';

const repoRoot = resolve(dirname(fileURLToPath(import.meta.url)), '..');

function parseArgs(argv) {
  const opts = { json: false, md: false, manifest: null };
  for (let i = 0; i < argv.length; i++) {
    const a = argv[i];
    if (a === '--json') opts.json = true;
    else if (a === '--md') opts.md = true;
    else if (a === '--manifest') opts.manifest = resolve(argv[++i]);
    else if (a === '-h' || a === '--help') {
      console.log('Usage: node scripts/validate-representations.mjs [--json] [--md] [--manifest <path>]');
      process.exit(0);
    } else {
      throw new Error(`unknown option: ${a}`);
    }
  }
  return opts;
}

const opts = parseArgs(process.argv.slice(2));
const report = opts.manifest
  ? validateRepresentationManifest(repoRoot, opts.manifest)
  : validateRepresentationManifest(repoRoot);

if (opts.json) {
  console.log(JSON.stringify(report, null, 2));
} else if (opts.md) {
  process.stdout.write(formatRepresentationMarkdown(report));
} else {
  const inv = report.inventory;
  console.log(
    `validate-representations: ${report.entries.length} manifest entries verified; ` +
    `live inventory: ${inv.registeredCount} registered (${inv.usedSlugCount} used, ${inv.registeredUnusedCount} unused, ${inv.singleUseSlugCount} single-use, ${inv.totalInstances} instances); ` +
    `${report.errors.length} error(s)`,
  );
  for (const e of report.errors) console.error(`  - ${e}`);
}

if (report.errors.length > 0) process.exit(1);
