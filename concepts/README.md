# Concept graph

Each topic page has a concept graph under `concepts/<topic>.json`. The graph's nodes are concepts (atomic learning units); the edges are prerequisite relations. Edges may cross topic boundaries — that's the entire point of [`pathway.html`](../pathway.html), which renders the union graph and gates downstream concepts on `MVProgress` mastery state.

This file documents the per-concept schema, the anchor contract that links a concept to its HTML section, and the validation flow.

## Per-concept schema

Every entry in `concepts/<topic>.json`'s `concepts` array must carry these fields (`why` is optional):

- **`id`** — unique concept id across the whole notebook, kebab-case (e.g. `sato-tate-measure`). Other concepts' `prereqs` reference this id, possibly across topic files. Duplicates are a hard validation failure.
- **`title`** — short human-readable title shown in `pathway.html`'s route and in a concept's details there.
- **`anchor`** — matches an `id="..."` attribute on the corresponding `<section>` of the topic page (its markup lives in `content/<topic>.json`). See "Anchor contract" below.
- **`prereqs`** — array of concept ids (may reference concepts from other topic files). Drives the `locked → ready → mastered` state machine on `pathway.html`. Cycles are a hard validation failure.
- **`blurb`** — 1–2 sentence summary, shown in a concept's details on the pathway.
- **`why`** — optional: `{ "<prereq id>": "<sentence>" }`, for each prereq one sentence (`$…$` maths allowed, at most 200 characters) that says what this concept uses it for. The pathway shows it as "Why this step?" beside the next concept and in both concepts' details. Take it from the section's text: if the section never uses the prereq, that is a finding about the prereq, not a sentence to write. Written so far for the route to `solvability-by-radicals` only. `validate-concepts.mjs` rejects a key that is not a prereq.

JSON Schema lives at `schemas/concept.schema.json` and is enforced by `scripts/validate-schema.mjs`.

## Anchor contract

`pathway.html` builds the link to a concept's page as `<topic>.html#<anchor>`, so the `<section>` for that concept (in `content/<topic>.json`) must carry an `id="<anchor>"`:

```html
<section id="measure">
  <h2>2. The Sato–Tate measure</h2>
  …
</section>
```

```json
{ "id": "sato-tate-measure", "anchor": "measure", … }
```

A mismatch (missing `id=`, typo, moved section) is a **silent 404** on the deep link — the page opens but doesn't jump to the right section. `scripts/smoke-test.mjs` is the gate: it refuses to exit 0 if any concept's `anchor` has no matching `id="<anchor>"` in `<topic>.html`.

Common pitfall: when renaming a section, its `id` attribute and the concept's `anchor` field must stay in sync. Run `node scripts/rebuild.mjs` (which includes `smoke-test.mjs`) after any rename.

## Topic registration

A new topic file must be registered in three places:

- **`concepts/index.json`** — the master list of topics. Drives bundle generation, `pathway.html`, and `search.html`.
- **`concepts/sections.json`** — maps each topic to one of the 13 subjects (Logic & Foundations, Algebra & homological, Higher categories & toposes, Analysis, Probability & statistics, Geometry & topology, Number theory, Modular forms & L-functions, Algebraic geometry, Combinatorics & graph theory, Mathematical physics, Control theory & optimization, Learning theory & data science). `validate-concepts.mjs` fails if a registered topic is missing from `sections.json`; the page template also reads it for the page's `data-section`.

- **`concepts/subjects.json`** — the areas of the Mathematics Subject Classification (MSC2020) the topic belongs to, the main one first: a class and a letter (`"14F"`), or the two digits alone for a class the file does not split. `validate-concepts.mjs` fails if a topic has none or a code is unknown; `stats-subjects.mjs` writes `audits/subject-coverage.md`, the areas no topic covers.

`node scripts/new-topic.mjs <slug> <section>` does the first two; choose the subject codes by hand.

If the new page is a **capstone**, also extend `concepts/capstones.json` with a capstone entry. Each capstone entry needs a `section` field (one of the subject names) — `pathway.html`'s goal picker lists goals by it (a field, then a goal in it).

`concepts/lucky-widgets.json` is the curated list the home page's "Show me something to play with" button picks from: `{ "topic", "widget" }` pairs, each a widget id on that topic's page that is playable at once and shows something within seconds. `validate-meta-pages.mjs` fails if a topic or widget id in it stops existing; `build-home-index.mjs` bundles it into `home-index.js`.

## After editing anything under `concepts/`

Run these three checks in order:

```bash
node scripts/build-concepts-bundle.mjs   # regenerate concepts/bundle.js so pages see the change
node scripts/validate-concepts.mjs       # duplicate ids, broken prereqs, cycles, missing anchor/blurb
node scripts/smoke-test.mjs              # anchor contract — every concept's anchor resolves on its topic page
```

Or just run `node scripts/rebuild.mjs`, which runs all three plus the rest of the chain. The bundle rebuild matters for every page that reads the graph — `pathway.html` says the data did not load if the bundle is missing, and shows stale data if it is old.

## Why a separate bundle?

Browsers block `fetch()` of local JSON over `file://` to prevent same-origin tricks. The "double-click an HTML file" flow is non-negotiable for this notebook (workshop / offline / no-server contexts), so every `concepts/*.json` is flattened into `concepts/bundle.js` — a single file that assigns the union, without the concepts' blurbs, onto `window.__MVConcepts`. The hand-written pages that draw or list the graph read it. The blurbs are more than half of the bytes and most of those pages show none, so they are a file of their own, `concepts/blurbs.js`; a page that shows a blurb (`pathway.html`, `mindmap.html`) loads it after the graph, and it gives every concept its `blurb`. A topic page loads only its own part, `concepts/pages/<topic>.js`: its concepts, their direct links in both directions and the concepts its prose links to, in the same shape ([`scripts/lib/page-concepts.mjs`](../scripts/lib/page-concepts.mjs)).

`concepts/bundle.js`, `concepts/blurbs.js` and `concepts/pages/` are untracked build outputs: `node scripts/rebuild.mjs` (or `--build-outputs`) generates them, and a fresh clone needs that before pages work. Same pattern for the per-topic `quizzes/<topic>.js` (see [`../quizzes/README.md`](../quizzes/README.md)) and `widgets/bundle.js`.

## Cross-topic edges and callbacks

A `prereqs` entry that references a concept owned by another topic is a **cross-topic edge**. These are the spine of `pathway.html` and require a forward "See also" callback aside in the consuming concept's section:

```html
<aside class="callback">
  <strong>See also</strong>: <a href="./other-topic.html#anchor">Title</a> — short description.
</aside>
```

Mechanically inserted into `content/<topic>.json` by `node scripts/audit-callbacks.mjs --fix` (idempotent via `<!-- callback-auto-begin -->` / `<!-- callback-auto-end -->` fences). The reverse direction — "Used in" backlinks on the prereq side — is handled by `node scripts/inject-used-in-backlinks.mjs --fix`. Both injectors are wired into `rebuild.mjs`.

## Mastery and gating

`MVProgress` (in [`../js/progress.js`](../js/progress.js)) tracks per-concept mastery at three tiers (v1, hard, expert). Only **v1 mastery gates downstream concepts** on `pathway.html`:

- **locked** — at least one `prereqs` entry is not v1-mastered.
- **ready** — every `prereqs` entry is v1-mastered (or the concept has no prereqs); v1 itself is not yet mastered.
- **mastered** — v1 is set.

Hard and expert tiers unlock no further concepts; the pathway mentions them only in a concept's details. See [`../quizzes/README.md`](../quizzes/README.md) for the bank schema and tier semantics.
