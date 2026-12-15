# Agent Guide

Read this file before making any change to the repository. Read [`PLAN.md`](./PLAN.md) immediately after to know what work is actually wanted — it defines current priorities, concrete next tasks, and the dependency spine.

Before writing or changing anything a reader sees — prose, a widget, a navigation surface — read [`docs/design-principles.md`](./docs/design-principles.md): the rules a page, a widget and the notebook's structure are held to, with ids (`P3`, `W4`, `S2`) to cite in reviews and PRs.

`CLAUDE.md` is a symlink to this file — Claude and any other LLM agent that consults a name-specific entry point lands here.

## First-time setup per clone

```bash
git config core.hooksPath .githooks          # rebuild the build outputs after a pull or branch switch
npm ci --prefix scripts                      # build + test deps (ajv, node-html-parser, jsdom, playwright, katex)
node scripts/rebuild.mjs --build-outputs     # render the topic pages and build the data files they load
(cd scripts && npx playwright install firefox chromium)   # once per machine, for the browser tests
```

The generated files are gitignored build outputs: the 211 topic pages (`<topic>.html`, one per `content/<topic>.json`), `concepts/bundle.js`, `widgets/bundle.js`, `quizzes/<topic>.js`, `search-index.json`, `home-index.js`, `recent-updates.{js,json}`, `changelogs/<page>.js`, `audits/coverage-stats.md`, and `vendor/katex/` (KaTeX's stylesheet, scripts and fonts, copied from the pinned `katex` in `scripts/package.json`, the one place its version lives). Until they exist the topic pages are missing and the hand-written pages fail to load their concept graph and quizzes — including over `file://`. Any full `node scripts/rebuild.mjs` also builds them. Only the 27 hand-written pages at the root (home, topics, pathway, tours, the capstone stories, …) are tracked.

**After a pull or a branch switch the outputs on disk are stale until rebuilt.** The `post-merge`, `post-checkout` and `post-rewrite` (after a rebase, including `git pull --rebase`) hooks in [`.githooks/`](./.githooks/) do it for you: when the commits checked out changed anything the outputs are built from (`content/`, `quizzes/`, `concepts/`, `widgets/`, `scripts/`, `js/` or an HTML page), they run `node scripts/rebuild.mjs --build-outputs` (about 7 s; log in `.git/mvnb-build-outputs.log`) and print one line. Without the hooks, run that command yourself. The hooks directory is versioned, so updates propagate with `git pull`. The `scripts/` lockfile is committed; CI runs the same `npm ci` step.

## Daily workflow at a glance

`content/<topic>.json` is the source of truth — `<topic>.html` is a build output rendered from it, not in git. Edit JSON, then:

```bash
node scripts/rebuild.mjs              # full chain in fix-mode: renders the pages, writes derived files, validates
node scripts/rebuild.mjs --no-fix     # CI's content gate — strict; never modifies a tracked file, fails on any drift
```

and commit the JSON (plus whatever tracked files the fixers changed). `git status` never shows a topic page. Step list and `--only <step>`: [`scripts/README.md`](./scripts/README.md) § "All-in-one verification". Edits to `<topic>.html` are lost on the next rebuild and never reach git — make them in `content/<topic>.json`, or in the shared page template [`scripts/lib/topic-shell.mjs`](./scripts/lib/topic-shell.mjs) for anything outside the sections.

Scaffolders for the two common "add a new thing" flows: [`scripts/new-topic.mjs <slug> <section>`](./scripts/new-topic.mjs) (new topic page) and [`scripts/new-widget.mjs <slug>`](./scripts/new-widget.mjs) (new widget registry entry). Prefer them over hand-authoring the multi-step boilerplate.

**Before adding a widget to a page, consult [`widgets/README.md`](./widgets/README.md) § "Choosing a widget when authoring a topic"** as the menu of available shared renderers. The corpus is heavily skewed toward `button-stepper` and `slider-svg-2d`; the registry has slug variety (proof-scrubber, parametric-plot, surface-viewer, recurrence-plotter, lattice-visualizer, modular-arithmetic-clock, constraint-bifurcation-explorer, counterexample-explorer, inline-code-cell, etc.) intended to be reached for when the gesture matches. `audits/coverage-stats.md` (generated locally by `rebuild.mjs`, not committed) § "Per-slug registry adoption" shows which slugs are under-adopted, and its § "Gesture-variety watchlist" lists topics that are widget-rich but have **no direct-manipulation gesture** (all scrub/pick) — see PLAN.md § "Widget-variety program" for which of those are worth a new gesture (one per topic, either a bespoke registry widget or a `bodyScript` on a shared drag/flow/graph-edit engine: `draggable-points-2d` / `vector-field-flow-2d` / `graph-edit-2d`).

## Project goal

An interactive graduate-mathematics notebook in the spirit of 3Blue1Brown for aesthetic and Brilliant.org for pedagogy:

- Each topic is one static HTML page rendered from `content/<topic>.json` by a shared template; pages share `css/` and `js/` files and load KaTeX from the site itself (`vendor/katex/`); no page makes a third-party request. Today that is hand-written HTML/CSS/JS with no framework. That is how the static site is built now, not a rule: the notebook is becoming a web app (design principles A1–A7), and what must hold is that the static site always builds and works from plain files.
- Every major concept has a toy you can poke: a slider, a clickable diagram, a live computation.
- Every page ends concepts with a short quiz. Passing the quiz marks the concept *mastered*.
- Mastery is tracked locally and gates downstream concepts on [`pathway.html`](./pathway.html) (locked → ready → mastered), exactly like Brilliant's progression.

## Architecture at a glance

```
index.html                    home page: search with typeahead, "something to play with" button, Continue, fields, collections
topics.html                   all topics: a rail of the fields beside one field's cards, grouped by level, with a filter
pathway.html                  a goal's route: progress, the next concept, its topics in study order (js/pathway-*.js)
<topic>.html                  one page per topic, rendered from content/<topic>.json at build time (untracked; never edit)
content/                      per-topic page source: { topic, title, hero, sections, css?, helpers?, katexMacros?, intro?, afterMain? }
concepts/                     concept graph JSONs + index.json + sections.json (topic→subject) + capstones.json
quizzes/                      quiz bank JSONs (quizzes/<topic>.js are generated)
widgets/                      widget registry: schema.json + index.mjs + README.md per slug
schemas/                      JSON Schemas for concept graph, quiz banks and content/<topic>.json
css/                          topic.css (topic-page styles + palette), notebook.css, theme-light.css, print.css
js/                           page-helpers.js / page-helpers-3d.js (page-global helpers), progress + quiz core (progress.js, quiz.js), per-page UX modules (sidetoc, theme-toggle, display-prefs, katex-select, figure-fit, breadcrumb, glossary-popover, topic-hotkeys, topic-lineage, tour-banner, changelog, mindmap-core) and per-widget runtime libraries (widget-*.js)
scripts/                      build, validation, audit and test scripts (the "build system"); not served
scripts/lib/                  shared libs: topic-shell (page template), render-doc, content-model, audit-utils, html-walk, ajv, widget-instances, site-files, static-server, block-external, …
audits/                       generated reports (graph health, coverage stats) + dated historical audits
.github/workflows/            verify.yml (content gate) and site.yml (build, browser-test, deploy)
lab/                          comparison pages kept for a decision (lab/drawing-libraries/: figure libraries on four widgets); deployed, not linked
app/ service/ compose.yaml    web-app prototype (every topic page through Astro with the template's shell + a Python service; PLAN.md § Web app; its lab page `lab-island-pullback.html` puts one widget beside its React-island rebuild); not deployed; site.yml builds and tests the site with its topic pages (build-site.mjs --app)
AGENTS.md                     this file
PLAN.md                       forward priorities and next tasks
```

Vanilla HTML/CSS/JS, no framework. `scripts/` is the build system: small Node scripts that render topic pages from `content/*.json`, build the generated data files (`file://` needs them because browsers block `fetch()` of local JSON), insert cross-reference asides into content, and validate everything. CI: [`verify.yml`](./.github/workflows/verify.yml) runs `node scripts/rebuild.mjs --no-fix` on every push and PR; [`site.yml`](./.github/workflows/site.yml) builds the deployable site with `scripts/build-site.mjs`, runs the all-pages browser smoke test against it in Firefox (and the sample plus the phone check in Chromium), checks the offline bundle made from it, and deploys that same artifact from `main`; then it builds the same site with the topic pages the Astro build in `app/` typesets (`build-site.mjs --app`, Node 22 or later) and runs the all-pages browser test on it, without deploying it.

**Full script catalog: [`scripts/README.md`](./scripts/README.md)** — one row per `.mjs`, grouped by role. The categories at a glance:

- **Quality gates** in the rebuild chain (`validate-concepts`, `validate-katex`, `validate-schema`, `validate-widget-params`, `validate-meta-pages`, `validate-tour-anchors`, `audit-concept-latex`, `test-widget-renderers`, `test-widget-hydration`, `test-gesture-engines`, `test-topic-jsdom`, `smoke-test`, `build-pages --check`, `audit-callbacks`, `audit-doc-drift`, plus unit tests) — non-zero on failure; CI fails.
- **Fixers** that write content idempotently (`audit-callbacks --fix`, `inject-used-in-backlinks --fix`, `inject-index-stats --fix`, `fix-a11y --fix`, `color-vars --fix`, `repair-widget-scripts`).
- **Builders** (`build-pages`, `build-concepts-bundle`, `build-quizzes-bundle`, `build-widgets-bundle`, `build-search-index`, `build-recent-updates`, `build-changelogs`, `build-section-indexes`, `build-section-map`, `render-topic`, `build-site`, `package-offline`, `new-topic`, `new-widget`).
- **Advisory audits** that exit 0 (most print to stdout; `stats-coverage`, `audit-graph-health`, and `audit-starter-concepts` also write under `audits/`), e.g. `audit-stale-blurbs`, `audit-worked-examples`, `audit-cross-topic-prereqs`, `audit-inline-links`, `audit-accessibility`, `audit-draft-index-cards`.
- **Browser tests**, outside the rebuild chain: `test-browser-smoke` (real Firefox; Chromium for the phone check), `visual-snapshot` (whole-corpus before/after diff, in Chromium unless given `--browser firefox`: it compares a tree against itself, or with `--root` another renderer's output such as `app/dist`). (`test-offline-bundle` checks the offline zip; `site.yml` runs it on the built site. It needs `zip`.)
- **Shared libraries** in `scripts/lib/` — [`content-model.mjs`](./scripts/lib/content-model.mjs) (`loadContentModel()` returns memoized `concepts`, `quizBanks`, `byPrereq`, `crossTopicEdges`, `ownerOf`, etc.); [`audit-utils.mjs`](./scripts/lib/audit-utils.mjs) (regex helpers + `parseTopicHtmlSafe()` and `recoverDroppedNodes()` for the parser silent-drop workaround); [`html-walk.mjs`](./scripts/lib/html-walk.mjs) (`matchClose`, `balancedRange`); [`ajv.mjs`](./scripts/lib/ajv.mjs) (`makeAjv()`); [`widget-instances.mjs`](./scripts/lib/widget-instances.mjs) (registry widget instances + fixtures, raw `params` for the widget test suite); [`json-block-writer.mjs`](./scripts/lib/json-block-writer.mjs) (load/save content JSON, fenced-block upsert); [`site-files.mjs`](./scripts/lib/site-files.mjs) (`topicSlugs`, `topicPagePath`, `readTopicPage`, `handWrittenPages`, `allPages`: which pages exist and where a rendered topic page is). New audits import these rather than re-parsing JSON.

One CLI front door: `node scripts/cli.mjs <space-separated-command>` routes by longest-prefix match (`cli.mjs audit backlinks` → `scripts/audit-backlinks.mjs`). Individual scripts remain directly callable; `rebuild.mjs` doesn't go through the CLI so CI stays dependency-free.

## Structured content pipeline

Every topic page is rendered from `content/<topic>.json` (shape enforced by `schemas/topic-content.schema.json` via `validate-schema.mjs`; unknown top-level keys fail). Its per-topic fields are `title`, `hero` (the `<section class="hero">` markup), optional `intro` and `afterMain` markup, optional page-specific `css`, `helpers` (top-of-body JS shared by that page's widget scripts) and `katexMacros`, and `sections`: an ordered array of `{ id, blocks }`, where each block is `raw` (HTML copied verbatim), `widget` (a registry `slug` + `params`), `widget-script` (the `<script>` that drives a widget), or `quiz` (a concept's quiz placeholder).

[`scripts/build-pages.mjs`](./scripts/build-pages.mjs) renders every `content/<topic>.json` to `<topic>.html` at the root (and [`scripts/render-topic.mjs`](./scripts/render-topic.mjs) prints one to stdout): the shared page template in [`scripts/lib/topic-shell.mjs`](./scripts/lib/topic-shell.mjs) around the topic's sections. The template renders everything that is the same on every page or derivable from another source — `<head>` and script tags, top nav with auto-generated TOC, sidetoc mount, `<body>` attributes, the page opening's field and guided-tour lines, `MVQuiz.init`, the page end with its changelog loader. **Adding a page-level feature means editing the template (plus shared `css/`/`js/` files) and running `node scripts/rebuild.mjs` — no content edits, no injector.** The web-app prototype's Astro build (`app/`) renders the same shell from the same functions (`shellPage()`, through `renderDocPage()` in `scripts/lib/render-doc.mjs`), so a template change reaches it too; it differs only in where KaTeX is loaded from.

**The rendered pages are build outputs, not sources.** They are gitignored, never committed, and HTML is never a source — there is no HTML→JSON tool. `rebuild.mjs` renders them as its first step (also under `--build-outputs`, so `build-site.mjs` and a fresh clone get them), and again after the fixers, which may edit content JSON; under `--no-fix` that second render runs with `--check` and must reproduce the first byte for byte, so CI fails if rendering is not deterministic. A topic that fails to render fails the build, naming the topic; a rendered page whose content file is gone is deleted (a hand-written page never is: an untracked root page that is not a topic's fails the build instead, since `.gitignore` ignores every root `*.html` and git would not show it — `git add -f` a new hand-written page). The deployed site gets one page per `content/*.json` (`topicPages` in [`scripts/lib/site-files.mjs`](./scripts/lib/site-files.mjs)), and `validate-built-site.mjs` fails if one is missing. The workflow: edit `content/<topic>.json` (or the template), run `node scripts/rebuild.mjs`, commit the JSON (or the template). A template change is one tracked file in the diff, however many pages it re-renders.

Each page's changelog footer is still read from `git log` (§ House conventions → Per-page changelog footers): history from before the pages were untracked reads the committed pages, and later commits read their `content/<topic>.json` rendered by today's renderers ([`scripts/lib/page-history.mjs`](./scripts/lib/page-history.mjs)).

Widgets live in a registry at `widgets/<slug>/` with three files:

- `schema.json` — JSON Schema 2020-12 for the widget's `params`.
- `index.mjs` — exports `renderMarkup(params)` and `renderScript(params)`, pure functions that produce the widget's HTML bytes.
- `README.md` — param reference.

**What the registry is:** a catalog of mostly bespoke toys with shared chrome and schema-checked parameters — not a data-only abstraction. Most slugs are used once, and about four in five widget instances carry an opaque `bodyScript`/`bodyMarkup` string; new widgets are not required to be script-free. What makes corpus-wide widget changes cheap is the shared page runtime (`js/page-helpers*.js`, `css/topic.css`, the template) and the shared renderers' chrome. So: pick an existing shared renderer or gesture engine first ([`widgets/README.md`](./widgets/README.md)); when none fits, a new slug with a script body is fine. `examples/react-consumer/` renders exactly one structured widget (`composition-explorer`) from its schema + params — a proof that structured slugs are portable, not a second frontend for the corpus.

[`scripts/build-widgets-bundle.mjs`](./scripts/build-widgets-bundle.mjs) flattens every `widgets/<slug>/schema.json` into the generated `widgets/bundle.js`. [`scripts/repair-widget-scripts.mjs`](./scripts/repair-widget-scripts.mjs) splits a widget's driving `<script>` out of a `raw` block into its own `widget-script` block by DOM-id reference matching (bail-out safe: only acts when the script references exactly one widget's ids).

The canonical way for audit scripts to read content is [`scripts/lib/content-model.mjs`](./scripts/lib/content-model.mjs). A single `loadContentModel()` call returns a memoized normalized model: `concepts`, `quizBanks`, `byPrereq`, `crossTopicEdges`, `ownerOf`, parsed topic HTML, and more. Shared helpers live in [`scripts/lib/audit-utils.mjs`](./scripts/lib/audit-utils.mjs). When walking topic HTML by `<section id>`, prefer `parseTopicHtmlSafe()` over `parseHtml()` directly — `node-html-parser` silently drops two known sections, and the helper plus `recoverDroppedNodes()` close the gap. New audits should consume these rather than re-parsing JSON or HTML.

## Style reference — always read first

Before drafting or editing a page, read **[`content/category-theory.json`](./content/category-theory.json)** — the canonical example of hero, numbered sections, widget blocks and quiz placement — or its prose-only view, `node scripts/read-prose.mjs category-theory`, and look at the rendered `category-theory.html` in a browser. Conventions it shows:

- `<section class="hero">` with `<h1>` + `<p class="sub">`
- Numbered `<h2>` sections (`1. …`, `2. …`), each a `<section id="…">` with a worked widget and a quiz placeholder
- Widget chrome (`.widget`, `.hd`, `.readout`, …) and color tokens

You do not write the `<head>`, nav, sidetoc, helper scripts or footer — the template supplies them. Shared styles are in [`css/topic.css`](./css/topic.css); page-global helpers in [`js/page-helpers.js`](./js/page-helpers.js).

When parallelizing: every agent spawned to draft or edit a page must read `content/category-theory.json` first so tone and markup stay consistent across the notebook.

## Common pitfalls — read once, then refer back

Recurring gotchas collected from real fan-outs. Skim this list before editing; revisit after a test failure. Each item has a section below that goes deeper, but this is the pre-flight checklist.

- **Three-tier quiz schema** — each concept entry in `quizzes/<topic>.json` carries a `questions` array (v1 tier) and may carry a `hard` sibling array and/or an `expert` sibling array. `MVProgress` tracks `v1`, `hard`, and `expert` independently; `js/quiz.js` unlocks `hard` after v1 mastery and `expert` after hard mastery. When authoring any higher-tier bank, drop it under the same concept key, not a separate file.
- **Anchor contract (silent 404)** — every `concepts/<topic>.json` concept's `anchor` must match an `id="…"` on the corresponding `<section>` in the topic page. Mismatches don't throw; the deep-link just doesn't jump. `scripts/smoke-test.mjs` refuses to exit 0 if any anchor drifts.
- **Generated files** — the topic pages themselves, and the data they read: `concepts/bundle.js` and `quizzes/<topic>.js`, not the JSON (browsers block `fetch()` of local JSON over `file://`). All untracked: after editing `content/`, `quizzes/*.json` or `concepts/*.json`, or pulling someone else's edits (the hooks rebuild then), run `node scripts/rebuild.mjs` (or `--build-outputs`) before looking at a page, or it shows stale text, stale data or "could not load".
- **Callback idempotency** — `scripts/audit-callbacks.mjs --fix` inserts `<aside class="callback">` blocks into `content/<topic>.json`, bounded by `<!-- callback-auto-begin -->` / `<!-- callback-auto-end -->` fences; re-running strips and re-inserts, so duplicates never accumulate. Same fence trick for `scripts/inject-used-in-backlinks.mjs` (`aside.related`, `backlinks-auto-*` fences). Both run in the rebuild chain.
- **3D decimation on drag** — any widget using `make3DDraggable` must cut mesh density (`NU`/`NV` or equivalent knob) while `view.dragging` is true, then redraw at full resolution on `pointerup`. Without this, heavy meshes chug visibly on rotation.
- **Legends in viewport coords, not data coords** — anchor legends at fixed viewport offsets (e.g. `translate(-230, 155)`). Anchoring to `(xmin, ymin+pad)` drifts with rotation because the bounding box shifts.
- **Cross-topic prereqs need callbacks** — adding a prereq that crosses topic boundaries is incomplete without the callback. `rebuild.mjs` runs `audit-callbacks.mjs --fix`; in `--no-fix` mode it is a CI guard that fails if the forward-direction block is missing.
- **"Used in" backlinks are the reverse direction** — `scripts/inject-used-in-backlinks.mjs --fix` emits a `<aside class="related">` on the prereq side (downstream consumers of this concept). Audit mode enforces presence; `rebuild.mjs` keeps both directions in sync.
- **Color tokens, never hex** — inside widget markup, reach for `var(--yellow)`, `var(--cyan)`, `var(--mute)`, etc., and for the role tokens (`var(--heading)`, `var(--inset)`, `var(--note-bg)`, … — § House conventions → Colors). A literal renders the same in the dark, light and high-contrast themes: `#fff` headings vanish on the light theme's paper, `#0b0f16` panels stay black under dark light-theme ink. Two gates: the rebuild step `theme-literals` (`color-vars.mjs --gate`) fails on a colour literal for text, backgrounds, borders or SVG paint in `css/*.css`, a meta page's `<style>` / `style=""`, or a topic's `css` field; and `test-browser-smoke.mjs` fails on any text that is unreadable (below 3:1) in the dark, light or high-contrast theme. If the design needs a colour the palette lacks, add a role token to `css/notebook.css` `:root` with light (and if needed contrast) values, or for a one-off a page token in that page's `:root` with an `html[data-theme="light"]` value — never a per-selector override. Run `node scripts/color-vars.mjs` (no flag) to list hex in page markup (exits 1 if any). On meta pages, `--fix` rewrites exact palette hits in SVG paint attrs to `var()` (`--pattern '<regex>'` extends it into matching `<style>` rules); on topic pages it refuses, lists the rewrites, and exits 1 — make them in `content/<topic>.json`.
- **A11y backfill** — `node scripts/fix-a11y.mjs --fix` idempotently backfills SVG `<title>` elements and `<label for=>` wiring. Pair with `node scripts/audit-accessibility.mjs` to see what's still missing.
- **No ad-hoc storage keys** — every browser-storage key is listed under § House conventions → Storage, and `audit-doc-drift.mjs` fails the rebuild if code uses an `mvnb.*` key that isn't. The legacy 2-arg form `setMastered(id, bool)` silently defaults `tier='v1'` for backwards compat, but new code should pass the tier explicitly.
- **Don't commit scratch verify scripts** — ad-hoc `_verify_*.js` files and screenshots belong outside the repo (session scratch or `/tmp`). The repo is public.
- **LaTeX inside `<option>`** — native `<select>` popups are drawn by the OS and render `<option>` labels as plain text. `js/katex-select.js` (loaded on every topic page by the template) replaces any select whose options contain math with a custom popup; scan its `.ks-button`, not the `<select>`.
- **Topic pages are build outputs (JSON is the source)** — every `<topic>.html` is rendered from `content/<topic>.json` + the template and is not in git. **How to apply:** edit the JSON or the template, run `node scripts/rebuild.mjs`, commit the JSON or template; there is no page to commit. Direct HTML edits are overwritten and never reach git.
- **Widget registry blocks carry `slug + params`** — in `content/<topic>.json`, `widget` blocks reference an entry under `widgets/<slug>/` rather than inlining markup; `scripts/audit-no-inline-widgets.mjs` fails on new inline `<div class="widget">` markup in `raw` blocks. **Why:** `scripts/validate-widget-params.mjs` validates each block's `params` against `widgets/<slug>/schema.json`, so schema violations surface in CI, and the shared renderers keep chrome consistent. **How to apply:** follow [`widgets/README.md`](./widgets/README.md).
- **PLAN.md bullets are deleted at ship, not after** — if your work resolves a bullet in [`PLAN.md`](./PLAN.md), the PR isn't "shipped" until that bullet is removed in the same PR. For already-merged work whose bullet was missed, fix it immediately via a doc-only direct-to-main commit. **Why:** stale bullets mislead every future session's "what next" — the agent reads PLAN.md fresh each conversation and has no other signal that the work is done. This has been a recurring failure (e.g. the section-map parallelization fix shipped in PR #185 but its bullet sat at the top of PLAN.md for weeks). **How to apply:** after merging any PR, re-read PLAN.md end-to-end and grep it for keywords from the PR title/scope; if a bullet describes the shipped work, delete it. `git log` is the audit trail — no "Shipped recently" section.

## House conventions

- **Colors** live in `:root`: `--bg`, `--panel`, `--panel2`, `--ink`, `--mute`, `--line`, plus accents `--yellow --blue --green --pink --violet --cyan --orange`. Use these vars, never hex literals inside widgets. (Topic pages get the palette from `css/topic.css`; `--orange` lives in `css/notebook.css`'s `:root`, and light/contrast overrides in `css/theme-light.css` / `css/notebook.css`.) Beyond the palette, **role tokens** in `css/notebook.css` `:root` (every page loads it) name what a colour is for, with light values in `css/theme-light.css`: `--heading` (h2s, widget titles), `--inset` (inputs, readouts, sunk SVG panels), `--code-bg` / `--code-ink`, `--readout-ink`, `--hover` (button hover), `--on-accent` (text on an accent fill), `--note-ink`/`--note-bg`, `--ok-ink`/`--ok-bg`, `--bad-ink`/`--bad-bg`, `--lede-ink`, `--green-soft` / `--pink-soft` / `--yellow-soft` (accent text on its own tint), `--tint-yellow|blue|violet` (+ `-line`), `--tint-green-line`, `--tint-pink-line`, `--tint-neutral` (chip and cell washes), `--sunken`, `--hairline`, and `--accent-text-mix` (use `color-mix(in srgb, <hue> var(--accent-text-mix), var(--ink))` for a non-palette hue as text: 100% in dark, pulled toward ink in light). A colour only one page needs is a page token in that page's `:root` (or its topic `css`) plus an `html[data-theme="light"]` value.
- **KaTeX delimiters**: `$…$` inline, `$$…$$` display, plus `\(…\)` and `\[…\]`. Configured in the template's KaTeX loader — don't invent new ones. Shared macros (`\Spec`, `\Gal`, `\Hom`, …) are `KATEX_MACROS` in `scripts/lib/topic-shell.mjs`; page-specific ones go in the topic's `katexMacros`.
- **Widget chrome**: wrap interactives in `<div class="widget">` with `<div class="hd"><div class="ttl">…</div><div class="hint">…</div></div>`. Use `.readout`, `.row`, `.note`, `.ok`, `.bad` for standard sub-elements.
- **Topic levels**: `concepts/index.json` → `levels` (`prereq` / `standard` / `advanced` / `capstone`) is the one source; the mindmap colours and filters by it. Index cards show it as a badge in the card title — `<span class="level advanced">advanced</span>` for prereq / advanced / capstone, none for standard — and `validate-meta-pages.mjs` fails on any card that disagrees.
- **SVG**: use the shared helpers, include `viewBox`, let CSS size it. **Label colour:** a `<text>` with no `fill` of its own (or from an enclosing `<g fill>`) is drawn in `var(--ink)` by `css/topic.css`; a `fill` you write is honoured exactly, so write a token, never a literal: `var(--on-accent)` for a label on an accent-filled shape, `var(--ink)` / `var(--mute)` / an accent on the panel, `color-mix(in srgb, var(--<hue>) var(--accent-text-mix), var(--ink))` for accent text on a wash of its own hue. A label on a heatmap or cell whose strength varies picks `--on-accent` or `--ink` by that strength. A label drawn over a mark smaller than itself (the dot it names) or over plotted data gets `class="halo"`, a panel-coloured stroke behind its glyphs. (`drawNode`'s label defaults to `var(--ink)`.)
- **Storage**: the complete list of browser-storage keys; don't add others, cookies, or IndexedDB — anything else goes in memory for the session. A new key must be added here in the same change (`audit-doc-drift.mjs` gates it).
  - `localStorage`: `mvnb.progress.v1` (mastery, `MVProgress` in `js/progress.js`); `mvnb.theme` (dark/light/contrast, `js/theme-toggle.js`); `mvnb.display` (reader prefs record — widgets/quizzes/links-to-other-topics hidden, contents rail put away, reading width, reading view — `js/display-prefs.js`); `mvnb.search.recent.v1` (search.html recent queries); `mvnb.tours.v1` (tours.html reading position for the resume banner); `mvnb.review.skip.v1` (review.html concepts the reader removed from the review queue); `mvnb.pathway.goal` (pathway.html: the concept id of the reader's goal, so a visit without one in the address opens on it); `mvnb.mindmap.layout.v5.<hash>` (mindmap.html cached force layout, keyed by a content hash).
  - `localStorage`, web-app prototype only (`app/`): `mvnb.history.queue.v1` (events waiting to be sent to the service while it is unreachable).
  - `sessionStorage`: `mvnb.tourHandoff` (a one-shot `{tour, stop, page}` payload `tours.html` writes when a stop is clicked and `js/tour-banner.js` reads-then-deletes on the destination, so the tour-guide banner knows which tour you entered); `mvnb.lucky.last` (the `page#widget` the home page's "Show me something to play with" button last sent this tab to, so the next click picks another).
- **Outcome events**: the quiz and teaching runtimes publish what a reader does (a quiz answer, mastery, a prediction, a goal met) as a bubbling `mv:outcome` DOM event; the contract (kinds, `detail` fields, when each fires) is [`widgets/README.md`](./widgets/README.md) § "Outcome events". Read outcomes from the event, never from a runtime's markup.
- **Reader display preferences**: `js/display-prefs.js` exposes `window.MVDisplay.toggleWidgets()`, `toggleQuizzes()`, `toggleLineage()`, `toggleRail()`, `setView()`, `cycleView()`, `showAll()`, `current()`. Preference surfaces on `<html>` as `data-hide-widgets` / `data-hide-quizzes` / `data-hide-lineage` / `data-hide-rail` / `data-view`. On topic pages the bar's **Display** menu holds labelled controls (view: Read, Quiz beside the text — from 1360 px — or Quizzes only, laid out by `js/reading-view.js`, hotkey `v`; theme; show interactive figures, quizzes, links to other topics) and the **Contents** button puts the rail away; other pages get icon toggles next to the theme toggle. Escape restores hidden figures, quizzes and links (not the rail). Cross-tab sync via the `storage` event. Topic pages ignore the reading-width setting: their measure is fixed by the template.
- **Counts in the home page's opening sentence**: the two `<span class="tg-num">` values (topics, concepts) in `index.html`'s `p.lede` are owned by `scripts/inject-index-stats.mjs`. Don't hand-edit — run the script (or just `node scripts/rebuild.mjs`) and the numbers will match the live corpus.
- **Index sections**: the canonical topic → subject mapping is `concepts/sections.json`. `validate-concepts` fails if a registered topic is missing from it. The 13 sections:
  1. **Logic & Foundations** (blue) — naive set theory, model theory, computability, proof theory.
  2. **Algebra & homological** (yellow/pink/violet) — abstract algebra, category theory, representation theory, commutative/homological algebra, derived categories, group cohomology.
  3. **Higher categories & toposes** (violet) — elementary topoi, Heyting algebras, Grothendieck sites, simplicial sets, ∞-categories, cocartesian fibrations, ∞-topoi.
  4. **Analysis** (pink/cyan) — real analysis, measure theory, complex analysis (+ advanced sequel), functional analysis, operator algebras, harmonic, Sobolev, dynamical systems, fixed-point theorems, wavelets.
  5. **Probability & statistics** (cyan) — probability theory, mathematical statistics, stochastic processes/calculus, large deviations, random walks, information theory, mathematical biology.
  6. **Geometry & topology** (violet/green) — point-set, algebraic topology, smooth manifolds, differential forms/geometry, Riemannian geometry, Lie groups, Riemann surfaces, K-theory, index theorem, Calabi–Yau, Ricci flow, mirror symmetry.
  7. **Number theory** (yellow/pink) — Galois, quadratic reciprocity, sums of squares, algebraic number theory, p-adics, adèles, Frobenius & reciprocity, class field theory, heights, analytic NT.
  8. **Modular forms & L-functions** (cyan/pink) — upper half-plane, modular forms, theta, Hecke, Dirichlet/Euler products, analytic continuation, zeta values, L-functions, Galois reps, moonshine, Sato–Tate, BSD, modularity & FLT.
  9. **Algebraic geometry** (green/cyan/violet) — projective plane, Bézout, schemes, sheaves, morphisms, functor of points, elliptic curves, singular cubics, moduli, sheaf cohomology, stacks, étale cohomology, algebraic spaces, Chow, π₁ét, higher-genus curves, group schemes, deformation theory, algebraic de Rham.
  10. **Combinatorics & graph theory** (yellow/green) — spectral graphs, matroids, probabilistic method, extremal, simplicial complexes, expanders, Ramsey, additive NT, knot polynomials, coding theory.
  11. **Mathematical physics** (orange/violet) — classical Hamiltonians, statistical mechanics, Schrödinger, gauge theory.
  12. **Control theory & optimization** (pink) — optimal control & dynamic programming, combinatorial and convex optimization, mathematical finance, Kalman filtering, MDPs, POMDPs, reinforcement learning, game theory.
  13. **Learning theory & data science** (blue) — statistical learning theory, kernels & RKHS, deep-learning theory, probabilistic graphical models, information geometry, score-based generative models, causal inference, topological data analysis, spectral methods.
- **Card color palette**: each card uses one of the seven accent colors via the `.y`, `.b`, `.p`, `.g`, `.c`, `.v`, `.o` classes on its thumb SVG. Pick a color that harmonizes with the section rather than strictly matching — variety inside a section is fine.
- **Cross-page callbacks**: when a concept's `prereqs` reference an id owned by another topic, the section ends with an `<aside class="callback">` listing "See also" links to the target anchors. Insertions are mechanical — `node scripts/audit-callbacks.mjs --fix` (in the rebuild chain). The audit mode (no flag) and a light smoke-test guard both enforce coverage.
- **Per-page changelog footers**: every topic page, and every meta page that opts in, ends with a `<details class="changelog">` block that `js/changelog.js` renders from `changelogs/<page>.js`, a build output of `scripts/build-changelogs.mjs`: the page's commits from `git log` that changed what a reader of the page can read (its rendered text, and a topic's quiz bank, by at least a sentence's worth of words; widget re-plumbing, injected asides, attribute and script edits don't count, however many pages they touch), plus its creation. "Recently updated" dates each topic by its newest row. The rule lives in `scripts/lib/page-history.mjs`. Nothing to run by hand; rows are never stored in content or HTML. A meta page opts in with `<script src="./changelogs/<page>.js"></script>` + `<script src="./js/changelog.js"></script>` where the footer goes (and the `details.changelog` rules in its `<style>`).

## Page-global helpers

Every topic page loads [`js/page-helpers.js`](./js/page-helpers.js) (`$`, `$$`, `SVG`, `ensureArrow`, `drawArrow`, `drawNode`, `setMathHTML`) synchronously before any widget script. A script that rewrites a readout or label containing maths writes it with `setMathHTML(el, html)`, which typesets the `$…$` with the page's KaTeX macros; `textContent` leaves the TeX raw. Pages whose body uses `make3DDraggable` also get [`js/page-helpers-3d.js`](./js/page-helpers-3d.js) (`vsub`/`vadd`/…, `proj3`, `curvColor`, `make3DDraggable`); the template detects this. Call them from widget scripts; never copy them into a page. Functions only one page's widgets share go in that topic's `helpers` field. Changing a shared helper changes every page — prove it with `visual-snapshot` (§ Verification). **Full reference: [`widgets/README.md`](./widgets/README.md) § "Page-global helpers"** (API surface + the `make3DDraggable` usage pattern + the three recurring gotchas: drag decimation, legend coords, readout discoverability).

## Quiz + progression (Brilliant-style)

Every new topic ships with a `quizzes/<topic>.json` bank. **Full reference: [`quizzes/README.md`](./quizzes/README.md)** — bank schema, the ten question types (`mcq`, `numeric`, `complex`, `multi-select`, `ordering`, `proof-completion`, `matching`, `spot-the-error`, `construction`, `guess-my-rule`), three-tier mastery model, and the quiz widget's behaviour.

The minimum operational checklist:

- **Page wiring** — the template loads `js/progress.js`, `js/quiz.js` and the generated `quizzes/<topic>.js`, and ends the body with `MVQuiz.init('<topic-id>')`. Nothing to add per page.
- **Placeholders** — a `quiz` block (`<div class="quiz" data-concept="<concept-id>"></div>`) at the end of each concept's section. `data-concept` must match an `id` in `concepts/<topic>.json`.
- **Bank** — `quizzes/<topic>.json` keyed by concept id. Each entry has `questions` (v1 tier, required, ~3 questions); optional `hard` (2–3 questions chaining two concepts or probing counterexamples), unlocked after v1 mastery; optional `expert` (2–3 deepest-consequence questions), unlocked after hard.
- **Generated bank** — after editing a bank, run `node scripts/rebuild.mjs` (or `node scripts/build-quizzes-bundle.mjs`). Pages read `quizzes/<topic>.js`, not the JSON.
- **Mastery API** — `MVProgress` (in [`js/progress.js`](./js/progress.js) — see JSDoc at top) tracks v1/hard/expert tiers under `localStorage.mvnb.progress.v1`. Only **v1** gates downstream concepts on `pathway.html`; hard/expert gate nothing.

## Concept graph

`concepts/<topic>.json` is the per-topic concept graph. Each concept has `id`, `title`, `anchor`, `prereqs`, `blurb`. Prereqs may reference ids from other topic files — cross-topic edges are the spine of [`pathway.html`](./pathway.html).

**Full reference: [`concepts/README.md`](./concepts/README.md)** — schema, anchor contract, topic registration (in `concepts/index.json` + `concepts/sections.json`, plus `concepts/capstones.json` for capstones), validation flow, callback semantics.

After editing anything under `concepts/`, run `node scripts/rebuild.mjs`: it rebuilds `concepts/bundle.js`, validates the graph (`validate-concepts.mjs`), checks the anchor contract (`smoke-test.mjs`), and inserts callbacks (`audit-callbacks.mjs --fix`, forward) and backlinks (`inject-used-in-backlinks.mjs --fix`, reverse) for new cross-topic prereqs.

## Page scaffolding — required on every topic page

The template renders the required scaffolding on every topic page: the top bar `<nav class="toc">` (Contents button, the notebook's name linking home, search, the four ways in the home page's bar has, the Display menu), the `<aside class="sidetoc">` contents rail, the page opening (field, then the hero, then the "Builds on" / "Leads to" lines `js/topic-lineage.js` fills and the guided-tour line), the `MVQuiz.init` call and the page end (previous and next topic from `js/breadcrumb.js`, changelog). `smoke-test.mjs` checks the home link and quiz wiring, `test-topic-jsdom.mjs` that the sidetoc populates. Don't add them to content JSON. The page's layout (one 829 px column that prose, figures and quizzes share, the rail left of it, the margin right of it where "See also" / "Used in" sit from 1400 px) is set in `css/topic.css`. Up to 700 px wide (phones) the nav is one row (`css/topic.css`): Contents (the rail as a drawer, `js/sidetoc.js`, the only sections control), back, field and topic, and a "more" button opening `#toc-more` (search, site links, the display controls; `js/breadcrumb.js`; previous and next topic are at the page end); wider, `#toc-more` is `display:contents` and its contents sit in the bar. `test-browser-smoke.mjs`'s `PHONE_PAGES` checks that bar at 390 px.

## Registering a new page

Use the scaffolder: **`node scripts/new-topic.mjs <slug> <section>`**. It creates `content/<slug>.json` (the page source: TODO hero, an intro section with a quiz block) and renders the topic HTML from it, writes `concepts/<slug>.json` (one placeholder concept, `<slug>-intro`, owning `#intro`) and `quizzes/<slug>.json` (a one-question bank for it), registers the slug in `concepts/index.json` (with a level) and `concepts/sections.json`, inserts a draft `<a class="card">` into `topics.html` (the all-topics page), appends a README bullet, and prints the remaining steps.

After scaffolding, you still need to:

1. **Replace the draft card in `topics.html`** — the scaffolder leaves literal "draft" text in the thumb SVG and a placeholder `.desc`. Both are flagged by `audit-draft-index-cards.mjs`. Replace with: (a) a motif SVG matching one of the topic's central diagrams, (b) a 1–2 sentence `.desc`, (c) a `.tag` with 3–4 dot-separated keywords. See `category-theory`'s card as the template.
2. Replace the placeholder concept, its question and the TODO markers with real sections, concepts and quiz banks; revise the auto-stub README bullet in [`README.md`](./README.md).
3. If it's a capstone, add an entry (with `section` field) to [`concepts/capstones.json`](./concepts/capstones.json).
4. **Run `node scripts/rebuild.mjs`** — the page is rendered from JSON, generated files are rebuilt, validators run, and any drift is surfaced. Its last step, `audit-doc-drift`, fails on the hand-written concept counts in `README.md` and `PLAN.md` the new concepts changed; update them to the values it prints.

## Registering a new widget

Quickstart: `node scripts/new-widget.mjs <slug> [--family <f>] [--dimension 2d|3d] [--gesture <g>] [--role <r>]` scaffolds `widgets/<slug>/` with `schema.json` (draft 2020-12, `meta` block, minimal `{ widgetId, title, hint? }` params), `index.mjs` (pure `renderMarkup` + `renderScript` stubs with `TODO(<slug>)` markers), and a short `README.md`. Re-runs are a no-op ("already exists", exit 0); `--force` overwrites. After editing the schema and renderer, add `{ "type": "widget", "slug": "<slug>", "params": { "widgetId": "w-foo", … } }` plus `{ "type": "widget-script", "ref": "w-foo" }` (where its script goes) to the relevant `content/<topic>.json`, then run `node scripts/rebuild.mjs --only widget-params` to AJV-validate, and `node scripts/rebuild.mjs` for the full chain. See [`widgets/README.md`](./widgets/README.md) for the registry contract and the manual reference.

## Verification (required before claiming done)

`rebuild.mjs` passing is necessary, not sufficient: it never runs a real browser. The reader's browser is desktop Firefox, so a change a reader can see is checked in Firefox. The tests serve the pages on disk, which are build outputs: rebuild first, or they test the last build.

```bash
node scripts/test-browser-smoke.mjs                              # curated sample of pages, real headless Firefox, zero network
node scripts/test-browser-smoke.mjs --all-pages                  # + every other served page (what CI's site.yml runs)
node scripts/test-browser-smoke.mjs --only <slug>,…              # just these pages, any served page — check the page you edited
node scripts/test-browser-smoke.mjs --browser chromium           # the same in Chromium, plus the phone check
```

Every page fails on a page error, console error, or failed/external request (one Firefox message is not counted: "Invalid markup: Incorrect number of children" for MathML it laid out while the page was still arriving; MathML malformed in the settled page fails instead, and so does a formula typeset inside a formula already typeset), and on the **theme check**: any text `scripts/lib/contrast-check.mjs` finds below 3:1 fails the page, in the dark theme as loaded and again after it is switched in place to light and to high-contrast (sampled pages are checked at load and again after their interactions). There is no exemption list. Text a reader is not asked to read (hidden, screen-reader-only, emoji or separator glyphs) is excluded by the check's own rules; SVG labels are judged by the median of five samples along their midline. Text over a figure it does not live in (an HTML label over a `<canvas>` or `<svg>`, an SVG over a canvas) is judged the same way against what the figure paints there, canvas pixels included (WebGL too: the smoke test installs `scripts/lib/canvas-recorder.mjs`, which keeps WebGL pixels readable), and text drawn on a 2D canvas against the pixels around it. Text the check cannot judge (over a canvas it cannot read, or canvas text painted with a gradient or pattern) fails the page as well. Text inside a WebGL scene is pixels no check can read; the widget audit (`scripts/audit-widget-design.mjs`) lists such canvases as not judged, and its W6 frame check sees SVG elements, HTML labels positioned over a figure and canvas text. If the check flags text a reader does not need, fix it with a narrow rule and a fixture there, not a page exemption; deliberately faint text that carries information is a readability bug — mute it, don't fade it. After changing the check itself, run `node scripts/test-contrast-check.mjs`. Pages in the sample (`PAGES` / `META_PAGES` in `scripts/test-browser-smoke.mjs`) are also checked for rendered KaTeX and a populated sidetoc, get widgets driven with real mouse input, and some have a quiz answered and the page reloaded to check persisted mastery. Every other topic page is checked for rendered KaTeX (no error badges, no raw TeX), a populated sidetoc and changelog; every other hand-written page (root and `sections/`) for the topic pages' frame — the shared top bar, body text in Charis SIL, no horizontal overflow, a populated rail where it has one. A new page or widget gets no interaction check until you add it to `PAGES` or exercise it by hand. Everything runs at 1280 px except `PHONE_PAGES`, loaded in Chromium only (Playwright's Firefox has no phone emulation) as a 390 px touch phone: bar height, both nav panels, the theme check with the "more" panel open, and no horizontal page overflow.

**Changing the template, shared CSS, or shared helpers** (`scripts/lib/topic-shell.mjs`, `css/*.css`, `js/page-helpers*.js`, a shared widget renderer) can alter all 211 pages. Prove it altered only what you meant with a whole-corpus before/after diff:

```bash
node scripts/visual-snapshot.mjs capture /tmp/vs-before        # on the tree before your change (build outputs rebuilt)
node scripts/visual-snapshot.mjs capture /tmp/vs-after         # after it (rebuild first)
node scripts/visual-snapshot.mjs compare /tmp/vs-before /tmp/vs-after
```

`compare` lists per-page differences in layout boxes, computed styles, text, SVG content, globals and errors, and exits non-zero on any; `--only a,b` restricts either command. A full capture takes minutes.

For a hands-on look, `python3 -m http.server 8000` and open `http://localhost:8000/<page>.html` — or drive it from an agent with a browser MCP; see [`docs/agent-environment.md`](./docs/agent-environment.md). Also check:

- **Index card**: open [`topics.html`](./topics.html), find the new card in its section, click through. The home page ([`index.html`](./index.html)) finds the new topic by title as you type.
- **Pathway**: if the page adds concepts with prereqs from other topics, load [`pathway.html`](./pathway.html) and confirm the new nodes appear in the right state.
- **PLAN.md bullet check**: if any item in [`PLAN.md`](./PLAN.md) describes work this PR resolves, delete that bullet in the same PR. After merging, re-read PLAN.md and audit nearby bullets — if "the fix shipped in PR #N" is true for any of them, remove them in a doc-only direct-to-main commit. See the "PLAN.md bullets are deleted at ship" pitfall above for why this matters.

When reporting, say which checks ran. Automated checks don't judge whether a widget teaches well or looks right — say so rather than claiming a visual feature works.

## Parallelization protocol

You may spawn multiple agents to draft independent pages in parallel. Every such agent must:

1. Read `AGENTS.md` (this file) and `PLAN.md`.
2. Read `content/category-theory.json` for style before writing markup.
3. Read one page with similar subject matter (e.g. drafting `bsd` → also read `L-functions` and `elliptic-curves`) so notation and callbacks match.
4. Write only the assigned `content/`, `concepts/` and `quizzes/` files. Do not touch `index.html`, `topics.html`, `README.md`, or `PLAN.md` — the orchestrating session handles registration so edits don't conflict.

Side tasks that are safe to parallelize with page drafting: concept-graph validation scripts, concept-map JSON for an already-published page, CSS-only refactors scoped to a single file.

## What not to do

- Don't create new `.md` files for planning, status, or decisions. Work from conversation context.
- Don't hand-write what an established library already does well: plotting, axes and label placement, graph layout, dragging, 3D. The hand-written-only rule of the static era is withdrawn; it is why some 1,700 widgets each place their own axes and labels, and where most of the drawing bugs came from. A dependency is chosen deliberately: pinned, shipped with the site (no third-party request at runtime), working offline and in all three themes, and listed in `PLAN.md` § "Web app" with what it is used for.
- Don't add a framework, a bundler or TypeScript piecemeal in a feature PR. The stack for the web app is one decision, recorded in `PLAN.md`; until it is made, a page that needs a library loads it as a plain script or module.
- Don't edit `<topic>.html`, copy shared helpers or shell markup into a page, or write a new `inject-*` script for page-level markup — change the template.
- Don't claim a page is done without the browser checks in § Verification.
- Don't commit scratch verification scripts or screenshots into the repo. The repo is public; keep it free of throwaway instrumentation.
- Don't list the repo root to find topic pages or open `<slug>.html` by path: enumerate topics with `topicSlugs()` and read a page with `readTopicPage()` / `allPages()` from [`scripts/lib/site-files.mjs`](./scripts/lib/site-files.mjs), which know where rendered pages are written and fail on a missing one.
- Don't re-implement concept / quiz / topic-HTML parsing in a new audit script. Import `loadContentModel()` from [`scripts/lib/content-model.mjs`](./scripts/lib/content-model.mjs) — it memoizes a normalized model across all topics (concepts, quiz banks, reverse adjacency, cross-topic edges, parsed HTML). Shared audit helpers live in [`scripts/lib/audit-utils.mjs`](./scripts/lib/audit-utils.mjs). Bespoke `JSON.parse` loops in new audits are a code-smell the reviewer will flag. *Exception: scripts that need raw verbatim JSON bytes with role-specific error semantics — the bundle builders (`build-concepts-bundle`, `build-quizzes-bundle`, `build-home-index`), `inject-index-stats`, `audit-starter-concepts`, and `validate-meta-pages` (validates index.html/meta-page internals the content model doesn't expose) — stay bespoke by design; and for widget-block instances in `content/*.json`, import [`scripts/lib/widget-instances.mjs`](./scripts/lib/widget-instances.mjs) instead (the content model never reads `content/*.json`).*
