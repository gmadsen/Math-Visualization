# app/: the web-app prototype's site (Astro)

A **prototype slice**, built to judge a proposed stack by, not the start of a migration. It builds one topic page,
`category-theory`, with Astro from the repository's own content files (`content/`, `concepts/`, `quizzes/`, read in
place through content collections, never copied), plus a "Your record" page for the one live feature (the reader's
history, held by [`../service`](../service/README.md)). Terms (static site, web app, service, live feature) and rules
A1–A7 are in [`docs/design-principles.md`](../docs/design-principles.md).

What is on the page:

- Hero, sections, top nav and sidebar of sections, quizzes and the changelog footer, in the notebook's existing look
  (`css/` reused as it is; dark, light and high-contrast themes).
- **Maths typeset at build time**: KaTeX's own auto-render runs over the page in jsdom during the build
  (`src/lib/katex-ssr.ts`), so text is readable before any script runs. The runtime pass stays, for what widget
  scripts and quizzes write after load. KaTeX is served from this site, not a CDN.
- **The 14 legacy widgets run unchanged**: their markup comes from the existing registry renderers
  (`widgets/<slug>/index.mjs`, through `scripts/lib/render-doc.mjs`) and their scripts run on the existing page-global
  helpers and runtimes (`js/page-helpers.js`, `js/widget-teach.js`, …), copied into the build as they are.
- **One widget rebuilt as a React island**, `w-pb` ("Pullback in Set: predict its size"), shown right after the legacy
  version, both labelled. Logic in `src/islands/pullback/pullback.ts` (framework-free), component in
  `PullbackPredict.tsx`, build-time params validation in `params.ts`. Its maths is pre-typeset at build time, so the
  island ships no KaTeX. Outcomes leave the island as a DOM event (`mv:outcome`), so nothing outside it knows it is React.
- **The history client** (`src/client/history.ts`): records quiz answers, mastery, and widget predictions and goals;
  queues them in `localStorage` (`mvnb.history.queue.v1`); sends them when the service is reachable; shows the
  `static` / `connected` mark in the bottom-right corner (A6), updated in place every 3 s.

## Requirements

Astro 7 needs **Node ≥ 22.23.4** (this machine's system Node is 20.10.0). For this prototype Node 26.15.0 (current LTS)
was installed for the user only, without touching the system: the official tarball, checksum-verified, unpacked to
`~/.local/opt/node-v26.15.0-linux-x64`, and put first on `PATH` per shell:

```bash
export PATH=~/.local/opt/node-v26.15.0-linux-x64/bin:$PATH   # fish: set -x PATH ~/.local/opt/node-v26.15.0-linux-x64/bin $PATH
```

The build also reads two outputs of the existing pipeline (the concept bundle and this page's changelog), so run the
repo's own setup once: `npm ci --prefix scripts && node scripts/rebuild.mjs --build-outputs` at the repo root.

## Build and run

```bash
cd app
npm ci
npm run build          # static build in dist/: works from any static server, under any sub-path
npm run serve          # the web app's front: http://127.0.0.1:48730/ (dist/ + /api/ forwarded to the service)
```

Start the service in another terminal (`cd service && uv run mv-service`), or run both with Docker from the repo root
(`docker compose up --build`). The front's address and the service it forwards to are configurable:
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

## What is prototype-grade

- One page. The `topics` collection and `[slug].astro` route are general, but only `category-theory` is matched.
- Two schemas for one shape: the zod schema in `src/content.config.ts` mirrors `schemas/topic-content.schema.json`.
- The island's sets and maps are in `w-pb.setup.json`, because the legacy widget keeps them inside its script; a real
  migration would move them into the content block's params.
- Legacy quiz and widget outcomes are read from the DOM they already maintain (feedback colour, MVTeach classes) and
  mastery by wrapping `MVProgress.setMastered`; it works, and it is coupled to that markup.
- **`file://` does not fully work**: Chromium refuses ES-module scripts from `file://`, and Astro's islands and bundled
  scripts are modules. Text, maths, legacy widgets and quizzes work; the island stays as its server-rendered markup and
  the console shows CORS errors. From any static server, including under a sub-path, everything works.
- `server/front.mjs` is a small plain-Node server for one reader on loopback: no TLS, no auth, no caching policy.
- Telemetry is off via `ASTRO_TELEMETRY_DISABLED=1` in the npm scripts and the Dockerfile; the dev toolbar is off.
