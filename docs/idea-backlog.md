# Idea backlog & future directions

Consolidated archive of speculative experiments and bridge-lesson proposals moved out of GitHub Issues (`#638`, `#643`) so the issue tracker stays focused on actionable, scheduled work. See [`PLAN.md`](../PLAN.md) for current priorities and [`docs/design-principles.md`](./design-principles.md) for the rules any pilot must meet.

Nothing here is scheduled or committed. Pick **one** concrete pilot at a time, test it on an existing concept, and stop if it does not measurably improve what a reader can explain or construct.

---

## High-value bridge lessons (from `#643` and `#636`)

1. **One hole, five mathematical languages** — Synchronize five views of a single oriented closed loop on $\mathbb{C} \setminus \{0\}$: fundamental group (lifted angle / winding), homology (cycle bounding), de Rham ($\frac{x\,dy - y\,dx}{2\pi r^2}$), Čech (local primitives and overlap coboundaries on three contractible arcs), and complex analysis ($\frac{1}{2\pi i}\oint \frac{dz}{z}$). Follow with two punctures and a commutator loop to show what abelianization forgets.
2. **Wigner classification and the mathematical origin of particles** — Bridge Special Relativity, Representation Theory, and QFT via stabilizers of timelike ($\mathrm{SU}(2)$ double cover, spin $j$) and null ($\mathrm{ISO}(2)$ little group, finite helicity $\pm 1, \pm 2$) reference momenta, contrasting spacetime quantum numbers with internal $\mathrm{SU}(3)$ multiplets.
3. **Periodicity to cuspidal automorphic representations** — Carry one form from horizontal period averaging and $q$-expansion through the adelic unipotent constant term, translates, span, and irreducible constituent decomposition.
4. **Great conjectures comparison atlas** — Six-entry guided comparison (Riemann, BSD, Hodge, Tate, Sato–Tate, Langlands) asking readers to match data (trace histograms, invariant cohomology classes, leading Taylor terms) to what each conjecture claims and what finite evidence cannot prove.
5. **Bell inequalities and CHSH** — Enumerate all 16 deterministic $\pm 1$ hidden-variable tables (bound $2$), compare against singlet spin correlations ($2\sqrt{2}$), and separate correlation, Bell violation, and no-signalling.
6. **One triangle across four chapters** — Oriented triangle $012$ linking simplicial complexes → homology ($\partial^2 = 0$) → differential forms ($d^2 = 0$) → Stokes' theorem ($\oint x\,dy = \iint dx \wedge dy = \tfrac{1}{2}$).
7. **Other candidate bridges:** From a conic $XY = Z^2$ to a projective scheme; topological tensor products (projective vs. injective norm divergence); physical vs. abstract computability; smooth 4-manifold obstruction dependency map; AdS / flat / dS causal boundaries (keeping conjectures distinct from theorems).

---

## Long-range speculative experiments (from `#638`)

### Mathematics as manipulable examples
- **Counterexample atlas** — Browse theorems by removable hypotheses (first bet: MVT corner, non-simply-connected holomorphic primitive, dominated convergence failure).
- **Object passport** — Follow one object (e.g., torus, shear, doubled point) across topology, geometry, analysis, and arithmetic, tracking added/forgotten structure.
- **Theorem dependency microscope** — Click a proof step to highlight the exact hypothesis used; toggle off compactness to see the first unsupported inference.
- **Mathematical microscope** — Zoom from global curve to tangent cone, local ring, and formal neighborhood (smooth point vs. node).
- **Symmetry detector** — Nominate an invariant under a transformation, then try to falsify it on an unseen example.
- **Equivalent definitions arena** — Translate one example between open-set, sequence, and filter language (pinpointing where first-countability matters).
- **Finite vs. infinite gallery** — Claims that survive finite probes before hitting a genuine infinite obstruction.

### Proof and computation
- **Proof debugger** — Reconstruct a short argument with one illegal step (piloting the precomputed proof-state approach in `PLAN.md`).
- **Certified illustrations** — Pair a rendered construction with a tiny independently checked certificate (e.g., min-cut or exact sequence).
- **Exact vs. approximate mode** — Move a parameter through a singularity comparing exact rational arithmetic beside floating point.
- **Reproducible conjecture notebook** — Export claims, tried examples, and counterexamples as a portable local record.
- **Proof by two routes** — Compare geometric and algebraic proofs step by step, marking differing hypotheses.
- **Research-paper reading map** — Annotate one open-access paper linking definitions and lemmas to notebook concepts.

### Adaptive notebook (within A1–A7)
- **Explain my mistake** — Present the smallest counterexample witness to an incorrect answer before prose.
- **Reader-built examples & two-reader challenge** — Export a validated, non-executable figure state as a shareable puzzle.
- **Notation translator** — Toggle conventions (composition order, Fourier normalization, duals) with verified round-trips.
- **Field guide for engineers** — Enter through a Kalman filter, optimizer, or oscillator and unpack theory when a modeling assumption breaks.
- **Frontier map with provenance** — Separate definitions, proved theorems, conjectures, and numerical observations with dated references.
- **Personal textbook compiler** — Printable offline route to one goal with worked solutions and citations back to interactive originals.
