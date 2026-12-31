# Widget registry

Start with the [learning objective](../docs/design-principles.md#widget-rules). What should the reader be able to do afterwards? Choose a worked example or static picture if it teaches the idea more clearly.

## Choosing a widget when authoring a topic

Match the reader’s action to a renderer. Each `widgets/<slug>/README.md` documents its parameters.

| Reader action | Renderer or runtime |
| --- | --- |
| Inspect a static diagram | `svg-illustration` |
| Step through a construction or proof | `button-stepper`, `algorithm-stepper`, `proof-scrubber` |
| Vary a parameter | `slider-svg-2d`, `parametric-plot`, `recurrence-plotter`, `modular-arithmetic-clock` |
| Drag a point or sketch a curve | `draggable-points-2d`, `sketch-curve-2d` |
| Select a region or node | `clickable-diagram` |
| Rotate a surface | [Three.js stage](figures.md#choose-the-drawing-api) |
| Compare cases or run JavaScript | `counterexample-explorer`, `inline-code-cell` |
| Make a prediction, construct an example or find a boundary | [Teaching patterns](#teaching-patterns) |

## Figure modules

For function plots, statistical charts and spatial scenes, see [drawing figures](figures.md). It covers the static fallback, live module, [page-global helpers](figures.md#page-global-helpers), rotation and phone sizing.

## Adding a widget

1. Reuse a renderer when its interaction fits. Inspect its schema and an existing example. If none fits, run `node scripts/new-widget.mjs <slug>` and complete the stubs below. Add reusable choices to the table.
2. Place a `widget` block in `content/<topic>.json`. For inline scripts, put the corresponding `widget-script` block where its script runs. Match `ref` to `params.widgetId`. Inline widget markup in `raw` blocks fails validation.
3. Run `node scripts/rebuild.mjs` to render the page and validate params. [Exercise the widget in Firefox](../AGENTS.md#verification).

| File under `widgets/<slug>/` | Contract |
| --- | --- |
| `schema.json` | JSON Schema 2020-12 for params, including `widgetId`, structural IDs and data |
| `index.mjs` | Pure `renderMarkup(params)` and `renderScript(params)` functions returning HTML and script strings |
| `README.md` | Purpose, parameter reference and any opaque fields |

Use `.widget` with `.hd`, `.ttl`, `.hint` and a changing `.readout`. Follow the [colour and maths conventions](../docs/authoring.md#typesetting-and-colour). Find the figure by ID. The first SVG may belong to a typeset formula.

One-off widgets can carry `bodyMarkup` or `bodyScript`. Mark opaque fields with `x-artifact: true` and explain them in the schema and README. Extract structured data when a family shares a shape or another frontend needs the model. The [React example](../examples/react-consumer/) renders `composition-explorer` from params alone.

If a widget appears in [gallery.json](gallery.json), update its entry in the same commit when renaming or removing it. The gallery build needs an opening SVG. Pick up to twelve figures per field, best first, each with a plain name and one sentence on what to try.

## Teaching patterns

Use `MVTeach` or `MVFinSets` in a widget’s `bodyScript`. The template loads their scripts and styles automatically. These helpers support keyboard, mouse and touch and announce updates in live regions. See [category theory](../content/category-theory.json) for all five [teaching patterns](../docs/design-principles.md#teaching-patterns).

| pattern | part | the author supplies | what the part guarantees |
|---|---|---|---|
| commit, then reveal | `MVTeach.commit(host, {prompt, options?, answer(), explain(answer, committed), onReveal, onHide, describe?, hintLast?})` | the question, the options (or a figure gesture that calls `.commit(v)`), and `answer()` computed from the figure's current state | the reveal button stays disabled until the reader commits; "just show me" reveals without one; no score is kept; options are marked "your pick" / "answer" after the reveal |
| build to a target | `MVTeach.targets(host, {targets: [{goal, check(state) → true \| what is wrong, setup?, impossible?, why}], state()})` | goals and a check that returns `true` or one sentence naming what is still wrong | every goal offers "I think this is impossible"; conceding a possible goal is answered with a hint, not accepted; an impossible goal whose check passes throws; `onSelect` runs after the new goal's check, so a redraw shows its marks |
| find the boundary | `MVTeach.boundary(host, {label, check(), value(), format?})` | the property's check and the value being pushed | records the last value that held and the first that failed, on the transition only, and keeps it after the reader moves back |
| contrasting cases | `MVTeach.contrast(host, {cases, viewBox, draw(g, case, i), caption?, title?})` | one `draw` used for every pane; mark what differs with `class="mv-diff"` | panes side by side, stacked below 560 px; one control redraws all panes |
| faded worked example | `proof-scrubber` step `ask: {prompt, options, answer, why}` | the question for a step and the reasons for its answer | the step's body and diagram are withheld, and later steps unreachable, until the reader picks or asks to be shown; play stops at the question, and answering moves focus to the feedback, with "next step" after it |

`MVFinSets.figure(svg, {sets, maps, onEdit})` draws finite sets as boxes of dots and functions as arrows; an editable map is changed by tapping an element, then its new image (the target set decides which map, so several editable maps can leave one set). `fig.mark({elems, arrows})` colours what a check found wrong. Most build-to-target widgets on `category-theory` are this figure plus `MVTeach.targets`.

## Outcome events

The runtime that grades an action dispatches `CustomEvent('mv:outcome', { detail, bubbles: true })` from the relevant element. React islands use the same contract. The [history client](../app/src/client/history.ts) listens on `document` and stores nothing on a static site. Read the event fields directly.

| `detail.kind` | Trigger | `detail.item` | `detail.outcome` |
| --- | --- | --- | --- |
| `quiz-answer` | A valid submission is graded | `<tier>:<question>` | `correct`, `wrong` |
| `mastery` | A newly passed tier, after its last answer | Tier name | `mastered` |
| `prediction` | A commit is revealed or a proof step answered or shown | `<widget>` or `<widget>#<step>` | `correct`, `wrong`, `shown` |
| `goal` | A goal is first met or correctly identified as impossible | `<widget>#<goal>` | `met` |

All positions start at 1. Quiz events also carry `concept` and `tier` (`v1`, `hard`, `expert`). Manual marks and restored progress emit nothing.

Widget events carry `widget`, the enclosing widget ID. The page maps the section to a concept through the graph’s `anchor`. Publish with `MVTeach.publish(node, kind, outcome, n?)`. The [quiz tests](../scripts/test-quiz-events.mjs) and [teaching tests](../scripts/test-teach-patterns.mjs) exercise the contract.
