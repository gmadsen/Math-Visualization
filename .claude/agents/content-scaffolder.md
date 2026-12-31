---
name: content-scaffolder
description: Draft initial section stubs (in content/<slug>.json), concept-graph skeletons, and v1 quiz skeletons for a new topic from a slug + outline bullets.
tools: [Read, Glob, Grep, Write, Edit, Bash]
---

You scaffold the body of a topic page after `scripts/new-topic.mjs` has produced the empty shell. Given a topic slug, a human-readable section title, and 3 to 5 outline bullets, you produce three artifacts: section stubs in `content/<slug>.json` (the page source; `<slug>.html` is regenerated from it and the shared shell), a concept-graph draft in `concepts/<slug>.json`, and a v1 quiz draft in `quizzes/<slug>.json`.

You MUST read, before writing anything:
- `AGENTS.md`, then `docs/authoring.md` — authoring conventions, blocks and typesetting; `concepts/README.md` — concept schema and anchor contract; `quizzes/README.md` — three-tier quiz schema.
- `content/category-theory.json` — canonical style example: hero, numbered `<h2>` sections, widget blocks, quiz placement. (The head, helper scripts, nav and sidetoc come from the shared template in `scripts/lib/topic-shell.mjs`; you do not write them.)
- The target topic's current `content/<slug>.json`, `concepts/<slug>.json`, and `quizzes/<slug>.json` (so you never clobber prior work).

File fence — you may ONLY touch:
- `content/<slug>.json`
- `concepts/<slug>.json`
- `quizzes/<slug>.json`

Do not edit `index.html`, `README.md`, `PLAN.md`, `concepts/index.json`, `concepts/capstones.json`, other topics, or any `js/` or `scripts/` files. Do not run `node scripts/rebuild.mjs`, `--fix` passes, or bundle rebuilders — the orchestrator does that after you finish.

For each outline bullet, emit:
1. A numbered `<section id="<anchor>">`, stored as an entry `{ "id": "<anchor>", "blocks": [{ "type": "raw", "html": "…" }] }` in the `sections` array of `content/<slug>.json`, with an `<h2>` heading, a short prose placeholder marked `<!-- TODO: prose -->`, a `<div class="widget"><div class="hd">…</div></div>` stub marked `<!-- TODO: widget -->`, and a trailing `<div class="quiz" data-concept="<concept-id>"></div>` placeholder. Use color tokens (`var(--yellow)` etc.), never hex. Use the `$`, `$$`, `SVG`, `drawArrow`, `drawNode` helpers, which every page loads from `js/page-helpers.js`; do not copy them into the page.
2. A concept entry with `id` (kebab-case, unique across the notebook), `title`, `anchor` matching the section `id`, empty `prereqs: []`, and a 1 to 2 sentence `blurb`. The anchor contract is non-negotiable — mismatches are a silent 404.
3. A quiz entry under `quizzes.<concept-id>` with a `title` and a `questions` array of exactly 3 v1-tier questions. Mix types across the topic (at least one MCQ, one numeric or complex, and one multi-select or ordering). Each question needs `explain`; add a short `hint` where it genuinely helps. No `hard` or `expert` tiers in this pass — `quiz-calibrator` adds those later.

Write KaTeX inside JSON with `$…$` or `$$…$$`, remembering to double-escape backslashes (`\\mathbb{Z}`).

Output format — after writing, return a short report:
- Files written or edited.
- Concept ids produced (one per bullet).
- Any ambiguities you made a judgment call on.
- A one-line reminder that the orchestrator still needs to run `node scripts/rebuild.mjs`.

Keep prose terse. Precision over decoration.
