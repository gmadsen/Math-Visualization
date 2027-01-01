#!/usr/bin/env node
// ABOUTME: Validates every internal deep link and #fragment across all served pages, verifies legacy story and
// ABOUTME: section redirects, and validates concepts/migrations.json (pages, fragments, and concept progress keys).
//
// Usage:
//   node scripts/validate-deep-links.mjs
//   node scripts/validate-deep-links.mjs --root /tmp/mv-site
//   node scripts/validate-deep-links.mjs --strict-legacy --json

import { dirname, resolve } from 'node:path';
import { fileURLToPath } from 'node:url';
import { formatDeepLinkSummary, validateDeepLinks } from './lib/deep-links.mjs';

const repoRoot = resolve(process.env.MV_REPO_ROOT || resolve(dirname(fileURLToPath(import.meta.url)), '..'));

function usage() {
  console.log(`Usage: node scripts/validate-deep-links.mjs [options]

Options:
  --root <dir>       Validate a built site directory instead of the checkout
  --strict-legacy    Fail if any internal link still points at a legacy redirect/alias
  --json             Print full JSON report
  --help, -h         Show this help`);
}

function parseArgs(argv) {
  const opts = { rootDir: null, failOnLegacyLinks: false, json: false };
  for (let i = 0; i < argv.length; i++) {
    const a = argv[i];
    if (a === '--root') {
      const next = argv[++i];
      if (!next || next.startsWith('--')) { console.error('--root requires a directory'); process.exit(2); }
      opts.rootDir = resolve(next);
    } else if (a === '--strict-legacy') opts.failOnLegacyLinks = true;
    else if (a === '--json') opts.json = true;
    else if (a === '--help' || a === '-h') { usage(); process.exit(0); }
    else { console.error(`unknown argument: ${a}`); process.exit(2); }
  }
  return opts;
}

const opts = parseArgs(process.argv.slice(2));
const report = validateDeepLinks(repoRoot, {
  rootDir: opts.rootDir,
  failOnLegacyLinks: opts.failOnLegacyLinks,
});

if (opts.json) {
  console.log(JSON.stringify(report, null, 2));
} else {
  process.stdout.write(formatDeepLinkSummary(report));
}

if (report.errors.length) process.exit(1);
