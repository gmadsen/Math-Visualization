# Agent guide

Read this file before changing the repository, then read [PLAN.md](PLAN.md) for priorities and scope. Use an isolated worktree for shared checkout work. A pilot approval covers only the pilot. Confirm scope before extending changes across pages.

## Before editing

- **Reader-facing work** requires the [design principles](docs/design-principles.md). Cite rule IDs in reviews. Before drafting or editing a page, read [the authoring guide](docs/authoring.md) and [category theory](content/category-theory.json) or run `node scripts/read-prose.mjs category-theory`. View the rendered page in a browser.
- **Widgets** require the [selection guide](widgets/README.md#choosing-a-widget-when-authoring-a-topic) first. Reuse shared renderers, helpers and established drawing libraries. Pin and ship dependencies locally, support offline use and all three themes, and record each library’s purpose in [Web app](PLAN.md#web-app). Keep framework, bundler and TypeScript changes within the agreed stack.
- **Textbook checks** follow [maths-check](.claude/skills/maths-check/SKILL.md). Claim the page with `node scripts/maths-check.mjs claim <slug>` and leave it alone if the claim fails. Only a full check earns the commit trailer `Maths-checked: <slug>`. Run `node scripts/maths-check.mjs` for status. Keep reports private.
- **Math check records** belong in the separate private `maths-checks` repository. [Commit and push each page’s records](.claude/skills/maths-check/SKILL.md#save-each-pages-records) as soon as you verify them, even if the page needs no changes.
- **Parallel page drafting** requires each agent to read this guide, the plan, the category theory JSON and a related page. Draft only assigned content, concept and quiz files. The coordinator handles registration, shared pages and docs.

## Setup

Use Node.js 24 to match CI. Run once per clone from the repository root. For the deployed build and local preview see [Run locally](README.md#run-locally).

```bash
git config core.hooksPath .githooks
npm ci --prefix scripts
node scripts/rebuild.mjs --build-outputs
(cd scripts && npx playwright install firefox chromium)
```

The hooks refresh generated files after pulls, branch switches and rebases. Without them, rerun the build outputs command.

## Where changes belong

| Task | Source |
| --- | --- |
| Edit a topic | `content/<topic>.json`, [concepts](concepts/README.md) and [quizzes](quizzes/README.md). Generated HTML in `build/pages/` is overwritten. |
| Add a topic | `node scripts/new-topic.mjs <slug> <section>`, then [finish registration](docs/authoring.md#register-a-topic). |
| Edit or add a story | `stories/<slug>.json`, described by [its schema](stories/schema.json). One file is the whole story; the site serves it as `stories/<slug>.html`, rendered by the [story template](scripts/lib/story-shell.mjs), styled by `css/story.css`. Its links on `tours.html` and from the stories beside it are generated; a `widget` block puts a registry widget in it. |
| Change every topic | [Shared template](scripts/lib/topic-shell.mjs), `css/` and `js/`. Keep shell markup and shared helpers out of content. |
| Add a renderer | `node scripts/new-widget.mjs <slug>` and the [registry contract](widgets/README.md#adding-a-widget). |
| Build or audit | [Script catalog](scripts/README.md). Use [site-files](scripts/lib/site-files.mjs) to find pages, [content-model](scripts/lib/content-model.mjs) for graph, quizzes and parsed HTML, [widget-instances](scripts/lib/widget-instances.mjs) for raw params and [audit-utils](scripts/lib/audit-utils.mjs) for safe parsing. Reserve direct reads for checks needing raw bytes or data outside the model. |

## House conventions

- **Colors** — use theme tokens for all paint. See [colour roles and KaTeX macros](docs/authoring.md#typesetting-and-colour).
- **SVG** — give figures a viewBox, label them in theme colours and use a halo over data. Use [shared helpers](widgets/figures.md#page-global-helpers) for drawing and dynamic maths.
- **Widget markup** — supply a visible initial state and use [standard controls and readouts](widgets/README.md#adding-a-widget). Keep explanations in the surrounding prose.

### Storage

Keep other state in memory. No cookies, IndexedDB or unlisted keys. Update this inventory in the same change as any key change. `audit-doc-drift.mjs` checks it.

| Store | Keys |
| --- | --- |
| localStorage | `mvnb.progress.v1`, `mvnb.theme`, `mvnb.display`, `mvnb.search.recent.v1`, `mvnb.tours.v1`, `mvnb.review.skip.v1`, `mvnb.pathway.goal`, `mvnb.mindmap.layout.v5.<hash>` |
| localStorage with a service | `mvnb.history.queue.v1` for unsent events |
| sessionStorage | `mvnb.tourHandoff`, `mvnb.collectionHandoff`, `mvnb.collectionReturn`, `mvnb.lucky.last` |

## Verification

Run the rebuild, review tracked changes from fixers and check for drift. [Browser checks](docs/agent-environment.md) run separately.

```bash
node scripts/rebuild.mjs
node scripts/rebuild.mjs --no-fix
```

- For visible changes run `node scripts/test-browser-smoke.mjs --only <slug>` in desktop Firefox and check mobile usability with `--browser chromium`. Exercise new interactions manually or add them to the sample. Check figure behaviour, quiz choices and source pages.
- After shared widget runtime changes, run `node scripts/sweep-widget-formulas.mjs` to check maths revealed by interaction.
- For app changes or anything sensitive to build-time typesetting, test the [built site](README.md#run-locally) with `--root /tmp/mv-site`.
- For the template, shared CSS, helpers or shared renderers, capture the whole corpus before and after, rebuilding each tree first. Inspect every difference.

```bash
node scripts/visual-snapshot.mjs capture /tmp/vs-before
node scripts/visual-snapshot.mjs capture /tmp/vs-after
node scripts/visual-snapshot.mjs compare /tmp/vs-before /tmp/vs-after
```

Report checks run and what still needs human judgement. Keep scratch scripts, screenshots and private verification records outside the repository.

## Keep the plan current

Remove completed bullets in the same PR. After merging, reread the plan and search for missed items. Correct stale bullets promptly in a docs-only commit to main. Use git history for shipped work. Do not create new planning, status or decision files.
