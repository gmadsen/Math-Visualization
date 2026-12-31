#!/usr/bin/env node
// Thin orchestrator for the full verification chain. Mirrors CI.
//
// The full step list is the `STEPS` array below — see it directly rather
// than maintaining a duplicate enumeration in this header. The chain mixes
// builders (the topic pages first), validators, injectors (in fix mode), unit
// tests and advisory audits; scripts/README.md carries the drift-gated
// enumeration and count.
//
// Streams each child's stdout/stderr through, prints a banner per step, and
// bails on the first non-zero exit.
//
// Flags:
//   --no-fix          Run injector/fixer steps in audit-only mode (drop
//                     --fix). Useful for CI-style local checks. CI itself
//                     uses --no-fix in .github/workflows/verify.yml.
//                     Guarantee: a --no-fix run never modifies a tracked
//                     file. It does write the untracked build outputs (the
//                     `output: true` steps), because later validators and
//                     page tests read them. The guarantee is enforced: the
//                     run fails if `git diff HEAD` differs between start and
//                     end, so unrelated uncommitted work is not a failure.
//   --build-outputs   Run only the `output: true` steps: build every
//                     untracked, gitignored output (topic pages, KaTeX,
//                     bundles, search index, recent-updates manifest,
//                     changelogs, coverage report) and nothing else. Used by
//                     build-site.mjs (CI's site build), the post-merge,
//                     post-checkout and post-rewrite hooks, and after a
//                     fresh clone.
//   --only <step>     Run just one step. The valid step names are the
//                     `name` fields of each entry in `STEPS` below.
//                     Running `node scripts/rebuild.mjs --only <bogus>`
//                     prints the full list.
//
// Zero dependencies.

import { spawnSync, execFileSync } from 'node:child_process';
import { createHash } from 'node:crypto';
import { dirname, join, resolve } from 'node:path';
import { fileURLToPath } from 'node:url';

const __filename = fileURLToPath(import.meta.url);
const scriptsDir = dirname(__filename);
const repoRoot = resolve(scriptsDir, '..');

const argv = process.argv.slice(2);
const NO_FIX = argv.includes('--no-fix');
const BUILD_OUTPUTS = argv.includes('--build-outputs');

let only = null;
const onlyIdx = argv.indexOf('--only');
if (onlyIdx !== -1) {
  only = argv[onlyIdx + 1];
  if (!only || only.startsWith('--')) {
    console.error('rebuild: --only requires a step name');
    process.exit(2);
  }
  if (BUILD_OUTPUTS) {
    console.error('rebuild: --only and --build-outputs are mutually exclusive');
    process.exit(2);
  }
}

// Step definitions. `name` is the --only alias; `script` is the filename
// under scripts/; `fix` is whether --fix gets appended (flipped off by --no-fix).
// `output: true` marks a builder whose files are untracked, gitignored build
// outputs: it writes in every mode (including --no-fix) and is exactly the set
// --build-outputs runs. Keep .gitignore's generated-outputs block in sync
// (the topic pages are the exception: see topicPages in lib/site-files.mjs).
// Output builders sit early so every later step that reads their files finds
// them, even on a fresh clone where none exist yet.
const STEPS = [
  // <slug>.html for every content/<slug>.json. First: the search index,
  // content-model and most validators and audits read the rendered pages.
  { name: 'pages',      script: 'build-pages.mjs',              fix: false, output: true },
  // vendor/: KaTeX, which every page loads, and JSXGraph, which pages with a
  // figure module load, copied from the pinned packages (the site makes no
  // third-party request).
  { name: 'vendor',     script: 'build-vendor.mjs',             fix: false, output: true },
  { name: 'concepts',   script: 'build-concepts-bundle.mjs',    fix: false, output: true },
  { name: 'quizzes',    script: 'build-quizzes-bundle.mjs',     fix: false, output: true },
  { name: 'widgets-bundle', script: 'build-widgets-bundle.mjs', fix: false, output: true },
  { name: 'search',     script: 'build-search-index.mjs',       fix: false, output: true },
  // home-index.js: field, topic and concept titles plus the lucky widgets,
  // the small index the home page's typeahead loads instead of the two above.
  { name: 'home-index', script: 'build-home-index.mjs',         fix: false, output: true },
  // gallery/*.js: gallery.html's hand-picked figures (widgets/gallery.json),
  // each pictured by its own widget script run on the page rendered above.
  { name: 'gallery',    script: 'build-gallery.mjs',            fix: false, output: true },
  // Section index pages are derived from concepts/sections.json + topics.html
  // cards. The script writes sections/*.html plus the home page's fields
  // index in index.html. With `fix: true` the unconditional write happens in local
  // rebuilds; --no-fix flips it to audit-only so CI fails on drift.
  { name: 'section-indexes', script: 'build-section-indexes.mjs', fix: true  },
  // Gates every per-section surface on the meta pages (sections/ files,
  // home fields index, topics.html jump bar + fallback map + headers, stale
  // pre-rename titles, lucky widgets) against sections.json — the "added a section, some page
  // silently didn't notice" class from PR #512. Runs after section-indexes
  // so freshly generated sections/*.html are what gets validated.
  { name: 'meta-pages', script: 'validate-meta-pages.mjs',       fix: false },
  // Canonical cross-page nav row on every secondary meta page (--fix
  // normalizes + rewrites the row by maximal-munch from the backlink; audit
  // mode gates drift/duplication). Writes meta-page HTML directly — these
  // aren't topic pages, so build-pages never renders them.
  { name: 'meta-nav',   script: 'inject-meta-nav.mjs',           fix: true  },
  // changelogs/<page>.js, the rows of every page's changelog footer, from
  // `git log`, so a build output rather than committed page content. Needs
  // full history to be accurate (the deploy workflow checks out with
  // fetch-depth: 0).
  { name: 'changelogs', script: 'build-changelogs.mjs',          fix: false, output: true },
  // Dates each topic by its newest changelog row, read from changelogs/, so
  // it runs after `changelogs`.
  { name: 'recent-updates', script: 'build-recent-updates.mjs',  fix: false, output: true },
  // Generate tours-data.js from tours.html for the tour-guide banner. --fix
  // writes; --no-fix audits drift (the banner data must track tours.html).
  { name: 'tours-data', script: 'build-tours-data.mjs',          fix: true  },
  { name: 'schema',     script: 'validate-schema.mjs',          fix: false },
  { name: 'widget-params', script: 'validate-widget-params.mjs', fix: false },
  { name: 'widget-renderers', script: 'test-widget-renderers.mjs', fix: false },
  { name: 'widget-hydration', script: 'test-widget-hydration.mjs', fix: false },
  { name: 'gesture-engines', script: 'test-gesture-engines.mjs', fix: false },
  { name: 'teach-patterns-unit', script: 'test-teach-patterns.mjs', fix: false },
  { name: 'multi-iife-split', script: 'test-multi-iife-split.mjs', fix: false },
  { name: 'html-walk',  script: 'test-html-walk.mjs',           fix: false },
  { name: 'json-block-writer-unit', script: 'test-json-block-writer.mjs', fix: false },
  { name: 'ajv',        script: 'test-ajv.mjs',                 fix: false },
  { name: 'doc-drift-unit', script: 'test-doc-drift.mjs',       fix: false },
  { name: 'progress-unit', script: 'test-progress.mjs',         fix: false },
  { name: 'quiz-events-unit', script: 'test-quiz-events.mjs', fix: false },
  { name: 'page-helpers-unit', script: 'test-page-helpers.mjs', fix: false },
  { name: 'page-concepts-unit', script: 'test-page-concepts.mjs', fix: false },
  { name: 'mindmap-core-unit', script: 'test-mindmap-core.mjs', fix: false },
  { name: 'home-core-unit', script: 'test-home-core.mjs',     fix: false },
  { name: 'gallery-unit', script: 'test-gallery.mjs', fix: false },
  { name: 'topics-core-unit', script: 'test-topics-core.mjs', fix: false },
  { name: 'pathway-core-unit', script: 'test-pathway-core.mjs', fix: false },
  { name: 'dropped-condition-unit', script: 'test-dropped-condition.mjs', fix: false },
  { name: 'widget-design-rules-unit', script: 'test-widget-design-rules.mjs', fix: false },
  { name: 'page-history-unit', script: 'test-page-history.mjs', fix: false },
  { name: 'maths-check-unit', script: 'test-maths-check.mjs', fix: false },
  { name: 'plan-snapshot-unit', script: 'test-inject-plan-snapshot.mjs', fix: false },
  { name: 'tour-anchors-unit', script: 'test-validate-tour-anchors.mjs', fix: false },
  { name: 'built-site-unit', script: 'test-validate-built-site.mjs', fix: false },
  { name: 'site-pages-unit', script: 'test-site-pages.mjs', fix: false },
  { name: 'static-server-unit', script: 'test-static-server.mjs', fix: false },
  { name: 'a11y-unit',  script: 'test-audit-accessibility.mjs', fix: false },
  { name: 'figure-a11y-unit', script: 'test-figure-a11y.mjs', fix: false },
  { name: 'topic-shell-unit', script: 'test-topic-shell.mjs', fix: false },
  { name: 'figure-layout-unit', script: 'test-figure-layout.mjs', fix: false },
  { name: 'plane-figures-unit', script: 'test-plane-figures.mjs', fix: false },
  { name: 'projective-line-unit', script: 'test-projective-line.mjs', fix: false },
  { name: 'mobius-coordinates-unit', script: 'test-mobius-coordinates.mjs', fix: false },
  { name: 'mobius-circles-unit', script: 'test-mobius-circles.mjs', fix: false },
  { name: 'mobius-dynamics-unit', script: 'test-mobius-dynamics.mjs', fix: false },
  { name: 'mobius-celestial-unit', script: 'test-mobius-celestial.mjs', fix: false },
  { name: 'mobius-periods-unit', script: 'test-mobius-periods.mjs', fix: false },
  { name: 'mobius-modular-unit', script: 'test-mobius-modular.mjs', fix: false },
  { name: 'mobius-three-points-unit', script: 'test-mobius-three-points.mjs', fix: false },
  { name: 'linear-plane-unit', script: 'test-linear-plane.mjs', fix: false },
  { name: 'feedback-loop-unit', script: 'test-feedback-loop.mjs', fix: false },
  { name: 'percolation-grid-unit', script: 'test-percolation-grid.mjs', fix: false },
  { name: 'percolation-curves-unit', script: 'test-percolation-curves.mjs', fix: false },
  { name: 'online-experts-unit', script: 'test-online-experts.mjs', fix: false },
  { name: 'bandit-curves-unit', script: 'test-bandit-curves.mjs', fix: false },
  { name: 'sparse-cells-unit', script: 'test-sparse-cells.mjs', fix: false },
  { name: 'sparse-charts-unit', script: 'test-sparse-charts.mjs', fix: false },
  { name: 'fluid-charts-unit', script: 'test-fluid-charts.mjs', fix: false },
  { name: 'proof-cells-unit', script: 'test-proof-cells.mjs', fix: false },
  { name: 'transcendence-cells-unit', script: 'test-transcendence-cells.mjs', fix: false },
  { name: 'transcendence-charts-unit', script: 'test-transcendence-charts.mjs', fix: false },
  { name: 'borel-cells-unit', script: 'test-borel-cells.mjs', fix: false },
  { name: 'game-cells-unit', script: 'test-game-cells.mjs', fix: false },
  { name: 'queue-cells-unit', script: 'test-queue-cells.mjs', fix: false },
  { name: 'queue-curves-unit', script: 'test-queue-curves.mjs', fix: false },
  { name: 'extreme-cells-unit', script: 'test-extreme-cells.mjs', fix: false },
  { name: 'extreme-curves-unit', script: 'test-extreme-curves.mjs', fix: false },
  { name: 'approx-curves-unit', script: 'test-approx-curves.mjs', fix: false },
  { name: 'teich-charts-unit', script: 'test-teich-charts.mjs', fix: false },
  { name: 'noise-charts-unit', script: 'test-noise-charts.mjs', fix: false },
  { name: 'growth-cells-unit', script: 'test-growth-cells.mjs', fix: false },
  { name: 'conformal-charts-unit', script: 'test-conformal-charts.mjs', fix: false },
  { name: 'kac-cells-unit', script: 'test-kac-cells.mjs', fix: false },
  { name: 'root-charts-unit', script: 'test-root-charts.mjs', fix: false },
  { name: 'digit-cells-unit', script: 'test-digit-cells.mjs', fix: false },
  { name: 'ode-charts-unit', script: 'test-ode-charts.mjs', fix: false },
  { name: 'series-cells-unit', script: 'test-series-cells.mjs', fix: false },
  { name: 'function-charts-unit', script: 'test-function-charts.mjs', fix: false },
  { name: 'hyper-cells-unit', script: 'test-hyper-cells.mjs', fix: false },
  { name: 'transform-charts-unit', script: 'test-transform-charts.mjs', fix: false },
  { name: 'shadow-cells-unit', script: 'test-shadow-cells.mjs', fix: false },
  { name: 'field-charts-unit', script: 'test-field-charts.mjs', fix: false },
  { name: 'regression-charts-unit', script: 'test-regression-charts.mjs', fix: false },
  { name: 'julia-charts-unit', script: 'test-julia-charts.mjs', fix: false },
  { name: 'real-charts-unit', script: 'test-real-charts.mjs', fix: false },
  { name: 'solid-charts-unit', script: 'test-solid-charts.mjs', fix: false },
  { name: 'germ-charts-unit', script: 'test-germ-charts.mjs', fix: false },
  { name: 'operad-charts-unit', script: 'test-operad-charts.mjs', fix: false },
  { name: 'quiver-charts-unit', script: 'test-quiver-charts.mjs', fix: false },
  { name: 'torus-charts-unit', script: 'test-torus-charts.mjs', fix: false },
  { name: 'lattice-charts-unit', script: 'test-lattice-charts.mjs', fix: false },
  { name: 'point-charts-unit', script: 'test-point-charts.mjs', fix: false },
  { name: 'borel-charts-unit', script: 'test-borel-charts.mjs', fix: false },
  { name: 'shift-charts-unit', script: 'test-shift-charts.mjs', fix: false },
  { name: 'table-charts-unit', script: 'test-table-charts.mjs', fix: false },
  { name: 'haar-charts-unit', script: 'test-haar-charts.mjs', fix: false },
  { name: 'risk-charts-unit', script: 'test-risk-charts.mjs', fix: false },
  { name: 'life-charts-unit', script: 'test-life-charts.mjs', fix: false },
  { name: 'orbit-charts-unit', script: 'test-orbit-charts.mjs', fix: false },
  { name: 'limit-charts-unit', script: 'test-limit-charts.mjs', fix: false },
  { name: 'ring-charts-unit', script: 'test-ring-charts.mjs', fix: false },
  { name: 'sequence-charts-unit', script: 'test-sequence-charts.mjs', fix: false },
  { name: 'recursion-charts-unit', script: 'test-recursion-charts.mjs', fix: false },
  { name: 'integer-charts-unit', script: 'test-integer-charts.mjs', fix: false },
  { name: 'distance-charts-unit', script: 'test-distance-charts.mjs', fix: false },
  { name: 'seminorm-charts-unit', script: 'test-seminorm-charts.mjs', fix: false },
  { name: 'hardy-charts-unit', script: 'test-hardy-charts.mjs', fix: false },
  { name: 'weigh-cells-unit', script: 'test-weigh-cells.mjs', fix: false },
  { name: 'group-cells-unit', script: 'test-group-cells.mjs', fix: false },
  { name: 'subjects-unit', script: 'test-subjects.mjs', fix: false },
  { name: 'theme-literals-unit', script: 'test-theme-literals.mjs', fix: false },
  { name: 'colour-schemes-unit', script: 'test-colour-schemes.mjs', fix: false },
  { name: 'slider-svg-2d-unit', script: 'test-slider-svg-2d.mjs', fix: false },
  { name: 'inline-links-detect-unit', script: 'test-inline-links-detect.mjs', fix: false },
  { name: 'katex-mathml-unit', script: 'test-katex-mathml.mjs', fix: false },
  { name: 'validate',   script: 'validate-concepts.mjs',        fix: false },
  { name: 'concept-latex', script: 'audit-concept-latex.mjs',   fix: false },
  // The mistakes that still typeset: unclosed or empty formulas, doubled
  // backslashes, typesetting inside <svg>. The next step renders the rest.
  { name: 'katex',      script: 'validate-katex.mjs',           fix: false },
  // Firefox rejects the MathML KaTeX writes for an operator name that is a
  // whole subscript or accent (`\lambda_{\max}`); Chromium says nothing.
  // Also fails on a formula KaTeX cannot typeset at all, which the pages
  // (throwOnError:false) draw as the command's name in red.
  // Renders every formula, quiz tiers and widget params included (~6 s).
  { name: 'katex-mathml', script: 'validate-katex-mathml.mjs',  fix: false },
  // Strict gate against regression: any inline `<div class="widget">` in
  // a topic's raw HTML beyond the grandfathered baseline fails CI. The
  // baseline lives at audits/inline-widgets-baseline.json and locks in
  // pre-existing legacy widgets so they don't keep accumulating.
  { name: 'no-inline-widgets', script: 'audit-no-inline-widgets.mjs', fix: false },
  // Theme gate: a colour literal for text, backgrounds, borders or SVG paint
  // in shared CSS, a meta page's styles or a topic's `css` renders the same
  // in all three themes (white headings on the light theme's paper). Widget
  // markup and scripts are left to the browser contrast check.
  { name: 'theme-literals', script: 'color-vars.mjs', fix: false, extraArgs: ['--gate'] },
  // callbacks --strict promotes the audit-mode WARN on unfenced asides
  // (PR #236) and the fence-mismatch finding (PR-I) into hard failures,
  // mirroring inline-links --strict above. Without --strict in CI, an
  // unfenced aside would be silently stripped on the next rebuild and
  // its cross-link lost (see silent-failure-hunter on PR #236).
  { name: 'callbacks',  script: 'audit-callbacks.mjs',          fix: true,
    extraArgs: ['--strict'] },
  { name: 'backlinks',  script: 'inject-used-in-backlinks.mjs', fix: true  },
  // js/section-map.js (section, title, prev/next per topic) feeds the
  // breadcrumb on every topic page; derived from the topics.html cards.
  { name: 'section-map', script: 'build-section-map.mjs',       fix: true  },
  { name: 'index-stats', script: 'inject-index-stats.mjs',      fix: true  },
  { name: 'plan-snapshot', script: 'inject-plan-snapshot.mjs',  fix: true  },
  { name: 'a11y',       script: 'fix-a11y.mjs',                 fix: true  },
  // inline-links runs BEFORE rerender so its JSON-aware --fix writes
  // land in content/<topic>.json; rerender then renders the pages to
  // match. --strict (always passed) makes --no-fix mode (CI) exit
  // nonzero on any leftover candidate or stale data-concept-id wrap,
  // turning the audit into a real gate.
  { name: 'inline-links', script: 'audit-inline-links.mjs',     fix: true, extraArgs: ['--strict'] },
  // The fixers above write content JSON, so in fix mode the pages are
  // rendered again here, before smoke and topic-jsdom check them; otherwise
  // a fixer's edit would be checked only on the next rebuild. In --no-fix
  // mode nothing edited the JSON, and --check makes this a second, separate
  // render that must match the first byte for byte: CI's proof that
  // rendering is deterministic.
  { name: 'rerender',   script: 'build-pages.mjs',              fix: false,
    extraArgs: NO_FIX ? ['--check'] : [] },
  { name: 'smoke',      script: 'smoke-test.mjs',               fix: false },
  // Tour-stop deep links resolve against topic-page section ids, which are
  // rendered from content/*.json, so this runs after rerender: earlier, in
  // fix mode, a fixer's JSON edit dropping a tour-linked id would pass
  // against the page rendered before it.
  { name: 'tour-anchors', script: 'validate-tour-anchors.mjs',  fix: false },
  { name: 'topic-jsdom', script: 'test-topic-jsdom.mjs',        fix: false },
  // Writes audits/coverage-stats.md (nothing reads it back; docs link to it).
  { name: 'stats',      script: 'stats-coverage.mjs',           fix: false, output: true },
  // Writes audits/subject-coverage.md: areas of mathematics no topic covers.
  { name: 'subjects',   script: 'stats-subjects.mjs',           fix: false, output: true },
  { name: 'notation',   script: 'audit-notation.mjs',           fix: false },
  { name: 'draft-cards', script: 'audit-draft-index-cards.mjs', fix: false },
  { name: 'slug-titles', script: 'audit-slug-flavored-titles.mjs', fix: false },
  { name: 'starter',    script: 'audit-starter-concepts.mjs',   fix: false },
  // Low-usage advisory audits — always exit 0; surface quality gaps that
  // aren't blockers (concepts without worked examples, quiz questions whose
  // wording drifts from the concept blurb). Wired in PR #102 to make the
  // signal visible on every rebuild instead of relying on out-of-band runs.
  { name: 'worked-examples', script: 'audit-worked-examples.mjs',         fix: false },
  { name: 'blurb-question',  script: 'audit-blurb-question-alignment.mjs', fix: false },
  { name: 'hint-leakage',    script: 'audit-hint-leakage.mjs',             fix: false },
  // CI gate (PR #126 follow-up): widget-interactivity audit is normally
  // advisory, but the baseline file `audits/static-widgets-baseline.json`
  // captures today's per-page static count and `--strict` fails if any
  // page's count grows. This catches regressions like PR #125's bodyScript
  // bug where 13 widgets shipped inert until human review.
  //
  // Strict in BOTH local fix-mode and --no-fix CI mode — that's intentional.
  // The point is to catch regressions on the developer's machine before
  // they push. After deliberately landing a static widget (genuine SVG
  // illustration), run `node scripts/audit-widget-interactivity.mjs
  // --update-baseline` to refresh; the script previews per-page bumps and
  // gates ≥2 increases behind --force so this can't silently absorb a real
  // regression.
  { name: 'widget-interactivity', script: 'audit-widget-interactivity.mjs',
    fix: false, extraArgs: ['--strict'] },
  // CI gate: CLASS A + CLASS C math-rendering leaks. CLASS A is a raw `<letter`
  // inside a `$…$` / `$$…$$` / `\(…\)` / `\[…\]` span, which the HTML tokenizer
  // reads as a start-tag and swallows following prose (reader-visible content
  // loss). CLASS C is `$…$` or a `\command` inside an SVG `<text>` node, which
  // KaTeX cannot typeset — the reader sees raw LaTeX source. The corpus was
  // swept to zero on both across PRs #392–#399; --strict fails if either
  // reappears. Strict in BOTH fix and --no-fix mode so a regression is caught
  // on the developer's machine before push (mirrors the widget-interactivity
  // gate above). Fix a CLASS A hit with `node scripts/audit-math-rendering-
  // leaks.mjs --fix` (rewrites `&lt;` in prose / `\lt ` in quiz+concept JSON);
  // CLASS C has no auto-fix — Unicode-ize the SVG `<text>` by hand.
  { name: 'math-leaks', script: 'audit-math-rendering-leaks.mjs',
    fix: false, extraArgs: ['--strict'] },
  // Explanations and hints name an answer option by its content: the page shows
  // no option numbers or letters.
  { name: 'quiz-references-unit', script: 'test-validate-quiz-references.mjs', fix: false },
  { name: 'quiz-references', script: 'validate-quiz-references.mjs', fix: false },
  { name: 'doc-drift',  script: 'audit-doc-drift.mjs',          fix: false },
];

if (only) {
  const match = STEPS.find((s) => s.name === only);
  if (!match) {
    console.error(`rebuild: unknown --only step "${only}".`);
    console.error(`         valid: ${STEPS.map((s) => s.name).join(', ')}`);
    process.exit(2);
  }
}

function banner(n, total, step) {
  const args = step.fix && !NO_FIX ? ' --fix' : '';
  const line = `[${n}/${total}] ${step.script}${args}`;
  const bar = '─'.repeat(Math.min(line.length, 72));
  console.log(`\n${bar}\n${line}\n${bar}`);
}

function runStep(n, total, step) {
  banner(n, total, step);
  const args = [join(scriptsDir, step.script)];
  if (step.fix && !NO_FIX) args.push('--fix');
  if (step.extraArgs) args.push(...step.extraArgs);
  const r = spawnSync(process.execPath, args, {
    cwd: repoRoot,
    stdio: 'inherit',
  });
  if (r.error) {
    console.error(`rebuild: failed to spawn ${step.script}: ${r.error.message}`);
    process.exit(1);
  }
  if (typeof r.status === 'number' && r.status !== 0) {
    console.error(`\nrebuild: ${step.script} exited with status ${r.status}. Stopping.`);
    process.exit(r.status);
  }
  if (r.signal) {
    console.error(`\nrebuild: ${step.script} killed by signal ${r.signal}. Stopping.`);
    process.exit(1);
  }
}

// Fingerprint of every tracked file's content relative to HEAD (staged and
// unstaged), plus the list of dirty paths for the error message. Untracked
// files — the build outputs — don't appear in either.
function trackedState() {
  const git = (...args) => execFileSync('git', args, { cwd: repoRoot, encoding: 'utf8', maxBuffer: 1 << 30 });
  return {
    hash: createHash('sha256').update(git('diff', 'HEAD', '--binary', '--no-ext-diff')).digest('hex'),
    dirty: new Set(git('diff', 'HEAD', '--name-only', '--no-ext-diff').split('\n').filter(Boolean)),
  };
}

const toRun = only ? STEPS.filter((s) => s.name === only)
  : BUILD_OUTPUTS ? STEPS.filter((s) => s.output)
  : STEPS;

const before = NO_FIX ? trackedState() : null;

console.log(`rebuild: running ${toRun.length} step(s)` +
  `${NO_FIX ? ' (no-fix mode)' : ''}${BUILD_OUTPUTS ? ' (build outputs only)' : ''}`);

let i = 0;
for (const step of toRun) {
  i++;
  runStep(i, toRun.length, step);
}

if (before) {
  const after = trackedState();
  if (after.hash !== before.hash) {
    const changed = [...after.dirty].filter((f) => !before.dirty.has(f));
    console.error('\nrebuild: --no-fix modified tracked files; it must only write untracked build outputs.');
    if (changed.length) for (const f of changed) console.error(`  ${f}`);
    else console.error('  (files that were already modified before the run were rewritten)');
    console.error('  If a step now writes a generated file, mark it `output: true` and gitignore');
    console.error('  the file; otherwise make the step write only under --fix.');
    process.exit(1);
  }
}

console.log('\nrebuild: all steps passed.');
process.exit(0);
