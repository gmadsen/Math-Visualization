# scripts/

Node-based helpers for the notebook. All scripts are vanilla ESM (`.mjs`), Node ≥ 20. Run from the repo root. Runtime of the shipped site depends on **zero** of these, and `scripts/` is not served. npm deps live in `scripts/package.json`: `ajv`, `ajv-formats`, `node-html-parser` for the build, and dev dependencies `jsdom`, `playwright` and `katex` (pinned to the version the pages load) for tests.

## One CLI, many tools

[`scripts/cli.mjs`](./cli.mjs) is a single entry point that routes to any script by its filename-as-space-separated-command. The individual `.mjs` files remain directly callable; the CLI is an ergonomic front door.

```bash
node scripts/cli.mjs                          # list all commands
node scripts/cli.mjs rebuild --no-fix         # → scripts/rebuild.mjs
node scripts/cli.mjs audit backlinks          # → scripts/audit-backlinks.mjs
node scripts/cli.mjs validate concepts        # → scripts/validate-concepts.mjs
node scripts/cli.mjs inject index-stats --fix # → scripts/inject-index-stats.mjs
node scripts/cli.mjs render topic category-theory > /tmp/out.html
```

Longest-prefix match, so multi-word names work either `inject used-in-backlinks` or `inject used in backlinks`. Trailing args after the script name get passed through unchanged.

## Orchestration

[`rebuild.mjs`](./rebuild.mjs) runs the full chain (step list below). `--no-fix` is CI's content gate: fixers run audit-only, and the run fails if any tracked file changed. `--build-outputs` runs only the steps that write the untracked, gitignored build outputs (`output: true` in `STEPS`): the topic pages, KaTeX in `vendor/katex/`, then the bundles, indexes and changelogs — what a fresh clone needs, and what the `post-merge` / `post-checkout` / `post-rewrite` hooks in `.githooks/` run after a pull, branch switch or rebase that changed their sources (a few seconds). `--only <step>` runs one step. It invokes the individual scripts directly (not through `cli.mjs`) so no CLI dependency is forced on CI.

[`build-site.mjs`](./build-site.mjs) `<outDir>` builds the deployable site: `rebuild.mjs --build-outputs`, then the Astro build in `app/` (`npm run build` there, on the Node running `build-site`), then copies the served files into a fresh directory outside the repo and runs `validate-built-site.mjs` on it. Every topic page comes from the Astro build (maths typeset at build time), with what only the app produces (`_astro/`, `record.html`, `status.json` saying the service is absent, and the lab page `lab-island-pullback.html`: `category-theory` with one widget rebuilt as a React island, linked from nowhere); everything else, the home page included, from the repository (tracked files minus `scripts/`, `app/`, `service/`, dot-paths, `CLAUDE.md` and `compose.yaml`, plus the build outputs): one producer per file. The topic pages `build-pages.mjs` renders into `build/pages/` are the validators' input and a local preview, not served. It needs Node 22 or later and `npm ci` in `app/`, and says so before doing anything without them; and it fails, naming the file, on a topic with no Astro page, an app copy of a shared file (`app/public/`, for the app on its own) whose bytes differ from the repository's, or anything else `app/dist` holds that the site would drop. `.github/workflows/site.yml` runs it on every PR and push, browser-tests the result and uploads that directory as the Pages artifact (deployed on `main`). The rebuild chain needs neither `app/` nor Node 22.

## Builders (derived files)

Outputs marked *(untracked)* are gitignored build outputs, never committed.

| Script | What it does |
|---|---|
| [`build-pages.mjs`](./build-pages.mjs) | `content/<slug>.json` → `build/pages/<slug>.html` *(gitignored)*, every topic page, through `lib/render-doc.mjs`; rewrites only pages whose bytes changed, fails naming any topic that does not render, and removes a rendered page whose content file is gone. Also removes a topic page left at the repository root by an older checkout: only an untracked root `<slug>.html` for a current `content/<slug>.json` that is a rendered page, never anything else. `--check` renders again and fails on any difference: `rebuild.mjs --no-fix`'s determinism check. |
| [`build-vendor.mjs`](./build-vendor.mjs) | The pinned libraries in `scripts/node_modules` → `vendor/` *(untracked)*: KaTeX to `vendor/katex/` (`katex.min.css`, `katex.min.js`, `contrib/auto-render.min.js` and the whole `fonts/` directory), which every page loads, and JSXGraph's ES-module build to `vendor/jsxgraph/jsxgraphcore.mjs` (with its `LICENSE.MIT`), which pages with a figure module load, and the parts of Three.js our figures use, packed by esbuild into `vendor/three/three.mjs` (with its `LICENSE`), which pages with a figure in space load (the site makes no third-party request). Fails if an installed package is not the exact version `scripts/package.json` pins, the one place each version lives. |
| [`build-concepts-bundle.mjs`](./build-concepts-bundle.mjs) | `concepts/*.json` → `concepts/bundle.js`, the whole graph, and `concepts/pages/<topic>.js`, the part one topic page loads *(untracked)*, for `file://` use. |
| [`build-quizzes-bundle.mjs`](./build-quizzes-bundle.mjs) | `quizzes/<topic>.json` → `quizzes/<topic>.js` *(untracked)*, one per topic; each topic page loads only its own. |
| [`build-widgets-bundle.mjs`](./build-widgets-bundle.mjs) | `widgets/<slug>/schema.json` → `widgets/bundle.js` *(untracked;* registry snapshot for `file://` consumers, React POC, stats). |
| [`build-search-index.mjs`](./build-search-index.mjs) | Topics + sections + concepts → `search-index.json`, and quiz questions → `search-questions.json`, which `search.html` loads only once the reader types *(both untracked)*. |
| [`build-home-index.mjs`](./build-home-index.mjs) | Field, topic and concept titles with page and anchor, plus `concepts/lucky-widgets.json` → `home-index.js` *(untracked, ~90 KB)*, the small index the home page's typeahead and "Show me something to play with" button load instead of the full-text index or the concept graph. Pure builder in `lib/home-index.mjs`. |
| [`build-gallery.mjs`](./build-gallery.mjs) | The hand-picked figures in `widgets/gallery.json` → `gallery/start.js` and `gallery/<field>.js` *(untracked, ~1.1 MB in 14 files; a view loads one or two)*, what `gallery.html` shows. Each picture is drawn by the widget's own script, run on its rendered page in jsdom (`lib/figure-snapshot.mjs`), so it follows the figure. Drawn pictures are kept in `build/gallery-cache.json` until the page or a shared widget script changes. Fails on an entry that no longer exists or draws no SVG. |
| [`build-section-indexes.mjs`](./build-section-indexes.mjs) | Generate `sections/<slug>.html` per field, a redirect to `topics.html#<section id>` for old links, and the home page's fields index (name, topic count, colour; each links to `topics.html#<section id>`) in `index.html`. |
| [`build-changelogs.mjs`](./build-changelogs.mjs) | `git log` → `changelogs/<page>.js` *(untracked)*, one per topic and per meta page that loads one: the page's changelog rows (the commits that changed what a reader of the page can read, plus its creation, newest first; `lib/page-history.mjs`), rendered as the `<details class="changelog">` footer by `js/changelog.js`. |
| [`build-recent-updates.mjs`](./build-recent-updates.mjs) | `changelogs/<topic>.js` → `recent-updates.js` + `.json` mirror *(untracked)* for the home page's "Recently updated" rail: each topic dated by its newest changelog row. Runs after `build-changelogs`; reads no git itself. |
| [`build-tours-data.mjs`](./build-tours-data.mjs) | `tours.html` → `tours-data.js` (`window.MV_TOURS`): the machine-readable tour→stops structure `js/tour-banner.js` consumes. `--fix` writes; default audits drift (CI gate). Stop titles keep `$…$` KaTeX. |
| [`reorder-section-cards.mjs`](./reorder-section-cards.mjs) | One-shot home-page card-ordering pass (pedagogical sequence within each section). Idempotent; safe to re-run. |
| [`render-topic.mjs`](./render-topic.mjs) | `content/<topic>.json` → stdout HTML (the `lib/topic-shell.mjs` page template around the sections; resolves widget slugs via registry), the same bytes `build-pages.mjs` writes. |
| [`build-section-map.mjs`](./build-section-map.mjs) | `topics.html` section/card order → `js/section-map.js` (`window.__MV_SECTION_MAP`) for the topic-page breadcrumb. `--fix` writes; default audits drift. |
| [`read-prose.mjs`](./read-prose.mjs) | `content/<topic>.json` → stdout prose-only view, with widget bodies and `<script>` blocks stripped to single-line `[widget]` / `[quiz: id]` markers. Optional second arg scopes to one concept's section. Quality-pass tooling for cross-topic notation/style/blurb passes. |
| [`new-topic.mjs`](./new-topic.mjs) | Scaffold a new topic: `content/<slug>.json` (rendered to the untracked `<slug>.html`) + concepts/ + quizzes/ + `concepts/index.json` and `sections.json` entries + index card + README bullet. |
| [`new-concept.mjs`](./new-concept.mjs) | Scaffold a new concept inside an existing topic — appends to `concepts/<topic>.json`, stubs a quiz bank entry, inserts a new section block in `content/<topic>.json`. The HTML side is regenerated by the next rebuild. |
| [`new-widget.mjs`](./new-widget.mjs) | Scaffold a new `widgets/<slug>/` directory with schema + renderer + README stubs; `--force` overwrites, flags pre-fill the `meta` block. |
| [`migrate-inline-widgets-typea.mjs`](./migrate-inline-widgets-typea.mjs) | One-shot: convert raw `<div class="widget">` markup buried in `raw` blocks of `content/<topic>.json` into registry-driven `widget` + `widget-script` blocks under per-widget verbatim slugs. Idempotent on already-migrated topics. Used once for the inline-widget zero-baseline sweep across 9 topics; retained for the rare future hand-edit that re-inlines a widget. |
| [`migrate-inline-widgets-typeb.mjs`](./migrate-inline-widgets-typeb.mjs) | One-shot: convert structured `type:"widget"` blocks (and their paired `widget-script` blocks) lacking a `slug` field into registry-driven slugs. Companion to `migrate-inline-widgets-typea.mjs`; ran once across 4 topics for the zero-baseline sweep. |
| [`fixup-verbatim-widget-meta.mjs`](./fixup-verbatim-widget-meta.mjs) | One-shot: re-derive `meta.{family,dimension,gesture,role}` and the title/hint description on the 77 verbatim slugs minted by `migrate-inline-widgets-{typea,typeb}.mjs`, using the heuristics in `lib/widget-meta-heuristics.mjs`. Adds `x-artifact: true` to opaque body fields and a uniform `widgetId` pattern. Ran once during PR #70 review-comment cleanup. |
| [`migrate-to-slider-svg-2d.mjs`](./migrate-to-slider-svg-2d.mjs) | Per-topic migration: rewrite `widgets/<verbatim-slug>/` blocks following the standard slider+SVG+readout chrome into the shared `slider-svg-2d` slug with typed `controls`/`svg`/`readout` params (controls: slider/button/span/select/numinput). Parses the verbatim `bodyMarkup`, verifies byte-identity against the new renderer's output before saving (`--normalize` relaxes byte-identity to provably-invisible deltas for the canonical layout). Run once per topic (e.g. `node scripts/migrate-to-slider-svg-2d.mjs spectral-theory spec-frd spec-lap …`), then delete the now-unused `widgets/<verbatim-slug>/` directories. |
| [`migrate-to-button-stepper.mjs`](./migrate-to-button-stepper.mjs) | Per-topic migration: rewrite verbatim "buttons + SVG + readout" slugs onto the shared `button-stepper` renderer. STRICT byte-identity guard (markup AND `leadSep+script`); `--normalize` relaxes only to provably-invisible deltas (synthesized wrapper id, class-first readout reorder). Relocates the script's leading separator into a raw block before the (possibly non-adjacent) `widget-script` block. |
| [`migrate-to-clickable-diagram.mjs`](./migrate-to-clickable-diagram.mjs) | Per-topic migration: rewrite verbatim "controls + SVG + readout" (and no-controls "click-on-svg") slugs onto the shared `clickable-diagram` renderer's `svg-diagram` variant — header + svg attrs + optional controls row (`controlsLiteral`) + optional readout (`outputId`/`readoutContent`) reconstructed, the bespoke script body carried verbatim (`scriptBodyLiteral`). STRICT byte-identity guard (markup AND `leadSep+script`); relocates the script's leading separator into a raw block before the `widget-script` block. |
| [`package-offline.mjs`](./package-offline.mjs) | Produce `math-viz-notebook.zip` for workshops: the built site plus `serve.sh`. `--site <dir>` packages a site `build-site.mjs` already built. |

## One-shot repair tools

| Script | What it does |
|---|---|
| [`repair-widget-scripts.mjs`](./repair-widget-scripts.mjs) | Splits `<script>` tags out of monolithic `raw` blocks in `content/*.json` into proper `widget-script` blocks with `forWidget` linkage, by DOM-id reference matching. Bail-out safe: only splits scripts that reference exactly one widget's ids. Preserves byte-identity. Never touches HTML; never re-extracts. |

## Injectors / fixers (mutate content JSON or meta-page HTML idempotently)

**Convention:** every `inject-*.mjs` defaults to **audit mode** (no writes) and writes only when invoked with `--fix`. Audit mode reports what would change and exits 0 unless the audit is gating; `--fix` writes changes idempotently. New inject scripts should follow this pattern so the rebuild chain's `fix:true` step entry can simply append `--fix` per the orchestrator's CI vs fix-mode flag.

| Script | What it does |
|---|---|
| [`inject-used-in-backlinks.mjs`](./inject-used-in-backlinks.mjs) | Reverse-direction `<aside class="related">` on each concept section. `--fix` writes. |
| [`inject-index-stats.mjs`](./inject-index-stats.mjs) | Keep the topic/concept counts in the home page's opening sentence (`index.html` `p.lede`) live. |
| [`inject-plan-snapshot.mjs`](./inject-plan-snapshot.mjs) | Auto-refresh PLAN.md's "Corpus snapshot" numeric fields (topics/concepts/capstones, widgets, quiz tiers, named-section sizes, verbatim slug count) from source-of-truth JSON. Audit mode exits 1 on drift, 2 on `SCHEMA DRIFT` (regex no longer matches PLAN.md prose, or a sanity-check guard fired). `--fix` rewrites. Wired into rebuild; companion test in `test-inject-plan-snapshot.mjs`. |
| [`fix-a11y.mjs`](./fix-a11y.mjs) | Backfill widget-figure names (`role` + `aria-label` via `lib/figure-a11y.mjs`) in hand-written markup + `<label for=>` wiring. |
| [`color-vars.mjs`](./color-vars.mjs) | Audit (default, exits 1 on hits) + `--fix` rewrite for hex in paint attrs; `--fix --pattern '<regex>'` also covers hex inside `<style>` blocks. `--gate` is the rebuild step `theme-literals`: fails on any colour literal (hex, `rgb()`, `hsl()`, named) used for text, backgrounds, borders or SVG paint in `css/*.css` (not `print.css`), meta-page `<style>` blocks and `style=""` attributes (root non-topic pages and `sections/`), and each `content/<topic>.json` `css` field — such a literal renders the same in all three themes. Allowed by design (rules in `lib/theme-literals.mjs`): token blocks (`:root`, any `data-theme` or `data-scheme` selector), `@media print`, shadows / filters / masks, and black `rgba()` scrims at ≥ 0.3 alpha. In widget markup and scripts (topic content, `widgets/`, `js/widget-*.js`) it fails only on a copy of a dark-palette value (`#2a3242`, `rgba(255,216,102,0.18)`), which always has a token form; the browser theme check covers the text other literals make unreadable. |

## Validators (gate CI; non-zero on failure)

| Script | What it checks |
|---|---|
| [`validate-concepts.mjs`](./validate-concepts.mjs) | Concept graph: duplicate ids, broken prereqs, cycles, missing fields, `concepts/index.json` ↔ `concepts/sections.json` coverage. |
| [`audit-concept-latex.mjs`](./audit-concept-latex.mjs) | Concept-data sanity: every `\foo` / `^{...}` / `_{...}` in concept titles + blurbs (incl. `concepts/capstones.json`) is enclosed in `$…$`, `$$…$$`, `\(…\)`, or `\[…\]`. Catches authoring mistakes before they leak into nav strips, the pathway's route, or its goal picker. |
| [`validate-schema.mjs`](./validate-schema.mjs) | `concepts/*.json`, `quizzes/*.json` and `content/*.json` against `schemas/*.json` via AJV 2020-12. |
| [`validate-quiz-references.mjs`](./validate-quiz-references.mjs) | Quiz explanations, hints and choices that point at an option by a number or letter the page does not show, name the wrong step of a proof, or show a cut-off hint or a TeX space outside maths. |
| [`validate-meta-pages.mjs`](./validate-meta-pages.mjs) | Meta pages stay in sync with `concepts/sections.json`: every section has its `sections/<slug>.html` (slugified *title*, mirrors `build-section-indexes.mjs`), a `topics.html#<id>` link in the home page's fields index, a `topics.html` field link (`#<id>`, exact title, accent class) and `.sec` header; no orphan files in `sections/`; no stale pre-rename section titles (`'Foundations'`/`'Algebra'`) used as JS keys/fallbacks on any meta page; every `topics.html` topic card's level badge matches `concepts/index.json` → `levels` (no badge for `standard`); every `concepts/lucky-widgets.json` entry names a registered topic whose page has a `.widget` with that id; no hand-written page but `widgets.html` shows the reader a note to maintainers (file names, build commands, editing instructions; design principle P7). The "added a section, some page silently didn't notice" gate from PR #512. |
| [`inject-meta-nav.mjs`](./inject-meta-nav.mjs) | Every hand-written page at the root carries the topic pages' top bar (`renderSiteBar` from `lib/topic-shell.mjs`), rewritten in place under `--fix`; its in-page `#` anchors are kept for the contents rail. Also checks each page loads the shared stylesheets and scripts the bar needs (`css/topic.css`, `css/page.css`, `js/breadcrumb.js`, `js/display-prefs.js`, …) and fails on a root page that is neither a topic page nor listed in it. |
| [`validate-tour-anchors.mjs`](./validate-tour-anchors.mjs) | Gates every internal `./<page>.html#<anchor>` link in `tours.html` (stop links + bridge cross-refs + footnotes): the page must exist and, when an anchor is present, some `id="<anchor>"` must exist on it. Topic pages regenerate from JSON, so a renamed section id silently strands a tour stop at the top of the page (the `L-functions#elliptic` rot the PLAN cited). Pure core (`findUnresolvedLinks`) exported for the unit test. |
| [`validate-built-site.mjs`](./validate-built-site.mjs) | `<siteDir>`: gates an assembled site (the `build-site.mjs` output). Every build output in `.gitignore`'s generated-outputs block, and the rendered page of every `content/<slug>.json`, exists and is non-empty; every root/`sections/` page's local `<script src>`, `<link href>`, relative `<a href>` and Astro island URL resolves in the tree, and so does every import of the module scripts they load, followed from module to module; no external script or stylesheet is allowed (the site makes no third-party request; KaTeX's files are among the build outputs); `status.json` must say the service is absent. Needs no `node_modules`. |
| [`validate-widget-params.mjs`](./validate-widget-params.mjs) | `slug`-bearing widget blocks in `content/*.json` validate against `widgets/<slug>/schema.json`. |
| [`test-widget-renderers.mjs`](./test-widget-renderers.mjs) | Unit tests (built-in `node:test`) for every widget slug: schema sanity, renderMarkup/renderScript purity, every content/ instance renders non-empty markup containing its widgetId. |
| [`test-widget-hydration.mjs`](./test-widget-hydration.mjs) | jsdom-backed hydration test: for every widget that has a `js/widget-<slug>.js` runtime library, boots the lib, runs the rendered `<script>`, and asserts the host div ends up with ≥1 child element (no script errors). Per-instance fixtures from `content/*.json` + `widgets/<slug>/example.json`. |
| [`test-gesture-engines.mjs`](./test-gesture-engines.mjs) | Interaction tests for the self-contained gesture engines, which have no `js/widget-*.js` library and so are skipped by the hydration test. Two tiers: the seven multi-home engines (draggable-points-2d, graph-edit-2d, vector-field-flow-2d, sketch-curve-2d, xy-parameter-pad, animated-svg-2d, surface-3d) get gesture drivers — every `content/*.json` instance boots in jsdom with the canonical page helpers + a **non-identity affine** getScreenCTM/createSVGPoint polyfill (catches missing-`.inverse()` bugs), synthetic pointer events drive the gesture, and an observable state change is asserted; the remaining ~23 engines get per-instance boot tests. A guard fails when a self-contained engine adopted by ≥2 topics is in neither tier. |
| [`test-teach-patterns.mjs`](./test-teach-patterns.mjs) | Unit tests, in jsdom, for the teaching-pattern runtimes: `js/widget-teach.js` (`MVTeach` commit / targets / boundary / contrast / choices), `js/widget-finsets.js` (`MVFinSets` editable finite-set figures) and the faded-worked-example `ask` steps of `js/widget-proof-scrubber.js`. |
| [`validate-katex.mjs`](./validate-katex.mjs) | The KaTeX mistakes that still typeset, in every string of `lib/math-strings.mjs`: unclosed or orphaned delimiters, empty formulas, a doubled backslash before a letter (a JSON double-escape); and `renderMathInElement` aimed at an `<svg>`, which KaTeX skips, in content scripts and widget renderers. Everything KaTeX itself rejects is the next row's. |
| [`validate-katex-mathml.mjs`](./validate-katex-mathml.mjs) | Renders every formula (`lib/math-strings.mjs`: page markup, widget params, every quiz tier, blurbs) with the pinned KaTeX and the macros it is typeset with (the page's; none for quiz strings, as `js/quiz.js` renders them), and fails on a formula KaTeX cannot typeset (an undefined command such as `\dddot` renders on the page as its name in red, not as a `.katex-error` badge) and on MathML with the wrong number of children, naming file, formula and rewrite, or with an element still inside a token element (`<mi>`, `<mo>`, …) after `lib/mathml-tokens.mjs`'s rewrite, which an HTML parser would move out of MathML in a page typeset at build time. Firefox logs such markup as an error and Chromium does not; the cause is a KaTeX bug with an operator name as a whole subscript, superscript or accent (`\lambda_{\max}` → `\lambda_{\mathrm{max}}`). Core in `lib/katex-mathml.mjs` and `lib/mathml-tokens.mjs`; unit test `test-katex-mathml.mjs`. |
| [`test-katex-mathml.mjs`](./test-katex-mathml.mjs) | Unit test for `lib/katex-mathml.mjs` and `lib/mathml-tokens.mjs`: the parse errors and operator-name cases it flags, the forms it passes, each KaTeX construct that nests an element in a token element (rewritten so a spec-compliant parser keeps it MathML; ordinary formulas unchanged byte for byte), and that the walk reaches widget params, expert quiz tiers and entity-escaped formulas. |
| [`audit-no-inline-widgets.mjs`](./audit-no-inline-widgets.mjs) | Strict gate against regression: counts `<div class="widget">` in `content/*.json` raw blocks and fails CI if any topic exceeds its baseline (`audits/inline-widgets-baseline.json`). New widgets MUST be authored as registry-typed `widget` + `widget-script` blocks referencing `widgets/<slug>/`. The baseline grandfathers 48 pre-existing legacy widgets across 9 topics; entries can drop as those are migrated. Pass `--fix` to rewrite the baseline to the live state (use sparingly, with a code-review explanation). |
| [`smoke-test.mjs`](./smoke-test.mjs) | Per-page scaffolding: sidebar, nav, quiz wiring, anchors, changelog loader, callback/backlink invariants. |
| [`test-topic-jsdom.mjs`](./test-topic-jsdom.mjs) | jsdom DOM-execution boot per topic page: inlines local scripts, drops the KaTeX scripts and stubs their globals + browser-only globals, runs the page, asserts no script errors and that sidetoc / widgets / quiz headers actually populated. Filter via `--only <slug,…>` or `TOPIC_JSDOM_ONLY`. |
| [`test-json-block-writer.mjs`](./test-json-block-writer.mjs) | Unit tests for `lib/json-block-writer.mjs` (the JSON-source-of-truth equivalent of `lib/html-injector.mjs`). Round-trip neutrality, fence upsert/strip idempotency, position resolution (`before-quiz`/`after-quiz`/`before-section-end`/`after-fence:<other>`). |
| [`test-multi-iife-split.mjs`](./test-multi-iife-split.mjs) | Unit tests for `splitMultiIife()` in `repair-widget-scripts.mjs` — string/comment/brace state-machine across 13 fixture cases (single, two-clean, banner, nested-string, nested-template, comments, empty-body, unterminated string, opener-without-close, no-semi, Crockford, named, async/arrow, escaped quotes). |
| [`test-html-walk.mjs`](./test-html-walk.mjs) | Unit tests for `lib/html-walk.mjs` and the parser-fallback helpers in `lib/audit-utils.mjs` (`parseTopicHtmlSafe`, `recoverDroppedNodes`). Synthetic + corpus-regression coverage of the two known-fragile sections. Also `sectionNestingError`. |
| [`test-ajv.mjs`](./test-ajv.mjs) | Unit tests for `lib/ajv.mjs:makeAjv()` — defaults, caller overrides (spread order), `addFormats` interop, end-to-end compile/validate. |
| [`audit-doc-drift.mjs`](./audit-doc-drift.mjs) | `PLAN.md` / `AGENTS.md` / this `README.md` vs on-disk reality. Fails (`[x]`) on a doc naming a missing script, a step list or `--only` list out of step with `rebuild.mjs`'s `STEPS`, corpus-count drift, and an `mvnb.*` storage key used in `js/`, a page or the web-app prototype's `app/src` but not listed in `AGENTS.md`; `[!]` findings (a script without a catalog row, a possibly-shipped PLAN bullet) are advisory. Final rebuild step. |
| [`test-doc-drift.mjs`](./test-doc-drift.mjs) | Unit tests for `audit-doc-drift.mjs:computeCorpusTruth()` (synthetic concepts/+quizzes/ tree, all 10 truth fields) `detectSnapshotDrift()` (regex-matching layer; clean / fully-drifted / partial / no-snapshot-line cases), `extractRebuildProseList()`, `findStorageKeyDrift()` (unlisted / prefix / unused storage keys), `storageCodeFiles()` (which files own storage keys), and the exit code: forks the audit on fixture trees (`MV_REPO_ROOT`) and requires every `[x]` finding — stale step list, stale `--only` list, missing script — to exit 1 and `[!]`-only output to exit 0. |
| [`test-progress.mjs`](./test-progress.mjs) | Unit tests for `js/progress.js` loaded under a localStorage stub: `masteredSet()` membership across every historical storage shape (legacy `true`/`{at}`/`{}`, tiered `{v1,hard,expert}`, `{hard:true}` without a v1 key), tier filtering, default-arg, Set-ness, and agreement with `isMastered()` per id (the equivalence the six migrated meta pages rely on). |
| [`test-quiz-events.mjs`](./test-quiz-events.mjs) | Unit tests, in jsdom, for the `mv:outcome` events `js/quiz.js` publishes (`widgets/README.md` § "Outcome events"): one `quiz-answer` per graded check with its concept, tier and position; one `mastery` per tier newly mastered, after the last answer; silence for an empty check, a re-asserted tier and mastery written straight to `MVProgress`; a throwing listener does not stop grading. |
| [`test-validate-quiz-references.mjs`](./test-validate-quiz-references.mjs) | Unit tests for `validate-quiz-references.mjs:problemsIn()`: the references it flags in each question type, and the lists, ideals and labels of a question's own that it passes. |
| [`test-page-helpers.mjs`](./test-page-helpers.mjs) | Unit tests for `js/page-helpers.js` in jsdom with the pinned KaTeX auto-render: `setMathHTML()` leaves TeX in place before KaTeX loads (for the template's page-wide pass), typesets it with the page's `MVKatexMacros` once loaded, keeps surrounding HTML, and replaces rather than appends; plus a load check of the other helpers. |
| [`test-home-core.mjs`](./test-home-core.mjs) | Unit tests for the home page's logic: the titles-index builder (`lib/home-index.mjs`) and `js/home-core.js` — topics-then-concepts typeahead ranking (obvious hits first on the live index, no raw TeX in any display title), next steps from mastery, and a lucky pick that never repeats the last one. |
| [`test-gallery.mjs`](./test-gallery.mjs) | Unit tests for the figures page's build: the rules for `widgets/gallery.json` and the files made from it (`lib/gallery.mjs`), and the pictures (`lib/figure-snapshot.mjs`): prefixed ids, a topic's own css kept, the same picture every run. |
| [`test-topics-core.mjs`](./test-topics-core.mjs) | Unit tests for `js/topics-core.js`, the logic behind `topics.html`: grouping a field's topics by level (and, on the live corpus, no level group much over fifteen), the filter's matching across fields, progress counts and their words, and which field opens first. |
| [`test-pathway-core.mjs`](./test-pathway-core.mjs) | Unit tests for `js/pathway-core.js`, the logic behind `pathway.html`: the route to a goal in study order grouped by topic (prerequisites respected even when topics interleave), the next concept to study, which topics open so the route fits, the goal a visit opens on, and the Markdown the page copies. |
| [`test-dropped-condition.mjs`](./test-dropped-condition.mjs) | "Drop one condition" on `counterexamples.html` (`dropped-charts`, `dropped-region`), no browser: which intervals, regions and exponents break a theorem against computations of their own, the goals over all states, labels inside the frame, and the static forms in the page (`--write` renews them). |
| [`test-page-concepts.mjs`](./test-page-concepts.mjs) | Unit tests for `lib/page-concepts.mjs`, the part of the concept graph a topic page loads, and a check that every page's "Builds on" / "Leads to" lines are the same from it as from the whole graph. |
| [`test-mindmap-core.mjs`](./test-mindmap-core.mjs) | Unit tests for `js/mindmap-core.js`, the DOM-free logic behind `mindmap.html`: ranked concept search (including the obvious hit first on the live concept graph), camera fit and zoom-about-a-point, the section → topic → concept label tiers, prerequisite closure, the portrait quarter-turn and its inverse, title TeX to plain text for SVG labels, the outlier-trimmed section box, and the field and topic discs (spread apart, links counted between groups, names beside their disc). |
| [`test-widget-design-rules.mjs`](./test-widget-design-rules.mjs) | Unit tests for `lib/widget-design-rules.mjs`, the pure rules behind `audit-widget-design.mjs`: untypeset-maths patterns against TeX hits and prose non-hits, shouted capitals, hint cues, readout change statistics, frame cut-offs (invisible, clipped, `<defs>` and background elements never count; long curves and patterns cropped by the frame are allowed; HTML and canvas labels judged like SVG ones, an unclipped HTML label reported as spilling) and per-widget rule failures. |
| [`test-page-history.mjs`](./test-page-history.mjs) | Unit tests for `lib/page-history.mjs`: readable text on synthetic before/after pages (widget markup moved into a registry block, fenced and unfenced "See also"/"Used in" asides, aria-label and script-only edits, new prose, a quiz question, a fix below `MIN_CHANGED_WORDS`, the three historical page shapes reading alike, section-wise comparison falling back when a script straddles a section); `changelogCommits()` / `datingCommit()`; `parseGitLog()`; and `readPageHistories()` end to end on a throwaway git repo (HTML-era creation, rows, dating) and its depth-1 clone (one row, the tip), and across the cut-over on another (untracking the page is no change; a content-only edit is measured on today's render; content re-plumbing and a template-only commit are not changes; a blob that no longer renders is measured on its JSON text, with a warning). |
| [`test-maths-check.mjs`](./test-maths-check.mjs) | Unit tests for `maths-check.mjs` on throwaway git repositories: states read from trailers and branches, and only one of two sessions claiming a page gets it. |
| [`test-validate-tour-anchors.mjs`](./test-validate-tour-anchors.mjs) | Unit tests for `validate-tour-anchors.mjs`. Drives the pure core (`findUnresolvedLinks`) with synthetic tours markup + a stub id-resolver, so the failure paths (missing file, missing anchor, dedupe, external-link skip) are verified — CI only ever sees the live, clean `tours.html`. |
| [`test-site-pages.mjs`](./test-site-pages.mjs) | Unit tests for the page helpers in `lib/site-files.mjs` on a temporary fixture repo: topics come from `content/`, their pages live in `build/pages/`, hand-written pages are the root `*.html`, `allPages` lists both in name order, and a missing rendered page is an error naming it and `rebuild.mjs --build-outputs`. |
| [`test-static-server.mjs`](./test-static-server.mjs) | Unit tests for `lib/static-server.mjs` on temporary fixture trees: a checkout's `build/pages/` topic pages are served and listed at the root beside its own files (only `*.html`, never under a subdirectory); a built site is served and listed as it is. |
| [`test-validate-built-site.mjs`](./test-validate-built-site.mjs) | Unit tests for `validate-built-site.mjs`: synthetic pages for each reference kind (missing targets, disallowed external URLs, other KaTeX versions, root-absolute paths, inline-script false positives, island URLs) plus temporary fixture sites for missing/empty build outputs, a missing topic page, a module import that does not resolve, and the app variant's `status.json`. |
| [`test-inject-plan-snapshot.mjs`](./test-inject-plan-snapshot.mjs) | Unit tests for `inject-plan-snapshot.mjs`. Forks the real script with `MV_REPO_ROOT` pointing at tmpdir fixtures; covers in-sync exit 0, drift exit 1, fix-mode round-trip, three `SCHEMA DRIFT` exit-2 paths (missing verbatim-renderer, malformed capstones, zero-widget sanity gate), and the anchored-regex isolation against prose decoys elsewhere in PLAN.md. |
| [`test-theme-literals.mjs`](./test-theme-literals.mjs) | Unit tests for `lib/theme-literals.mjs` (the `color-vars --gate` rules): what is flagged (paint properties, `var()` fallbacks, literal custom properties outside token blocks, dark-palette values copied into widget code) and what is allowed (token blocks, shadows, print, scrims, `url(#…)`). |
| [`test-colour-schemes.mjs`](./test-colour-schemes.mjs) | Unit test for `css/colour-schemes.css` (the Display menu's Colours): reads the default palette, the light theme and every scheme from the stylesheets and checks, per scheme in dark and light, every text/background token pair (4.5:1 for body text, 3:1 otherwise), that each accent stays in the hue band of its name (prose says "the yellow curve"), that a scheme sets only existing tokens, and that the colour-blind scheme separates its accents better than the default under simulated protan, deutan and tritan vision. The default is held to the hue-band and blue-bluer-than-cyan rules; its contrast pairs are reported, not failed. `--report` prints every ratio. |
| [`test-figure-a11y.mjs`](./test-figure-a11y.mjs) | Unit tests for `lib/figure-a11y.mjs`: name from root `<title>` / widget title, role `img` vs `group`, TeX flattening, idempotence. |
| [`test-topic-shell.mjs`](./test-topic-shell.mjs) | For every topic: the page shell's pieces (`renderDocPage()`: head contents, body section, body parts, the pieces the Astro build in `app/` writes into its own `<head>` and `<body>`) reassemble to exactly the page `renderDoc()` writes, and the `katex` option moves KaTeX and changes nothing else. |
| [`test-figure-layout.mjs`](./test-figure-layout.mjs) | The figure modules' pure parts, no browser: tick steps, clipping and label placement in `js/figures/layout.mjs`, the mean value theorem's mathematics and readout, and every label of `w-mvt` inside the frame and clear of other labels, tick numbers and lines for every reachable a and each function, at the page's size and a phone's. |
| [`test-plane-figures.mjs`](./test-plane-figures.mjs) | The figures drawn on planes, no browser: the arithmetic and grid of `js/figures/plane-scene.mjs`, pixels and points of a plane, and the opening picture of every figure in the pages' scene files, whole and inside its frame at the page's size and a phone's. |
| [`test-projective-line.mjs`](./test-projective-line.mjs) | The complex projective line under the Möbius figures (`js/figures/projective-line.mjs`), no browser: the map of one triple to another (exact infinity, collisions, near collisions), the cross-ratio, the fourth point it forces, computed without the map, and the images of lines, drawn by one formula from small circles to straight lines. |
| [`test-mobius-coordinates.mjs`](./test-mobius-coordinates.mjs) | The coordinate figures of the Möbius chapter (`w-lines`, `w-order`, `w-tangent`), no browser: a matrix against its fraction (scaling, infinity, determinant zero), two maps in both orders against the matrix product, every vector of a given slope, typed numbers, and labels in frame and apart. |
| [`test-mobius-circles.mjs`](./test-mobius-circles.mjs) | The circle figures of the Möbius chapter (`w-sphere`, `w-invert`), no browser: the shadow's equation against rays from the north pole, the line case exactly at the pole, the image of a circle under 1/z against its points, the verdict against the picture, and names in frame and apart. |
| [`test-mobius-celestial.mjs`](./test-mobius-celestial.mjs) | The moving-observer figure of the Möbius chapter (`w-sky`), no browser: a boost on light-like four-vectors against the same boost as a determinant-1 matrix over several headings and the poles, its fixed points and factors, the verdict against the picture, and names in frame and apart. |
| [`test-mobius-dynamics.mjs`](./test-mobius-dynamics.mjs) | The repeated-map figure of the Möbius chapter (`w-orbit`), no browser: iterates against matrix powers, fixed points against direct application wherever they are moved, their factors against a measured derivative, the kind of map, each map's answer against its stepped orbit, and names in frame and apart. |
| [`test-mobius-periods.mjs`](./test-mobius-periods.mjs) | The period figures of the Möbius chapter (`w-period`, `w-torus`), no browser: q under steps of 1 and i, each guess on the grid, representatives and seams on skew lattices checked against the Weierstrass functions, the gluing, and labels in frame and apart. |
| [`test-mobius-modular.mjs`](./test-mobius-modular.mjs) | The modular figures of the Möbius chapter (`w-modular`, `w-weight`), no browser: S and T, reduction to the standard domain, the tiles, E4, E6, Δ and j against special values, lattice sums and one another, both figures' verdicts and readouts, and labels in frame and apart. |
| [`test-mobius-three-points.mjs`](./test-mobius-three-points.mjs) | The `w-rigid` figure's scene, no browser: each example's answer, the verdict on a guess against the picture, the readout before and after the check, collisions, and its labels inside the frame and apart in every sampled state. |
| [`test-linear-plane.mjs`](./test-linear-plane.mjs) | The linear algebra page's plane figures (`linear-plane`), no browser: kernel, kept lines, singular directions, bases and projection on random matrices, that each goal can be met with the handles and the impossible ones never are, the readouts before a check, and labels inside the frame and apart in sampled states. |
| [`test-feedback-loop.mjs`](./test-feedback-loop.mjs) | The feedback control page's figures (`feedback-loop`), no browser: solutions, poles, reachable states, outputs, frequency response, turns of the Nyquist curve and Lyapunov rates against direct computation, that each goal can be met with the controls and the impossible ones never are, and labels inside the frame and apart in sampled states. |
| [`test-percolation-grid.mjs`](./test-percolation-grid.mjs) | The percolation page's grids and random graph (`percolation-grid`), no browser: clusters, crossings, circuits and duality against direct search, monotone samples, that each goal can be met and the impossible ones never are. |
| [`test-percolation-curves.mjs`](./test-percolation-curves.mjs) | The percolation page's charts (`percolation-curves`), no browser: path counts, the tree's fixed point and the table of crossing probabilities against direct computation, goals, and labels inside the frame and apart. |
| [`test-online-experts.mjs`](./test-online-experts.mjs) | The online learning page's boards (`online-experts`), no browser: follow-the-leader, halving and Hedge against their bounds for every sequence, that a pull lowers an arm's bound, goals, and the keyboard's reach. |
| [`test-bandit-curves.mjs`](./test-bandit-curves.mjs) | The online learning page's charts (`bandit-curves`), no browser: the game's value, the regret of explore-then-commit against simulation, the race, the weighted estimate, goals, and labels inside the frame and apart. |
| [`test-sparse-cells.mjs`](./test-sparse-cells.mjs) | The compressed sensing page's boards (`sparse-cells`), no browser: which coins, kernel shapes and frequencies tell sparse vectors apart, against direct computation, goals, and the keyboard's reach. |
| [`test-sparse-charts.mjs`](./test-sparse-charts.mjs) | The compressed sensing page's charts (`sparse-charts`), no browser: the point of least norm, coherence, the recovery table, soft thresholding, goals, and labels inside the frame and apart. |
| [`test-fluid-charts.mjs`](./test-fluid-charts.mjs) | The fluid dynamics page's charts (`fluid-charts`), no browser: each velocity and vorticity formula against the equation it solves, circulation as a line integral, goals, and labels inside the frame and apart. |
| [`test-proof-cells.mjs`](./test-proof-cells.mjs) | The proof theory page's boards (`proof-cells`), no browser: the sequent rules against truth tables, the copies of a lemma, the hydra's ordinals, goals, and the keyboard's way through the buttons. |
| [`test-transcendence-cells.mjs`](./test-transcendence-cells.mjs) | The transcendence page's boards (`transcendence-cells`), no browser: the exact root test over every polynomial a reader can build, the marks of the nine numbers, goals, and the keyboard's way through the buttons. |
| [`test-transcendence-charts.mjs`](./test-transcendence-charts.mjs) | The transcendence page's charts (`transcendence-charts`), no browser: the distances of fractions and Hermite's integers with exact arithmetic, the bound against the integrals, goals, and labels in frame and apart. |
| [`test-borel-cells.mjs`](./test-borel-cells.mjs) | The descriptive set theory page's boards (`borel-cells`), no browser: every set a reader can code against its meaning, the points left after a derivative, the winner of all 256 games, goals, and the keyboard's way through the buttons. |
| [`test-game-cells.mjs`](./test-game-cells.mjs) | The combinatorial games page's boards (`game-cells`), no browser: lost numbers, Nim, values, dominoes and stalks against a direct search of the games, goals, and the keyboard's way through the buttons. |
| [`test-queue-cells.mjs`](./test-queue-cells.mjs) | The queueing theory page's boards (`queue-cells`), no browser: the waits against a server run minute by minute, Little's law, the best orders of four jobs, goals, and the keyboard's way through the buttons. |
| [`test-queue-curves.mjs`](./test-queue-curves.mjs) | The queueing theory page's charts (`queue-curves`), no browser: the mean waits against the balance equations and a long simulated run, goals, and labels in frame and apart. |
| [`test-extreme-cells.mjs`](./test-extreme-cells.mjs) | The extreme value theory page's boards (`extreme-cells`), no browser: the records over all orders of six values, clusters against a walk through the days, goals, and the keyboard's way through the buttons. |
| [`test-extreme-curves.mjs`](./test-extreme-curves.mjs) | The extreme value theory page's charts (`extreme-curves`), no browser: the law of a maximum against random samples, max-stability, the chance of a flood, goals, and labels in frame and apart. |
| [`test-approx-curves.mjs`](./test-approx-curves.mjs) | The approximation theory page's charts (`approx-curves`), no browser: Bernstein polynomials against direct sums, interpolation, the best nodes and the best line by search, goals, and labels in frame and apart. |
| [`test-teich-charts.mjs`](./test-teich-charts.mjs) | The Teichmüller theory page's charts (`teich-charts`), no browser: shortest vectors by search, dilatation against the image of a circle, lengths on the torus with a cusp, goals, and labels in frame and apart. |
| [`test-noise-charts.mjs`](./test-noise-charts.mjs) | The stochastic PDE page's charts (`noise-charts`), no browser: averages of noise on all grids, variances against their limits and direct sums, goals, and labels in frame and apart. |
| [`test-growth-cells.mjs`](./test-growth-cells.mjs) | The stochastic PDE page's growing surface (`growth-cells`), no browser: every surface and its number of blocks, goals, and the keyboard's way through the valleys. |
| [`test-conformal-charts.mjs`](./test-conformal-charts.mjs) | The conformal field theory page's charts (`conformal-charts`), no browser: the cylinder as an image of the plane, correlations of four spins in every order, energies on a ring, goals, and labels in frame and apart. |
| [`test-kac-cells.mjs`](./test-kac-cells.mjs) | The conformal field theory page's boards (`kac-cells`), no browser: the tables of weights, products against the S matrix, goals, and the keyboard's way through the cells. |
| [`test-root-charts.mjs`](./test-root-charts.mjs) | The perfectoid spaces page's charts (`root-charts`), no browser: valuations of the fields with roots of 2, the different from the derivative of the equation, goals, and labels in frame and apart. |
| [`test-digit-cells.mjs`](./test-digit-cells.mjs) | The perfectoid spaces page's boards (`digit-cells`), no browser: sums with and without carrying, all 5-adic numbers with five digits and the limits of their powers, goals, and the keyboard's way through the digits. |
| [`test-ode-charts.mjs`](./test-ode-charts.mjs) | The differential equations page's charts (`ode-charts`), no browser: solutions against their equations, Picard steps, resonance against a numerical run, zeros, goals, and labels in frame and apart. |
| [`test-series-cells.mjs`](./test-series-cells.mjs) | The differential equations page's board (`series-cells`), no browser: every state against Hermite's equation, goals, and the keyboard's way through the buttons. |
| [`test-function-charts.mjs`](./test-function-charts.mjs) | The special functions page's charts (`function-charts`), no browser: Gamma, Legendre and Bessel values, areas and two-point rules against sums, goals, and labels in frame and apart. |
| [`test-hyper-cells.mjs`](./test-hyper-cells.mjs) | The special functions page's board (`hyper-cells`), no browser: every state against the hypergeometric equation, named functions against their series, goals, and the keyboard's way through the buttons. |
| [`test-transform-charts.mjs`](./test-transform-charts.mjs) | The integral transforms page's charts (`transform-charts`), no browser: areas, steps and errors against numerical integrals, goals, and labels in frame and apart. |
| [`test-shadow-cells.mjs`](./test-shadow-cells.mjs) | The integral transforms page's board (`shadow-cells`), no browser: all 512 pictures and their sums, goals, and the keyboard's way through the cells. |
| [`test-field-charts.mjs`](./test-field-charts.mjs) | The electromagnetism page's charts (`field-charts`), no browser: flux, polarisation, invariants and field lines against direct calculations, goals, and labels in frame and apart. |
| [`test-regression-charts.mjs`](./test-regression-charts.mjs) | The linear models page's charts (`regression-charts`), no browser: fits, leverages, sums of squares and errors against direct calculations, goals, and labels in frame and apart. |
| [`test-weigh-cells.mjs`](./test-weigh-cells.mjs) | The linear models page's board (`weigh-cells`), no browser: all plans for four weighings and their variances, goals, and the keyboard's way through the cells. |
| [`test-hardy-charts.mjs`](./test-hardy-charts.mjs) | The Hardy spaces page's charts (`hardy-charts`), no browser: means on circles, turns of a Blaschke product, coefficients of an inverse, products of distances, goals, and curves in frame. |
| [`test-seminorm-charts.mjs`](./test-seminorm-charts.mjs) | The topological vector spaces page's charts (`seminorm-charts`), no browser: the gauge of a disc, derivatives of waves, averages of unit vectors, polars, goals, and curves in frame. |
| [`test-distance-charts.mjs`](./test-distance-charts.mjs) | The metric geometry page's charts (`distance-charts`), no browser: triangles in surfaces of constant curvature, shortest paths on cones, thin triangles, discs that cover a circle, goals, and curves in frame. |
| [`test-integer-charts.mjs`](./test-integer-charts.mjs) | The probabilistic number theory page's charts (`integer-charts`), no browser: pairs by greatest common divisors, prime factors by division, Dickman's function, first digits from exact powers, goals, and curves in frame. |
| [`test-recursion-charts.mjs`](./test-recursion-charts.mjs) | The difference and functional equations page's charts (`recursion-charts`), no browser: terms from powers of roots, the gamma function from its integral, the invariant of Lyness, additive graphs, goals, and curves in frame. |
| [`test-sequence-charts.mjs`](./test-sequence-charts.mjs) | The spectral sequences page's charts (`sequence-charts`), no browser: pages from their definition, lens spaces, loop spaces, the Adams table against known orders, goals, and curves in frame. |
| [`test-ring-charts.mjs`](./test-ring-charts.mjs) | The noncommutative rings page's charts (`ring-charts`), no browser: squares of matrices, products of blocks, the ordered form on powers, words by listing them, goals, and curves in frame. |
| [`test-limit-charts.mjs`](./test-limit-charts.mjs) | The asymptotic methods page's charts (`limit-charts`), no browser: a divergent series against a continued fraction, Laplace's formula against sums, the spiral against a finer sum, the layer against its equation, goals, and labels in frame. |
| [`test-orbit-charts.mjs`](./test-orbit-charts.mjs) | The arithmetic dynamics page's charts (`orbit-charts`), no browser: finite orbits against a search with exact fractions, orbits modulo m, canonical heights, parities against remainders modulo powers of 2, goals, and labels in frame. |
| [`test-life-charts.mjs`](./test-life-charts.mjs) | The survival analysis page's charts (`life-charts`), no browser: hazards against differences of the survival function, the Kaplan–Meier estimate by handing over weights, the log-rank numbers, mixtures of hazards, goals, and labels in frame. |
| [`test-risk-charts.mjs`](./test-risk-charts.mjs) | The statistical decision theory page's charts (`risk-charts`), no browser: risks by summation and by simulation, the best rules by search, error probabilities by a recursion, goals, and labels in frame and apart. |
| [`test-haar-charts.mjs`](./test-haar-charts.mjs) | The locally compact groups page's charts (`haar-charts`), no browser: invariant measures by integration, Fourier supports and borders of finite sets, goals, and labels in frame and apart. |
| [`test-table-charts.mjs`](./test-table-charts.mjs) | The universal algebra page's charts (`table-charts`), no browser: laws, congruences, lattices and generated functions against known facts, goals, and labels in frame and apart. |
| [`test-shift-charts.mjs`](./test-shift-charts.mjs) | The symbolic dynamics page's charts (`shift-charts`), no browser: closed walks, words, binary digits and cellular automata against brute-force counts, goals, and labels in frame and apart. |
| [`test-borel-charts.mjs`](./test-borel-charts.mjs) | The linear algebraic groups page's charts (`borel-charts`), no browser: kept lines, orbits, flags and root systems against known facts, goals, and labels in frame and apart. |
| [`test-point-charts.mjs`](./test-point-charts.mjs) | The discrete geometry page's charts (`point-charts`), no browser: lines, convex quadrilaterals, unit distances and the coloured plane against known facts, goals, and labels in frame and apart. |
| [`test-lattice-charts.mjs`](./test-lattice-charts.mjs) | The geometry of numbers page's charts (`lattice-charts`), no browser: ellipses, bases, densities and the moving lattice against known facts, goals, and labels in frame and apart. |
| [`test-torus-charts.mjs`](./test-torus-charts.mjs) | The noncommutative geometry page's charts (`torus-charts`), no browser: orbits, the bands of the butterfly, slopes and frequencies against known facts, goals, and labels in frame and apart. |
| [`test-quiver-charts.mjs`](./test-quiver-charts.mjs) | The quiver representations page's charts (`quiver-charts`), no browser: bars and ranks, the Tits form, maps and extensions and the cross-ratio against known facts, goals, and labels in frame and apart. |
| [`test-operad-charts.mjs`](./test-operad-charts.mjs) | The operads page's charts (`operad-charts`), no browser: the pentagon of trees, the discs and the series of partners against known facts, goals, and labels in frame and apart. |
| [`test-germ-charts.mjs`](./test-germ-charts.mjs) | The singularity theory page's charts (`germ-charts`), no browser: levels, Milnor numbers, the ball, the caustic and the monodromy against known facts, goals, and labels in frame and apart. |
| [`test-solid-charts.mjs`](./test-solid-charts.mjs) | The elasticity page's charts (`solid-charts`), no browser: stresses, the buckled column, the hole and the balloon against known facts, goals, and labels in frame and apart. |
| [`test-real-charts.mjs`](./test-real-charts.mjs) | The real algebraic geometry page's charts (`real-charts`), no browser: root counts, certificates and ovals against known facts, goals, and labels in frame and apart. |
| [`test-julia-charts.mjs`](./test-julia-charts.mjs) | The complex dynamics page's charts (`julia-charts`), no browser: orbits, cycles and basins against known facts, goals, and labels in frame and apart. |
| [`test-group-cells.mjs`](./test-group-cells.mjs) | The permutation groups page's boards (`group-cells`), no browser: the sizes of the four groups, blocks, goals, and the keyboard's way through the buttons. |
| [`test-subjects.mjs`](./test-subjects.mjs) | Unit tests for `lib/subjects.mjs`: unknown and missing subject codes, counts, and areas without a topic. |
| [`test-audit-accessibility.mjs`](./test-audit-accessibility.mjs) | Unit tests for `audit-accessibility.mjs:checkSvgViewbox()` and `checkSvgLabeling()` (widget figures need a name on the element) — bare-svg violation, viewBox skip, tiny-icon skip, `<defs>`/thumb skip, `<script>`/`<pre>`/comment skip, mixed, unbalanced-`<script>` boundary. |
| [`test-slider-svg-2d.mjs`](./test-slider-svg-2d.mjs) | Unit tests for `widgets/slider-svg-2d/index.mjs` — renderer output shape, SVG `<title>` HTML-escaping, readout suffix invariant, plus a coupling assertion that `'bodyScript' ∈ XSS_LINT_SKIP_KEYS` in `validate-widget-params.mjs` so a future rename of the allowlist constant can't silently break every migrated slider widget. |
| [`test-inline-links-detect.mjs`](./test-inline-links-detect.mjs) | Unit tests for `lib/inline-links-detect.mjs` (extracted from `audit-inline-links.mjs` so the algorithm is testable against a synthetic vocabulary). Headline check: `isWritable`-dedupe interaction — when the first match in document order lands on widget bytes, detection must skip past it WITHOUT consuming the per-page dedupe slot (the regression PR #227 fixed). Plus self-link / existing-link / blocklist / escAttr / stripAutoLinks / buildAnchorHtml / makeIsWritable property checks. |
| [`audit-starter-concepts.mjs`](./audit-starter-concepts.mjs) | Advisory audit: lists concepts with empty `prereqs` outside the foundation/prereq topic set (`naive-set-theory`, `algebra`, `real-analysis`, `complex-analysis`, `point-set-topology`, `algebraic-topology`, `projective-plane`) plus new-arc concepts whose prereqs all stay intra-topic. Both signal incomplete cross-topic upstream wiring. Always exits 0. |
| [`audit-callbacks.mjs`](./audit-callbacks.mjs) | Cross-topic prereqs surface as `<aside class="callback">`. |
| [`audit-history-links.mjs`](./audit-history-links.mjs) | Advisory audit for the cross-link map between `history.html` and the technical corpus. Reports broken anchors, dead slugs, and topic pages with zero inbound from history. Output → `audits/history-link-coverage.md`. Always exits 0. |
| [`audit-slug-flavored-titles.mjs`](./audit-slug-flavored-titles.mjs) | Detects `<title>` / `<h1>` that look slug-derived (e.g. "Algebraic de rham cohomology"). Heuristic + curated whitelist; exits 1 on any hit. |

## Advisory audits (exit 0; write to `audits/`)

| Script | What it reports |
|---|---|
| [`stats-coverage.mjs`](./stats-coverage.mjs) | Per-subject/per-topic/per-concept widget + quiz counts + coverage gaps. Writes `audits/coverage-stats.md` *(untracked)*. |
| [`stats-subjects.mjs`](./stats-subjects.mjs) | What of mathematics the notebook covers: topics per class of the Mathematics Subject Classification and the areas without a topic, from `concepts/subjects.json`. Writes `audits/subject-coverage.md` *(untracked)*. |
| [`audit-graph-health.mjs`](./audit-graph-health.mjs) | Concept-graph atomicity / multi-topic / implicit-prereq diagnostic plus a per-topic 🟢/🟡/🔴 scorecard. Writes `audits/graph-health.tsv` + `audits/graph-health-summary.md`. |
| [`audit-stale-blurbs.mjs`](./audit-stale-blurbs.mjs) | Blurb-drift: LENGTH / MATCH / RECALL / OFFPAGE / DUP. |
| [`maths-check.mjs`](./maths-check.mjs) | Which pages' mathematics has been checked against textbooks: unchecked, in progress, checked, or changed since, read from git (the `Maths-checked:` commit trailer and `maths/<slug>` branches). `claim <slug>` takes a page, and exits 1 if another session has it. Process: the `maths-check` skill. |
| [`audit-blurb-question-alignment.mjs`](./audit-blurb-question-alignment.mjs) | Quiz questions not probing their concept's blurb. |
| [`audit-hint-leakage.mjs`](./audit-hint-leakage.mjs) | "Leaky" quiz hints — keyword fingerprints, paraphrase of explain, derivation walks, count leaks, matching enumeration, ordering recipes. |
| [`audit-worked-examples.mjs`](./audit-worked-examples.mjs) | Concepts missing a `**Worked example:**` block. |
| [`audit-cross-topic-prereqs.mjs`](./audit-cross-topic-prereqs.mjs) | Suggested cross-topic prereq edges from prose/quiz co-mentions. |
| [`audit-inline-links.mjs`](./audit-inline-links.mjs) | Unlinked concept-title mentions. `--fix` wraps first per *page* (JSON-aware; writes to `content/<topic>.json` raw blocks for JSON-sourced pages, HTML for hand-authored pages). `--strict` is the CI-gate form: exits nonzero on leftover candidates or stale `data-concept-id` wraps. Honors `audits/inline-links-blocklist.json` per-page suppressions. |
| [`audit-backlinks.mjs`](./audit-backlinks.mjs) | Backlink structure ("Used in" distribution: dead-ends, hubs, orphaned hubs) + coupling-depth scoring per (concept, consumer) pair. |
| [`audit-notation.mjs`](./audit-notation.mjs) | KaTeX macro / notation consistency. |
| [`audit-math-rendering-leaks.mjs`](./audit-math-rendering-leaks.mjs) | Math-rendering hazards the structural validators miss: CLASS A — raw `<letter` inside `$…$` (HTML tag-open → swallows prose, reader-visible content loss); CLASS B — `renderMathInElement()` lacking a single-`$` delimiter (silent no-op, advisory); CLASS C — LaTeX inside SVG `<text>` (can't render, reader sees raw source). Scans CLASS A prose + CLASS B inline scripts across **every** top-level `*.html` (topics + `index`/`pathway`/`updates`/capstone-story pages), CLASS B also across the shared `js/*.js` runtime, plus CLASS A in quiz banks + concept/capstone title+blurb; CLASS C is topic-scoped. Also flags fields whose unbalanced delimiters could leave the CLASS A scan incomplete (advisory). `--strict` exits 1 on any CLASS A **or** CLASS C hit — both are reader-visible bugs swept to zero across PRs #392–#399, so the gate locks them in (CLASS B stays advisory); `--write` dumps `audits/math-rendering-leaks.md`. |
| [`audit-widget-interactivity.mjs`](./audit-widget-interactivity.mjs) | Static vs. interactive widget classifier. |
| [`audit-accessibility.mjs`](./audit-accessibility.mjs) | Heading order, SVG a11y + `viewBox`, form wiring, color-only prose, viewport, `<html lang>`. |
| [`audit-canvas-stub.mjs`](./audit-canvas-stub.mjs) | Cross-checks canvas 2D method calls in the corpus against the explicit stub list in `test-topic-jsdom.mjs`. Flags any methods that would silently hit the Proxy noop fallback at runtime — boot test passes, but a `undefined` return from an unstubbed method can break a real widget. |
| [`audit-widget-runtime.mjs`](./audit-widget-runtime.mjs) | jsdom runtime audit: loads each topic, exercises every widget's sliders/buttons/selects, and reports interaction errors, empty widgets, control throws, and inert controls. Catches the class of bug where widget code throws on certain user actions but boots cleanly. Always exits 0 (advisory). |
| [`audit-draft-index-cards.mjs`](./audit-draft-index-cards.mjs) | Flags `topics.html` cards still in `new-topic.mjs` placeholder state — literal "draft" text in thumb SVG, placeholder `.desc`, or unfilled TODO comment. Advisory; gates nothing. |

## Browser tests and offline

The browser tests are not in the rebuild chain. They need `(cd scripts && npx playwright install firefox chromium)` once and the build outputs on disk; they serve the tree from a local static server and need no network: the site ships KaTeX in `vendor/katex/`, and `lib/block-external.mjs` blocks and reports any other request. `visual-snapshot.mjs` runs in Chromium unless given `--browser firefox` (it compares a tree against itself, or against another renderer's output, in one engine), and `audit-widget-design.mjs` in Chromium only (it applies geometric rules, so it does not depend on the reader's browser).

| Script | What it does |
|---|---|
| [`test-browser-smoke.mjs`](./test-browser-smoke.mjs) | Real headless Firefox (the reader's browser; `--browser chromium` for Chromium plus the 390 px phone check, which Playwright's Firefox cannot emulate) over a curated sample of pages: no page/console errors or failed/external requests, KaTeX and sidetoc rendered, no malformed MathML in the settled page (Firefox's "Invalid markup" message for maths laid out while the page was still arriving is not counted), widgets driven with real mouse input, quizzes answered and mastery checked across a reload. Topic pages must also show a populated changelog. Every page also gets the theme check: it fails on any text `lib/contrast-check.mjs` finds unreadable, in the dark theme as loaded and after being switched in place to light and to high-contrast, with no exemptions (sampled pages are checked at load and again after their interactions, and at load in every colour scheme of `css/colour-schemes.css`, dark and light). `--all-pages` adds every other served page (topic pages get the KaTeX / raw-TeX / sidetoc / changelog checks, hand-written pages the frame check: shared top bar, Charis SIL body, no horizontal overflow, a populated rail where there is one; other pages are load-only); `--only a,b` runs just those pages, any served page; `--shard k/n` runs every n-th page of the chosen set, so n runs with k = 1 to n test each page once (CI's four Firefox machines); `--root <dir>` serves a `build-site.mjs` output, which is what a reader gets; without it the checkout is served, its topic pages (`build-pages.mjs`'s, in `build/pages/`) at the root with maths typeset in the browser (a quick check of the content, the template and the shared runtimes, not of the Astro build). CI (`site.yml`) runs `--root <site> --all-pages`. |
| [`test-contrast-check.mjs`](./test-contrast-check.mjs) | Unit test for `lib/contrast-check.mjs` in real Firefox and Chromium: hand-built fixtures with known contrast (HTML text, alpha layers, opacity, gradients, SVG text on shapes and halos, captions straddling a small mark, `foreignObject`, hidden / screen-reader / emoji / separator text; HTML text over a 2D canvas, a WebGL canvas and another SVG, SVG text over a canvas, text drawn on a canvas), with and without `lib/canvas-recorder.mjs` (without it, text over a canvas must come back not judged). Run it after changing the check. |
| [`test-figure-frames.mjs`](./test-figure-frames.mjs) | Fixtures for `lib/figure-frames.mjs` and `lib/canvas-recorder.mjs` in real Firefox and Chromium: HTML labels over a figure cut by a container or their own clip-path, or spilling; in-flow text and tooltips beside a figure ignored; canvas text past the bitmap under a 2× backing store; records dropped by a redraw or resize and carried through `drawImage` from an OffscreenCanvas atlas; WebGL and recorder-less canvases listed unjudged. Run it after changing either. |
| [`visual-snapshot.mjs`](./visual-snapshot.mjs) | Whole-corpus before/after regression check. `capture <outDir>` fingerprints every served page (layout boxes, computed styles, text, SVG content, globals, errors, first-viewport PNG) deterministically; `compare <before> <after>` reports per-page differences and exits non-zero on any (and refuses captures from different engines). `capture --root <dir>` captures another tree of the same pages (a `build-site.mjs` output, or the Astro build's `app/dist`); `--browser firefox` captures in Firefox (Firefox reports a `margin: auto` SVG's computed margins as px or 0 from run to run, which `compare` lists; the boxes match). Use it for any change to the page template, shared CSS, or shared helpers. Takes minutes. |
| [`audit-widget-design.mjs`](./audit-widget-design.mjs) | Advisory whole-corpus audit of every topic-page widget against the checkable widget rules in `docs/design-principles.md` (W1 hint, W4 readout, W5 untypeset maths, W6 label size at 1280 and 390 px and labels or marks cut off by the figure's frame — SVG elements, HTML labels positioned over a figure, text drawn on a 2D canvas — at load and after the controls (each range and number at its ends, each select option, a stepper button pressed up to ten times), W7 dead controls and dead start, W9 gesture class, W11 names and text alternatives, W12 capitals). Real headless Chromium, dark theme, seeded `Math.random`; exercises every control it can identify. Writes `audits/widget-design.md` and `audits/widget-design.json` (both gitignored). `--only a,b`, `--shard i/n` (merge shards with `--report-from a.json,b.json,…`, which also re-scores saved facts without a browser), `--root <dir>`, `--json <path>`, `--concurrency <n>` (default 4). A full run takes about 12 minutes; exits 0 unless it crashes. Rules and thresholds live in `lib/widget-design-rules.mjs`; the frame records come from `lib/figure-frames.mjs`. Canvases it cannot judge (WebGL, or 2D without the recorder) are listed per widget, never counted clean. |
| [`test-offline-bundle.mjs`](./test-offline-bundle.mjs) | Builds `math-viz-notebook.zip` via `package-offline.mjs`, extracts and checks it, then removes it. Not a rebuild step: `site.yml` runs it with `--site <dir> --serve` on the site it built, so the bundle checked is the site deployed. Needs `zip` (and `unzip` for the structure checks). `--serve` also starts the bundle's own `serve.sh` and fails if a script is served without a JavaScript content type or the server answers on any address but this machine's. |

## Shared libraries

| Module | Exports |
|---|---|
| [`lib/content-model.mjs`](./lib/content-model.mjs) | `loadContentModel()` — `topics`, `concepts`, `byPrereq`, `crossTopicEdges`, `quizBanks`, `quizByConcept`, `ownerOf`, `topicIds`, `capstones`, `sections`, `sectionOf(topicId)`. Plus `forEachSectionProse()`, `maskMathDelimiters()`. New audits should consume this rather than re-parse JSON. |
| [`lib/audit-utils.mjs`](./lib/audit-utils.mjs) | `escapeRe`, `buildTitleRegex`, `TITLE_BLOCKLIST`, `MIN_TITLE_LEN`, `maskRegion`, `buildSkipMask`, `buildSectionMap`, `parseTopicHtmlSafe(html, parseOptions?)`, `recoverDroppedNodes(parseResult, selector?, parseOptions?)`. |
| [`lib/html-walk.mjs`](./lib/html-walk.mjs) | `matchClose(html, openEnd, tagName)`, `balancedRange(html, openStart, tagName)` — depth-balanced HTML element walking; replaces ~5 bespoke variants in `fix-a11y`, `audit-callbacks`, `read-prose`, `audit-widget-interactivity`. `sectionNestingError(html)` — whether one content section renders as exactly one `<section>` element; `lib/render-doc.mjs` refuses to render a page with a stray `</section>`. |
| [`lib/ajv.mjs`](./lib/ajv.mjs) | `makeAjv(opts?)` — fresh Ajv2020 instance with `ajv-formats` registered. Defaults `{ allErrors: true, strict: true }`; pass `{ strict: false }` for the widget-params/test-renderers callers. |
| [`lib/widget-instances.mjs`](./lib/widget-instances.mjs) | `listRegisteredSlugs()`, `walkWidgetBlocks()`, `contentInstancesBySlug()`, `fixtureInstances(slug)`, `loadInstances(slug)`, `loadInstancesPerSlug()` — every `{type:"widget", slug, params}` block across `content/*.json` plus the `widgets/<slug>/example.json` / `examples/*.json` test fixtures. Returns raw `params` (deliberately *not* the normalized content model) for the widget test suite (`test-widget-renderers`, `test-widget-hydration`, `test-gesture-engines`). |
| [`lib/script-scan.mjs`](./lib/script-scan.mjs) | `findScripts(html)`, `referencedIdsInScript(scriptInner)` — used by `repair-widget-scripts` for widget-script auto-pairing. |
| [`lib/topic-shell.mjs`](./lib/topic-shell.mjs) | The topic-page template, one source for both renderers: `shellPage(doc, sectionsHtml, ctx)` renders everything around a topic's sections (head contents, the body's `data-section`, and the body as parts: bar + TOC, rail mount, page opening, quiz wiring, page end with changelog loader) from the doc's per-topic fields plus `concepts/sections.json` and `tours.html` (`loadShellContext`); `shellParts(doc, sectionsHtml, ctx)` is the whole document as `build-pages` writes it. The Astro build (`app/src/lib/topic.ts`) puts `shellPage`'s pieces in its own `<head>` and `<body>`. Every page loads KaTeX from `./vendor/katex/`. Also `KATEX_MACROS`, `topicMacros`, `renderToc`, `MARKUP_FIELDS`. |
| [`lib/page-history.mjs`](./lib/page-history.mjs) | Which commits are about a page: a commit updates a page iff it changes the words a reader of the page can read (its rendered HTML — the tracked page while topic pages were tracked, then each commit's content JSON rendered by today's renderers — plus a topic's quiz bank) by at least `MIN_CHANGED_WORDS` tokens. `readPageHistories(repoRoot, pages)` (one `git log --raw` pass, blobs through parallel `git cat-file --batch` workers, compared section by section), `topicFiles`, `readableHtml` / `readableQuiz` / `readableContent` / `words` / `changedWords` / `htmlChangedWords`, `parseGitLog`, `changelogCommits` (a page's changelog rows), `datingCommit` (its newest row), `requireGitCheckout`. Used by `build-changelogs`. |
| [`lib/site-nav.mjs`](./lib/site-nav.mjs) | `SITE_BAR` — the site links in the top bar every page carries (`renderSiteBar`). |
| [`lib/json-block-writer.mjs`](./lib/json-block-writer.mjs) | `loadTopicContent`, `saveTopicContent`, `findSection`, `upsertFencedBlock`, `stripFencedBlock` — JSON-source-of-truth equivalent of `lib/html-injector.mjs`. |
| [`lib/html-injector.mjs`](./lib/html-injector.mjs) | Shared idempotent inserter; used by the `inject-*` scripts when their target is HTML. |
| [`lib/render-doc.mjs`](./lib/render-doc.mjs) | `renderDoc(doc)` — content JSON → full page HTML (rendered sections inside the `lib/topic-shell` template; registry widget markup passes through `lib/figure-a11y`); used by `build-pages`, `render-topic`, `new-topic` and `lib/page-history` (which renders past content blobs). `renderDocPage(doc, opts)` returns the same page as `topic-shell`'s `shellPage` pieces plus the rendered blocks, for the Astro build in `app/`. |
| [`lib/figure-a11y.mjs`](./lib/figure-a11y.mjs) | `labelFigures(html, {script})` — every widget `<svg>`/`<canvas>` gets `role` (`img`, or `group` when operated) + `aria-label` on the element, so a script's redraw cannot delete the text alternative; used by `render-doc` and `fix-a11y`. |
| [`lib/site-files.mjs`](./lib/site-files.mjs) | The site's pages: `topicSlugs` (one per `content/<slug>.json`), `topicPagePath` / `readTopicPage` (where a rendered topic page is: `build/pages/<slug>.html`; `topicPagesDir` is the one place that says so, and reading a missing page throws, naming it), `handWrittenPages` (the root `*.html`) and `allPages` (both, by the name the site serves them under). Every script that reads a topic page goes through these; none lists the root to find one. Also which files make up the deployed site: `siteFiles(repoRoot)` (tracked minus repo-only tooling, plus `.gitignore`'s generated outputs), `isExcluded`, `buildOutputPatterns`, and `topicPages` (every `content/<slug>.json`'s page as the site serves it, which `build-site` takes from the Astro build). |
| [`lib/contrast-check.mjs`](./lib/contrast-check.mjs) | `readabilityReport(page, { minRatio })` — Playwright helper: `hits`, the visible text (HTML, SVG `<text>`, and text drawn on a 2D canvas) whose contrast against what is painted behind it (alpha layers composited; SVG text against the shapes painted under it, and HTML or SVG text over a canvas or another SVG against that figure's pixels or shapes, sampled at five points along its midline and judged by the median; canvas text against the pixels around it) is below `MIN_RATIO` (3:1). one `{ id, sel, text, fg, bg, ratio }` per element (`canvasText: true` for canvas text); and `unjudged`, text over a canvas whose pixels cannot be read or canvas text painted with a gradient, which the smoke test fails too. Canvas pixels and text need `lib/canvas-recorder.mjs` installed. |
| [`lib/canvas-recorder.mjs`](./lib/canvas-recorder.mjs) | `canvasRecorderInitScript` — init script (installed by `test-browser-smoke`, `audit-widget-design` and the drawing-libraries lab) that records every 2D canvas's current text draws (`fillText` / `strokeText`, carried through `drawImage`; dropped when painted over or resized) and forces WebGL `preserveDrawingBuffer` so the canvas can be read back. Exposes `window.__mvCanvas.kind()` / `.texts()`. |
| [`lib/figure-frames.mjs`](./lib/figure-frames.mjs) | `figureFramesInitScript` — the W6 frame records for one widget or figure (`window.__mvFigureFrames(root)` → `{ recs, unjudged }`): SVG elements, HTML labels positioned over a figure, canvas text, plus the canvases no check can read. Shared by `audit-widget-design.mjs` and `lab/drawing-libraries/src/measure.mjs`; judged by `frameOverflow` in `lib/widget-design-rules.mjs`. |
| [`lib/math-strings.mjs`](./lib/math-strings.mjs) | `forEachMathString(model, repoRoot, visit)`, `CODE_PARAM_KEYS` — every string KaTeX typesets (quiz tiers, concept and capstone blurbs, content markup and widget params minus JS), with file, JSON path and topic; shared by `validate-katex` and `validate-katex-mathml`. |
| [`lib/katex-mathml.mjs`](./lib/katex-mathml.mjs) | `mathmlArityErrors(tex, {macros, displayMode})`, `tokenNestingErrors(tex, {macros, displayMode})`, `katexParseError(tex, {macros, displayMode})`, `checkMathStrings(model, repoRoot)` — formulas the pinned KaTeX cannot typeset, MathML elements with the wrong number of children, and token elements still holding elements after the rewrite. |
| [`lib/mathml-tokens.mjs`](./lib/mathml-tokens.mjs) | `unnestTokenElements(html)`, `nestedTokens(html)` — rewrites a MathML token element (`mi`, `mo`, `mn`, `ms`, `mtext`) that holds elements, as one `<mo>` when it is an operator spelled in upright letters (`\bmod`), else as an `<mrow>`, so KaTeX's MathML survives HTML parsing (`\varprojlim`, `\bmod`, `\stackrel`, …); dependency-free, imported by the app's build-time typesetting (`app/src/lib/katex-ssr.ts`) and the `katex-mathml` gate. |
| [`lib/theme-literals.mjs`](./lib/theme-literals.mjs) | `themeLiterals(css)` — the theme-insensitive colour literals in a CSS string, with selector, property and offset; `paletteCopies(source, palette)` — dark-palette values written out in widget code, with the token each stands for. |
| [`lib/static-server.mjs`](./lib/static-server.mjs) / [`lib/block-external.mjs`](./lib/block-external.mjs) | `startStaticServer(dir)` and `blockExternalRequests(context, origin)` — the local server behind the browser tests, and the route that aborts and reports every non-local request. Serving a checkout, the server presents its `build/pages/` topic pages at the root, where their `./css/`, `./js/` and `./vendor/` references resolve; `servedPages(dir)` lists the pages it serves (root, topic pages included, and `sections/`). A built site is served as it is. |
| [`lib/seeded-random.mjs`](./lib/seeded-random.mjs) | `seedRandomInitScript` + `RANDOM_SEED` — a fixed-seed `Math.random` for pages under test, so widgets that randomise at load look the same on every run of `test-browser-smoke` and `visual-snapshot`. |
| [`lib/widget-design-rules.mjs`](./lib/widget-design-rules.mjs) | Pure rules for `audit-widget-design.mjs`: `rawMathHits` (untypeset-maths patterns), `shoutedWords` + `ACRONYM_ALLOWLIST`, `hintCue`, `countWords`, `readoutStats`, `frameOverflow` / `frameCuts` (which drawn elements count as cut off by the frame), `widgetFailures` and the `THRESHOLDS` it applies. DOM-free, so saved audit facts can be re-scored without a browser. |

**Avoiding the `node-html-parser` silent-drop bug:** new audits that walk topic HTML by `<section id>` should prefer `parseTopicHtmlSafe()` over `parseHtml()` directly. The parser silently drops two known sections (`advanced-complex-analysis#mittag-leffler`, `model-theory-basics#elementary-equivalence`); the helper surfaces every section by raw-HTML scan, and `recoverDroppedNodes()` re-parses dropped bodies in isolation with translated ranges so callers can merge recovered nodes with the main tree.

## Workflow

Default path after any content edit:

```bash
node scripts/rebuild.mjs                 # fix-mode; bails on first failure
node scripts/rebuild.mjs --no-fix        # CI content gate (never modifies a tracked file; fails on drift)
node scripts/rebuild.mjs --build-outputs # only the untracked build outputs (topic pages included)
node scripts/rebuild.mjs --only <step>
```

CI: [`.github/workflows/verify.yml`](../.github/workflows/verify.yml) runs `rebuild.mjs --no-fix`; [`.github/workflows/site.yml`](../.github/workflows/site.yml) runs `build-site.mjs`, then `test-browser-smoke.mjs --root <site> --all-pages` (Firefox, split over four machines with `--shard`) and beside it `--browser chromium` (the sample and the phone check), checks the offline bundle made from it with `test-offline-bundle.mjs --site <site> --serve`, and deploys the same artifact from `main`.

### All-in-one verification: the rebuild step list

`rebuild.mjs` runs the full chain in this order. The authoritative source is the `STEPS` array in [`rebuild.mjs`](./rebuild.mjs); this list is asserted against it by [`audit-doc-drift.mjs`](./audit-doc-drift.mjs).

1. `build-pages.mjs`
2. `build-vendor.mjs`
3. `build-concepts-bundle.mjs`
4. `build-quizzes-bundle.mjs`
5. `build-widgets-bundle.mjs`
6. `build-search-index.mjs`
7. `build-home-index.mjs`
8. `build-gallery.mjs`
9. `build-section-indexes.mjs --fix`
10. `validate-meta-pages.mjs`
11. `inject-meta-nav.mjs --fix`
12. `build-changelogs.mjs`
13. `build-recent-updates.mjs`
14. `build-tours-data.mjs --fix`
15. `validate-schema.mjs`
16. `validate-widget-params.mjs`
17. `test-widget-renderers.mjs`
18. `test-widget-hydration.mjs`
19. `test-gesture-engines.mjs`
20. `test-teach-patterns.mjs`
21. `test-multi-iife-split.mjs`
22. `test-html-walk.mjs`
23. `test-json-block-writer.mjs`
24. `test-ajv.mjs`
25. `test-doc-drift.mjs`
26. `test-progress.mjs`
27. `test-quiz-events.mjs`
28. `test-page-helpers.mjs`
29. `test-page-concepts.mjs`
30. `test-mindmap-core.mjs`
31. `test-home-core.mjs`
32. `test-gallery.mjs`
33. `test-topics-core.mjs`
34. `test-pathway-core.mjs`
35. `test-dropped-condition.mjs`
36. `test-widget-design-rules.mjs`
37. `test-page-history.mjs`
38. `test-maths-check.mjs`
39. `test-inject-plan-snapshot.mjs`
40. `test-validate-tour-anchors.mjs`
41. `test-validate-built-site.mjs`
42. `test-site-pages.mjs`
43. `test-static-server.mjs`
44. `test-audit-accessibility.mjs`
45. `test-figure-a11y.mjs`
46. `test-topic-shell.mjs`
47. `test-figure-layout.mjs`
48. `test-plane-figures.mjs`
49. `test-projective-line.mjs`
50. `test-mobius-coordinates.mjs`
51. `test-mobius-circles.mjs`
52. `test-mobius-dynamics.mjs`
53. `test-mobius-celestial.mjs`
54. `test-mobius-periods.mjs`
55. `test-mobius-modular.mjs`
56. `test-mobius-three-points.mjs`
57. `test-linear-plane.mjs`
58. `test-feedback-loop.mjs`
59. `test-percolation-grid.mjs`
60. `test-percolation-curves.mjs`
61. `test-online-experts.mjs`
62. `test-bandit-curves.mjs`
63. `test-sparse-cells.mjs`
64. `test-sparse-charts.mjs`
65. `test-fluid-charts.mjs`
66. `test-proof-cells.mjs`
67. `test-transcendence-cells.mjs`
68. `test-transcendence-charts.mjs`
69. `test-borel-cells.mjs`
70. `test-game-cells.mjs`
71. `test-queue-cells.mjs`
72. `test-queue-curves.mjs`
73. `test-extreme-cells.mjs`
74. `test-extreme-curves.mjs`
75. `test-approx-curves.mjs`
76. `test-teich-charts.mjs`
77. `test-noise-charts.mjs`
78. `test-growth-cells.mjs`
79. `test-conformal-charts.mjs`
80. `test-kac-cells.mjs`
81. `test-root-charts.mjs`
82. `test-digit-cells.mjs`
83. `test-ode-charts.mjs`
84. `test-series-cells.mjs`
85. `test-function-charts.mjs`
86. `test-hyper-cells.mjs`
87. `test-transform-charts.mjs`
88. `test-shadow-cells.mjs`
89. `test-field-charts.mjs`
90. `test-regression-charts.mjs`
91. `test-julia-charts.mjs`
92. `test-real-charts.mjs`
93. `test-solid-charts.mjs`
94. `test-germ-charts.mjs`
95. `test-operad-charts.mjs`
96. `test-quiver-charts.mjs`
97. `test-torus-charts.mjs`
98. `test-lattice-charts.mjs`
99. `test-point-charts.mjs`
100. `test-borel-charts.mjs`
101. `test-shift-charts.mjs`
102. `test-table-charts.mjs`
103. `test-haar-charts.mjs`
104. `test-risk-charts.mjs`
105. `test-life-charts.mjs`
106. `test-orbit-charts.mjs`
107. `test-limit-charts.mjs`
108. `test-ring-charts.mjs`
109. `test-sequence-charts.mjs`
110. `test-recursion-charts.mjs`
111. `test-integer-charts.mjs`
112. `test-distance-charts.mjs`
113. `test-seminorm-charts.mjs`
114. `test-hardy-charts.mjs`
115. `test-weigh-cells.mjs`
116. `test-group-cells.mjs`
117. `test-subjects.mjs`
118. `test-theme-literals.mjs`
119. `test-colour-schemes.mjs`
120. `test-slider-svg-2d.mjs`
121. `test-inline-links-detect.mjs`
122. `test-katex-mathml.mjs`
123. `validate-concepts.mjs`
124. `audit-concept-latex.mjs`
125. `validate-katex.mjs`
126. `validate-katex-mathml.mjs`
127. `audit-no-inline-widgets.mjs`
128. `color-vars.mjs --gate`
129. `audit-callbacks.mjs --fix --strict`
130. `inject-used-in-backlinks.mjs --fix`
131. `build-section-map.mjs --fix`
132. `inject-index-stats.mjs --fix`
133. `inject-plan-snapshot.mjs --fix`
134. `fix-a11y.mjs --fix`
135. `audit-inline-links.mjs --fix --strict`
136. `build-pages.mjs` (`--check` under `--no-fix`)
137. `smoke-test.mjs`
138. `validate-tour-anchors.mjs`
139. `test-topic-jsdom.mjs`
140. `stats-coverage.mjs`
141. `stats-subjects.mjs`
142. `audit-notation.mjs`
143. `audit-draft-index-cards.mjs`
144. `audit-slug-flavored-titles.mjs`
145. `audit-starter-concepts.mjs`
146. `audit-worked-examples.mjs`
147. `audit-blurb-question-alignment.mjs`
148. `audit-hint-leakage.mjs`
149. `audit-widget-interactivity.mjs --strict`
150. `audit-math-rendering-leaks.mjs --strict`
151. `test-validate-quiz-references.mjs`
152. `validate-quiz-references.mjs`
153. `audit-doc-drift.mjs`

The topic pages are rendered twice. First, so every later step that reads them finds them, even in a fresh clone. Again after the fixers, because they may edit content JSON: smoke and topic-jsdom then check the pages as the fixers left them, not as they were before — otherwise a fixer's edit that broke a page would pass its first rebuild and only fail the next one. Under `--no-fix` nothing edits the JSON, and the second render runs with `--check`: a separate process must produce the same bytes, which is CI's proof that rendering is deterministic.

`--only <step>` runs one step. Valid names: `pages`, `vendor`, `concepts`, `quizzes`, `widgets-bundle`, `search`, `home-index`, `gallery`, `section-indexes`, `meta-pages`, `meta-nav`, `changelogs`, `recent-updates`, `tours-data`, `schema`, `widget-params`, `widget-renderers`, `widget-hydration`, `gesture-engines`, `teach-patterns-unit`, `multi-iife-split`, `html-walk`, `json-block-writer-unit`, `ajv`, `doc-drift-unit`, `progress-unit`, `quiz-events-unit`, `page-helpers-unit`, `page-concepts-unit`, `mindmap-core-unit`, `home-core-unit`, `gallery-unit`, `topics-core-unit`, `pathway-core-unit`, `dropped-condition-unit`, `widget-design-rules-unit`, `page-history-unit`, `maths-check-unit`, `plan-snapshot-unit`, `tour-anchors-unit`, `built-site-unit`, `site-pages-unit`, `static-server-unit`, `a11y-unit`, `figure-a11y-unit`, `topic-shell-unit`, `figure-layout-unit`, `plane-figures-unit`, `projective-line-unit`, `mobius-coordinates-unit`, `mobius-circles-unit`, `mobius-dynamics-unit`, `mobius-celestial-unit`, `mobius-periods-unit`, `mobius-modular-unit`, `mobius-three-points-unit`, `linear-plane-unit`, `feedback-loop-unit`, `percolation-grid-unit`, `percolation-curves-unit`, `online-experts-unit`, `bandit-curves-unit`, `sparse-cells-unit`, `sparse-charts-unit`, `fluid-charts-unit`, `proof-cells-unit`, `transcendence-cells-unit`, `transcendence-charts-unit`, `borel-cells-unit`, `game-cells-unit`, `queue-cells-unit`, `queue-curves-unit`, `extreme-cells-unit`, `extreme-curves-unit`, `approx-curves-unit`, `teich-charts-unit`, `noise-charts-unit`, `growth-cells-unit`, `conformal-charts-unit`, `kac-cells-unit`, `root-charts-unit`, `digit-cells-unit`, `ode-charts-unit`, `series-cells-unit`, `function-charts-unit`, `hyper-cells-unit`, `transform-charts-unit`, `shadow-cells-unit`, `field-charts-unit`, `regression-charts-unit`, `julia-charts-unit`, `real-charts-unit`, `solid-charts-unit`, `germ-charts-unit`, `operad-charts-unit`, `quiver-charts-unit`, `torus-charts-unit`, `lattice-charts-unit`, `point-charts-unit`, `borel-charts-unit`, `shift-charts-unit`, `table-charts-unit`, `haar-charts-unit`, `risk-charts-unit`, `life-charts-unit`, `orbit-charts-unit`, `limit-charts-unit`, `ring-charts-unit`, `sequence-charts-unit`, `recursion-charts-unit`, `integer-charts-unit`, `distance-charts-unit`, `seminorm-charts-unit`, `hardy-charts-unit`, `weigh-cells-unit`, `group-cells-unit`, `subjects-unit`, `theme-literals-unit`, `colour-schemes-unit`, `slider-svg-2d-unit`, `inline-links-detect-unit`, `katex-mathml-unit`, `validate`, `concept-latex`, `katex`, `katex-mathml`, `no-inline-widgets`, `theme-literals`, `callbacks`, `backlinks`, `section-map`, `index-stats`, `plan-snapshot`, `a11y`, `inline-links`, `rerender`, `smoke`, `tour-anchors`, `topic-jsdom`, `stats`, `subjects`, `notation`, `draft-cards`, `slug-titles`, `starter`, `worked-examples`, `blurb-question`, `hint-leakage`, `widget-interactivity`, `math-leaks`, `quiz-references-unit`, `quiz-references`, `doc-drift`.
