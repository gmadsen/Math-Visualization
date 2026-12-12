---
name: new-section
description: Scaffold a new numbered <section> stub inside an existing topic page, optionally with a quiz placeholder.
---

## When to use this skill

Invoke when the author wants to add a new numbered section to an existing topic page without leaving the editor. The page's source is `content/<topic>.json`; `<topic>.html` is regenerated from it. Use `/new-section <topic-id> <number> <heading>`.

## Arguments

- `<topic-id>` — slug matching `content/<topic>.json` and `concepts/<topic>.json` (e.g. `category-theory`).
- `<number>` — the numeric prefix for the `<h2>` (e.g. `4`). Should be one past the current last numbered section.
- `<heading>` — short human-readable heading (everything after the number). Quote if it contains spaces.

## What to do

1. Read `content/<topic>.json` and locate the entries of its `sections` array whose first raw block opens a numbered section (pattern: `<h2>N. …</h2>`). Find the last one.
2. Derive an `id` by slugging `<heading>` (kebab-case, strip non-`[a-z0-9-]`). If the resulting slug already appears as a section `id` or an `id=` in the JSON's markup, suffix `-2`, `-3`, ... until unique.
3. Insert, immediately after that entry in `sections`, a new entry `{ "id": "<auto-slug>", "blocks": [{ "type": "raw", "html": "<the markup below>\n" }] }` (the top-nav TOC entry is generated from it automatically):

   ```html
   <section id="<auto-slug>">
   <h2><number>. <heading></h2>
   <!-- TODO: content goes here — prose, widgets, and a quiz placeholder:
        <div class="quiz" data-concept="<concept-id>"></div>
   -->
   </section>
   ```

4. If `<heading>` looks concept-sized (a noun phrase, not "Examples" / "Exercises" / "Notes"), append this hint line inside the TODO comment so the author remembers to wire a quiz + concept entry:

   > Heuristic: add a matching concept to `concepts/<topic>.json` and a `<div class="quiz" data-concept="…"></div>` above.

5. Preserve the JSON file's 2-space indentation and trailing newline; inside the markup, top-level sections use no leading indent.

## Output format

Report back, concisely:

- The auto-generated section id.
- File path touched (absolute).
- Whether a quiz placeholder hint was emitted.
- Reminder: "Run `node scripts/rebuild.mjs` when you're ready — this skill does not."

## Guardrails

- Edit only the target `content/<topic>.json`. Do not touch `<topic>.html` (it is overwritten on rebuild), `concepts/`, `quizzes/`, or `index.html`.
- Do not run `rebuild.mjs` or any validator — the caller owns verification.
- If the topic has no existing numbered section, insert the new entry at the start of `sections` and report that the author should renumber if desired.
