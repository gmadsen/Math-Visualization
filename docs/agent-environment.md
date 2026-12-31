# Agent-environment guide

How an LLM agent verifies pages without a human at a browser. The checklist and commands live in [`AGENTS.md`](../AGENTS.md) § "Verification"; this file covers the details.

Prerequisites, once per clone: `npm ci --prefix scripts`, `(cd scripts && npx playwright install firefox chromium)`, and the build outputs (the topic pages and data files: `node scripts/rebuild.mjs --build-outputs`, or any full rebuild). No network is needed for the tests: the site ships KaTeX in `vendor/katex/` (a build output), and the tests block and report any non-local request.

## Automated real-browser checks

`scripts/test-browser-smoke.mjs` runs headless Firefox (Playwright) against a local static server: the reader's browser is desktop Firefox. It is the default browser check for an agent:

- The curated sample (`PAGES` / `META_PAGES` in the script) gets interaction checks: widgets driven with real mouse input (range tracks, buttons, SVG drags, katex-select popups, code cells) must change their DOM; some pages answer a quiz and reload to check persisted mastery.
- `--all-pages` adds every other served page: any page error, console error, or failed/external request fails it, and each topic page must also show rendered KaTeX (no error badges, no raw TeX) and a populated sidetoc and changelog.
- `--only a,b` checks just those pages, sampled or not (any served page).
- `--browser chromium` runs the same checks in Chromium, plus the 390 px phone check (`PHONE_PAGES`), which Playwright's Firefox cannot emulate.
- `--root <dir>` serves a built site (`node scripts/build-site.mjs <dir>`, which needs Node 22 or later and `npm ci` in `app/`): what a reader gets, with Astro's topic pages, maths typeset at build time. Without it the checkout is served, its topic pages (`build-pages.mjs`'s, rendered into `build/pages/`) presented at the root by the test's own server, maths typeset in the browser: the quick check of a content, template or shared-runtime change, not of the Astro build.

To check a page or widget outside the sample interactively, add an entry to `PAGES` (the interaction kinds are documented above it) or drive it yourself (next section).

`scripts/visual-snapshot.mjs capture` / `compare` proves a change to the template, shared CSS, or shared helpers altered nothing else across the corpus — see AGENTS.md § "Verification". It runs in Chromium, as does `audit-widget-design.mjs`: one compares a tree against itself, the other applies geometric rules, so neither depends on the reader's browser.

`scripts/test-topic-jsdom.mjs` (in the rebuild chain) boots every topic in jsdom and catches script errors and empty widgets, but sees no CSS, layout, or real input. A clean jsdom run is not a browser check.

### Contrast and typesetting failures

The smoke test checks text against its background at 3:1 in dark, light and high contrast. The sample also covers colour schemes and interaction states. [The contrast check](../scripts/lib/contrast-check.mjs) samples SVG labels and the pixels under labels over canvas or WebGL. It cannot inspect lettering drawn inside a WebGL scene. Keep those labels in HTML.

Fix unreadable information with colour tokens. For a false positive, add a narrow rule and fixture to the checker and run `node scripts/test-contrast-check.mjs`. Never exempt a page.

Firefox can report an incorrect MathML child count while a formula is still arriving. The smoke test checks the settled MathML instead. Nested typesetting, error badges and raw TeX still fail.

## Driving the browser yourself: chrome / Playwright MCP

For a look at a specific interaction, a browser MCP (`chrome-devtools-mcp`, `playwright-mcp`, or Claude in Chrome) drives a real browser against a local server:

1. Build the site (`node scripts/build-site.mjs /tmp/mv-site`; the checkout's root has no topic pages to serve) and start a server on it in the background: `python3 -m http.server 8765 --bind 127.0.0.1 --directory /tmp/mv-site`. After changing content or the template, build it again into a fresh directory.
2. Navigate to `http://127.0.0.1:8765/<page>.html`.
3. Read the console for script errors and KaTeX warnings; evaluate JS to assert on the DOM (count `.widget` children, scan for raw `$…$` text, confirm `MVQuiz` initialised).
4. Write screenshots to `/tmp/` or session scratch, **not** the repo.

When you scan a page for raw KaTeX leakage:

- Skip `<option>` text — native `<select>` popups are OS-drawn; `js/katex-select.js` shims this with a hidden native + custom popup. Scan via the `.ks-button` text, not the `<select>`.
- Skip `<annotation>` / `.katex-mathml` subtrees — KaTeX duplicates the source LaTeX into a hidden MathML annotation for accessibility. A naive `textContent` scan picks them up as false positives.
- Skip `aria-hidden="true"` subtrees — same false-positive class.
- SVG `<text>` elements cannot host KaTeX. If a node label needs math, it must live in `<foreignObject>` + `<div>`, then `renderMathInElement(svg)` after the build.

## Reporting

Say which checks ran ("browser smoke passed for X and Y; widget Z checked by hand via MCP"). Automated checks don't judge whether a widget looks right or teaches well; if nobody looked, say so rather than claiming a visual feature works.

## Where scratch verification scripts go

Ad-hoc verification scripts and screenshots belong outside the repo (session scratch or `/tmp`). The repo is public; keep it free of throwaway instrumentation. `.gitignore` catches `_verify*.js` and a few screenshot patterns as a backstop, not a license.
