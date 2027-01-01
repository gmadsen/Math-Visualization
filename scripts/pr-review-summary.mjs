#!/usr/bin/env node
// ABOUTME: Read-only PR change summary and topic-coupling analyzer (#637): separates authored changes from regenerated
// ABOUTME: cross-link churn, prints changed anchors/widgets/quizzes/figures, manual review paths, and fast affected checks.
//
// Usage:
//   node scripts/pr-review-summary.mjs [--base <ref>] [--head <ref>] [--preview-base <url>] [--json]
//   node scripts/pr-review-summary.mjs --working-tree [--preview-base <url>] [--json]
//   node scripts/pr-review-summary.mjs --topic-coupling [N] [--json]

import { execFileSync } from 'node:child_process';
import { existsSync, readFileSync, readdirSync } from 'node:fs';
import { dirname, join, resolve } from 'node:path';
import { fileURLToPath } from 'node:url';
import {
  affectedChecks,
  analyzeTopicCoupling,
  classifyChangedFiles,
  diffConceptFile,
  diffQuizBank,
  diffStoryDoc,
  diffTopicDoc,
  formatMarkdown,
  manualReviewPaths,
} from './lib/pr-review-summary.mjs';

const __filename = fileURLToPath(import.meta.url);
const defaultRepoRoot = resolve(dirname(__filename), '..');

function git(repoRoot, args, { allowFail = false } = {}) {
  try {
    return execFileSync('git', args, { cwd: repoRoot, encoding: 'utf8', maxBuffer: 1 << 28, stdio: ['ignore', 'pipe', 'pipe'] });
  } catch (err) {
    if (allowFail) return null;
    throw err;
  }
}

function readJsonAtRef(repoRoot, ref, relPath) {
  if (!ref) {
    const abs = join(repoRoot, relPath);
    if (!existsSync(abs)) return null;
    try { return JSON.parse(readFileSync(abs, 'utf8')); } catch { return null; }
  }
  const raw = git(repoRoot, ['show', `${ref}:${relPath}`], { allowFail: true });
  if (raw === null) return null;
  try { return JSON.parse(raw); } catch { return null; }
}

/** Map js/figures/<name>.mjs -> matching scripts/test-*.mjs files that import or reference it. */
export function buildFigureTestMap(repoRoot) {
  const scriptsDir = join(repoRoot, 'scripts');
  const map = new Map();
  if (!existsSync(scriptsDir)) return map;
  for (const f of readdirSync(scriptsDir).filter((n) => /^test-.*\.mjs$/.test(n)).sort()) {
    const src = readFileSync(join(scriptsDir, f), 'utf8');
    for (const m of src.matchAll(/js\/figures\/([a-z0-9-]+\.mjs)/g)) {
      const fig = `js/figures/${m[1]}`;
      if (!map.has(fig)) map.set(fig, []);
      const list = map.get(fig);
      if (!list.includes(f)) list.push(f);
    }
  }
  return map;
}

/** Build a structured summary for a git diff range or working tree in `repoRoot`. */
export function summarizeRepoDiff(repoRoot, { base = null, head = null, workingTree = false } = {}) {
  let effectiveBase = base;
  let effectiveHead = head;
  let rangeLabel = '';
  let changedFiles = [];

  if (workingTree) {
    effectiveBase = 'HEAD';
    effectiveHead = null;
    rangeLabel = 'HEAD..working-tree';
    const tracked = git(repoRoot, ['diff', '--name-only', 'HEAD'], { allowFail: true }) || '';
    const untracked = git(repoRoot, ['ls-files', '--others', '--exclude-standard'], { allowFail: true }) || '';
    changedFiles = [...new Set([...tracked.split('\n'), ...untracked.split('\n')].map((s) => s.trim()).filter(Boolean))].sort();
  } else {
    if (!effectiveBase) {
      effectiveBase = git(repoRoot, ['rev-parse', '--verify', 'origin/main'], { allowFail: true })
        ? 'origin/main'
        : 'HEAD~1';
    }
    if (!effectiveHead) effectiveHead = 'HEAD';
    const mergeBase = (git(repoRoot, ['merge-base', effectiveBase, effectiveHead], { allowFail: true }) || effectiveBase).trim();
    effectiveBase = mergeBase;
    rangeLabel = `${base || 'origin/main'}...${effectiveHead}`;
    const out = git(repoRoot, ['diff', '--name-only', `${mergeBase}..${effectiveHead}`]);
    changedFiles = out.split('\n').map((s) => s.trim()).filter(Boolean).sort();
  }

  const buckets = classifyChangedFiles(changedFiles);

  const topicDiffs = buckets.topics.map((rel) => {
    const slug = rel.slice('content/'.length, -'.json'.length);
    return diffTopicDoc(slug, readJsonAtRef(repoRoot, effectiveBase, rel), readJsonAtRef(repoRoot, effectiveHead, rel));
  });

  const storyDiffs = buckets.stories.map((rel) => {
    const slug = rel.slice('stories/'.length, -'.json'.length);
    return diffStoryDoc(slug, readJsonAtRef(repoRoot, effectiveBase, rel), readJsonAtRef(repoRoot, effectiveHead, rel));
  });

  const quizDiffs = buckets.quizzes
    .map((rel) => {
      const slug = rel.slice('quizzes/'.length, -'.json'.length);
      return diffQuizBank(slug, readJsonAtRef(repoRoot, effectiveBase, rel), readJsonAtRef(repoRoot, effectiveHead, rel));
    })
    .filter((q) => q.changes.length > 0);

  const conceptDiffs = buckets.concepts
    .map((rel) => {
      const slug = rel.slice('concepts/'.length, -'.json'.length);
      return diffConceptFile(slug, readJsonAtRef(repoRoot, effectiveBase, rel), readJsonAtRef(repoRoot, effectiveHead, rel));
    })
    .filter((c) => c.changes.length > 0);

  return {
    rangeLabel,
    totalFiles: changedFiles.length,
    changedFiles,
    buckets,
    topicDiffs,
    storyDiffs,
    quizDiffs,
    conceptDiffs,
  };
}

/** Measure out-of-topic coupling across the last `limit` commits touching content/*.json. */
export function measureRepoTopicCoupling(repoRoot, limit = 100) {
  const raw = git(repoRoot, [
    'log',
    '-n', String(limit),
    '--no-merges',
    '--format=%x00%H%x09%s',
    '--name-only',
    '--',
    'content',
  ]);
  const hashes = raw.split('\0').slice(1).map((rec) => {
    const [header] = rec.split('\n');
    const [hash, ...subj] = header.split('\t');
    return { hash, subject: subj.join('\t') };
  });

  // Fetch the full file list for each of those commits (not restricted to content/).
  const commits = [];
  for (const { hash, subject } of hashes) {
    const filesOut = git(repoRoot, ['diff-tree', '--no-commit-id', '--name-only', '-r', hash], { allowFail: true }) || '';
    const files = filesOut.split('\n').map((s) => s.trim()).filter(Boolean);
    commits.push({ hash, subject, files });
  }
  return analyzeTopicCoupling(commits);
}

function parseArgs(argv) {
  const opts = { base: null, head: null, workingTree: false, json: false, previewBase: '', topicCoupling: null };
  for (let i = 0; i < argv.length; i++) {
    const a = argv[i];
    if (a === '--base') opts.base = argv[++i];
    else if (a === '--head') opts.head = argv[++i];
    else if (a === '--working-tree') opts.workingTree = true;
    else if (a === '--json') opts.json = true;
    else if (a === '--preview-base') opts.previewBase = argv[++i] || '';
    else if (a === '--topic-coupling') {
      const next = argv[i + 1];
      if (next && /^\d+$/.test(next)) { opts.topicCoupling = Number(next); i++; }
      else opts.topicCoupling = 100;
    } else if (a === '-h' || a === '--help') {
      console.log(
        'Usage:\n' +
        '  node scripts/pr-review-summary.mjs [--base <ref>] [--head <ref>] [--preview-base <url>] [--json]\n' +
        '  node scripts/pr-review-summary.mjs --working-tree [--preview-base <url>] [--json]\n' +
        '  node scripts/pr-review-summary.mjs --topic-coupling [N] [--json]',
      );
      process.exit(0);
    } else {
      console.error(`pr-review-summary: unknown argument "${a}"`);
      process.exit(2);
    }
  }
  return opts;
}

if (process.argv[1] && resolve(process.argv[1]) === __filename) {
  const repoRoot = process.env.MV_REPO_ROOT ? resolve(process.env.MV_REPO_ROOT) : defaultRepoRoot;
  const opts = parseArgs(process.argv.slice(2));

  if (opts.topicCoupling !== null) {
    const report = measureRepoTopicCoupling(repoRoot, opts.topicCoupling);
    if (opts.json) {
      console.log(JSON.stringify(report, null, 2));
    } else {
      console.log(`Topic-change coupling across last ${report.topicCommits} topic commit(s):`);
      console.log(`  - Isolated to content/concepts/quizzes: ${report.isolatedCommits} (${(100 - report.coupledPct).toFixed(1)}%)`);
      console.log(`  - Touched files outside topic:          ${report.coupledCommits} (${report.coupledPct.toFixed(1)}%)`);
      if (report.topExternalAreas.length) {
        console.log('  - Top external areas touched:');
        for (const { area, count, pct } of report.topExternalAreas.slice(0, 12)) {
          console.log(`      ${area.padEnd(28)} ${String(count).padStart(4)} commit(s) (${pct}%)`);
        }
      }
    }
    process.exit(0);
  }

  const summary = summarizeRepoDiff(repoRoot, opts);
  const figureTestsByModule = buildFigureTestMap(repoRoot);
  if (opts.json) {
    const checks = affectedChecks(summary, { figureTestsByModule });
    const reviewPaths = manualReviewPaths(summary, { previewBase: opts.previewBase });
    console.log(JSON.stringify({ ...summary, reviewPaths, checks }, null, 2));
  } else {
    process.stdout.write(formatMarkdown(summary, {
      rangeLabel: summary.rangeLabel,
      previewBase: opts.previewBase,
      figureTestsByModule,
    }));
  }
}
