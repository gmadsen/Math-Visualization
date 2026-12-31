# Plan

[Workflow](AGENTS.md) · [Design principles](docs/design-principles.md) · [App](app/README.md)

Remove work here when it ships. Git history records completed work.

## Next

1. **Move figures onto the chosen libraries as their lessons change.** Name the next figures to the owner first. Follow `real-analysis`’s `w-mvt` for function plots and `probabilistic-method`’s `w-existence` for statistics. A plot migration depends on its library shipping locally. Discrete diagrams can use the [teaching patterns](widgets/README.md#teaching-patterns) immediately.
2. **Rework one page per PR**, starting with the pages most other topics depend on. The owner approved further pages on 2026-12-30. Name each batch to the owner first. Check the mathematics against standard texts in the same pass using [maths-check](AGENTS.md#before-editing). Run `node scripts/maths-check.mjs` to see what remains.

## Design-language program

Usability and teaching come first. In the [48-widget review](https://github.com/gmadsen/Math-Visualization/issues/554), 33 needed redesign or replacement. Decide what belongs on the page before polishing it.

- For each concept choose a representation (P3). Keep, repair, redesign or replace the widget. A worked example, diagram or table may teach more. Use `category-theory` as the worked example and `galois-representations` for presentation repairs.
- State the learning objective (W13). Check what a reader can do in the first ten seconds and what changes in the picture. Use desktop Firefox first and keep phones usable.
- Run `node scripts/audit-widget-design.mjs` for current findings. Consult the page’s [earlier audit](audits/quality-pass-2026-05/) and verify each flag before editing. Many are stale.
- Replace the widget-per-concept metric with coverage by declared representation. Check the gaps in `langlands` (global, functoriality, capstone), `motives` (realization-functors) and `hodge` (hodge-as-realization) during rework.

## Web app

Keep the [static site](app/README.md) usable without the [service](service/README.md) under A1–A7. The deployment serves Astro pages with build-time KaTeX. The single-reader service runs locally. Hosting beyond the owner’s machine remains open.

1. Extend reader history and show connection status on every page.
2. Check typed answers with computer algebra, retaining the quiz’s own fallback.
3. Pilot precomputed Lean proof states on one foundational page before considering a live service. Readers step through proofs without reading or writing Lean.
4. Build a tutor that asks first and checks its answers (A3, A4).

Use Astro with TypeScript for static output, React for app screens, and Python with FastAPI, Pydantic, SQLite, uv and Docker Compose for the service. [Figure modules](widgets/figures.md) use JSDoc checked by `npm run check` in `app/`.

| Drawing task | Library or approach |
| --- | --- |
| Functions and geometry | JSXGraph |
| Statistical plots | Observable Plot with D3 |
| Spatial figures | Three.js |
| Static commutative diagrams | tikz-cd compiled to SVG |
| Editable diagrams | Shared editor, Cytoscape.js only for large graphs |

[Package pins](scripts/package.json) and the [vendor build](scripts/build-vendor.mjs) govern what ships. Load only the local assets each page needs.

## Near-term tasks

1. Ask before building a syllabus checklist from the pathway plan or a timed exam over mastered concepts. Check for overlap with `review.html` first.
2. Extend coverage of formulas widgets generate after interaction. The build typesets content and quiz banks, while browser tests see only the states they exercise.

## Missing-topic candidates

No candidates are currently queued. Run `node scripts/stats-subjects.mjs` for the subject coverage report and prioritize gaps in first-year or qualifying courses. Link existing treatments instead of repeating them.

Keep mathematical biology in Probability & statistics (owner decision). Sieve methods and arithmetic geometry already have substantial coverage. Revisit microlocal sheaves only for a deeper treatment beyond `d-modules` and `microlocal-analysis`.

## Scaling program

1. Use subject codes to define a field → area hierarchy (S2, S5).
2. Bound search and whole-graph payloads as the corpus grows (S7).
3. Package a topic’s content, concepts, quizzes and bespoke widgets together (S1).
4. Show areas between fields and topics when level groups exceed about fifteen choices (S2, S3).
5. Scale browser CI with more shards or tests scoped to changes (S7).

## Proposed shared visualization and animation system

**For review only.** Keep the current priorities. Pilot one existing figure per issue. Review all four before expanding.

Record opening, intermediate and final states at desktop and phone widths. Note when controls, the tracked object or the prediction disappear. Coordinate independently with [playback timing](https://github.com/gmadsen/Math-Visualization/issues/837).

| Pilot | Reader action | What it tests |
| --- | --- | --- |
| [Fourier analysis #846](https://github.com/gmadsen/Math-Visualization/issues/846) | Mute one harmonic and scrub the phase | Keep the rotating vector, expression and sum in sync. |
| [Probability #848](https://github.com/gmadsen/Math-Visualization/issues/848) | Pin a flip count and step to another | Compare discrete states on the same scale and revisit an exact frame. |
| [Linear algebra #847](https://github.com/gmadsen/Math-Visualization/issues/847) | Predict an image and reveal its two contributions | Respect the prediction boundary and keep the guess visible. |
| [Differential geometry #849](https://github.com/gmadsen/Math-Visualization/issues/849) | Transport an arrow around a loop | Separate camera movement from progress and preserve a useful still view. |

Compare Fourier and Probability before extracting optional playback code. Keep mathematical steps in each lesson. Then test prediction and spatial scenes.

- **State and rendering.** Drive the drawing, highlighted expression, readout and text equivalent from one lesson state. Use the existing teaching layer and [mount fallback](./js/figures/mount.mjs). Retain stable widget IDs and the original destination when arriving from [Collections #841](https://github.com/gmadsen/Math-Visualization/issues/841).
- **Time and control.** Start paused. Offer play, pause, step, seek and reset where meaningful. A manual change pauses playback. A prediction waits for the reader. Use elapsed time from `requestAnimationFrame` and explicit intervals for discrete steps. Suspend work outside the viewport or in a hidden tab, discard elapsed time away and clean up listeners and frames when the figure is removed.
- **Drawing.** Use [JSXGraph boards](./js/figures/board.mjs) for interactive plots, Observable Plot or D3 for data displays and the [Three.js stage](./js/figures/stage.mjs) where depth helps. Load only what a page uses. Keep dependencies local and preserve the static figure on failure. Evaluate an additional animation library only if a pilot demonstrates a specific unmet need.
- **Access.** Pair dragging with labelled keyboard controls and visible focus. Give selected objects a cue beyond colour. With reduced motion, offer immediate state changes and a still comparison. Keep the active control and the comparison visible together on phones.

### Review before wider adoption

Check the [design principles](./docs/design-principles.md), especially W6 and W11. Compare the baseline with each pilot in Firefox and Chromium, in all three themes, at 375 px and desktop width. Exercise keyboard, touch, reduced motion, offline use and a failed renderer. Test pause, seek, replay and reset, including a hidden tab and simulated 60 Hz and 120 Hz clocks. Record load cost and verify that a page without a pilot loads no pilot code.

For each pilot, ask a reader to predict, inspect and explain the change without coaching. Record where they get stuck. Keep only the shared behaviours that worked across examples. If the results justify expansion, document the helper and one working example in the [widget guide](./widgets/README.md), add regression checks and migrate further figures as their lessons are reworked.

## Lower priorities

- Consider sharper topic card illustrations during edits. Only revisit the gesture watchlist for a specific new idea. Skip generic normalization of irregular verbatim widgets.
- Weigh locally shipped Pyodide (about 10 MB) against service-side algebra for inline code cells. Preserve the JavaScript fallback.
- Evaluate Cheerio for DOM editing in injectors and fixers.

## Parked ideas (from #638 and #643)

Unscheduled future-pilot candidates consolidated here so GitHub Issues stays focused on actionable work. Pick one concrete pilot at a time, test it on an existing concept, and stop if it does not measurably improve what a reader can explain or construct:

- **Bridge lessons (#643, #636):** one oriented loop on $\mathbb{C} \setminus \{0\}$ across $\pi_1$, homology, de Rham, Čech, and contour integrals; Wigner classification linking special relativity, representation theory, and QFT; periodicity to cuspidal automorphic representations; great conjectures comparison atlas (Riemann, BSD, Hodge, Tate, Sato–Tate, Langlands); Bell inequalities and CHSH (16 deterministic tables vs. $2\sqrt{2}$); one oriented triangle across simplicial complexes, $\partial^2 = 0$, $d^2 = 0$, and Stokes' theorem.
- **Manipulable-example & proof pilots (#638):** counterexample atlas by removable hypothesis, object passport across chapters, theorem dependency microscope, local-ring/tangent-cone microscope, proof debugger (one illegal step, precomputed proof states), certified illustrations with independently checked certificates, exact vs. floating-point singularity mode, explain-my-mistake counterexample witness, notation translator, and personal printable textbook compiler.

## Out of scope

The owner declined history-based review scheduling. Do not suggest hard or expert quiz authoring unprompted. Quiz variety, hints, trivia rewrites and blurb coverage from PRs #36 and #37 remain deferred.

## Corpus snapshot (2026-12-31)

[Snapshot updater](scripts/inject-plan-snapshot.mjs) maintains these counts during rebuilds.

- 263 topics, 1952 concepts, 34 capstones
- 1994 widgets, 100% registry-driven.
- Quiz tiers: v1 = 5857, hard = 2863, expert = 13
- Control theory & optimization (section 12) has 10 topics.
- Roughly 39 per-widget verbatim slugs remain.
