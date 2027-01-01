#!/usr/bin/env node
// ABOUTME: CLI audit for single-source theme tokens and grayscale correct-vs-incorrect attempt separation (#637 item 12).
// ABOUTME: Verifies all 9 palettes (dark/light/contrast × colour schemes), checks figure token hygiene, and renders an offline HTML comparison.

import { mkdirSync, writeFileSync } from 'node:fs';
import { dirname, resolve } from 'node:path';
import { fileURLToPath } from 'node:url';
import {
  auditThemeTokens,
  compareAttemptFeedbackGrayscale,
  formatThemeTokenMarkdown,
  renderGrayscaleComparisonHtml,
} from './lib/theme-tokens.mjs';

const repoRoot = resolve(dirname(fileURLToPath(import.meta.url)), '..');

function parseArgs(argv) {
  const opts = { json: false, md: false, fail: false, out: null };
  for (let i = 0; i < argv.length; i++) {
    const a = argv[i];
    if (a === '--json') opts.json = true;
    else if (a === '--md') opts.md = true;
    else if (a === '--fail') opts.fail = true;
    else if (a === '--out') opts.out = argv[++i];
    else if (a === '-h' || a === '--help') {
      console.log('Usage: node scripts/audit-theme-tokens.mjs [--json] [--md] [--out <file.html>] [--fail]');
      process.exit(0);
    } else {
      throw new Error(`unknown option: ${a}`);
    }
  }
  return opts;
}

const opts = parseArgs(process.argv.slice(2));
const tokenAudit = auditThemeTokens(repoRoot);
const grayscale = compareAttemptFeedbackGrayscale(repoRoot);

if (opts.out) {
  const outPath = resolve(opts.out);
  mkdirSync(dirname(outPath), { recursive: true });
  writeFileSync(outPath, renderGrayscaleComparisonHtml(repoRoot, tokenAudit, grayscale), 'utf8');
  console.error(`wrote grayscale comparison gallery to ${outPath}`);
}

if (opts.json) {
  console.log(JSON.stringify({ tokenAudit, grayscale }, null, 2));
} else if (opts.md) {
  process.stdout.write(formatThemeTokenMarkdown(tokenAudit, grayscale));
} else {
  const totalFindings = tokenAudit.findings.length + grayscale.findings.length;
  console.log(`audit-theme-tokens: ${tokenAudit.palettesCount} palettes × ${tokenAudit.tokensChecked} tokens, ${tokenAudit.filesScanned} modules scanned, ${grayscale.patterns.length} feedback patterns checked, ${totalFindings} finding(s)`);
  for (const f of [...tokenAudit.findings, ...grayscale.findings]) {
    console.error(`  - [${f.kind}] ${f.detail}`);
  }
}

if (opts.fail && (tokenAudit.findings.length > 0 || grayscale.findings.length > 0)) {
  process.exit(1);
}
