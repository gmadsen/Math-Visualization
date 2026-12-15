#!/usr/bin/env node
// Cross-check docs (PLAN.md, AGENTS.md, scripts/README.md) against git reality.
//
// Gating audit (final rebuild step) that catches the drift class this session just exposed:
// PLAN.md listed "third-tier quiz schema" as near-term after commit 19963ca
// shipped it, and AGENTS.md's rebuild step list had gone stale vs. the STEPS
// array in scripts/rebuild.mjs. This probes a fixed set of doc↔code invariants
// that tend to rot silently, and reports anything that looks off.
//
// Checks:
//
//   1. PLAN.md "open" tasks vs. its own "Shipped recently" section.
//      Parse the `## Near-term tasks` (or `## Open on this branch …`) bullet
//      list, then check whether any open item's title also appears in the
//      hand-curated `## Shipped recently` section below it. A title that
//      shows up in *both* places is the genuine drift case: someone shipped
//      the work and listed it under "Shipped recently" but forgot to delete
//      the matching open bullet.
//
//      Why not match against `git log` token-overlap? Because a slug name
//      ("audit-callbacks", "mindmap", etc.) appears in *every* commit subject
//      that touches that area — fix-up commits, refactors, follow-ups — so
//      every open item with a slug in its title gets flagged as "shipped"
//      regardless of whether it actually shipped. The `## Shipped recently`
//      section is hand-curated and only contains things the author has
//      explicitly declared done, which is the signal that actually matters.
//
//      Decision (2026-04-25, PR #33 review item B2): switched from token-
//      overlap-against-git-log to verbatim-substring-match-against-Shipped-
//      recently. This drops false-positive volume to zero on the current
//      PLAN.md (vs. 8 false positives under the old heuristic) while still
//      catching the genuine drift case.
//
//   2. AGENTS.md script references vs. scripts/.
//      Every .mjs name AGENTS.md mentions should exist on disk. (The reverse
//      direction — every script must be mentioned — is covered by check 5
//      against scripts/README.md, which is now the canonical script catalog.)
//
//   3. scripts/README.md rebuild.mjs step list vs. STEPS array.
//      Pull the `const STEPS = [...]` literal out of rebuild.mjs, pull the
//      numbered prose list in scripts/README.md's "All-in-one verification"
//      section, diff. Any mismatch in step name or order is flagged.
//      (This list moved here in commit X — it used to live in AGENTS.md, but
//      AGENTS.md is now the agent-orientation entry point and scripts/README.md
//      is the canonical script catalog.)
//
//   4. scripts/README.md `--only` enumeration vs. STEPS names.
//      Same source-of-truth comparison, different location in scripts/README.md.
//
//   5. scripts/README.md table rows vs. scripts/ directory.
//      Mirror of check 2 against scripts/README.md. Every .mjs should appear
//      in a table row; every table row name should exist on disk.
//
//   6. Corpus-snapshot numbers vs. on-disk reality.
//      PLAN.md, README.md, and AGENTS.md carry hard-coded counts (topic
//      count, concept count, prereq edges, capstones, section count, quiz
//      tier counts). These rotted in PR #47 — 24 numerical claims drifted
//      silently because nothing gated them. This check derives ground truth
//      from `concepts/`, `quizzes/`, and reports any disagreement. It does
//      NOT auto-fix; the user updates the prose.
//
//   7. Browser-storage keys vs. AGENTS.md.
//      Every quoted `mvnb.*` key in js/*.js, the served pages and the web-app
//      prototype's app/src must appear in AGENTS.md (the Storage convention);
//      a listed key no code uses warns.
//
// CLI:
//   node scripts/audit-doc-drift.mjs            — default report.
//   node scripts/audit-doc-drift.mjs --verbose  — extra per-finding context
//                                                 (matched commit subjects,
//                                                 step-list diff detail).
//
// Exit codes: 1 if any check reports a failure ([x] in the report): a doc
// naming a script that doesn't exist (2, 5), a step list or `--only` list
// out of step with STEPS (3, 4), numerical drift (6), an unlisted storage
// key (7). Warnings ([!]) are advisory and never fail: a possibly-shipped
// PLAN.md bullet (1), a script without a catalog row (5), a stale "N-step
// chain" in PLAN.md, a listed storage key nothing uses, a check skipped
// because its input is missing.
//
// Zero external dependencies. Falls back gracefully if `git` is unavailable.

import { readFileSync, readdirSync, existsSync } from 'node:fs';
import { dirname, join, resolve, sep } from 'node:path';
import { fileURLToPath } from 'node:url';
import { allPages } from './lib/site-files.mjs';

const __filename = fileURLToPath(import.meta.url);
// `MV_REPO_ROOT` lets scripts/test-doc-drift.mjs run the audit on a fixture tree.
const repoRoot = process.env.MV_REPO_ROOT
  ? resolve(process.env.MV_REPO_ROOT)
  : resolve(dirname(__filename), '..');
const scriptsDir = join(repoRoot, 'scripts');

const argv = process.argv.slice(2);
const VERBOSE = argv.includes('--verbose');

const findings = []; // [{ group, level, msg, detail? }]
const push = (group, level, msg, detail) => findings.push({ group, level, msg, detail });

// ─────────────────────────────────────────────────────────────────────────
// Readers.

function readOrNull(path) {
  try { return readFileSync(path, 'utf8'); }
  catch { return null; }
}

function listScripts() {
  if (!existsSync(scriptsDir)) return [];
  return readdirSync(scriptsDir).filter((f) => f.endsWith('.mjs')).sort();
}

// ─────────────────────────────────────────────────────────────────────────
// Check 1: PLAN.md open tasks vs PLAN.md "Shipped recently" section.

function checkPlanVsGit() {
  const plan = readOrNull(join(repoRoot, 'PLAN.md'));
  if (!plan) {
    push('PLAN.md', 'warn', 'PLAN.md not found — skipping open-vs-shipped check');
    return;
  }

  // Slice out the "open tasks" section. Historical heading was
  // "## Near-term tasks"; current convention is "## Open on this branch (PR #N)".
  // Accept either; abort gracefully if neither is present.
  const open = plan.match(
    /##\s+(Near-term tasks|Open on this branch[^\n]*)\s*\n([\s\S]*?)(?=\n##\s|$)/
  );
  if (!open) {
    push(
      'PLAN.md',
      'warn',
      'no "## Near-term tasks" or "## Open on this branch …" section found'
    );
    return;
  }
  const openHeading = open[1];
  const openBody = open[2];

  // Slice out "## Shipped recently". Older PLAN.md style; the project no
  // longer maintains it (git log is the audit trail). When the section is
  // absent, the open-vs-shipped cross-check has nothing to compare against —
  // skip silently rather than warn.
  const shipped = plan.match(/##\s+Shipped recently\s*\n([\s\S]*?)(?=\n##\s|$)/);
  if (!shipped) return;
  const shippedBody = shipped[1];

  // Parse open-list bullets. Historically `- [ ] **Title.** body`; current
  // convention is bullet-only `- **Title.** body`. Accept both.
  const lineRe = /^-\s+(?:\[([ xX])\]\s+)?\*\*([^*]+?)\*\*\s*([^\n]*)$/gm;
  const items = [];
  let m;
  while ((m = lineRe.exec(openBody))) {
    const checked = m[1] && m[1].toLowerCase() === 'x';
    const title = m[2].replace(/\.$/, '').trim();
    items.push({ checked, title });
  }
  if (items.length === 0) {
    push('PLAN.md', 'warn', `found "${openHeading}" section but no bullet items`);
    return;
  }

  // Drift detection: an open item whose title appears verbatim (case-
  // insensitive) inside the Shipped recently section is the genuine "claimed
  // shipped but not removed from open list" case. Strip backticks so
  // `audit-callbacks` matches "audit-callbacks" in shipped prose.
  const shippedLower = shippedBody.toLowerCase();
  const stripBackticks = (s) => s.replace(/`/g, '').trim();

  for (const item of items) {
    const needle = stripBackticks(item.title).toLowerCase();
    if (needle.length < 4) continue; // too short to be a meaningful match
    if (shippedLower.includes(needle)) {
      push(
        'PLAN.md',
        'warn',
        `open item also listed under "Shipped recently": "${item.title}" (delete from open list or move out of shipped)`,
      );
    }
  }
}

// ─────────────────────────────────────────────────────────────────────────
// Check 2: AGENTS.md script references vs scripts/ directory.

function checkAgentsVsScripts() {
  const agents = readOrNull(join(repoRoot, 'AGENTS.md'));
  if (!agents) {
    push('AGENTS.md', 'warn', 'AGENTS.md not found — skipping script-reference check');
    return;
  }
  const mjsFiles = listScripts();

  // Every `scripts/<name>.mjs` mentioned in AGENTS.md should exist on disk.
  // (The reverse — every script must be mentioned in AGENTS.md — is no longer
  // checked: scripts/README.md is the canonical catalog and is enforced by
  // check 5 below. AGENTS.md only carries pointers + category overviews.)
  const mentioned = new Set();
  const re = /scripts\/([a-z0-9\-]+)\.mjs/gi;
  let m;
  while ((m = re.exec(agents))) mentioned.add(`${m[1]}.mjs`);
  // Also catch bare backtick references: `rebuild.mjs`
  const bareRe = /`([a-z0-9\-]+)\.mjs`/gi;
  while ((m = bareRe.exec(agents))) mentioned.add(`${m[1]}.mjs`);

  // Some bare `.mjs` names in AGENTS.md aren't top-level scripts — e.g.
  // `index.mjs` refers to widgets/<slug>/index.mjs registry files, and
  // `content-model.mjs` / `audit-utils.mjs` live under scripts/lib/. Skip
  // anything whose filename matches a widget module or scripts/lib/ entry
  // so we don't flag those as missing.
  const knownNonScriptFiles = new Set();
  const widgetsDir = join(repoRoot, 'widgets');
  if (existsSync(widgetsDir)) {
    for (const d of readdirSync(widgetsDir, { withFileTypes: true })) {
      if (!d.isDirectory()) continue;
      const sub = join(widgetsDir, d.name);
      try {
        for (const f of readdirSync(sub)) {
          if (f.endsWith('.mjs')) knownNonScriptFiles.add(f);
        }
      } catch {
        /* skip unreadable dirs */
      }
    }
  }
  const libDir = join(scriptsDir, 'lib');
  if (existsSync(libDir)) {
    try {
      for (const f of readdirSync(libDir)) {
        if (f.endsWith('.mjs')) knownNonScriptFiles.add(f);
      }
    } catch {
      /* skip */
    }
  }

  const onDisk = new Set(mjsFiles);
  for (const name of mentioned) {
    if (!onDisk.has(name) && !knownNonScriptFiles.has(name)) {
      push('AGENTS.md', 'fail', `references missing script: scripts/${name}`);
    }
  }
}

// ─────────────────────────────────────────────────────────────────────────
// Check 3 + 4: AGENTS.md rebuild step list + --only enumeration vs STEPS.

function extractStepsArray(src) {
  // Find `const STEPS = [ ... ]` (closing bracket at matching depth).
  const start = src.indexOf('const STEPS = [');
  if (start === -1) return null;
  let depth = 0;
  let end = -1;
  for (let i = start; i < src.length; i++) {
    const c = src[i];
    if (c === '[') depth++;
    else if (c === ']') { depth--; if (depth === 0) { end = i; break; } }
  }
  if (end === -1) return null;
  const body = src.slice(start, end + 1);
  // Parse each `{ name: '…', script: '…' }` entry (preserving order).
  const names = [];
  const nameToScript = new Map();
  const re = /name:\s*['"]([a-z0-9\-]+)['"][^{}]*?script:\s*['"]([^'"]+)['"]/g;
  let m;
  while ((m = re.exec(body))) {
    names.push(m[1]);
    nameToScript.set(m[1], m[2]);
  }
  // Decorate the array with the map so callers can look up script filenames
  // without maintaining a parallel hard-coded table.
  names.scriptByName = nameToScript;
  return names;
}

export function extractRebuildProseList(readme) {
  // The prose list lives in scripts/README.md's "All-in-one verification: the
  // rebuild step list" section, enumerated as a numbered ordered list of
  // scripts. Pull lines matching `   1. \`build-concepts-bundle.mjs\`` etc.
  // in order.
  const marker = readme.indexOf('All-in-one verification');
  if (marker === -1) return null;
  // Walk the contiguous numbered list from the marker, stopping at the first
  // blank or non-numbered line after it begins. A fixed char window (was 2000)
  // silently dropped the tail once the list crossed ~54 entries — the same
  // failure that bit extractOnlyList (fixed in #521); bound to the list's
  // actual extent, not a byte budget, so the gate keeps working as the chain
  // grows. Match `name.mjs` or `name.mjs --fix` (flags before the backtick).
  const lineRe = /^\s*\d+\.\s+`([a-z0-9\-]+)\.mjs(?:[^`]*)`/;
  const names = [];
  let started = false;
  for (const line of readme.slice(marker).split('\n')) {
    const mm = line.match(lineRe);
    if (mm) { names.push(mm[1]); started = true; continue; }
    if (started) break; // first non-matching line after the list ends it
  }
  return names.length ? names : null;
}

function extractOnlyList(readme) {
  // The `--only` enumeration is inline after a mention of `--only <step>`. The
  // list is a comma-separated sequence of backtick-quoted step names. It may
  // appear inside parentheses, after a colon, or inline in prose — we accept
  // any of those as long as we can find the first long run of backticked
  // comma-separated names after the "Valid names:" prose marker (or `--only`
  // if the marker isn't present). The region runs to the end of the marker's
  // paragraph (next blank line), not a fixed char budget — a fixed window
  // silently truncated the tail as the step count grew (the list crossed 50
  // and `doc-drift`, the last name, fell off, masking real future drift).
  let idx = readme.indexOf('Valid names:');
  if (idx === -1) idx = readme.indexOf('--only');
  if (idx === -1) return null;
  const para = readme.slice(idx).search(/\n\s*\n/);
  const region = para === -1 ? readme.slice(idx) : readme.slice(idx, idx + para);
  // Match a sequence of at least 3 backticked names joined by commas.
  const run = region.match(
    /(?:`[a-z0-9\-]+`(?:\s*,\s*|\s+))+`[a-z0-9\-]+`/
  );
  if (!run) return null;
  const names = [];
  const re = /`([a-z0-9\-]+)`/g;
  let m;
  while ((m = re.exec(run[0]))) names.push(m[1]);
  return names.length ? names : null;
}

function arraysEqual(a, b) {
  if (a.length !== b.length) return false;
  for (let i = 0; i < a.length; i++) if (a[i] !== b[i]) return false;
  return true;
}

function diffArrays(expected, actual) {
  const exp = new Set(expected);
  const act = new Set(actual);
  const missing = expected.filter((x) => !act.has(x));
  const extra = actual.filter((x) => !exp.has(x));
  return { missing, extra };
}

function checkRebuildStepList() {
  const rebuildSrc = readOrNull(join(scriptsDir, 'rebuild.mjs'));
  if (!rebuildSrc) {
    push('AGENTS.md', 'warn', 'scripts/rebuild.mjs not found — skipping step-list check');
    return;
  }
  const steps = extractStepsArray(rebuildSrc);
  if (!steps) {
    push('AGENTS.md', 'warn', 'could not parse STEPS array in scripts/rebuild.mjs');
    return;
  }
  // Prefer the script-field mapping parsed out of STEPS itself; fall back to
  // the hard-coded table if the new parse returned no entries (shouldn't
  // happen, but keeps the old invariant if someone rewrites the STEPS shape).
  const expectedScripts = steps.map((n) =>
    (steps.scriptByName && steps.scriptByName.get(n)) || stepNameToScript(n)
  );

  const readme = readOrNull(join(scriptsDir, 'README.md'));
  if (!readme) return;

  // Prose step list (filenames).
  const prose = extractRebuildProseList(readme);
  if (!prose) {
    push('scripts/README.md', 'warn', 'could not find the "All-in-one verification" step list');
  } else {
    // Compare scripts, ignoring `--fix` suffix.
    const proseFull = prose.map((n) => `${n}.mjs`);
    const expectedFull = expectedScripts;
    if (!arraysEqual(proseFull, expectedFull)) {
      const { missing, extra } = diffArrays(expectedFull, proseFull);
      const bits = [];
      if (missing.length) bits.push(`missing: ${missing.join(', ')}`);
      if (extra.length)   bits.push(`extra: ${extra.join(', ')}`);
      if (!bits.length)   bits.push('order differs');
      push(
        'scripts/README.md',
        'fail',
        `step list mismatch: prose shows ${prose.length} steps, STEPS array has ${steps.length} (${bits.join('; ')})`,
        VERBOSE
          ? `prose:  ${proseFull.join(' → ')}\n        array:  ${expectedFull.join(' → ')}`
          : null,
      );
    }
  }

  // --only enumeration.
  const only = extractOnlyList(readme);
  if (!only) {
    push('scripts/README.md', 'warn', 'could not find a `--only` enumeration to check');
  } else if (!arraysEqual(only, steps)) {
    const { missing, extra } = diffArrays(steps, only);
    const bits = [];
    if (missing.length) bits.push(`missing: ${missing.join(', ')}`);
    if (extra.length)   bits.push(`extra: ${extra.join(', ')}`);
    if (!bits.length)   bits.push('order differs');
    push(
      'scripts/README.md',
      'fail',
      `--only enumeration mismatch vs STEPS array (${bits.join('; ')})`,
      VERBOSE ? `--only: ${only.join(', ')}\n        STEPS:  ${steps.join(', ')}` : null,
    );
  }

  // Also check PLAN.md's step-count prose — a common stale-doc trap.
  const plan = readOrNull(join(repoRoot, 'PLAN.md'));
  if (plan) {
    const mm = plan.match(/(\d+)-step chain/i);
    if (mm && Number(mm[1]) !== steps.length) {
      push(
        'PLAN.md',
        'warn',
        `prose says "${mm[1]}-step chain" but STEPS array has ${steps.length} steps`,
      );
    }
  }
}

function stepNameToScript(name) {
  // Map short STEPS alias → full script filename. Mirrors rebuild.mjs's STEPS
  // entries; keep in sync if rebuild.mjs grows a step.
  const map = {
    concepts:   'build-concepts-bundle.mjs',
    quizzes:    'build-quizzes-bundle.mjs',
    validate:   'validate-concepts.mjs',
    katex:      'validate-katex.mjs',
    callbacks:  'audit-callbacks.mjs',
    backlinks:  'inject-used-in-backlinks.mjs',
    'section-map': 'build-section-map.mjs',
    a11y:       'fix-a11y.mjs',
    smoke:      'smoke-test.mjs',
  };
  return map[name] || `${name}.mjs`;
}

// ─────────────────────────────────────────────────────────────────────────
// Check 5: scripts/README.md rows vs scripts/ directory.

function checkScriptsReadme() {
  const readme = readOrNull(join(scriptsDir, 'README.md'));
  if (!readme) {
    push('scripts/README.md', 'warn', 'scripts/README.md not found — skipping row check');
    return;
  }
  const mjsFiles = listScripts();

  for (const f of mjsFiles) {
    if (!readme.includes(f)) {
      push('scripts/README.md', 'warn', `row missing: ${f}`);
    }
  }

  const mentioned = new Set();
  const re = /`([a-z0-9\-]+)\.mjs`/gi;
  let m;
  while ((m = re.exec(readme))) mentioned.add(`${m[1]}.mjs`);
  const onDisk = new Set(mjsFiles);
  for (const name of mentioned) {
    if (!onDisk.has(name)) {
      push('scripts/README.md', 'fail', `references missing script: ${name}`);
    }
  }
}

// ─────────────────────────────────────────────────────────────────────────
// Check 6: corpus-snapshot numbers vs on-disk reality.

// Exported for scripts/test-doc-drift.mjs.
export function computeCorpusTruth(rootDir = repoRoot) {
  const truth = {
    topics: 0,
    sections: 0,
    capstones: 0,
    concepts: 0,
    prereqs: 0,
    crossTopic: 0,
    v1: 0,
    hard: 0,
    expert: 0,
    lackingHard: 0,
  };
  const idxPath = join(rootDir, 'concepts', 'index.json');
  const sectionsPath = join(rootDir, 'concepts', 'sections.json');
  const capstonesPath = join(rootDir, 'concepts', 'capstones.json');
  if (!existsSync(idxPath) || !existsSync(sectionsPath) || !existsSync(capstonesPath)) {
    return null;
  }
  const idx = JSON.parse(readFileSync(idxPath, 'utf8'));
  const sectionsJson = JSON.parse(readFileSync(sectionsPath, 'utf8'));
  const capstonesJson = JSON.parse(readFileSync(capstonesPath, 'utf8'));
  const topics = (idx.topics || []).map((t) => (typeof t === 'string' ? t : t.slug));
  truth.topics = topics.length;
  truth.sections = (sectionsJson.sections || []).length;
  truth.capstones = (capstonesJson.capstones || []).length;

  const ownerOf = new Map();
  const conceptsByTopic = new Map();
  for (const slug of topics) {
    const path = join(rootDir, 'concepts', `${slug}.json`);
    if (!existsSync(path)) continue;
    const j = JSON.parse(readFileSync(path, 'utf8'));
    conceptsByTopic.set(slug, j.concepts || []);
    for (const c of j.concepts || []) {
      truth.concepts++;
      if (c && c.id) ownerOf.set(c.id, slug);
      truth.prereqs += (c && Array.isArray(c.prereqs) ? c.prereqs.length : 0);
    }
  }
  for (const slug of topics) {
    for (const c of conceptsByTopic.get(slug) || []) {
      for (const p of (c && c.prereqs) || []) {
        if (ownerOf.has(p) && ownerOf.get(p) !== slug) truth.crossTopic++;
      }
    }
  }
  // Quiz tiers + lacking-hard count.
  const conceptsWithHard = new Set();
  for (const slug of topics) {
    const path = join(rootDir, 'quizzes', `${slug}.json`);
    if (!existsSync(path)) continue;
    const bank = JSON.parse(readFileSync(path, 'utf8'));
    const qs = (bank && bank.quizzes) || {};
    for (const [cid, e] of Object.entries(qs)) {
      if (!e) continue;
      truth.v1     += Array.isArray(e.questions) ? e.questions.length : 0;
      truth.hard   += Array.isArray(e.hard)      ? e.hard.length      : 0;
      truth.expert += Array.isArray(e.expert)    ? e.expert.length    : 0;
      if (Array.isArray(e.hard) && e.hard.length > 0) conceptsWithHard.add(cid);
    }
  }
  truth.lackingHard = truth.concepts - conceptsWithHard.size;
  return truth;
}

// Pure regex-matching layer. Exposed for tests so the snapshot regexes can
// be exercised against synthetic doc strings without a tmpdir corpus.
// Returns an array of { file, label, claim, expected } entries for each
// numeric drift detected. Empty array = no drift.
export function detectSnapshotDrift({ planText, readmeText, agentsText, truth }) {
  const out = [];
  const cmp = (file, label, claim, expected) => {
    if (Number(claim) !== expected) out.push({ file, label, claim, expected });
  };
  if (planText) {
    const m = planText.match(
      /(\d+) topics, (\d+) concepts, (\d+) prereq edges \((\d+) cross-topic\), (\d+) capstones/
    );
    if (m) {
      cmp('PLAN.md', 'topic count',       m[1], truth.topics);
      cmp('PLAN.md', 'concept count',     m[2], truth.concepts);
      cmp('PLAN.md', 'prereq edges',      m[3], truth.prereqs);
      cmp('PLAN.md', 'cross-topic edges', m[4], truth.crossTopic);
      cmp('PLAN.md', 'capstone count',    m[5], truth.capstones);
    }
    const tm = planText.match(/Quiz tiers: v1 = (\d+), hard = (\d+), expert = (\d+)/);
    if (tm) {
      cmp('PLAN.md', 'v1 quiz count',     tm[1], truth.v1);
      cmp('PLAN.md', 'hard quiz count',   tm[2], truth.hard);
      cmp('PLAN.md', 'expert quiz count', tm[3], truth.expert);
    }
    const lm = planText.match(/\((\d+) concepts lack hard tier\)/);
    if (lm) cmp('PLAN.md', 'concepts lacking hard tier', lm[1], truth.lackingHard);
  }
  if (readmeText) {
    const cm = readmeText.match(/(\d+) capstones/);
    if (cm) cmp('README.md', 'capstone count', cm[1], truth.capstones);
    const gm = readmeText.match(/(\d+)-concept graph/);
    if (gm) cmp('README.md', 'concept-graph size', gm[1], truth.concepts);
  }
  if (agentsText) {
    const sm = agentsText.match(/The (\d+) sections:/);
    if (sm) cmp('AGENTS.md', 'section count', sm[1], truth.sections);
  }
  return out;
}

function checkCorpusSnapshot() {
  const truth = computeCorpusTruth();
  if (!truth) {
    push('corpus', 'warn', 'concepts/{index,sections,capstones}.json missing — skipping snapshot check');
    return;
  }
  const drifts = detectSnapshotDrift({
    planText: readOrNull(join(repoRoot, 'PLAN.md')),
    readmeText: readOrNull(join(repoRoot, 'README.md')),
    agentsText: readOrNull(join(repoRoot, 'AGENTS.md')),
    truth,
  });
  for (const d of drifts) {
    push(d.file, 'fail',
      `${d.label} drift: prose says ${d.claim}, disk has ${d.expected}`);
  }
}

// ─────────────────────────────────────────────────────────────────────────
// Check 7: browser-storage keys in code vs AGENTS.md's Storage convention.
//
// AGENTS.md is the inventory of every `mvnb.*` localStorage/sessionStorage
// key; agents are told not to add keys outside it. The list rotted (six keys
// in use went unlisted), so the inventory is derived from code and gated.
// A key is a quoted string literal starting `mvnb.`; a prefix key built by
// concatenation ('mvnb.mindmap.layout.v5.' + hash) ends in '.', and AGENTS.md
// writes it with a placeholder suffix (`mvnb.mindmap.layout.v5.<hash>`).
// Comments that quote a key are scanned too — harmless when the key is real.

const STORAGE_KEY_LITERAL_RE = /['"](mvnb\.[A-Za-z0-9_.\-]+)['"]/g;
const DOC_STORAGE_KEY_RE = /`(mvnb\.[A-Za-z0-9_.\-]+)(?:<[^>`]*>)?`/g;

// Pure core, exported for scripts/test-doc-drift.mjs.
// codeFiles: [{ path, text }]. Returns { undocumented: [{ key, files }], unused: [key] }.
export function findStorageKeyDrift({ codeFiles, agentsText }) {
  const used = new Map(); // key -> Set(path)
  for (const { path, text } of codeFiles) {
    for (const m of text.matchAll(STORAGE_KEY_LITERAL_RE)) {
      if (!used.has(m[1])) used.set(m[1], new Set());
      used.get(m[1]).add(path);
    }
  }
  const documented = new Set([...agentsText.matchAll(DOC_STORAGE_KEY_RE)].map((m) => m[1]));
  const undocumented = [...used]
    .filter(([key]) => !documented.has(key))
    .map(([key, files]) => ({ key, files: [...files].sort() }))
    .sort((a, b) => a.key.localeCompare(b.key));
  const unused = [...documented].filter((key) => !used.has(key)).sort();
  return { undocumented, unused };
}

// The code that owns storage keys: the static site's js/ and pages, and the
// web-app prototype's client source (app/src; AGENTS.md lists its keys under
// "web-app prototype only"). The prototype's tests and node_modules quote
// keys without owning them, so they are not scanned.
const APP_SOURCE_RE = /\.(?:[cm]?[jt]sx?|astro)$/;

export function storageCodeFiles(root = repoRoot) {
  const files = [];
  const add = (rel) => files.push({ path: rel, text: readFileSync(join(root, rel), 'utf8') });
  for (const f of readdirSync(join(root, 'js'))) if (f.endsWith('.js')) add(`js/${f}`);
  for (const page of allPages(root)) files.push({ path: page.name, text: readFileSync(page.path, 'utf8') });
  const sectionsDir = join(root, 'sections');
  if (existsSync(sectionsDir)) {
    for (const f of readdirSync(sectionsDir)) if (f.endsWith('.html')) add(`sections/${f}`);
  }
  const appSrc = join(root, 'app', 'src');
  if (existsSync(appSrc)) {
    for (const f of readdirSync(appSrc, { recursive: true })) {
      if (APP_SOURCE_RE.test(f)) add(`app/src/${f.split(sep).join('/')}`);
    }
  }
  return files;
}

function checkStorageKeys() {
  const agentsText = readOrNull(join(repoRoot, 'AGENTS.md'));
  if (!agentsText) return; // check 2 already warns
  const { undocumented, unused } = findStorageKeyDrift({ codeFiles: storageCodeFiles(), agentsText });
  for (const { key, files } of undocumented) {
    push('storage-keys', 'fail',
      `code uses storage key "${key}" that AGENTS.md § House conventions → Storage doesn't list (${files.slice(0, 3).join(', ')}${files.length > 3 ? ', …' : ''})`);
  }
  for (const key of unused) {
    push('storage-keys', 'warn', `AGENTS.md lists storage key "${key}" but no js/, page or app/src code uses it`);
  }
}

// ─────────────────────────────────────────────────────────────────────────
// Run all checks. Guarded so test imports of computeCorpusTruth /
// detectSnapshotDrift don't fire the side effects + process.exit.

const __filename_doc_drift = fileURLToPath(import.meta.url);
if (process.argv[1] === __filename_doc_drift) {
  runMain();
}

function runMain() {
checkPlanVsGit();
checkAgentsVsScripts();
checkRebuildStepList();
checkScriptsReadme();
checkCorpusSnapshot();
checkStorageKeys();

// ─────────────────────────────────────────────────────────────────────────
// Report.

const total = findings.length;
console.log(`audit-doc-drift: ${total} issue(s)`);

if (total === 0) {
  console.log('\nOK: docs look consistent with git/scripts.');
  process.exit(0);
}

// Group by group name.
const byGroup = new Map();
for (const f of findings) {
  if (!byGroup.has(f.group)) byGroup.set(f.group, []);
  byGroup.get(f.group).push(f);
}

for (const [group, items] of byGroup) {
  console.log(`\n${group}`);
  for (const f of items) {
    const mark = f.level === 'fail' ? 'x' : '!';
    console.log(`  [${mark}] ${f.msg}`);
    if (f.detail) {
      for (const line of String(f.detail).split('\n')) {
        console.log(`        ${line}`);
      }
    }
  }
}

const gating = findings.filter((f) => f.level === 'fail');
if (gating.length > 0) {
  console.log(`\n(${gating.length} failure(s) [x] — exiting 1; [!] findings are advisory)`);
  process.exit(1);
}
console.log('\n([!] findings are advisory)');
process.exit(0);
}  // end runMain
