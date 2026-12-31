# Author a topic

Follow the [agent guide](../AGENTS.md) and [design principles](design-principles.md). Use [category theory](../content/category-theory.json) as the example for the hero, numbered sections, widgets and quizzes.

## Register a topic

1. Run `node scripts/new-topic.mjs <slug> <section>`. Use a field title from [sections.json](../concepts/sections.json). Check the level in [index.json](../concepts/index.json) and the field assignment.
2. Replace the TODOs in `content/<slug>.json`, the placeholder [concept](../concepts/README.md) and its [quiz](../quizzes/README.md).
3. Add Mathematics Subject Classification codes in [subjects.json](../concepts/subjects.json). Register capstones with their section in [capstones.json](../concepts/capstones.json).
4. Replace the draft entry in the [catalog](topics.md) and the draft card in [topics.html](../topics.html). Follow the category theory card. Draw a central motif, write a sentence or two for `.desc` and give `.tag` three or four dot-separated keywords. Match the level badge to the index, omitting it for standard topics.
5. [Rebuild and verify](../AGENTS.md#verification). Find the topic through home search and its field card, follow the links and check prerequisite states on the pathway.

## Edit a section

The [content schema](../schemas/topic-content.schema.json) accepts a topic, title, hero and ordered sections. Use `intro`, `afterMain`, `css`, `helpers` and `katexMacros` for page-specific additions. Start the hero with an `h1` and `p.sub`.

Each section has an `id` and ordered blocks. Match the section ID to the concept’s `anchor`. Use its **concept ID** for the quiz placeholder and bank key.

| Block | Use |
| --- | --- |
| `raw` | HTML such as a numbered `h2`, motivating example or explanation |
| `widget` | [Registry slug and params](../widgets/README.md) for a figure |
| `widget-script` | Reference the matching `params.widgetId` where the script should run |
| `quiz` | End the section with a check of the concept |

Put required questions in `questions`. Optional `hard` and `expert` arrays share the same concept entry. Only v1 mastery gates downstream concepts. Pass the tier explicitly to `MVProgress.setMastered`.

Cross-topic prerequisites generate forward callbacks and reverse “Used in” links. Leave their fenced blocks to the rebuild. It also updates home counts, bundles and page changelogs. [Page history](../scripts/lib/page-history.mjs) derives changelogs from git.

## Typesetting and colour

- Use `$…$` inline and `$$…$$` for display maths. Shared macros live in [topic-shell](../scripts/lib/topic-shell.mjs). Use `setMathHTML(el, html)` for dynamic maths. Check `.ks-button` for selects with maths options.
- Use palette and role tokens from [topic.css](../css/topic.css) and [notebook.css](../css/notebook.css). Use `--heading`, `--inset`, `--readout-ink` and `--on-accent` for their respective roles. Avoid literal colours. Give new tokens light and contrast values where needed. Keep scheme overrides in [colour-schemes.css](../css/colour-schemes.css).
- Give SVGs a `viewBox` and let CSS size them. Labels default to `--ink`. Use `class="halo"` over data, and choose `--ink` or `--on-accent` according to the underlying fill. See [figure helpers](../widgets/figures.md#page-global-helpers).

## What the template supplies

[The shared shell](../scripts/lib/topic-shell.mjs) owns navigation, the contents rail, lineage, tours, scripts, quiz initialization and footer. Change it directly for page-wide markup. [Display preferences](../js/display-prefs.js) control visibility, reading views and colour schemes. Consume learning activity through [outcome events](../widgets/README.md#outcome-events).

The validators read `build/pages/` before typesetting. [Astro](../app/README.md) renders the same shell for deployment with maths typeset at build time. Select figures by ID because KaTeX can add SVGs to the hint before a widget runs.
