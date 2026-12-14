# Design principles

What a page, a widget and the notebook as a whole are supposed to do for a reader, written as rules that can be checked. Mechanics (file formats, colour tokens, build steps) are in [`AGENTS.md`](../AGENTS.md); this document is the reasoning those mechanics serve. When the two disagree, fix one of them in the same change.

Each rule has an id (`P1`, `W4`, `S2`) so audits, reviews and PR descriptions can cite it.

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

## Widget rules

A widget is one question the reader answers by handling an object.

- **W1 — One question, stated.** The title names the object; the hint line says what to do and what to look for ("drag b: watch which numbers move and which do not"). A reader who reads only the title and hint knows why the widget exists.
- **W2 — Cause and effect in one glance.** The thing being manipulated and the thing that responds are visible together, the response is immediate, and it is visible in the picture, not only in text.
- **W3 — Vary one thing, show what does not move.** The strongest widgets change one aspect while the reader watches what stays invariant, or the reverse. Controls that change several things at once hide the relationship.
- **W4 — A readout is state, not exposition.** The readout says what is true *now*, in at most two short sentences (about 40 words). It changes when the control changes. Anything that would read the same in every state belongs in the prose (P4).
- **W5 — All mathematics is typeset.** No `_`, `^`, braces, backslash words, `->`, bracket-matrices or `$` visible to a reader, in any text of a widget. HTML text goes through KaTeX; SVG text uses real Unicode mathematics or an HTML label over the figure. Generated formulas are simplified the way a person would write them.
- **W6 — Legible everywhere.** No label smaller than about 11 px as rendered; readable at 390 px wide; passes the contrast gate in all three themes. Nothing is cut off by the figure's frame: in every state the controls reach, each label and mark sits inside the viewBox.
- **W7 — No dead controls, no dead start.** Every control visibly changes something. The widget opens in a state that already shows the phenomenon, not in a blank or degenerate one.
- **W8 — Predict, then reveal, where the concept allows.** When there is a surprising answer, let the reader commit to a guess before the widget shows it.
- **W9 — Handle the object directly.** When the object has a spatial handle (a point, a vector, a curve, a pole), the reader drags it. Buttons and sliders are for parameters with no place in the picture.
- **W10 — Honest pictures.** What is drawn is computed from the mathematics. A cartoon or schematic is labelled as one.
- **W11 — Usable without a mouse or motion.** Controls are keyboard-reachable and labelled; animation respects reduced-motion; the figure has a text alternative.
- **W12 — Emphasis by markup, never by capitals.** The term being defined is `<strong>` or `<em>`.

A widget that fails W1, W2 or W7 should be redesigned or replaced by a better representation (P3); failures of W4–W6 and W12 are repairs.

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

## Evidence

What the rules rest on, and how far it reaches. Most of this research was done with school and undergraduate science students; evidence at graduate level in mathematics is thin, and the expertise-reversal effect (Kalyuga et al., 2003) warns that guidance which helps novices can slow experts. Treat the rules as well-founded defaults, not laws.

| Rules | Basis |
|---|---|
| P1 | Concreteness fading (Bruner; Fyfe et al., 2014); worked-example effect (Sweller & Cooper, 1985) |
| P4, W2, W4 | Multimedia principles — coherence, signalling, spatial contiguity, segmenting (Mayer, *Multimedia Learning*); split-attention effect (Sweller, cognitive load theory) |
| W3 | Variation theory (Marton & Booth, 1997; Marton, 2015) |
| W1, W2, W7, W9 | Design research on interactive simulations (Adams et al., 2008; Wieman, Adams & Perkins, 2008; Podolefsky, Moore & Perkins, 2013 on implicit scaffolding) |
| W8 | Predict–observe–explain (White & Gunstone, 1992) |
| P3, W9 | ICAP framework: interactive and constructive engagement beat active and passive (Chi & Wylie, 2014) |
| P6, mastery gating | Retrieval practice (Roediger & Karpicke, 2006); mastery learning (Bloom, 1968) |
| W5, W6, W11, W12, L1–L3, S1–S8 | Convention and engineering judgement, not research findings |
