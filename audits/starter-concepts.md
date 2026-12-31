# Concept-graph structural audit

Snapshot from `scripts/audit-starter-concepts.mjs`. Updated on every
`rebuild.mjs` run. Always advisory (does not gate CI).

## Per-section structural stats

Density = cross-topic out-edges per concept. Foundations should have 0
out-edges (purely a source); other sections vary based on whether they
reach into upstream foundations or stay within their own cluster.

| section | concepts | intra edges | cross out | cross in | density |
|---|---:|---:|---:|---:|---:|
| Logic & Foundations | 76 | 108 | 15 | 32 | 0.197 |
| Algebra & homological | 202 | 310 | 29 | 157 | 0.144 |
| Higher categories & toposes | 57 | 83 | 30 | 5 | 0.526 |
| Analysis | 335 | 567 | 83 | 129 | 0.248 |
| Probability & statistics | 139 | 219 | 35 | 59 | 0.252 |
| Geometry & topology | 217 | 344 | 52 | 121 | 0.240 |
| Number theory | 175 | 233 | 76 | 44 | 0.434 |
| Modular forms & L-functions | 121 | 182 | 67 | 39 | 0.554 |
| Algebraic geometry | 240 | 365 | 84 | 40 | 0.350 |
| Combinatorics & graph theory | 120 | 122 | 46 | 10 | 0.383 |
| Mathematical physics | 129 | 147 | 78 | 7 | 0.605 |
| Control theory & optimization | 67 | 72 | 30 | 19 | 0.448 |
| Learning theory & data science | 74 | 78 | 41 | 4 | 0.554 |

## EMPTY — concepts with no prereqs (12)

Concepts whose `prereqs` field is `[]` and whose owning topic is *not*
a foundation/prereq topic. Almost always indicates a missing cross-
topic upstream wiring; pathway.html will surface the concept as "ready"
at brand-new progress alongside genuine entry points like
`sets-functions` and `algebraic-structures`.

| topic | concept | title |
|---|---|---|
| additive-number-theory | `sumset-size` | The size of a sumset |
| advanced-complex-analysis | `aca-overview` | The graduate landscape |
| coding-theory | `ct-distance` | Hamming distance and the Singleton bound |
| continued-fractions | `cf-expansion` | Continued fractions |
| convex-geometry | `cg-convex-bodies` | Convex bodies and supporting hyperplanes |
| differential-geometry | `curve-curvature` | Curvature of a curve |
| discrete-geometry | `dg-lines` | The Sylvester–Gallai theorem |
| discrete-geometry | `dg-tilings` | Aperiodic tilings |
| feedback-control | `fb-feedback-loop` | Open loop and closed loop |
| game-theory | `gt-normal-form` | Games and dominated choices |
| knot-polynomials | `kp-knots-and-links` | Knots, links and diagrams |
| tropical-geometry | `trop-semiring` | The tropical semiring |

## THIN-NEW — new-arc concepts with intra-topic-only prereqs (18)

New-arc topics (capstone arc + Stacks-Project arc + cocartesian-fibrations)
whose concepts list `prereqs` but every entry stays inside the same topic.
Often transitively reachable from foundations via siblings, but the direct
cross-topic dependencies should be wired in for clarity (audit-callbacks
uses these to populate "See also" asides).

| topic | concept | title | current prereqs |
|---|---|---|---|
| algebraic-spaces | `examples-of-algebraic-spaces` | Examples: free quotients and a non-scheme | `algebraic-space-definition` |
| cocartesian-fibrations | `cocartesian-edge` | Cocartesian edges | `left-right-fibrations` |
| cocartesian-fibrations | `cocartesian-fibration` | Cocartesian fibrations | `cocartesian-edge` |
| derived-categories | `derived-category` | The derived category $D(\mathcal{A})$ | `quasi-isomorphisms` |
| derived-categories | `quasi-isomorphisms` | Quasi-isomorphisms and localization | `homotopy-category-K` |
| elementary-topos-theory | `characteristic-maps` | Characteristic maps as truth values | `subobject-classifier` |
| elementary-topos-theory | `power-objects` | Power objects $P(A)$ | `subobject-classifier` |
| etale-fundamental-group | `comparison-topological` | Comparison with topological $\pi_1$ | `etale-pi1` |
| grothendieck-topologies-sites | `grothendieck-topology` | Grothendieck topology axioms | `sieves` |
| group-schemes | `examples-Ga-Gm-mu-n` | The groups $\mathbb{G}_a$, $\mathbb{G}_m$, $\mu_n$ and $\alpha_p$ | `group-scheme-definition` |
| group-schemes | `hopf-algebra` | Hopf algebras and Cartier duality | `examples-Ga-Gm-mu-n` |
| heyting-algebras-toposes | `choice-excluded-middle` | Choice and excluded middle | `kripke-joyal-semantics` |
| heyting-algebras-toposes | `heyting-implication` | Implication in a Heyting algebra | `heyting-algebra` |
| heyting-algebras-toposes | `kripke-worlds` | Worlds of Kripke | `heyting-implication` |
| heyting-algebras-toposes | `lem-failure` | Double negation and excluded middle | `internal-language`, `kripke-joyal-semantics` |
| infinity-topoi | `hypercompletion` | Hypercompletion and Whitehead's theorem | `infty-topos-definition` |
| simplicial-sets-and-nerve | `horn-filling` | Inner-horn filling and quasi-categorical nerves | `kan-complex`, `nerve-of-category` |
| simplicial-sets-and-nerve | `kan-complex` | Kan complexes | `simplicial-set` |

Foundations excluded from the EMPTY check: `algebra`, `algebraic-topology`, `complex-analysis`, `graph-theory-fundamentals`, `inequalities`, `linear-algebra`, `naive-set-theory`, `point-set-topology`, `projective-plane`, `real-analysis`.
