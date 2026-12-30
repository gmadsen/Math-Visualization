# Design principles

What a page, a widget and the notebook as a whole are supposed to do for a reader, written as rules that can be checked. Mechanics (file formats, colour tokens, build steps) are in [`AGENTS.md`](../AGENTS.md); this document is the reasoning those mechanics serve. When the two disagree, fix one of them in the same change.

Each rule has an id (`P1`, `W4`, `S2`, `A3`) so audits, reviews and PR descriptions can cite it.

## The reader and the promise

The reader is a mathematically mature adult — a graduate student, a researcher from the next field over, a strong undergraduate — who wants to *understand* a topic, not pass a course in it. The promise: every page gets you to the point where the central objects are things you have handled, not just read about, and tells you honestly what you need first and where it leads.

Two inspirations, and what is taken from each:

- **3Blue1Brown** — one well-chosen picture carries the idea; motivation comes before formalism; the visual vocabulary is consistent enough that a reader stops noticing it.
- **Brilliant** — learning happens by doing, in small steps with immediate feedback; progress is visible and gates what comes next.

Neither is a learning theory. The rules below take their substance from instructional research where it exists, and say so where they are only convention (see [Evidence](#evidence)).

## Page rules

- **P1 — Motivate before defining.** A section opens with the question or example that makes the definition inevitable. Concrete instance first, abstraction second.
- **P2 — One idea per section.** A section teaches one concept from the concept graph, ends with its quiz, and can be linked to on its own.
- **P3 — The right representation, not always a toy.** Each concept gets the representation that fits it: an interactive toy, a worked example, a static diagram, a dictionary or table of correspondences, or a stepped proof. A toy is warranted only when manipulating something reveals a relationship the reader could not see as easily from a still picture. A concept with a good diagram and no toy is complete; a concept with a toy that teaches nothing is not.
- **P4 — Prose explains, widgets show.** What to try and what to predict goes before a widget; what the reader should have seen, and why it is true, goes after it. Explanation never lives inside the widget.
- **P5 — Say what you need and where it leads.** Prerequisites and consequences are links to the sections that teach them, generated from the concept graph, never hand-maintained lists.
- **P6 — Check by retrieval.** The quiz asks the reader to produce or decide something, not to recognise a sentence from the page.
- **P7 — Pages speak to the reader only.** No file names, build commands or editing instructions in what a reader sees, error messages included: say what did not work and what the reader can do. Notes for maintainers go in a code comment, and the technical cause in `console.error`. The widget catalogue, which is for authors, is the one exception.

## Widget rules

A widget is one question the reader answers by handling an object.

- **W1 — One question, stated.** The title names the object; the hint line says what to do and what to look for ("drag b: watch which numbers move and which do not"). A reader who reads only the title and hint knows why the widget exists.
- **W2 — Cause and effect in one glance.** The thing being manipulated and the thing that responds are visible together, the response is immediate, and it is visible in the picture, not only in text.
- **W3 — Vary one thing, show what does not move.** The strongest widgets change one aspect while the reader watches what stays invariant, or the reverse. Controls that change several things at once hide the relationship.
- **W4 — A readout is state, not exposition.** The readout says what is true *now*, in at most two short sentences (about 40 words). It changes when the control changes. Anything that would read the same in every state belongs in the prose (P4).
- **W5 — All mathematics is typeset.** No `_`, `^`, braces, backslash words, `->`, bracket-matrices or `$` visible to a reader, in any text of a widget. HTML text goes through KaTeX; SVG text uses real Unicode mathematics or an HTML label over the figure. Generated formulas are simplified the way a person would write them.
- **W6 — Legible on a desktop screen.** No label smaller than about 11 px as rendered at desktop width; passes the contrast gate in all three themes, in desktop Firefox, the reader's browser. Nothing is cut off by the figure's frame: in every state the controls reach, each label and mark sits inside the viewBox. A figure's labels are drawn where the checks can read them: SVG text, HTML elements laid over the figure, or text drawn on a 2D canvas in a solid colour, never text drawn inside a WebGL scene. The notebook is designed for a desktop screen. On a phone a page must load and be usable (a wide figure scrolls inside its widget), and that is the whole requirement: a phone is never a reason to shrink, simplify or re-lay-out a desktop design.
- **W7 — No dead controls, no dead start.** Every control visibly changes something. The widget opens in a state that already shows the phenomenon, not in a blank or degenerate one.
- **W8 — Predict, then reveal, where the concept allows.** Wherever the concept has an answer to predict (a count, a value, the next step, whether something can be done), the reader commits to a guess before the widget shows it. Committing is never scored, and the reader can always ask to be shown.
- **W9 — Handle the object directly.** When the object has a spatial handle (a point, a vector, a curve, a pole), the reader drags it. Buttons and sliders are for parameters with no place in the picture.
- **W10 — Honest pictures.** What is drawn is computed from the mathematics. A cartoon or schematic is labelled as one, in its title or caption, so the reader does not read meaning into its geometry.
- **W11 — Usable without a mouse or motion.** Controls are keyboard-reachable and labelled; animation respects reduced-motion; the figure has a text alternative.
- **W12 — Emphasis by markup, never by capitals.** The term being defined is `<strong>` or `<em>`.
- **W13 — Written to an objective.** Before a widget is built, one sentence says what it is for: "after using this, the reader can …" (count the natural transformations out of a representable; say why a cone that misses a pair cannot factor). The representation (P3), the controls and the readout are chosen to serve that sentence, and a widget whose sentence is "the reader has seen …" is a picture, not a widget.
- **W14 — The figure shows what the readout says.** Every state the readout reports is visible in the figure: the failing element is marked, the composite is drawn, the lit cells are the pullback. A control that changes only text is a defect.
- **W15 — A check mark can come out false.** A ✓, "Done" or "holds" is computed from the reader's construction by a check independent of the code that drew it, and some reachable state makes it fail. A ✓ that is true by construction (a square that commutes because the widget built it to) teaches that checking is decoration.

A widget that fails W1, W2, W7, W13, W14 or W15 should be redesigned or replaced by a better representation (P3); failures of W4–W6 and W12 are repairs.

## Teaching patterns

Five ways a widget can make the reader do the thinking rather than watch. At least half the widgets on a page should use one of the first four; a watch-only widget is acceptable only as an honest animation of something that moves. The shared parts that implement them, and how to use them, are in [`widgets/README.md`](../widgets/README.md) § "Teaching patterns".

- **T1 — Commit, then reveal** (W8). The reader picks an answer, or makes a figure state that is their answer, then asks for the truth. The answer is computed from the figure at that moment. Use it when the concept has an answer the reader can reason towards: a count, an image under a map, the composite of two relations.
- **T2 — Build to a target.** The reader constructs something (a category, a functor, a natural transformation, a factorisation) to meet a stated goal. The check is real (W15) and says precisely what is still wrong, at which element. At least one goal is impossible, and the reader must say so; the explanation of why is the lesson. Use it for definitions: building is how a definition's clauses become constraints the reader has felt.
- **T3 — Contrasting cases.** Two or more cases drawn side by side by one drawing function, with the difference marked in the figures, not only described. Use it when a concept is defined by a contrast (left versus right adjoint, limit versus colimit) that one case alone cannot show.
- **T4 — Find the boundary.** The reader pushes one quantity until a property fails, and the widget records where it broke and why. Use it for inequalities, hypotheses and thresholds: the boundary is the hypothesis made visible.
- **T5 — Faded worked example.** A worked proof or computation whose first steps are given and whose later steps the reader supplies, each by choosing the next move before it is shown. Wrong options are the moves a careful reader might reach for, not absurdities. Use it for proofs worth knowing by heart, where the reader should end able to reproduce the argument.


## Language and notation

- **L1 — One symbol, one meaning, corpus-wide.** Shared notation is defined once (the template's macro table, the glossary) and reused; a page that needs a local convention says so where it starts.
- **L2 — Plain declarative voice.** Short sentences; the reader is addressed as a colleague; no filler, no hype.
- **L3 — Colour means a role.** Within a page the same role (the thing you move, the thing that responds, the invariant, a prerequisite, a consequence) keeps the same colour. Colours come from the palette and role tokens only.

## Structure rules: growing without drowning

The notebook is meant to grow from a few hundred topics toward full coverage of the fields it touches, up to the research frontier. These rules are what keeps that navigable and coherent.

- **S1 — A topic is a module.** It declares the concepts it teaches and the concepts it needs, and everything that belongs to it (prose, concepts, quizzes, its own widgets) lives together and can be added, reviewed or removed as a unit. Nothing outside a topic refers to its internals — only to its concept ids.
- **S2 — Bounded choice at every level.** The hierarchy is field → area → topic → concept. No screen asks the reader to choose among more than about fifteen things; when a level outgrows that, it gets a level below it, not a longer list.
- **S3 — Three ways in, by intent.** *Goal*: "I want to understand X" — search, then a computed route from what the reader has mastered. *Browse*: "what is there" — the atlas, drawn at the level of detail that fits the zoom. *Continue*: "what next for me" — the reader's own frontier. Every other surface (tours, themes, history, open problems) is a curated view on top of these, not a fourth index.
- **S4 — Every page knows where it is.** Field and area, what it needs, what it leads to, how mature it is.
- **S5 — Coverage is computed.** What is missing is a report against an external skeleton (the Mathematics Subject Classification for breadth, standard graduate syllabi for the core), not anyone's memory.
- **S6 — Maturity is declared and shown.** A topic is a stub, a draft, or reviewed, and the reader can see which. Frontier pages are dated surveys that point at the literature; they are not held to P3's toys.
- **S7 — Cost per page does not grow with the corpus.** A page loads its own data plus a small index, never the whole graph. Build and test time scale with what changed.
- **S8 — Coherence is enforced by shared things, not by vigilance.** One template, one notation table, one glossary, one set of widget engines, and gates that check these rules mechanically where they can be checked.

## Web-app rules: what a server may add

Four words, used the same way everywhere. The **static site** is the notebook built to plain files with no server: the baseline. The **web app** is the same pages with a server switched on. The **service** is that server program. A **live feature** is any one thing that needs the service: a record of what the reader has done, review scheduled over time, typed answers checked by computer algebra, proofs checked by a proof assistant, a tutor. The web app is not a second site with its own content; every page exists in both, and a fix to a page shows in both.

The project is its owner's first and has no hosting constraint or existing audience to protect, so the web app is free to be ambitious. These rules are what it may not cost.

- **A1 — The static site is the baseline, and it always builds.** Content is data in the repository. Every page builds from it and works from plain files with no server, with everything P, W and T ask for. The web app adds to a page; it never becomes the only place a definition, a figure or an exercise lives.
- **A2 — Every enhancement falls back to something that still teaches.** When the service is unreachable, slow or switched off, each live feature becomes its static form: a typed answer falls back to the quiz's own check, a live proof to its precomputed states, the tutor to the hint already on the page. No page shows a spinner where content belongs or an error where a widget was.
- **A3 — Checked, not asserted.** When a live feature tells the reader that something is true (an answer is right, a step is valid, two expressions are equal), the verdict comes from a checker: computer algebra, a proof assistant, a recomputation. Generated text may explain a verdict; it never issues one, and it is labelled as generated. This is W15 for the server.
- **A4 — A tutor asks before it tells.** A tutor's first move is a question or a hint that leaves the step with the reader. The full answer is always available on request, as in W8: help is paced, never withheld.
- **A5 — The reader's record is theirs to read and correct.** Whatever the system stores or infers about the reader (what is mastered, what is due for review, where it thinks they are weak) is shown in plain form, and the reader can change it, reset it and export it.
- **A6 — Reading never waits.** Text and figures render from static files at once. Anything live arrives afterwards, in the place reserved for it, without moving what the reader is looking at. Every page says which of the two it is: a small mark shows whether the service is connected, so the static site and the web app can be told apart at a glance.
- **A7 — Private by default.** The web app is built for one reader on their own server first. Nothing about the reader leaves that server without a visible choice made at the time; there is no analytics. Sharing, when it comes, is something the reader turns on.

## Evidence

What the rules rest on, and how far it reaches. Most of this research was done with school and undergraduate science students; evidence at graduate level in mathematics is thin, and the expertise-reversal effect (Kalyuga et al., 2003) warns that guidance which helps novices can slow experts. Treat the rules as well-founded defaults, not laws.

| Rules | Basis |
|---|---|
| P1 | Concreteness fading (Bruner; Fyfe et al., 2014); worked-example effect (Sweller & Cooper, 1985) |
| P4, W2, W4 | Multimedia principles — coherence, signalling, spatial contiguity, segmenting (Mayer, *Multimedia Learning*); split-attention effect (Sweller, cognitive load theory) |
| W3 | Variation theory (Marton & Booth, 1997; Marton, 2015) |
| W1, W2, W7, W9 | Design research on interactive simulations (Adams et al., 2008; Wieman, Adams & Perkins, 2008; Podolefsky, Moore & Perkins, 2013 on implicit scaffolding) |
| W8, T1 | Predict–observe–explain (White & Gunstone, 1992); generation effect (Slamecka & Graf, 1978) |
| T2 | Productive failure (Kapur, 2008): attempting a problem before instruction, including failing at it, prepares learning from the explanation that follows |
| T3 | Contrasting cases (Schwartz & Bransford, 1998, "A time for telling") |
| T5 | Fading worked-out steps (Renkl & Atkinson, 2003); worked-example effect (Sweller & Cooper, 1985) |
| P3, W9, T1–T5 | ICAP framework: interactive and constructive engagement beat active and passive (Chi & Wylie, 2014) |
| P6, mastery gating | Retrieval practice (Roediger & Karpicke, 2006); mastery learning (Bloom, 1968) |
| A4 | Self-explanation (Chi et al., 1994); the assistance dilemma, when to give and when to withhold help (Koedinger & Aleven, 2007) |
| A5 | Open learner models (Bull & Kay, 2007) |
| A1–A3, A6, A7 | Convention and engineering judgement; A1 and A2 are progressive enhancement, A3 extends W15 |
| W5, W6, W11–W15, T4, L1–L3, S1–S8 | Convention and engineering judgement, not research findings (W14 applies the signalling and contiguity principles above to readouts) |
