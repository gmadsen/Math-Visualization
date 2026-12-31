# Widget registry

Each entry under `widgets/` ships a JSON Schema describing its parameters, a renderer, and a README. The registry is a **catalog of mostly bespoke toys with shared chrome and schema-checked parameters**, not a data-only abstraction: most slugs are used by exactly one widget, and about four in five widget instances carry an opaque `bodyScript` / `bodyMarkup` string (even many `button-stepper` instances are mostly script). That is accepted — new widgets are not required to be script-free. What makes corpus-wide widget changes cheap is the shared page runtime (`js/page-helpers*.js`, `css/topic.css`, the page template in `scripts/lib/topic-shell.mjs`) and the shared renderers' chrome, so reach for an existing shared renderer or gesture engine first (§ "Choosing a widget").

## Directory layout

```
widgets/
  <slug>/
    schema.json    JSON Schema 2020-12 for the widget's params
    index.mjs      export function renderMarkup(params)  -> HTML string
                   export function renderScript(params)  -> <script>…</script> string
    README.md      what the widget does + param reference
```

Both `renderMarkup` and `renderScript` are **pure functions of params** producing the widget's HTML bytes; `scripts/render-topic.mjs` calls them when rendering a topic page. Only structured slugs (data in params, no script body) can be rendered by another frontend from schema + params alone — `examples/react-consumer/` does this for one widget, `composition-explorer`.

`gallery.json`, beside the slugs, is the hand-picked list behind [`gallery.html`](../gallery.html), the readers' page of figures by field: at most twelve per field, best first, each with a plain name and one sentence on what to do. The pictures are drawn from the live figures by `scripts/build-gallery.mjs`, which fails if a listed widget is renamed, removed or stops drawing an SVG as it opens: change or drop its entry in the same commit.

## Shared and bespoke generic slugs

The table below covers the registry's **shared** modules (one renderer for many widgets via a `oneOf` on `interaction`) and the **bespoke generic** modules (one renderer for one widget that's deliberately reusable). Topic-specific artifact slugs — one renderer per concrete widget on a single topic page, named like `algebraic-curves-jacobian-lattice` — are the long tail (most of the registry) and aren't enumerated here. The per-slug instance count is in `audits/coverage-stats.md` § "Per-slug registry adoption" (generated locally by `node scripts/rebuild.mjs`; not committed). Authors choosing a widget for a new section should pick from this table first; reach for an artifact slug only when the gesture genuinely doesn't fit any of the shared families.

| slug | kind | what it covers |
|---|---|---|
| `composition-explorer` | bespoke | finite-category composition toy; on no page now, kept with `example.json` for `examples/react-consumer/`. |
| `natural-transformation-explorer` | bespoke | naturality square for Hom functors; on no page now (its ✓ could not fail), kept with `example.json` as a fixture. |
| `clickable-diagram` | shared | click-on-SVG widgets with readout / proof-stepper / static-diagram branches. Covers category-theory + the broader Phase C corpus. |
| `clickable-graph` | shared | click-on-SVG widgets whose interaction reads graph structure (nodes + edges) rather than a fixed diagram — covers the 9-widget cluster that `clickable-diagram` didn't fit. |
| `parametric-plot` | shared | slider-driven 2D plots. Single-mode (one plot) and multi-mode (select + plots) branches via `oneOf`; `labelWraps` flag handles the `<label>text <input></label>` markup variant. |
| `button-stepper` | shared | SVG + button-only widgets (no sliders) — step through a sequence of states. |
| `slider-svg-2d` | shared | the standard controls row (sliders / buttons / selects / number inputs) + SVG + readout chrome, with a typed `controls` list and the drawing in `bodyScript`. |
| gesture engines | shared | self-contained direct-manipulation engines, one gesture each: `draggable-points-2d` (drag), `graph-edit-2d` (build a graph), `vector-field-flow-2d` (click to seed trajectories), `sketch-curve-2d` (draw), `xy-parameter-pad` (two-parameter scrub), `animated-svg-2d` (play), `surface-3d` (rotate a surface), and more — see each `widgets/<slug>/README.md` and PLAN.md § "Widget-variety program". |
| `input-form` | shared | text/number form inputs driving a readout. `labelWraps` flag available. |
| `surface-viewer` | shared | 3D parametric-surface / polyhedron / trajectory viewers built on the page-global `make3DDraggable` + `proj3` helpers. `standard` interaction for the common header-controls-svg-readout layout; `bare` interaction carries idiosyncratic layouts as a `bodyMarkup` artifact. |
| `svg-illustration` | shared | static SVG figures with no driving script. Registered for `meta` + portability (alternate frontends can pick an illustration-appropriate rendering strategy). `renderScript` always returns `''`. |
| `declarative-host` | shared | empty host div + a single `<library>.init('#widgetId', config)` call. Today's libraries: `MVPatternInduction` (rule-induction grid), `MVDiagramEditor` (draggable commutative diagrams). Add a third by extending the schema's `library` enum. |
| `proof-scrubber` | shared | declarative wrapper over `MVProofScrubber` (`js/widget-proof-scrubber.js`). `steps: [{title, body, svgInner?, ask?}]` — slider + play-pause walks through proof steps with synchronized SVG. Per-step state is data, not closures. A step with `ask` is a faded step (§ "Teaching patterns"). |
| `recurrence-plotter` | shared | declarative wrapper over `MVRecurrencePlotter` (`js/widget-recurrence-plotter.js`). Iterates `x_{n+1} = f(x_n)` (or two-term) for a curated `kind` whitelist (logistic, quadratic, linear-2term); shows trajectory + cobweb. |
| `modular-arithmetic-clock` | shared | declarative wrapper over `MVModularArithmeticClock` (`js/widget-modular-arithmetic-clock.js`). Z/n on a circular dial; `kind: addition` or `multiplication`; sliders for n, a, b. Highlights cycles and unit/zero-divisor structure. |
| `lattice-visualizer` | shared | declarative wrapper over `MVLatticeVisualizer` (`js/widget-lattice-visualizer.js`). 2D lattice with basis sliders, fundamental domain, optional sublattice + index `[Λ:Λ′] = │det M│`. |
| `counterexample-explorer` | shared | declarative wrapper over `MVCounterexampleExplorer` (`js/widget-counterexample-explorer.js`). Author declares hypotheses + cases as data; widget renders dropdown + illustration + pass/fail checklist. Library never evaluates objects — pass/fail is curated. |
| `inline-code-cell` | shared | declarative wrapper over `MVInlineCodeCell` (`js/widget-inline-code-cell.js`). JS-only sandboxed REPL: textarea + Run button, code runs in a Web Worker (no DOM, 2-second timeout, network APIs deleted), captures `console.log` + return value. Number-theory prelude (`gcd`, `mod`, `factor`, `isPrime`, `primes`, `pow`). |

See each slug's `README.md` for its param reference and alternate-frontend porting notes.

## Choosing a widget when authoring a topic

**Read this section before defaulting to button-stepper.** The corpus
is heavily skewed (`button-stepper` and `slider-svg-2d` together are ~40%
of all widgets); new topics reach for them because they're familiar, not
because they're the best fit.
Variety in the registry is there to be used — match the slug to the
pedagogical move.

Pick by what the reader *does*, not by what's easiest to wire:

| reader's gesture | reach for | when                                                                                          |
|------------------|-----------|-----------------------------------------------------------------------------------------------|
| **read** the diagram | `svg-illustration`        | Static figure — no interaction needed; the picture *is* the point.                                |
| **step** through a sequence | `button-stepper`           | Discrete states with prev/next/reset; default for "stages of a construction."                       |
| **scrub** through a proof | `proof-scrubber`           | Multi-step argument with synchronized prose + diagram; scrubber + play/pause; longer than a stepper. |
| **drag a slider** to vary one parameter | `parametric-plot`, `recurrence-plotter`, `modular-arithmetic-clock`, `lattice-visualizer` | Parameter sweep, bifurcation, iteration, basis change, region morphing. Pick by what's being plotted. |
| **drag a 3D view** | `surface-viewer`           | 3D surface, manifold, polyhedron, trajectory — yaw/pitch via `make3DDraggable`.                   |
| **click** a node / region of an SVG | `clickable-diagram`, `clickable-graph` | Selection-driven exploration: pick a morphism / pick a graph node, see consequences in a readout.  |
| **type / fill in** a number or expression | `input-form`               | Form-driven probes — "give me an n, I'll factor it" — no slider semantics fits.                     |
| **browse a curated case library** | `counterexample-explorer`  | "Here are 4 candidates and 4 hypotheses; for each pair, does it pass?" Pure data, no eval.        |
| **edit and run code** | `inline-code-cell`         | Computational asides — number-theory experiments, lattice searches, sieve playgrounds. JS in a Web Worker. |
| **predict, build, find a limit, compare** | `MVTeach` / `MVFinSets` in a `button-stepper` body, or `proof-scrubber` with `ask` | The teaching patterns below: commit before a reveal, build to a checked target, push to a boundary, contrast two cases, fill in a worked proof. |
| **everything else (rare)** | `declarative-host`         | Empty host div + `<library>.init` for `MVPatternInduction` / `MVDiagramEditor` etc. when the page-global library does the work. |

A single concept page generally benefits from **at least two different
gesture classes** — say, one slider widget and one click widget, or one
proof-scrubber and one inline-code-cell. Reach across the table when
the topic naturally has multiple "shapes" of insight (a static
illustration motivates the definition; a slider explores the
parameter space; a code cell verifies a special case numerically).

When nothing in the table fits, **don't extend `button-stepper` to
absorb it** — register a new slug via `node scripts/new-widget.mjs <slug>`
and, if it is meant for reuse, add it to this table. See
`audits/coverage-stats.md` § "Per-slug registry adoption" for the live
instance count per slug.

## Teaching patterns

Five shared parts for the moves in `docs/design-principles.md` § "Teaching patterns". They are runtimes, not slugs: use `MVTeach` or `MVFinSets` in a widget's `bodyScript` (usually a `button-stepper`) and the template loads `js/widget-teach.js` / `js/widget-finsets.js` and their stylesheets. All of them work with mouse, touch and keyboard, use colour tokens only, and keep their text in `aria-live` regions. `category-theory` uses every one; read its widgets for worked examples. Unit tests: `scripts/test-teach-patterns.mjs`.

| pattern | part | the author supplies | what the part guarantees |
|---|---|---|---|
| commit, then reveal | `MVTeach.commit(host, {prompt, options?, answer(), explain(answer, committed), onReveal, onHide, describe?, hintLast?})` | the question, the options (or a figure gesture that calls `.commit(v)`), and `answer()` computed from the figure's current state | the reveal button stays disabled until the reader commits; "just show me" reveals without one; no score is kept; options are marked "your pick" / "answer" after the reveal |
| build to a target | `MVTeach.targets(host, {targets: [{goal, check(state) → true \| what is wrong, setup?, impossible?, why}], state()})` | goals and a check that returns `true` or one sentence naming what is still wrong | every goal offers "I think this is impossible"; conceding a possible goal is answered with a hint, not accepted; an impossible goal whose check passes throws; `onSelect` runs after the new goal's check, so a redraw shows its marks |
| find the boundary | `MVTeach.boundary(host, {label, check(), value(), format?})` | the property's check and the value being pushed | records the last value that held and the first that failed, on the transition only, and keeps it after the reader moves back |
| contrasting cases | `MVTeach.contrast(host, {cases, viewBox, draw(g, case, i), caption?, title?})` | one `draw` used for every pane; mark what differs with `class="mv-diff"` | panes side by side, stacked below 560 px; one control redraws all panes |
| faded worked example | `proof-scrubber` step `ask: {prompt, options, answer, why}` | the question for a step and the reasons for its answer | the step's body and diagram are withheld, and later steps unreachable, until the reader picks or asks to be shown; play stops at the question, and answering moves focus to the feedback, with "next step" after it |

`MVFinSets.figure(svg, {sets, maps, onEdit})` draws finite sets as boxes of dots and functions as arrows; an editable map is changed by tapping an element, then its new image (the target set decides which map, so several editable maps can leave one set). `fig.mark({elems, arrows})` colours what a check found wrong. Most build-to-target widgets on `category-theory` are this figure plus `MVTeach.targets`.

## Outcome events

What a reader does that their history should hold is published by the runtime that decides it, as one DOM event: `CustomEvent('mv:outcome', { detail, bubbles: true })`, dispatched from the element the outcome belongs to, so one listener on `document` hears every quiz and widget on the page. The web app's history recorder (`app/src/client/history.ts`, on every topic page) listens; on a site with no service it keeps nothing. A listener must not need the page's markup: everything it records is in `detail`. A component outside these runtimes (the app's React islands) dispatches the same event with the same fields.

| `kind` | fired by, from | when | `detail` besides `kind` |
|---|---|---|---|
| `quiz-answer` | `js/quiz.js`, the question | every graded "check", any question type, any tier; not a check with nothing picked, a box left blank or an entry that is not a number | `concept`, `tier` (`v1` / `hard` / `expert`), `item` (`"<tier>:<n>"`, n = the question's 1-based position in its tier), `outcome` (`correct` / `wrong`) |
| `mastery` | `js/quiz.js`, the `.quiz` | a tier of a concept becoming mastered by passing its quiz: once, after that tier's last `quiz-answer`; not when the tier was already mastered | `concept`, `tier`, `item` (the tier), `outcome` (`mastered`) |
| `prediction` | `MVTeach.commit`, its panel; a `proof-scrubber` `ask` step, its question box; the `mobius-invert`, `mobius-lines`, `mobius-orbit`, `mobius-order`, `mobius-period`, `mobius-torus`, `mobius-weight`, `mobius-sky` and `mobius-three-points` figures, their widgets | the reveal; the step answered or shown | `widget` (the enclosing `.widget`'s id), `item` (`"<widget>"` for a commit, `"<widget>#<step>"` for an asked step, 1-based), `outcome` (`correct` / `wrong`, or `shown` for "just show me") |
| `goal` | `MVTeach.targets`, its panel; the `mean-value-theorem`, `mobius-sphere`, `mobius-tangent` and `mobius-modular` figures, their widgets | a goal first met, or first rightly called impossible; once per goal | `widget`, `item` (`"<widget>#<goal>"`, 1-based), `outcome` (`met`) |

The concept a widget outcome belongs to is not in `detail`: the widget's runtime does not know it, and the page does (the widget's `<section>`, whose concept the concept graph's `anchor` names). `MVProgress` publishes nothing, so mastery it is told about by anything else (pathway's and the mindmap's manual marks, a record restored from the service) is not an outcome. In a widget script, `MVTeach.publish(node, kind, outcome, n?)` dispatches one for the widget around `node`. Unit tests: `scripts/test-quiz-events.mjs`, `scripts/test-teach-patterns.mjs`.

## Bespoke vs. shared

- **Bespoke** (`composition-explorer`, `natural-transformation-explorer`): one module per widget. Cheap to write, schema matches one widget's shape, no cross-widget abstraction. Use when the widget is irreducibly idiosyncratic.
- **Shared** (everything else): one module driving multiple widgets via a `oneOf` on an `interaction` param. Higher upfront design cost; pays off when three or more widgets share structure. The shared module's schema must fit every absorbed widget, with artifact fields (`bodyScript`, `bodyMarkup`, `sectionComment`) carrying per-widget bytes that don't generalize.

Every `widget` block in `content/*.json` carries a `slug + params` pointing at a `widgets/<slug>/` registry entry; `audit-no-inline-widgets.mjs` fails the rebuild on new inline `<div class="widget">` markup in `raw` blocks. Instances concentrate in a few shared renderers (`button-stepper`, `slider-svg-2d`, `parametric-plot`, `clickable-diagram`); bespoke-per-topic slugs make up the long tail.

## Adding a widget

Quickstart: `node scripts/new-widget.mjs <slug> [--family <f>] [--dimension 2d|3d] [--gesture <g>] [--role <r>]` stamps out `widgets/<slug>/` with `schema.json`, `index.mjs`, and `README.md` stubs pre-wired with the `meta` block, minimal `{ widgetId, title, hint? }` params, and `TODO(<slug>)` markers at the points you need to edit. Re-runs without `--force` exit 0 as a no-op; `--force` overwrites. The 6-step manual flow below is the reference for what the scaffolder produces and what you still have to fill in.

1. Read two or three existing `widgets/<slug>/index.mjs` files to pattern-match.
2. Write `widgets/<new-slug>/schema.json`. Required fields: `widgetId` and whatever structural ids the widget needs (`svgId`, `outputId`, etc.). Then the "data" fields the widget actually renders.
3. Write `widgets/<new-slug>/index.mjs` with `renderMarkup(params)` and `renderScript(params)` as pure functions. A script finds its figure by id (`document.getElementById(svgId)`), never by position (`root.querySelector('svg')`): typeset maths in the title or hint contains `<svg>` elements of its own (KaTeX draws a square root with one), and once maths is typeset at build time they are in the page before the script runs.
4. Add two blocks to the section in `content/<topic>.json`: `{ "type": "widget", "slug": "<new-slug>", "params": { "widgetId": "w-foo", … } }` and, where the script should go, `{ "type": "widget-script", "ref": "w-foo" }` — the renderer emits `renderScript` of the widget whose `params.widgetId` matches `ref`.
5. Run `node scripts/rebuild.mjs`: it renders the page (the `pages` step writes `<topic>.html`), and its `widget-params` step (`scripts/validate-widget-params.mjs`) AJV-validates every slug-referenced params block against its schema. Breaking the schema or omitting a required field is a hard CI failure.
6. Exercise the widget in a real browser (AGENTS.md § "Verification").

## Figure modules

A figure drawn by a library (JSXGraph for function plots, Observable Plot with D3 for statistical plots, Three.js for pictures in space, PLAN.md § "Web app") is a **figure module**: an ES module in `js/figures/`, not a plain script, under a registry slug like any widget. The first is `mean-value-theorem` (`w-mvt` on `real-analysis`). One figure has three parts:

- `widgets/<slug>/` (schema, README, `index.mjs`): `renderMarkup` returns `figureWidget(…)` from [`_shared/static-figure.mjs`](./_shared/static-figure.mjs) with the figure's **static form**, an SVG of its opening state with its labels; `renderScript` returns `''`. No `widget-script` block in the content.
- `js/figures/<name>-scene.mjs`: the mathematics and the picture laid out in pixels (the plot's frame with its tick numbers in the margins, lines clipped to the plotted rectangle, label places, all from [`js/figures/layout.mjs`](../js/figures/layout.mjs)), with no DOM and no library, so the build draws the static form from it and the live figure places its labels by the same call.
- `js/figures/<name>.mjs`: the live figure. It calls `mountAll('<name>', mount)` from [`js/figures/board.mjs`](../js/figures/board.mjs) (the shared layer: board in the notebook's style, the plot's frame, zoom and pan, segments the scene places, HTML labels in colour tokens), which swaps the static form out and sets the widget's `data-figure-state` to `live`.

A figure of one or more fixed charts whose points the reader moves is drawn by `startPanels` ([`js/figures/panels.mjs`](../js/figures/panels.mjs)) and its static form by `staticPanels` (`_shared/static-figure.mjs`), both from the scene its layout returns; the `mobius-*` figures are the examples. A plot with one handle calls `dragAcross` (`js/figures/board.mjs`): a press or drag anywhere on the plot moves the handle, so the reader never has to hit a small dot, and a plain drag never pans (Shift + drag does). A function plot zooms and pans: put `zoomControls()` (`_shared/static-figure.mjs`) in its controls, take the view as a parameter of the scene, and call `trackView` and `wireZoomButtons` (`js/figures/board.mjs`), which keep the axes, clipping and labels right at every zoom. The plain wheel is left to the page.

A figure on one or two **planes** (points to drag, curves and their images, regions to tap) is written as a function that draws itself, and `mountPlanes` ([`js/figures/plane.mjs`](../js/figures/plane.mjs)) and `planeFigure` (`_shared/plane-figure.mjs`) do the rest: grid, dragging, keys, phone layout, static form, goals. One module holds all such figures of a page; [`complex-planes`](./complex-planes/README.md) is the example and says how to add another. Import shared styling and control helpers (`START`, `BOLD`, `THICK`, `TICK`, `paint`, `ink`, `bold`, `wash`, `lines`, `knob`, `grid`, `cell`, `arrow`) from [`js/figures/plane-kit.mjs`](../js/figures/plane-kit.mjs) instead of redefining them per page, and keep scene modules formatted across normal, readable lines rather than packing multiple statements onto one line.

A picture in space is drawn by `startStage` ([`js/figures/stage.mjs`](../js/figures/stage.mjs), on Three.js) from the curves, faces and points the scene module gives as plain data; `mobius-sphere` is the example. Pass `stage: true` to `figureWidget` for its place beside the board. Dragging it turns the view and never the mathematics, labels are HTML over the canvas, and it draws only on a change. It always has a flat partner: the board beside it holds the same state, is the static form, and carries the figure alone where the browser has no WebGL (`data-stage="none"`).

Every figure module has a static form, and it must be a true picture: it is what a reader sees with scripts off, until the module has loaded, and on a page opened by double-click, where browsers refuse module scripts (the offline bundle's `serve.sh` gives the live figure). For a chart, the static form is the part of the picture that needs no chart. While static, the hint says it is a still picture and the controls are hidden (`css/figure.css`), so no control is dead. The template loads `css/figure.css` and `<script type="module" src="./js/figures/<name>.mjs">` on a page whose widgets name `data-figure="<name>"`; nothing else loads the library. JSXGraph is pinned in `scripts/package.json` and copied to `vendor/jsxgraph/` by `scripts/build-vendor.mjs`, as D3 and Observable Plot are to `vendor/d3/` and `vendor/plot/`; Three.js is packed into `vendor/three/`, and a part of it not used before is added to the script's `THREE_PARTS` first. The modules are typed with JSDoc (`// @ts-check`), checked by `npm run check` in `app/` (and CI), so no compile step enters the rebuild chain. Test the scene without a browser (any `scripts/test-*.mjs` unit test is discovered and run automatically by `scripts/test-figure-units.mjs`, with no edits to `rebuild.mjs` or `scripts/README.md`) and drive the live figure in `scripts/test-browser-smoke.mjs`'s sample.

**Statistical plots** (histograms, scatter plots, densities, bars) use Observable Plot through [`js/figures/chart.mjs`](../js/figures/chart.mjs): `chart(host, options)` returns a redraw function, takes Plot's options and gives the chart the notebook's type, the width of its host and a redraw when that changes. Colours are `var(--token)` strings. The model is `probabilistic-method-existence` (`w-existence` on `probabilistic-method`). Such a module imports `mountAll` from [`js/figures/mount.mjs`](../js/figures/mount.mjs), not from `board.mjs`, which loads JSXGraph. Pass `boardClass: 'mv-charted'` to `figureWidget` for a picture beside a chart.

## Presentational "artifact" params

Some fields carry per-widget bytes that don't generalize (script bodies, markup, comment banners, inline style attributes one widget uses but others don't). Mark them in the schema and README as artifacts (`x-artifact: true`). Every other field is fundamental data that any renderer needs.

### Structured vs. artifact-style adoption

Two distinct levels of "registry adoption" exist in the corpus, each appropriate for different situations.

- **Structured** slugs — `composition-explorer`, `declarative-host`, `natural-transformation-explorer`, etc. Their schemas describe the widget's *data* (objects, morphisms, presets, axes). An alternate frontend can re-render the widget purely from the params, ignoring `renderScript`. These are the highest-portability shape.
- **Artifact-style** slugs — `<topic>-<widgetname>` slugs whose schemas carry `bodyMarkup` and/or `bodyScript` as opaque verbatim strings (annotated `x-artifact: true` plus a `description` explaining the rationale). The outer chrome (`<div class="widget">` + `.hd` header + widgetId) is structured, but everything inside the markup or the driving IIFE is opaque. AJV still validates the outer wrapper.

**Artifact-style is the legitimate default for a one-off widget** (one slug, one topic, one gesture). The corpus today is one-off-dominated by design — most concepts get a bespoke figure, not a reused widget — and forcing every one-off into a sharp typed schema would either invent fake abstractions or block shipping. The wrapping pattern (slug + widgetId + artifact bytes) is enough to schema-gate the outer params, share the chrome, and surface the slug in registry audits.

**Promote to structured when:**

1. **A family emerges.** Multiple widgets on one topic share a clear shape (a common chrome plus a small set of input controls). Designing one shared slug with a `oneOf` over the variants collapses N schemas + N renderers into 1+1, and the unified schema starts paying off as documentation. The hamiltonians-classical-mechanics topic's 7 widgets are the current promotion example.
2. **An outside consumer needs the data model.** Static-site generation, a different rendering target, or analytics over widget content can't read artifact bytes. Then the data the consumer needs has to come out of `bodyScript` and into structured params.

If neither applies, leave the slug artifact-style and move on. **Mark every artifact field with `x-artifact: true`** so the artifact set is queryable (`grep -l 'x-artifact' widgets/*/schema.json`) and audit scripts can reason about it.

## Page-global helpers

The page template loads [`js/page-helpers.js`](../js/page-helpers.js) on every topic page, synchronously before any widget script, and [`js/page-helpers-3d.js`](../js/page-helpers-3d.js) on pages whose body uses `make3DDraggable`. Call these globals from widget scripts; never copy them into a page. A change to either file affects every page — check it with `node scripts/visual-snapshot.mjs` (AGENTS.md § "Verification").

### 2D helpers (every page)

```js
$(selector, root?)              // querySelector
$$(selector, root?)             // querySelectorAll → array
SVG(tag, attrs)                 // create namespaced SVG element
ensureArrow(svg, id, color)     // define an arrowhead marker once per svg
drawArrow(svg, p1, p2, opts)    // curved arrow with optional label, marker auto-defed
drawNode(svg, x, y, label, opts) // circle + centered label
dragSurface(svg)                // once per svg the reader drags in: a touch never scrolls the page,
                                // and a finger near a handle (inline grab/resize cursor) takes it
playback(button, {figure, …})   // a play button: frame(seconds) for smooth motion, or step() with
                                // every (ms); return false at the end. Holds while the figure is off
                                // screen or the tab hidden, and pauses when the reader takes `slider`
setMathHTML(el, html)           // set el's HTML and typeset its $…$ maths with the page's
                                // KaTeX macros — use it for any readout or label a script
                                // rewrites (textContent leaves TeX raw)
```

### 3D helpers (pages with rotatable 3D widgets)

Loaded automatically on pages that use `make3DDraggable` (3D surfaces or curves, e.g. `differential-geometry`, anything using `surface-viewer`):

```js
vsub, vadd, vscl, vdot, vlen, vnorm, vcross   // basic 3-vector ops (arrays of 3)
proj3(p, yaw, pitch)                          // isometric 3D → 2D projection,
                                              // yaw around z, pitch around x
curvColor(t)                                  // diverging colormap for curvature-tinted
                                              // meshes (−1..+1 → blue..white..red)
make3DDraggable(svg, draw, opts)              // pointer-drag → { yaw, pitch, dragging };
                                              // calls draw() rAF-throttled
```

`make3DDraggable` is the canonical way to make a 3D widget rotatable. Usage pattern:

```js
function draw(){
  svg.innerHTML = '';
  const yaw = view.yaw, pitch = view.pitch;
  // decimate mesh density while dragging so the user sees smooth rotation:
  const NU = view.dragging ? 14 : 28;
  const NV = view.dragging ? 20 : 40;
  // …project vertices via proj3(P, yaw, pitch), sort quads by z (painter's
  //  algorithm), fill polygons…
}
const view = make3DDraggable(svg, draw, { yaw: 0.75, pitch: 0.55 });
draw();
```

Three recurring gotchas:

- **Decimation on drag** — cut `NU`/`NV` (or whatever your mesh density knob is) while `view.dragging` is true. The final `pointerup` triggers a full-resolution redraw automatically. Without this, heavy meshes chug visibly on rotation.
- **Legends in viewport coords, not data coords** — anchor legends at fixed viewport offsets (e.g. `translate(-230, 155)`). Anchoring to `(xmin, ymin+pad)` drifts as the bounding box changes with rotation.
- **Readout should advertise the interaction** — include a `yaw … · pitch … — drag to rotate` line in the widget's `.readout` so the affordance is discoverable.

For widgets that previously had `yaw`/`pitch` sliders, **remove the slider** — the drag interaction supersedes it and redundant controls confuse users.

### Figures on a phone (`js/figure-fit.js`)

Every topic page loads `js/figure-fit.js`. At viewports up to 700 px wide it measures each widget SVG's smallest label as drawn and, if it is under 11 px (W6), gives the figure a minimum width and wraps it in a box that scrolls sideways, with a rail under it (shows the view, pans on press or drag) and a "Whole figure" button. Tables wider than the page scroll in the same box. Above 700 px it does nothing. What it needs from a widget:

- **A `viewBox`, and labels as SVG `<text>`** (or HTML in a `foreignObject`). Canvas text is invisible to it.
- **A figure you drag or rotate declares `touch-action:none` on the whole SVG**, not only on its handles: call `dragSurface(svg)`, or use a drag engine or `make3DDraggable`, which do it. A touch anywhere in such a figure must not scroll the page. Without it, a drag on a phone scrolls the page or pans the figure instead of moving the point.
- **A figure run by controls outside it** (Play, a time slider) whose change spans its width carries `data-fit="whole"` on the `<svg>`: on a phone it then opens whole, with "Zoom in" for the details. A figure that is dragged or tapped opens whole without it.
- **Size from the `viewBox`, not from the parent's width**: the SVG's parent may be the scroll box.

## Consumers

- Vanilla site: `scripts/render-topic.mjs` (via `scripts/lib/render-doc.mjs`) resolves `slug` via dynamic `import("./widgets/<slug>/index.mjs")` and calls `renderMarkup` / `renderScript`, for every topic page.
- React POC: `examples/react-consumer/` — `ReactDOMServer.renderToString` of a hand-written React component for the one structured `composition-explorer` widget, from its params as props. Reads `schema.json` at runtime; AJV-validates; renders. Artifact-style slugs can't be rendered this way.
- Three.js (evaluation): `examples/threejs-prototype/` is not registry-integrated yet; it's a prototype comparing Three.js rendering to the current SVG approach for a new fiber-bundle widget.
