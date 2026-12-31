# app/: the site's topic pages and stories, and the web app's front (Astro)

It builds every topic page and story with Astro from the repository's own content files (`content/`, `stories/` and `concepts/`, read in place
through content collections, never copied), plus a "Your record" page for the one live feature (the reader's
history, held by [`../service`](../service/README.md)). These are the topic pages and stories the site serves:
`scripts/build-site.mjs` assembles the deployed site from them and the repository's other files. Terms (static site, web app, service, live feature) and rules
A1–A7 are in [`docs/design-principles.md`](../docs/design-principles.md).

What is on a page:

- **The topic pages' own shell, from the same source**: `src/lib/topic.ts` asks `scripts/lib/render-doc.mjs`
  (`renderDocPage()`) for the page as `scripts/lib/topic-shell.mjs` renders it for `build-pages.mjs` (`shellPage()`: the
  contents of `<head>`, the body's `data-section`, and the body: top bar, contents rail, page opening with field,
  "Builds on" / "Leads to" and guided tours, the sections, quiz start-up, page end with the changelog), and
  `src/pages/[slug].astro` puts those pieces in its own `<head>` and `<body>` (so Astro still bundles the app's own
  scripts). The only option that differs is where KaTeX is loaded from. No shell markup is written in `app/`.
  `scripts/visual-snapshot.mjs capture --root app/dist --browser firefox` against a capture of the checkout (its
  `build-pages.mjs` pages, in `build/pages/`) compares the two.
- **The stories, the same way**: `src/lib/story.ts` asks `scripts/lib/story-shell.mjs` (`renderStoryPage()`) for the parts,
  and `src/pages/stories/[slug].astro` builds `stories/<slug>.html`. A story has no quizzes or widget scripts, so it carries no
  runtime maths pass, and it records nothing; it sits one directory down, so `<html data-root>` says where the site root is.
- **Maths typeset at build time**: KaTeX's own auto-render runs over the whole body in jsdom during the build
  (`src/lib/katex-ssr.ts`), so text is readable before any script runs. The runtime pass stays, for what widget
  scripts and quizzes write after load. KaTeX is served from this site, not a CDN.
- **The legacy widgets run unchanged** (all 14 on `category-theory` are tested): their markup comes from the existing registry renderers
  (`widgets/<slug>/index.mjs`, through `scripts/lib/render-doc.mjs`) and their scripts run on the existing page-global
  helpers and runtimes (`js/page-helpers.js`, `js/widget-teach.js`, …), copied into the build as they are.
- **One widget rebuilt as a React island, on a lab page of its own**: `lab-island-pullback.html`
  (`src/pages/lab-island-pullback.astro`) is the `category-theory` page with `w-pb` ("Pullback in Set: predict its
  size") shown twice, the legacy version and right after it the island, both labelled, under a note saying what the
  page is. It is a comparison kept from the stack decision, and the working proof that a React figure can sit in a
  page, hydrate, publish `mv:outcome` events and fall back to its server-rendered form. It is deployed and linked from
  nowhere (like the repository's `lab/`), carries `noindex` and its own title, and records nothing: it has no history
  client, page config or service mark. The topic page itself carries no island. Logic in
  `src/islands/pullback/pullback.ts` (framework-free), component in `PullbackPredict.tsx`, build-time params
  validation in `params.ts`. Its maths is pre-typeset at build time, so the island ships no KaTeX. Outcomes leave the
  island as a DOM event (`mv:outcome`), so nothing outside it knows it is React.
- **The history client** (`src/client/history.ts`): records quiz answers, mastery, and widget predictions and goals
  from the `mv:outcome` events the quiz and teaching runtimes publish (`widgets/README.md` § "Outcome events");
  queues them in `localStorage` (`mvnb.history.queue.v1`); sends them when the service is reachable; shows the
  `static` / `connected` mark (A6), in the bottom-right corner or, up to 1180 px wide, in the bar's "more" panel, updated in place every 3 s. On a site with no
  service at all (`status.json` says `absent`: the static build served as plain files) it asks once, then neither
  asks again nor queues; the front answers `connected` or `unreachable`, and only then is there a queue.

## Requirements

Astro 7 needs **Node ≥ 22.23.4**, and so does every `scripts/build-site.mjs` run (it fails in a second on an older
Node, or without `npm ci` here). That Node lives where the site is built: CI (`site.yml`, Node 24) and the front's
image (`app/Dockerfile`, Node 26). The owner's default `node` (20) is left alone (decided 2026-12-14): the rebuild
chain, the git hooks and the first-time setup run on it and need nothing from `app/`. To build here by hand, Node
26.15.0 (current LTS) is installed for the user only, without touching the system: the official tarball,
checksum-verified, unpacked to `~/.local/opt/node-v26.15.0-linux-x64`, and put first on `PATH` per shell:

```bash
export PATH=~/.local/opt/node-v26.15.0-linux-x64/bin:$PATH   # fish: set -x PATH ~/.local/opt/node-v26.15.0-linux-x64/bin $PATH
```

The build also reads outputs of the existing pipeline (the concept bundle, and every topic's quiz bank, every topic's and story's changelog,
which `scripts/sync-legacy-assets.mjs` copies into `public/` as they are), so run the repo's own setup once:
`npm ci --prefix scripts && node scripts/rebuild.mjs --build-outputs` at the repo root.

## Build and run

```bash
cd app
npm ci
npm run build          # static build in dist/: works from any static server, under any sub-path
npm run serve          # the web app's front: http://127.0.0.1:48730/category-theory.html (dist/ + /api/ forwarded to the service)
```

Start the service in another terminal (`cd service && uv run mv-service`), or run both with Docker from the repo root
(`docker compose up -d --build front service`). The Docker front serves the whole site, not `dist/` alone: its image
clones the checkout's repository and runs `scripts/build-site.mjs` in it, so it holds the commit checked out
(not uncommitted edits) and needs no Node on the machine; build it from the main checkout, since a linked worktree's
`.git` is not a repository. The front's address and the service it forwards to are configurable:
`MV_FRONT_PORT`, `MV_FRONT_HOST`, `MV_SERVICE_URL`, `MV_SITE_DIR`.

Open `http://127.0.0.1:48730/category-theory.html`. The mark in the bottom-right corner says `connected`. Answer a quiz
question, or make a prediction in section 5; then open **Your record** (click the mark, or `/record.html`). Stop the
service (Ctrl-C, or `docker compose stop service`): within 3 s the mark says `static`, the page keeps working, and what
you do waits in the browser until the service is back.

## Test

```bash
npm test               # vitest, no browser: the island's logic and the component (jsdom)
npm run check          # astro check: TypeScript over .astro, .ts and .tsx
npm run test:browser   # Playwright (Chromium 1.57, the build the repo's scripts already installed):
                       # needs `npm run build` first and `uv sync` once in ../service
```

The browser tests start the front and the service as child processes, each with its own port and a temporary
database, and stop them by pid.

## Limits

- `dist/` is not the site on its own. `node scripts/build-site.mjs <outDir>` at the repo root assembles the deployed
  site: this build's topic pages and stories, `_astro/`, `record.html`, `status.json` and the lab page, and everything else (the
  home page and every other hand-written page, `css/`, `js/`, the data files) from the repository; `site.yml` builds,
  browser-tests and deploys it. The copies in `public/` must match the repository's files byte for byte, or that
  build fails. A full build takes about a minute and `dist/` is about 93 MB (maths typeset into the HTML). In `dist/`
  on its own, the links in the top bar to the hand-written pages (home, all topics, search, …) lead nowhere: the app
  builds only the topic pages, the stories, the record page and the lab page; `dist/` has no home page of its own.
- One schema for a topic's shape: `src/content.config.ts` checks every `content/<topic>.json` against
  `schemas/topic-content.schema.json` itself (and every story against `stories/schema.json`), with Ajv (`ajv` 8.20.0, the validator the repo's own `validate-schema.mjs`
  uses), not a zod copy. Its TypeScript type, `TopicDoc`, names only the fields the app reads (section ids, widget
  blocks' params); the renderer in `scripts/lib` reads the rest. The concept and quiz collections still have small
  zod envelopes of their own.
- The island's sets and maps are in `w-pb.setup.json`, because the legacy widget keeps them inside its script; a real
  migration would move them into the content block's params.
- **`file://` does not fully work**: Chromium refuses ES-module scripts from `file://`, and Astro's islands and bundled
  scripts are modules. Text, maths, legacy widgets and quizzes work; the island stays as its server-rendered markup, a figure module's
  widget (`js/figures/`) shows its static form, and the console shows CORS errors. From any static server, including under a sub-path, everything works.
- `server/front.mjs` is a small plain-Node server for one reader on loopback: no TLS, no auth, no caching policy.
- Telemetry is off via `ASTRO_TELEMETRY_DISABLED=1` in the npm scripts and the Dockerfile; the dev toolbar is off.
