# Interactive Mathematics Notebook

**Read it at <https://gmadsen.github.io/Math-Visualization/>.**

A library of single-page, interactive explainers for graduate-level mathematics. Each topic is one static HTML page with a dark 3Blue1Brown-style aesthetic, KaTeX for math, and hand-written SVG + JavaScript widgets.

Topics are grouped into thirteen sections: Logic & Foundations · Algebra & homological · Higher categories & toposes · Analysis · Probability & statistics · Geometry & topology · Number theory · Modular forms & L-functions · Algebraic geometry · Combinatorics & graph theory · Mathematical physics · Control theory & optimization · Learning theory & data science. Open [`index.html`](./index.html) in any modern browser and start wherever you like.

Plain HTML/CSS/JS in the browser — nothing to install to read it. A small set of Node scripts generates the pages and data files; the deployed topic pages are built with Astro (`app/`), which typesets the maths at build time.

## How to use

The topic pages and the files they load (KaTeX, concept graph, quiz banks, search index) are generated, not committed. In a fresh clone, build them once (Node ≥ 20), and again after pulling changes (`git config core.hooksPath .githooks` makes git do that for you):

```bash
npm ci --prefix scripts
node scripts/rebuild.mjs --build-outputs
```

That renders the topic pages into `build/pages/`, where the checks and audits read them; they are not a site to browse. To read the notebook locally, build the site as it is deployed (Node ≥ 22 and `npm ci` in `app/`) and serve that directory:

```bash
node scripts/build-site.mjs /tmp/mv-site                    # a directory outside the repo
python3 -m http.server 8000 --bind 127.0.0.1 --directory /tmp/mv-site
docker compose up -d --build front service                  # or: the site and its service, http://127.0.0.1:48730/
```

To read it without a server, make the offline bundle (`node scripts/package-offline.mjs`, which builds the site and zips it as `math-viz-notebook.zip`): unzip it and open `index.html`, or run its `serve.sh`. KaTeX ships with the site (`vendor/katex/`, copied from the pinned npm package by the build), so the maths renders offline; no page loads anything from a third party.

## How the notebook is organized

Each topic is one `<topic>.html` page, plus a concept-graph entry under `concepts/<topic>.json` and a quiz bank under `quizzes/<topic>.json`. The concept graph (`concepts/index.json` + per-topic files + `concepts/capstones.json`) drives [`pathway.html`](./pathway.html); the quiz banks drive the in-page quizzes.

Each `<topic>.html` is generated from `content/<topic>.json` — the page's hero, numbered sections (prose, widgets, widget scripts, quiz placeholders) — poured into one shared page template by `scripts/build-pages.mjs` (into `build/pages/`, for the checks); the deployed site's topic pages are the same template rendered by Astro in `app/`, with the maths typeset at build time ([`app/README.md`](./app/README.md)). The pages are build outputs, not in git: edit and commit the JSON, never the HTML. Widgets come from a registry under `widgets/<slug>/` (a JSON Schema for the parameters plus a renderer); see [`widgets/README.md`](./widgets/README.md).

## Learning pathways

Start from [`pathway.html`](./pathway.html) to work toward a goal: pick one of the 34 capstone results (by field, then goal) and it shows how far along you are, the next concept to study with a link to it, and the route to the goal — every concept it needs, grouped by topic in an order that respects prerequisites. For free-form exploration over the entire 1956-concept graph (no goal required), [`mindmap.html`](./mindmap.html) lays the whole graph out as thirteen section islands that fill the window: click a section's name to fly there, find or click a concept to see what it needs first and what it leads to (and jump to the section that teaches it), or filter by section, level or your mastery. Both views read the same concept graph; pathway is goal-targeted, mindmap is free-explore.

Each concept carries up to three quiz tiers — v1 (required), hard (unlocked after v1), and expert (unlocked after hard). Mastery is tracked in `localStorage` and lights up downstream concepts `locked → ready → mastered`, Brilliant-style. Topic cards on [`topics.html`](./topics.html) (all topics, by field) may carry a level badge: `prereq`, `advanced`, or `capstone`.

## Contents

### Logic & Foundations
- [Naive set theory](https://gmadsen.github.io/Math-Visualization/naive-set-theory.html) — sets, functions, equivalence relations, quotients, countability, Cantor's diagonal
- [First-order logic and completeness](https://gmadsen.github.io/Math-Visualization/first-order-logic-and-completeness.html) — formal deductions, Gödel completeness, compactness, Löwenheim–Skolem
- [ZFC and ordinals](https://gmadsen.github.io/Math-Visualization/zfc-and-ordinals.html) — axioms, well-ordering, transfinite recursion, the cumulative hierarchy
- [Model theory](https://gmadsen.github.io/Math-Visualization/model-theory-basics.html) — structures, elementary equivalence, types, $\omega$-stable theories
- [Nonstandard analysis](https://gmadsen.github.io/Math-Visualization/nonstandard-analysis.html) — infinitesimal numbers and the standard part, hyperreal numbers from sequences, ultrafilters, transfer, hyperfinite sums and Loeb measure, SPOT
- [Computability theory](https://gmadsen.github.io/Math-Visualization/computability-and-decidability.html) — Turing machines, halting problem, recursion theorem, $m$-degrees
- [Complexity theory](https://gmadsen.github.io/Math-Visualization/complexity-theory.html) — P, NP, polynomial reductions, oracles, P vs NP barriers
- [Type theory and HoTT](https://gmadsen.github.io/Math-Visualization/type-theory-and-hott.html) — Martin-Löf types, identity, univalence, propositions-as-types
- [Proof theory](https://gmadsen.github.io/Math-Visualization/proof-theory.html) — sequents and derivation trees, proof search, the cut rule and its elimination, Herbrand's theorem, how much longer proofs become without lemmas, detours as computation, Gentzen's consistency proof, hydras and Goodstein's theorem
- [Forcing and independence](https://gmadsen.github.io/Math-Visualization/forcing-and-independence.html) — generic filters, CH and AC independence, large cardinals
- [Descriptive set theory](https://gmadsen.github.io/Math-Visualization/descriptive-set-theory.html) — Cantor space, Borel sets and their codes, the Borel hierarchy, Cantor–Bendixson, the Baire property, analytic sets, infinite games and determinacy, projective sets and large cardinals, Borel equivalence relations

### Algebra & homological
- [Linear algebra](https://gmadsen.github.io/Math-Visualization/linear-algebra.html) — linear maps, kernel and rank, determinant, change of basis, eigenvectors, Jordan form, projection, the spectral theorem, singular directions
- [Abstract algebra](https://gmadsen.github.io/Math-Visualization/algebra.html) — groups, rings, fields
- [Permutation groups and finite simple groups](https://gmadsen.github.io/Math-Visualization/permutation-groups.html) — groups given by moves, blocks, multiply transitive groups, Jordan's theorem, stabiliser chains, wreath products, transfer, the classification and its uses
- [Category theory](https://gmadsen.github.io/Math-Visualization/category-theory.html) — objects, arrows, functors, Yoneda, adjunctions
- [Universal algebra](https://gmadsen.github.io/Math-Visualization/universal-algebra.html) — terms, laws and free algebras, congruences, Birkhoff's theorem on varieties, lattices, Mal'cev conditions, subdirectly irreducible algebras, clones and constraint satisfaction
- [Representation theory](https://gmadsen.github.io/Math-Visualization/representation-theory.html) — characters, orthogonality, $\mathfrak{sl}_2$
- [Quiver representations](https://gmadsen.github.io/Math-Visualization/quiver-representations.html) — representations of a quiver, bars of a chain, path algebras, the Tits form, Gabriel's theorem, reflection functors, Auslander–Reiten quivers, tame and wild quivers, the finitistic dimension conjecture
- [Commutative algebra](https://gmadsen.github.io/Math-Visualization/commutative-algebra.html) — ideals, localization, tensor, flatness
- [Noncommutative rings](https://gmadsen.github.io/Math-Visualization/noncommutative-rings.html) — one-sided ideals and modules, Schur’s lemma, the Wedderburn–Artin theorem, the Jacobson radical, chain conditions, the Weyl algebra, Ore’s condition for fractions, growth of algebras, and the questions of Köthe, Jacobson and Kaplansky
- [Homological algebra](https://gmadsen.github.io/Math-Visualization/homological.html) — chain complexes, Ext, Tor, spectral sequences
- [Derived categories](https://gmadsen.github.io/Math-Visualization/derived-categories.html) — $K(\mathcal{A}) \to D(\mathcal{A})$, triangulated structure, derived functors, $t$-structures
- [Group cohomology](https://gmadsen.github.io/Math-Visualization/group-cohomology.html) — bar resolution, $H^0=M^G$ → $H^1$ crossed homs (Hilbert 90) → $H^2$ extensions; Galois cohomology + Brauer
- [Lie algebras](https://gmadsen.github.io/Math-Visualization/lie-algebras.html) — Lie brackets, Killing form, Cartan subalgebras, root systems, Dynkin classification
- [Linear algebraic groups](https://gmadsen.github.io/Math-Visualization/linear-algebraic-groups.html) — matrix groups given by equations, the Jordan decomposition, orbits, tori and weights, Borel's fixed point theorem, the Bruhat decomposition, roots, the classification of semisimple groups, and other fields
- [Galois cohomology and Brauer groups](https://gmadsen.github.io/Math-Visualization/galois-cohomology-and-brauer.html) — $H^1$ cocycles, Brauer $\mathrm{Br}(k)$, Skolem–Noether, central simple algebras
- [Quaternions, octonions, and division algebras](https://gmadsen.github.io/Math-Visualization/quaternions-octonions-and-division-algebras.html) — $\mathbb{H}$, $\mathbb{O}$, Hurwitz's theorem, composition algebras
- [Quantum groups](https://gmadsen.github.io/Math-Visualization/quantum-groups.html) — Drinfeld–Jimbo $U_q(\mathfrak{g})$, $R$-matrices, $q$-Yang–Baxter, ribbon categories
- [Geometric and combinatorial group theory](https://gmadsen.github.io/Math-Visualization/geometric-and-combinatorial-group-theory.html) — letters and relations, Cayley graphs, quasi-isometry, growth, ends, hyperbolic groups, the word problem
- [Gröbner bases](https://gmadsen.github.io/Math-Visualization/groebner-bases.html) — capstone of computational commutative algebra: monomial orders (lex / grlex / grevlex), the multivariable division algorithm and the non-uniqueness of remainders, S-polynomials and Buchberger's criterion, the algorithm and its termination, reduced bases as canonical representatives, elimination ideals, and triangular solving / implicitization.
- [Algebraic K-theory foundations](https://gmadsen.github.io/Math-Visualization/algebraic-k-theory-foundations.html) — $K_0$ / $K_1$ / $K_2$ of a ring, Steinberg symbols and Matsumoto, Quillen's Q-construction, the localization long exact sequence, and applications: Bass-Quillen, Wall finiteness obstruction, motivic K-theory
- [Model categories](https://gmadsen.github.io/Math-Visualization/model-categories.html) — Quillen's axioms ($W$, $F$, $C$ + 2-of-3, retracts, factorization, lifting), standard examples on $\mathrm{Top}$ / $\mathrm{sSet}$ / $\mathrm{Ch}(R)$, cofibrant–fibrant replacement, Quillen functors and equivalences ($|\cdot|\dashv\mathrm{Sing}$ as the prototype), monoidal model structures and the pushout-product axiom, and the simplicial nerve $N_\Delta(\mathcal{M}^{cf})$ that bridges to $\infty$-categories
- [Condensed mathematics](https://gmadsen.github.io/Math-Visualization/condensed-mathematics.html) — Clausen–Scholze: condensed sets, solid + liquid abelian groups, the Liquid Tensor Experiment, applications to $p$-adic Hodge theory and analytic stacks (capstone)
- [Cluster algebras](https://gmadsen.github.io/Math-Visualization/cluster-algebras.html) — quivers and seeds, mutation and the exchange relation, the Laurent phenomenon, ADE classification of finite type, cluster categories and τ-tilting, applications to Grassmannians and Teichmüller theory

### Higher categories & toposes
- [Elementary topos theory](https://gmadsen.github.io/Math-Visualization/elementary-topos-theory.html) — finitely complete cartesian closed + subobject classifier $\Omega$
- [Heyting algebras and toposes](https://gmadsen.github.io/Math-Visualization/heyting-algebras-toposes.html) — open sets as truth values, worlds of Kripke, the object of truth values, internal language, Kripke–Joyal rules, double negation, geometric formulas, choice and excluded middle
- [Grothendieck topologies and sites](https://gmadsen.github.io/Math-Visualization/grothendieck-topologies-sites.html) — sieves, sheafification, Giraud
- [Simplicial sets and the nerve](https://gmadsen.github.io/Math-Visualization/simplicial-sets-and-nerve.html) — $\Delta$, geometric realization, nerve $N(C)$, Kan complexes, inner-horn filling
- [∞-categories (quasi-categories)](https://gmadsen.github.io/Math-Visualization/infinity-categories.html) — Joyal's model, $h(\mathcal{C})$, ∞-functors / limits / adjunctions / Kan extensions
- [Cocartesian fibrations & the Grothendieck construction](https://gmadsen.github.io/Math-Visualization/cocartesian-fibrations.html) — left/right/cocartesian fibrations, straightening ↔ functors $\mathcal{B} \to \mathrm{Cat}_\infty$
- [Operads](https://gmadsen.github.io/Math-Visualization/operads.html) — partial compositions, algebras over an operad, free operads and trees, associahedra and A-infinity structures, the Eckmann–Hilton argument, little discs and loop spaces, Koszul duality, homotopy transfer, the Grothendieck–Teichmüller group
- [∞-topoi (Lurie)](https://gmadsen.github.io/Math-Visualization/infinity-topoi.html) — accessible left-exact localization, ∞-Giraud, hypercompletion, internal HoTT — capstone

### Analysis
- [Real analysis](https://gmadsen.github.io/Math-Visualization/real-analysis.html) — completeness of $\mathbb{R}$, $\varepsilon$–$\delta$ continuity, differentiation, uniform convergence, Riemann integration, multivariable diff/int, inverse function theorem
- [Inequalities](https://gmadsen.github.io/Math-Visualization/inequalities.html) — Jensen, power means, Young, Hölder and Minkowski, majorization, rearrangement, Hardy’s inequality, Brunn–Minkowski, best constants
- [Measure theory](https://gmadsen.github.io/Math-Visualization/measure-theory.html) — Lebesgue measure, $L^p$, DCT
- [Complex analysis](https://gmadsen.github.io/Math-Visualization/complex-analysis.html) — Needham-style: amplitwist, residues, Möbius
- [Functional analysis](https://gmadsen.github.io/Math-Visualization/functional-analysis.html) — Banach/Hilbert, four pillars, spectrum
- [Topological vector spaces](https://gmadsen.github.io/Math-Visualization/topological-vector-spaces.html) — gauges and seminorms, Fréchet spaces, spaces without convex neighbourhoods, separation of convex sets, weak topologies and polars, barrelled spaces, test functions and the kernel theorem
- [Hardy spaces and Banach algebras of functions](https://gmadsen.github.io/Math-Visualization/hardy-spaces.html) — means on circles, boundary values, Blaschke products, inner and outer functions, Beurling’s theorem, Wiener’s lemma, the corona theorem, BMO and Hankel matrices
- [Ordinary differential equations](https://gmadsen.github.io/Math-Visualization/ordinary-differential-equations.html) — slope fields, existence and uniqueness, Picard iteration, blow-up and Gronwall's lemma, linear systems, resonance, Sturm–Liouville problems, series at regular singular points, monodromy
- [Special functions](https://gmadsen.github.io/Math-Visualization/special-functions.html) — the Gamma function, orthogonal polynomials and Gauss quadrature, spherical harmonics, Bessel functions, the hypergeometric series, elliptic integrals, and the symmetry behind them
- [Asymptotic methods](https://gmadsen.github.io/Math-Visualization/asymptotic-methods.html) — asymptotic expansions, optimal truncation of divergent series, Laplace’s method, stationary phase, steepest descent and the Airy function, regular and singular perturbation, boundary layers, the WKB approximation, and Borel summation
- [Integral transforms and integral equations](https://gmadsen.github.io/Math-Visualization/integral-transforms.html) — the Laplace, Mellin and Radon transforms, Volterra and Fredholm equations, symmetric kernels and Green functions, ill-posed problems
- [Operator algebras](https://gmadsen.github.io/Math-Visualization/operator-algebras.html) — C*-algebras, functions of an operator, Gelfand duality, states, double commutants, projections with every size from 0 to 1, amenable groups
- [Dynamical systems](https://gmadsen.github.io/Math-Visualization/dynamical-systems.html) — flows, invariant sets, ergodicity teasers
- [Symbolic dynamics](https://gmadsen.github.io/Math-Visualization/symbolic-dynamics.html) — shift spaces and entropy, shifts of finite type, the zeta function, sofic shifts, Sturmian words, coding of maps, conjugacy, and cellular automata
- [Complex dynamics](https://gmadsen.github.io/Math-Visualization/complex-dynamics.html) — Julia sets, multipliers, the Fatou set, critical points, the Mandelbrot set, Fatou components, Newton's method, open questions
- [Harmonic analysis & Fourier theory](https://gmadsen.github.io/Math-Visualization/harmonic-analysis-fourier.html) — Fourier series + transform, Plancherel, convolution, Schwartz space, uncertainty, Poisson summation, Pontryagin duality
- [Locally compact groups](https://gmadsen.github.io/Math-Visualization/locally-compact-groups.html) — topological groups, Haar measure, the modular function, compact groups, quotients and lattices, duality of abelian groups, the group algebra, amenable groups, and the structure of locally compact groups
- [Sobolev spaces & distributions](https://gmadsen.github.io/Math-Visualization/sobolev-spaces-distributions.html) — test functions, $\mathcal{D}'$, weak derivatives, $W^{k,p}$ embeddings, traces, fundamental solutions, variational $-\Delta u = f$
- [Advanced complex analysis](https://gmadsen.github.io/Math-Visualization/advanced-complex-analysis.html) — graduate sequel: Picard's theorems, Weierstrass factorization, Mittag-Leffler, Phragmén-Lindelöf, Hadamard three-circles, Hardy spaces and Fatou boundary behavior
- [Partial differential equations](https://gmadsen.github.io/Math-Visualization/partial-differential-equations.html) — heat / wave / Laplace, characteristics, weak solutions, energy methods
- [Harmonic functions](https://gmadsen.github.io/Math-Visualization/harmonic-functions.html) — mean-value, maximum principle, Harnack, Poisson integral, capacity
- [Spectral theory](https://gmadsen.github.io/Math-Visualization/spectral-theory.html) — bounded vs unbounded operators, spectrum, Stone's theorem, functional calculus
- [Wavelets](https://gmadsen.github.io/Math-Visualization/wavelets.html) — multiresolution, Haar / Daubechies / CDF, lifting, fast wavelet transform
- [Numerical analysis](https://gmadsen.github.io/Math-Visualization/numerical-analysis.html) — floating point, conditioning, finite differences, quadrature, iterative solvers
- [Approximation theory](https://gmadsen.github.io/Math-Visualization/approximation-theory.html) — Weierstrass's theorem and Bernstein polynomials, Runge's phenomenon, Chebyshev polynomials, equioscillation, Lebesgue constants, Jackson and Bernstein rates, rational approximation, approximation in the mean, Stone–Weierstrass
- [Variational methods](https://gmadsen.github.io/Math-Visualization/variational-methods.html) — first and second variation, Euler–Lagrange, direct method, $\Gamma$-convergence, mountain passes, isoperimetric inequality, soap films
- [Fixed-point theorems](https://gmadsen.github.io/Math-Visualization/fixed-point-theorems.html) — Banach, Brouwer, Schauder, Kakutani, Caristi, KKM
- [Microlocal analysis](https://gmadsen.github.io/Math-Visualization/microlocal-analysis.html) — wavefront sets, pseudodifferential and Fourier integral operators, Hörmander's propagation of singularities, parametrices, applications to scattering and X-ray transforms
- [Geometric measure theory](https://gmadsen.github.io/Math-Visualization/geometric-measure-theory.html) — BV functions, sets of finite perimeter, rectifiable sets, area / coarea formulas, currents, Federer-Fleming compactness, Plateau's problem, Mumford-Shah image segmentation
- [Semigroup theory & evolution equations](https://gmadsen.github.io/Math-Visualization/semigroup-theory-evolution-equations.html) — $C_0$ semigroups, Hille–Yosida, analytic semigroups, abstract Cauchy problems, applications to nonlinear PDE / control / stochastic flows
- [Several complex variables](https://gmadsen.github.io/Math-Visualization/several-complex-variables.html) — Hartogs phenomenon, plurisubharmonic functions and the Levi form, the $\bar\partial$-equation with Hörmander's $L^2$ estimates, Levi pseudoconvexity, Stein manifolds + Cartan's Theorems A and B, Cousin problems
- [Mathematical chaos](https://gmadsen.github.io/Math-Visualization/mathematical-chaos.html) — Lyapunov exponents (Oseledec), Feigenbaum universality of period-doubling, strange attractors + Smale's horseshoe, symbolic dynamics + topological entropy, ergodic theory + SRB measures, KAM + Chirikov standard map, Sharkovsky's order
- [Optimal transport](https://gmadsen.github.io/Math-Visualization/optimal-transport.html) — moving mass at least cost: the Monge and Kantorovich problems, Kantorovich duality, Wasserstein distances, Brenier maps, displacement geodesics, and diffusion as a gradient flow.
- [Ergodic theory](https://gmadsen.github.io/Math-Visualization/ergodic-theory.html) — the long-run statistics of measure-preserving dynamics: Poincaré recurrence, ergodicity and Birkhoff's theorem, the mixing hierarchy, Kolmogorov–Sinai entropy, and Weyl equidistribution.
- [Möbius transformations](https://gmadsen.github.io/Math-Visualization/mobius-transformations.html) — Möbius maps as matrices acting on lines, composition as multiplication, the tangent as a projective coordinate, when a circle becomes a line, why three points decide the map, where its orbits go, and how one period and two roll the plane into a cylinder and a torus, what modular functions and forms do under inversion as well, and how the sky looks to someone moving fast.

### Probability & statistics
- [Probability theory](https://gmadsen.github.io/Math-Visualization/probability-theory.html) — measure-theoretic foundations, expectation, independence, limit theorems, characteristic functions
- [Stochastic processes and martingales](https://gmadsen.github.io/Math-Visualization/stochastic-processes-and-martingales.html) — what a player knows, fair games, when to stop, walks between two walls, Doob\'s theorems, martingales made of Brownian motion
- [Stochastic calculus](https://gmadsen.github.io/Math-Visualization/stochastic-calculus.html) — Brownian motion, Itô integral, SDEs, Girsanov, Feynman–Kac
- [Stochastic PDEs](https://gmadsen.github.io/Math-Visualization/stochastic-pdes.html) — space-time white noise, the stochastic heat equation, mild solutions, roughness and scaling, multiplicative noise, the KPZ equation, Wick renormalization, regularity structures, stochastic quantization
- [Random walks and mixing](https://gmadsen.github.io/Math-Visualization/random-walks-and-mixing.html) — transition matrices, stationary distributions, mixing time, spectral gap, coupling, Markov chain Monte Carlo
- [Percolation](https://gmadsen.github.io/Math-Visualization/percolation.html) — critical probability, path counting and the Peierls argument, trees and branching processes, duality and the value one half, the giant component, universality
- [Queueing theory](https://gmadsen.github.io/Math-Visualization/queueing-theory.html) — Lindley's recursion, Little's law, Poisson arrivals and the bus paradox, M/M/1 and M/M/c, Erlang's loss formula, Pollaczek–Khinchine, shortest job first, Burke's and Jackson's theorems
- [Extreme value theory](https://gmadsen.github.io/Math-Visualization/extreme-value-theory.html) — the law of a maximum, records, the Gumbel limit, the Fisher–Tippett–Gnedenko theorem, domains of attraction, return periods, peaks over a threshold, one big jump, the extremal index
- [Information theory](https://gmadsen.github.io/Math-Visualization/information-theory.html) — entropy, KL divergence, mutual information, Shannon coding, AEP, Fisher–Cramér–Rao
- [Large deviations](https://gmadsen.github.io/Math-Visualization/large-deviations.html) — Cramér, Sanov, Gärtner–Ellis, rate functions, rare paths
- [Mathematical statistics](https://gmadsen.github.io/Math-Visualization/mathematical-statistics.html) — sufficiency, MLE, Cramér–Rao, asymptotic normality, hypothesis tests
- [Statistical decision theory](https://gmadsen.github.io/Math-Visualization/statistical-decision-theory.html) — loss and risk, Bayes rules, admissible rules, minimax rules, Stein’s paradox, tests as decisions, equivariant rules, sequential tests, and minimax rates
- [Survival analysis](https://gmadsen.github.io/Math-Visualization/survival-analysis.html) — hazard and survival function, censored data, the Kaplan–Meier estimate, counting processes, the log-rank test, Cox’s model, selection by survival, competing risks, and what censored data cannot tell
- [Linear models and the design of experiments](https://gmadsen.github.io/Math-Visualization/linear-models.html) — least squares as a projection, the Gauss–Markov theorem, error bars, several predictors, leverage, analysis of variance, shrinkage, planning experiments
- [High-dimensional geometry](https://gmadsen.github.io/Math-Visualization/high-dimensional-geometry.html) — where the volume of a ball lies, almost round slices of a cube, random projections (Johnson–Lindenstrauss), concentration of measure
- [Random matrix theory](https://gmadsen.github.io/Math-Visualization/random-matrix-theory.html) — why eigenvalues keep their distance, the semicircle, patterns in pure noise, the largest eigenvalue, free probability, and the zeros of the zeta function
- [Computational molecular biology](https://gmadsen.github.io/Math-Visualization/computational-molecular-biology.html) — the best alignment of two words, search with the Burrows–Wheeler transform, hidden Markov models, family trees from DNA (Jukes–Cantor, Felsenstein), two estimates from mutations, RNA folding, and contacts in proteins

### Geometry & topology
- [Point-set topology](https://gmadsen.github.io/Math-Visualization/point-set-topology.html) — metric spaces, open sets, continuity, compactness, connectedness, separation axioms
- [Algebraic topology](https://gmadsen.github.io/Math-Visualization/algebraic-topology.html) — fundamental groups, covers, homology
- [Smooth manifolds](https://gmadsen.github.io/Math-Visualization/smooth-manifolds.html) — charts, tangent spaces, Lie brackets
- [Differential forms](https://gmadsen.github.io/Math-Visualization/differential-forms.html) — $k$-forms, wedge, Stokes
- [Differential geometry](https://gmadsen.github.io/Math-Visualization/differential-geometry.html) — curvature and total turn of curves, tangent planes, first fundamental form, Gauss map, Theorema Egregium, geodesics, angles of triangles, holonomy, Gauss–Bonnet, the hyperbolic plane
- [Riemannian geometry](https://gmadsen.github.io/Math-Visualization/riemannian-geometry.html) — metric, connection, curvature, geodesics
- [Metric geometry](https://gmadsen.github.io/Math-Visualization/metric-geometry.html) — length spaces and shortest paths, curvature through comparison triangles, cones and polyhedra, fixed points in CAT(0) spaces, thin triangles, Gromov–Hausdorff distance, Lipschitz maps and embeddings
- [Lie groups & algebras](https://gmadsen.github.io/Math-Visualization/lie-groups.html) — matrix groups, exponential map, root systems
- [Riemann surfaces](https://gmadsen.github.io/Math-Visualization/riemann-surfaces.html) — branched covers, uniformization
- [Characteristic classes](https://gmadsen.github.io/Math-Visualization/characteristic-classes.html) — Stiefel–Whitney, Chern, Pontryagin, Euler; obstruction theory
- [Morse theory](https://gmadsen.github.io/Math-Visualization/morse-theory.html) — critical points, gradient flows, handle decompositions, Morse inequalities
- [Singularity theory](https://gmadsen.github.io/Math-Visualization/singularity-theory.html) — germs and the Morse lemma, the Milnor number, finite determinacy, the simple singularities A, D, E, unfoldings and catastrophes, caustics and Whitney's maps, the Milnor fibre and its link, monodromy, Zariski's question
- [K-theory](https://gmadsen.github.io/Math-Visualization/k-theory.html) — topological $K^0/K^1$, Bott periodicity, $K$-homology, Atiyah index pairing
- [Symplectic manifolds](https://gmadsen.github.io/Math-Visualization/symplectic-manifolds.html) — Darboux, Hamiltonian vector fields, Lagrangian submanifolds, Floer hints
- [Knot polynomials](https://gmadsen.github.io/Math-Visualization/knot-polynomials.html) — Reidemeister moves, three colours, the bracket of Kauffman, Jones, Seifert surfaces and Alexander, HOMFLY, Yang–Baxter equation, invariants of finite order, Khovanov homology
- [Ricci flow](https://gmadsen.github.io/Math-Visualization/ricci-flow.html) — Hamilton's equation, neckpinches, Perelman entropy, geometrization
- [Atiyah–Singer index theorem](https://gmadsen.github.io/Math-Visualization/atiyah-singer-index-theorem.html) — the index of an operator, elliptic symbols, the topological index, Riemann–Roch and Gauss–Bonnet as cases, the Dirac operator, the proof with heat
- [Noncommutative geometry](https://gmadsen.github.io/Math-Visualization/noncommutative-geometry.html) — C*-algebras as spaces, bad quotients, the noncommutative torus and Hofstadter's butterfly, irrational traces, cyclic cohomology, spectral triples, Weyl's law and the Dixmier trace, the Baum–Connes conjecture and the counterexamples of 2026
- [Mostow rigidity](https://gmadsen.github.io/Math-Visualization/mostow-rigidity.html) — hyperbolic $n\ge 3$ lattices are rigid; quasiconformal maps on the boundary
- [Cohomology and duality](https://gmadsen.github.io/Math-Visualization/cohomology-and-duality.html) — singular cohomology, cup product, Mayer–Vietoris, Künneth, Poincaré duality, de Rham, spectral sequences
- [Spectral sequences](https://gmadsen.github.io/Math-Visualization/spectral-sequences.html) — pages and arrows, filtered and double complexes, reading the last page, the Serre spectral sequence, homology of loop spaces, composite functors, the Adams spectral sequence, and the last Kervaire dimension
- [Cobordism](https://gmadsen.github.io/Math-Visualization/cobordism.html) — cobordism as equivalence relation, Stiefel–Whitney/Pontryagin numbers, Thom spectrum $MO$, $\Omega_*^{SO}$, surgery, $h$-cobordism, TQFT
- [Homotopy theory](https://gmadsen.github.io/Math-Visualization/homotopy-theory.html) — higher homotopy groups, degree, the Hopf map, fibrations, Hurewicz and Whitehead, Eilenberg–MacLane spaces, stable groups and spectra, Sullivan's models, loop spaces and Bott periodicity
- [Kähler geometry](https://gmadsen.github.io/Math-Visualization/kahler-geometry.html) — almost complex structures, Hermitian metrics, Kähler identities and Hodge decomposition, hard Lefschetz, Calabi conjecture, K-stability
- [Mapping class groups & 4-manifolds](https://gmadsen.github.io/Math-Visualization/mapping-class-groups.html) — closed curves on the torus, Dehn twists, the three kinds of maps, the space of shapes, intersection forms, smooth 4-manifolds, Casson's number
- [Teichmüller theory](https://gmadsen.github.io/Math-Visualization/teichmueller-theory.html) — conformal shapes of tori, markings and moduli, quasiconformal maps, Grötzsch's problem, Teichmüller's theorem, pants and Fenchel–Nielsen coordinates, the collar lemma, mapping classes as isometries, Weil–Petersson volumes
- [Khovanov homology](https://gmadsen.github.io/Math-Visualization/khovanov-homology.html) — a categorification of the Jones polynomial: each cube-of-resolutions vertex becomes a Frobenius-algebra tensor, edges become module maps, and the bigraded chain complex recovers $V_K(q)$ as Euler characteristic — plus the Rasmussen slice-genus bound.
- [Surgery theory](https://gmadsen.github.io/Math-Visualization/surgery-theory.html) — cut out a solid torus and glue it back via a different diffeomorphism: the surgery exact sequence + Wall obstructions classify smooth/PL/TOP manifold structures, with Casson, Browder–Quinn, and the Kirby calculus at the technical core.
- [Heegaard Floer homology](https://gmadsen.github.io/Math-Visualization/heegaard-floer.html) — cut a 3-manifold along a Heegaard surface, count holomorphic disks between two Lagrangian tori in the symmetric product, and out drops $\widehat{HF}$, $HF^\pm$, the $d$-invariant, and a smooth slice-genus bound for knots.
- [Topological data analysis](https://gmadsen.github.io/Math-Visualization/topological-data-analysis.html) — the shape of data: discs that grow around points, what a hole is, bars from birth to death, why small errors do little harm, why bars are enough, the Mapper graph, and stray points

### Number theory
- [Galois theory & the quintic](https://gmadsen.github.io/Math-Visualization/galois.html) — constructibility, correspondence, unsolvability
- [Differential Galois theory](https://gmadsen.github.io/Math-Visualization/differential-galois-theory.html) — differential fields, Picard–Vessiot fields and their groups, Liouvillian solutions, Liouville’s theorem on integrals, Chebyshev’s rule, monodromy and Schwarz’s triangles, p-curvature
- [Quadratic reciprocity](https://gmadsen.github.io/Math-Visualization/quadratic-reciprocity.html) — Legendre symbols and reciprocity law
- [Quadratic forms & genus theory](https://gmadsen.github.io/Math-Visualization/quadratic-forms-genus-theory.html) — binary forms, genus classes, representation of primes
- [Algebraic number theory](https://gmadsen.github.io/Math-Visualization/algebraic-number-theory.html) — rings of integers, class groups, Minkowski
- [Geometry of numbers](https://gmadsen.github.io/Math-Visualization/geometry-of-numbers.html) — lattices and their bases, Minkowski's convex body theorem, sums of two squares, successive minima, LLL, dense lattice packings, covering radius and dual lattice, the space of lattices, and what is open in 2026
- [p-adic numbers](https://gmadsen.github.io/Math-Visualization/p-adic-numbers.html) — inverse limits, Hensel lifting, p-adic metrics
- [Adèles & idèles](https://gmadsen.github.io/Math-Visualization/adeles-and-ideles.html) — the product formula, restricted products, the rational numbers as a lattice, idèle classes, strong approximation, Tate's integral
- [Frobenius & reciprocity](https://gmadsen.github.io/Math-Visualization/frobenius-and-reciprocity.html) — splitting types, Frobenius classes, reciprocity dictionary
- [Class field theory](https://gmadsen.github.io/Math-Visualization/class-field-theory.html) — Artin reciprocity, ideles, abelian extensions
- [Heights in arithmetic geometry](https://gmadsen.github.io/Math-Visualization/heights-arithmetic-geometry.html) — naive & Weil heights, Northcott finiteness, Néron–Tate canonical $\hat h$, Mahler measure, Mordell–Faltings via heights
- [Arithmetic dynamics](https://gmadsen.github.io/Math-Visualization/arithmetic-dynamics.html) — orbits of rational numbers, cycles modulo primes, Northcott’s theorem, the canonical height, Lattès maps, uniform boundedness, primes in orbits, p-adic dynamics, and the dynamical Mordell–Lang conjecture
- [Additive number theory](https://gmadsen.github.io/Math-Visualization/additive-number-theory.html) — Sumsets, sums of two, three and four squares, Waring's problem, the circle method, Bernoulli numbers and Euler–Maclaurin
- [Analytic number theory](https://gmadsen.github.io/Math-Visualization/analytic-number-theory.html) — prime counting, Dirichlet's theorem, sieves, $\zeta$-zeros, prime number theorem
- [Probabilistic number theory](https://gmadsen.github.io/Math-Visualization/probabilistic-number-theory.html) — densities, coprime pairs, the theorems of Hardy and Ramanujan and of Erdős and Kac, smooth numbers and Dickman’s function, uniform distribution and first digits, normal numbers, random models for the primes, and the independence of neighbouring numbers
- [Mathematics and cryptography](https://gmadsen.github.io/Math-Visualization/mathematics-and-cryptography.html) — RSA, elliptic-curve cryptography, lattice-based / post-quantum schemes
- [Computational number theory](https://gmadsen.github.io/Math-Visualization/computational-number-theory.html) — primality testing, factorization, $L^3$ lattice reduction, point-counting
- [Iwasawa theory](https://gmadsen.github.io/Math-Visualization/iwasawa-theory.html) — cyclotomic $\mathbb{Z}_p$-extensions, Iwasawa algebra $\Lambda$, class groups along the tower, Kubota–Leopoldt $p$-adic $L$-function, Iwasawa main conjecture
- [Continued fractions & Diophantine approximation](https://gmadsen.github.io/Math-Visualization/continued-fractions.html) — Euclid's algorithm with squares, convergents as nearest grid points, the golden ratio, periodic lists and Pell's equation, Liouville, Roth, Markoff numbers, and the subspace theorem
- [Transcendental numbers](https://gmadsen.github.io/Math-Visualization/transcendence.html) — algebraic and transcendental numbers, integers between 0 and 1, Liouville's inequality, Hermite's proof for e, Lindemann–Weierstrass and π, squaring the circle, Gelfond–Schneider, Baker's logarithms, Schanuel's conjecture and its status
- [Dirichlet's unit theorem](https://gmadsen.github.io/Math-Visualization/dirichlet-unit-theorem.html) — logarithmic embedding of units, the regulator $R_K$, analytic class number formula, real quadratic units & Pell, $S$-units
- [Complex multiplication of elliptic curves](https://gmadsen.github.io/Math-Visualization/complex-multiplication.html) — CM elliptic curves, Hilbert class polynomial, Heegner points on modular curves, the main theorem of CM (explicit CFT for imaginary quadratic), CM abelian varieties (Shimura–Taniyama), Heegner numbers and Gross–Zagier

### Modular forms & L-functions
- [Upper half-plane](https://gmadsen.github.io/Math-Visualization/upper-half-plane-hyperbolic.html) — hyperbolic geometry and Möbius action
- [Modular forms](https://gmadsen.github.io/Math-Visualization/modular-forms.html) — $\mathrm{SL}_2(\mathbb{Z})$ action, q-expansions, Eisenstein series
- [Theta functions](https://gmadsen.github.io/Math-Visualization/theta-functions.html) — Jacobi theta series and modular transforms
- [Partitions & generating functions](https://gmadsen.github.io/Math-Visualization/partitions-generating-functions.html) — Euler's pentagonal number theorem, $p(n)$
- [Hecke operators](https://gmadsen.github.io/Math-Visualization/hecke-operators.html) — Hecke algebra, eigenforms, coefficient multiplicativity
- [Dirichlet series & Euler products](https://gmadsen.github.io/Math-Visualization/dirichlet-series-euler-products.html) — analytic continuation and Euler factorizations
- [Analytic continuation](https://gmadsen.github.io/Math-Visualization/analytic-continuation.html) — power series and their disks, chains of disks, monodromy, reflection, natural boundaries, the zeta function beyond its series and its symmetry
- [Zeta values](https://gmadsen.github.io/Math-Visualization/zeta-values.html) — $\zeta(2)=\pi^2/6$, Apéry's $\zeta(3)$, $\zeta(-2n)=0$ trivial zeros
- [L-functions](./L-functions.html) — functional equations and arithmetic avatars
- [Galois representations](https://gmadsen.github.io/Math-Visualization/galois-representations.html) — linear actions of Galois groups, Frobenius traces, modularity
- [Moonshine](https://gmadsen.github.io/Math-Visualization/moonshine.html) — $j$-function coefficients and the monster, McKay–Thompson series
- [Sato–Tate](https://gmadsen.github.io/Math-Visualization/sato-tate.html) — counting points modulo primes, Weyl's test, random matrices, the law of Sato and Tate, complex multiplication, symmetric powers
- [Birch & Swinnerton-Dyer](https://gmadsen.github.io/Math-Visualization/bsd.html) — Mordell–Weil, $L$-function order of vanishing, rank equality
- [Modularity & FLT](https://gmadsen.github.io/Math-Visualization/modularity-and-flt.html) — From a solution of Fermat's equation to an elliptic curve, the modularity theorem, what the p-torsion sees, Ribet's theorem, the map of the proof, deformation rings and R = T
- [Modular curves](https://gmadsen.github.io/Math-Visualization/modular-curves.html) — $X(N)$, $X_0(N)$, $Y_1(N)$, moduli of elliptic curves with level structure
- [Automorphic forms (adelic)](https://gmadsen.github.io/Math-Visualization/automorphic-forms-adelic.html) — $\mathrm{GL}_2$ over adèles, automorphic representations, Tate's thesis full sketch
- [Vertex operator algebras](https://gmadsen.github.io/Math-Visualization/vertex-operator-algebras.html) — chiral algebras, the Monster VOA, Borcherds proof of moonshine
- [Langlands program](https://gmadsen.github.io/Math-Visualization/langlands-program.html) — capstone of modular forms / L-functions: arithmetic side (Galois reps from cohomology) and analytic side (cuspidal automorphic reps of $\mathrm{GL}_n$) bridged by L-function matching. CFT as the proven $\mathrm{GL}_1$ case, modularity + Sato-Tate as proven $\mathrm{GL}_2$ corners, functoriality and the Langlands group $L_F$, universal reciprocity
- [Maass forms](https://gmadsen.github.io/Math-Visualization/maass-forms.html) — Maass forms and the hyperbolic Laplacian, spectral decomposition of $L^2(\Gamma\backslash\mathbb{H})$, Selberg eigenvalue conjecture, Eisenstein series, Selberg trace formula, Weyl law
- [Half-integral weight forms](https://gmadsen.github.io/Math-Visualization/half-integral-weight-forms.html) — metaplectic group and theta cocycle, Shimura's lift, Kohnen's plus space, Waldspurger's formula, Tunnell and the congruent number problem
- [Shimura varieties](https://gmadsen.github.io/Math-Visualization/shimura-varieties.html) — higher-dimensional generalizations of modular curves: each parametrizes abelian varieties with polarization, endomorphism, and level structure — and sits at the geometric core of Langlands, where Galois representations, automorphic forms, and $L$-functions meet.

### Algebraic geometry
- [Projective plane](https://gmadsen.github.io/Math-Visualization/projective-plane.html) — homogeneous coordinates, points at infinity, affine patches
- [Bézout's theorem](https://gmadsen.github.io/Math-Visualization/bezout.html) — intersection multiplicities and $de$ points for plane curves
- [Schemes](https://gmadsen.github.io/Math-Visualization/schemes.html) — $\mathrm{Spec}$ of a ring, locally ringed spaces, generic points
- [Sheaves](https://gmadsen.github.io/Math-Visualization/sheaves.html) — presheaves, gluing, stalks, sheafification, quasi-coherent sheaves
- [Morphisms & fiber products](https://gmadsen.github.io/Math-Visualization/morphisms-fiber-products.html) — base change and families with ramified fibers
- [Functor of points](https://gmadsen.github.io/Math-Visualization/functor-of-points.html) — solutions in every ring, dual numbers and tangent vectors, representable functors, Yoneda, the projective line over a ring, base change, twists, stacks
- [Elliptic curves](https://gmadsen.github.io/Math-Visualization/elliptic-curves.html) — Weierstrass cubics, chord–tangent law, $j$-invariant, uniformization
- [Singular cubics & reduction](https://gmadsen.github.io/Math-Visualization/singular-cubics-reduction.html) — nodal/cuspidal degenerations, Hasse counting
- [Moduli spaces](https://gmadsen.github.io/Math-Visualization/moduli-spaces.html) — $j$-line, stable curves, Deligne–Mumford compactification
- [Sheaf cohomology](https://gmadsen.github.io/Math-Visualization/sheaf-cohomology.html) — Čech cohomology, $H^i(\mathbb{P}^n,\mathcal{O}(d))$, $\mathrm{Pic}(\mathbb{P}^n)=\mathbb{Z}$
- [Stacks (Deligne–Mumford)](https://gmadsen.github.io/Math-Visualization/stacks.html) — Orbits with symmetries, gluing families, $BG$, quotient stacks, $\mathcal{M}_{1,1}$ and its weighted count
- [Étale cohomology](https://gmadsen.github.io/Math-Visualization/etale-cohomology.html) — étale morphisms, $\ell$-adic cohomology, the Weil conjectures
- [Algebraic spaces](https://gmadsen.github.io/Math-Visualization/algebraic-spaces.html) — étale equivalence relations, the rung between schemes and DM stacks
- [Intersection theory & Chow groups](https://gmadsen.github.io/Math-Visualization/intersection-theory-chow.html) — cycles modulo rational equivalence, Chow ring of $\mathbb{P}^n$, Chern classes, GRR
- [The étale fundamental group](https://gmadsen.github.io/Math-Visualization/etale-fundamental-group.html) — finite étale covers, fiber functor, $\pi_1^{\acute{e}t}(\mathrm{Spec}\,k) = \mathrm{Gal}(\bar{k}/k)$
- [Algebraic curves: higher genus](https://gmadsen.github.io/Math-Visualization/algebraic-curves-higher-genus.html) — $g \ge 2$, Riemann–Roch, canonical embedding, hyperelliptic, $\mathcal{M}_g$
- [Group schemes](https://gmadsen.github.io/Math-Visualization/group-schemes.html) — $\mathbb{G}_a, \mathbb{G}_m, \mu_n, \alpha_p$, Hopf algebras, étale-vs-connected, $\mathrm{Lie}(G)$, torsors
- [Deformation theory](https://gmadsen.github.io/Math-Visualization/deformation-theory.html) — dual numbers, deformations of singular points, gluing and $H^1(T)$, obstructions, small rings and Schlessinger, the cotangent complex, counting curves
- [Algebraic de Rham cohomology](https://gmadsen.github.io/Math-Visualization/algebraic-de-rham-cohomology.html) — Kähler differentials, $H^*_{dR}$, Hodge filtration, Hodge diamond
- [Calabi–Yau manifolds](https://gmadsen.github.io/Math-Visualization/calabi-yau-manifolds.html) — Ricci-flat Kähler, holonomy $\mathrm{SU}(n)$, mirror pairs, string compactifications
- [Mirror symmetry](https://gmadsen.github.io/Math-Visualization/mirror-symmetry.html) — Dual polygons, counting curves on the quintic, periods and the mirror map, homological mirror symmetry, dual tori
- [Resolution of singularities](https://gmadsen.github.io/Math-Visualization/resolution-of-singularities.html) — Hironaka in characteristic 0, blowups, log resolution
- [Motives](https://gmadsen.github.io/Math-Visualization/motives.html) — capstone of cohomology fanout: Tannakian categories, the motivic Galois group, realizations (Betti / de Rham / $\ell$-adic / crystalline), Tate twists, the standard conjectures and how Grothendieck's vision unifies the cohomology theories
- [Hodge theory](https://gmadsen.github.io/Math-Visualization/hodge-theory.html) — The two parts of a class on a torus, harmonic forms, Hodge numbers and the filtration, pure and mixed Hodge structures, periods in families, and the Hodge conjecture
- [Toric varieties](https://gmadsen.github.io/Math-Visualization/toric-varieties.html) — lattices/cones/fans, affine $U_\sigma$, the toric dictionary, $\mathbb{P}^n$ / $\mathbb{P}^1\times\mathbb{P}^1$ / blowups, Cox ring, reflexive polytopes and Batyrev mirrors
- [Abelian varieties](https://gmadsen.github.io/Math-Visualization/abelian-varieties.html) — complex tori, polarizations and the dual, isogenies & Tate modules, Jacobians and Torelli, Néron models, Mordell–Weil & Faltings
- [Positivity & ample line bundles](https://gmadsen.github.io/Math-Visualization/positivity-and-ample-line-bundles.html) — divisors, Picard, very ample / ample / nef / big, Nakai–Moishezon, the cone of curves, Kodaira embedding, Kawamata–Viehweg vanishing
- [MMP & birational geometry](https://gmadsen.github.io/Math-Visualization/mmp-and-birational-geometry.html) — Kodaira dimension, the cone theorem, surface MMP (Castelnuovo / Enriques), threefold MMP and flips, singularities of pairs, Mori fibre spaces and Sarkisov
- [D-modules & the Riemann–Hilbert correspondence](https://gmadsen.github.io/Math-Visualization/d-modules.html) — the Weyl algebra, $\mathcal{D}_X$-modules, holonomicity and characteristic varieties, hypergeometric systems, the Bernstein–Sato polynomial
- [Crystalline cohomology](https://gmadsen.github.io/Math-Visualization/crystalline-cohomology.html) — the $\ell=p$ gap, divided powers and the crystalline site, comparison with de Rham of a lift, Frobenius and Katz–Messing, F-isocrystals, period rings $B_{\mathrm{cris}} / B_{\mathrm{dR}}$
- [Perfectoid spaces](https://gmadsen.github.io/Math-Visualization/perfectoid-spaces.html) — digits with and without carrying, all p-power roots of p, perfectoid fields, tilting and untilting, the Fontaine–Wintenberger theorem, almost mathematics, perfectoid spaces and what they proved
- [Tropical geometry](https://gmadsen.github.io/Math-Visualization/tropical-geometry.html) — $(\min, +)$ in place of $(+, \cdot)$: algebraic geometry collapses to piecewise-linear combinatorics, and Bézout, Riemann–Roch, and Gromov–Witten survive as mixed volumes, chip-firing, and Mikhalkin's lattice counts.
- [Real algebraic geometry](https://gmadsen.github.io/Math-Visualization/real-algebraic-geometry.html) — Sturm's chain, semialgebraic sets, deciding statements about real numbers, sums of squares, Hilbert's seventeenth problem, the Positivstellensatz, minima by semidefinite programs, ovals of curves, o-minimality
- [Geometric invariant theory](https://gmadsen.github.io/Math-Visualization/geometric-invariant-theory.html) — invariants of group actions, reductive groups + the Reynolds operator, GIT quotients $X/\!/G$, Hilbert–Mumford numerical criterion, Kempf–Ness as symplectic reduction, VGIT wall-crossing, moduli applications ($M_g$, quiver moduli, $\mathrm{Bun}_G$)
- [Brill–Noether theory](https://gmadsen.github.io/Math-Visualization/brill-noether.html) — special divisors and linear series, Riemann–Roch as the dimension-counting tool, the Brill–Noether number $\rho(g,r,d)$, the determinantal locus $W^r_d(C)$, existence (Kempf / Kleiman–Laksov), Petri's smoothness theorem, Brill–Noether divisors in $\overline{\mathcal{M}}_g$ and limit linear series

### Combinatorics & graph theory
- [Spectral graph theory](https://gmadsen.github.io/Math-Visualization/spectral-graph-theory.html) — adjacency, Laplacian, Cheeger inequality, expanders — graphs as discrete differential geometry
- [Matroid theory](https://gmadsen.github.io/Math-Visualization/matroid-theory.html) — Whitney's combinatorial abstraction of independence; bases, rank, duality, the Tutte polynomial
- [Probabilistic method](https://gmadsen.github.io/Math-Visualization/probabilistic-method.html) — existence by expectation, Ramsey lower bounds, Lovász Local Lemma, $G(n,p)$ thresholds, concentration
- [Extremal combinatorics](https://gmadsen.github.io/Math-Visualization/extremal-combinatorics.html) — Turán's theorem, Kővári–Sós–Turán, Erdős–Stone, Ramsey numbers, Sperner & LYM, removal lemma
- [Simplicial complexes (combinatorial)](https://gmadsen.github.io/Math-Visualization/simplicial-complexes-combinatorial.html) — abstract complexes, $f$/$h$-vectors, Dehn–Sommerville, Stanley–Reisner ring, persistent homology
- [Enumerative combinatorics](https://gmadsen.github.io/Math-Visualization/enumerative-combinatorics.html) — generating functions, the twelvefold way, species, exponential structures
- [Difference and functional equations](https://gmadsen.github.io/Math-Visualization/difference-and-functional-equations.html) — the calculus of differences, linear recursions, the theorem of Skolem, Mahler and Lech, the gamma function and the Bohr–Mollerup theorem, the Lyness recursion, Cauchy’s equation and its stability, the equations of Schröder and Abel, and the Skolem problem
- [Designs](https://gmadsen.github.io/Math-Visualization/designs.html) — block designs, Steiner systems, projective planes, Latin squares, Bruck–Ryser–Chowla
- [Expanders](https://gmadsen.github.io/Math-Visualization/expanders.html) — spectral expansion, Cheeger inequality, zigzag product, Ramanujan graphs
- [Combinatorial game theory](https://gmadsen.github.io/Math-Visualization/combinatorial-games.html) — lost and won positions, Nim and Bouton's theorem, Sprague–Grundy values, Kayles, Domineering, equality of games, Hackenbush stalks as numbers, hot games and temperature
- [Graph theory fundamentals](https://gmadsen.github.io/Math-Visualization/graph-theory-fundamentals.html) — the foundational layer: degrees and the handshake lemma, trees and Cayley's formula, Eulerian/Hamiltonian paths, planarity and Euler's formula, chromatic number (greedy/Brooks/5-color), and matchings via Hall and König.
- [Ramsey theory](https://gmadsen.github.io/Math-Visualization/ramsey-theory.html) — "complete disorder is impossible": pigeonhole and R(3,3)=6, Ramsey numbers and the recurrence/exponential bounds, infinite Ramsey, and the Van der Waerden / Hales–Jewett theorems on monochromatic arithmetic progressions and combinatorial lines.
- [Order theory and lattices](https://gmadsen.github.io/Math-Visualization/order-theory-and-lattices.html) — posets and Hasse diagrams, lattices with meet/join, Dilworth's and Sperner's theorems on chains and antichains, Möbius functions and inversion (generalizing inclusion–exclusion), and Knaster–Tarski fixed points on complete lattices.
- [Algebraic combinatorics](https://gmadsen.github.io/Math-Visualization/algebraic-combinatorics.html) — integer partitions and Young tableaux, the hook length formula, symmetric functions (monomial/elementary/complete/power-sum) and the Schur basis, the RSK correspondence, and the partition-indexed irreducibles of Sₙ and GLₙ.
- [Polytopes and Ehrhart theory](https://gmadsen.github.io/Math-Visualization/polytopes-and-ehrhart.html) — convex polytopes (V/H-representations, the face lattice, the Euler relation), Pick's theorem, the Ehrhart polynomial counting lattice points in dilates, Ehrhart–Macdonald reciprocity, and the h\*-vector / Ehrhart series.
- [Discrete geometry](https://gmadsen.github.io/Math-Visualization/discrete-geometry.html) — the Sylvester–Gallai theorem, the happy ending problem, Helly and Radon, Szemerédi–Trotter, unit and distinct distances, the chromatic number of the plane, aperiodic tilings, and what changed in 2026

### Mathematical physics
- [Schrödinger equation](https://gmadsen.github.io/Math-Visualization/schrodinger-equation.html) — wave functions, eigenstates, harmonic oscillator, hydrogen atom, scattering
- [Hamiltonians and classical mechanics](https://gmadsen.github.io/Math-Visualization/hamiltonians-classical-mechanics.html) — symplectic phase space, Liouville's theorem, integrability, action-angle
- [General relativity](https://gmadsen.github.io/Math-Visualization/general-relativity.html) — Einstein field equations, Schwarzschild, black holes, gravitational waves
- [The three-body problem](https://gmadsen.github.io/Math-Visualization/three-body-problem.html) — Lagrange points, restricted three-body, KAM tori, chaos
- [Fluid dynamics](https://gmadsen.github.io/Math-Visualization/fluid-dynamics.html) — velocity fields and paths, vorticity, the Navier–Stokes equations, Bernoulli, Kelvin's theorem, point vortices, viscosity and the Reynolds number, vortex stretching, Leray's weak solutions and scaling, the prize problem
- [Elasticity](https://gmadsen.github.io/Math-Visualization/elasticity.html) — strain, stress and Mohr's circle, Hooke's law, the Navier equations and Korn's inequality, P and S waves, Euler buckling, stress at holes and cracks, polyconvexity, open questions
- [Statistical mechanics](https://gmadsen.github.io/Math-Visualization/statistical-mechanics.html) — capstone of equilibrium statistical mechanics: phase-space ensembles, the Boltzmann/Gibbs distribution, free energy from $\log Z$, the grand canonical with chemical potential, Ising phase transitions and the renormalization group, large-deviations fluctuations and the Legendre bridge to thermodynamics.
- [Thermodynamics and heat](https://gmadsen.github.io/Math-Visualization/thermodynamics.html) — states and temperature, the two laws as differential forms, Carnot’s theorem, entropy, free energy and Maxwell’s relations, van der Waals’s gas, heat conduction, from atoms to heat
- [Gauge theory](https://gmadsen.github.io/Math-Visualization/gauge-theory.html) — capstone of differential gauge theory: connections on principal bundles, curvature and Yang-Mills, gauge transformations and Wilson loops, BPST instantons and Chern-Simons, lattice gauge theory and confinement, the Donaldson and Seiberg-Witten 4-manifold invariants.
- [String theory](https://gmadsen.github.io/Math-Visualization/string-theory.html) — capstone of mathematical string theory: world-sheet action and 2D CFT, bosonic critical dimension $D=26$, superstrings in $D=10$, Calabi-Yau compactification, T-duality and mirror symmetry, branes and AdS/CFT, and the math output (mirror symmetry, monstrous moonshine, geometric Langlands).
- [Special relativity](https://gmadsen.github.io/Math-Visualization/special-relativity.html) — Einstein's postulates, Lorentz transformations, Minkowski metric and the spacetime interval, time dilation, relativistic energy-momentum, light cones and causality
- [Electromagnetism](https://gmadsen.github.io/Math-Visualization/electromagnetism.html) — Gauss's law, Maxwell's equations, light and its polarisation, energy, the two-form F, moving observers, potentials, radiation
- [Klein–Gordon equation](https://gmadsen.github.io/Math-Visualization/klein-gordon-equation.html) — from $E^2=p^2+m^2$ to a wave operator, plane-wave solutions, negative-energy / antiparticle interpretation, conserved current, non-relativistic limit
- [Dirac equation](https://gmadsen.github.io/Math-Visualization/dirac-equation.html) — first-order operator from $E^2=p^2+m^2$, covariant form, spin-½, positive-definite probability current, Dirac sea & antimatter, Pauli equation as the non-relativistic limit
- [Quantum field theory](https://gmadsen.github.io/Math-Visualization/quantum-field-theory.html) — operator-valued distributions, Fock space, Feynman path integral, Feynman diagrams, renormalization and running couplings, gauge fields and the Standard Model
- [Conformal field theory](https://gmadsen.github.io/Math-Visualization/conformal-field-theory.html) — scaling dimensions, primary fields, cross-ratios, the stress tensor and the central charge, the energy of a ring, the Virasoro algebra, minimal models, fusion and the bootstrap, modular invariance, what is proved
- [Quantum information](https://gmadsen.github.io/Math-Visualization/quantum-information.html) — computing with vectors in ℂ²: qubits and the Bloch sphere, unitary gates, entanglement and Bell states, the Born rule and no-cloning, Bell pairs and the CHSH inequality, Grover interference, and stabilizer error correction.
- [Integrable systems](https://gmadsen.github.io/Math-Visualization/integrable-systems.html) — exactly solvable nonlinearity: Liouville integrability and action-angle tori, KdV solitons, Lax pairs and isospectral flow, the inverse scattering transform, the Toda lattice, and the soliton zoo.

### Control theory & optimization
- [Linear systems & feedback control](https://gmadsen.github.io/Math-Visualization/feedback-control.html) — poles and stability, state feedback, controllability and pole placement, observers, transfer functions, the Nyquist criterion, Lyapunov functions
- [Optimal control and dynamic programming](https://gmadsen.github.io/Math-Visualization/optimal-control-and-dynamic-programming.html) — Pontryagin's maximum principle, Hamilton–Jacobi–Bellman PDE, linear-quadratic regulator and the Riccati equation, discrete-time Bellman equation with value/policy iteration, stochastic dynamic programming and the Merton portfolio problem.
- [Convex optimization](https://gmadsen.github.io/Math-Visualization/convex-optimization.html) — convex sets/functions and the Legendre–Fenchel transform, subgradients and the constrained first-order condition, Lagrangian duality with Slater + KKT, conic programming (LP/QP/SOCP/SDP) and the Goemans–Williamson MAX-CUT relaxation, gradient and proximal methods (Nesterov acceleration, ISTA/FISTA), interior-point methods and self-concordance, stochastic and online convex optimization (SGD, mirror descent).
- [Kalman filtering and state estimation](https://gmadsen.github.io/Math-Visualization/kalman-filtering-and-state-estimation.html) — tracking a hidden state through noisy measurements: Bayesian fusion of two Gaussians, the predict/update cycle, the Kalman gain as a precision-weighted compromise, and 2D target tracking with covariance ellipses.
- [Markov decision processes](https://gmadsen.github.io/Math-Visualization/markov-decision-processes.html) — sequential decision-making under uncertainty: the MDP model, Bellman expectation/optimality equations, the γ-contraction behind value iteration, policy iteration, and discounted/finite/average-reward horizons.
- [Game theory](https://gmadsen.github.io/Math-Visualization/game-theory.html) — normal-form games and dominance, Nash equilibrium (existence via Kakutani), the von Neumann minimax theorem and its equivalence to LP duality, mixed strategies and the indifference principle, cooperative games (core, Shapley value), and mechanism design (second-price/Vickrey auctions).
- [Reinforcement learning](https://gmadsen.github.io/Math-Visualization/reinforcement-learning.html) — learning to act when the MDP's dynamics and rewards are unknown: Monte Carlo and temporal-difference prediction, the TD error, Q-learning and SARSA, function approximation and the deadly triad, and the policy-gradient theorem (REINFORCE, actor–critic).
- [POMDPs and belief states](https://gmadsen.github.io/Math-Visualization/pomdps-and-belief-states.html) — partially-observable MDPs: the belief state and Bayes filtering, the belief MDP, the piecewise-linear convex value function and its α-vectors, exact value iteration with pruning, and point-based methods (PBVI/SARSOP), via the Tiger problem.

### Learning theory & data science
- [Statistical learning theory](https://gmadsen.github.io/Math-Visualization/statistical-learning-theory.html) — when minimizing training error controls true error: empirical risk minimization, PAC learnability, VC dimension and shattering, uniform-convergence and Rademacher generalization bounds, and the bias–variance tradeoff behind regularization.
- [Online learning and bandits](https://gmadsen.github.io/Math-Visualization/online-learning.html) — regret, halving and weighted majority, Hedge, the minimax theorem from regret, online gradient descent, explore-then-commit, UCB, the Lai–Robbins bound and Thompson sampling, Exp3
- [Compressed sensing](https://gmadsen.github.io/Math-Visualization/compressed-sensing.html) — sparse solutions, the ℓ¹ norm and its corners, the null space property, coherence, restricted isometry of random matrices, the phase transition, random frequencies, the LASSO, low-rank matrices
- [Kernel methods and RKHS](https://gmadsen.github.io/Math-Visualization/kernel-methods-and-rkhs.html) — points that are lifted, when a similarity is an inner product, spaces made of bumps, the best curve through data, support vector machines, Gaussian processes, and kernels made of random waves
- [Probabilistic graphical models](https://gmadsen.github.io/Math-Visualization/probabilistic-graphical-models.html) — networks with arrows and what they say about independence, coloured squares with weights, sums in a clever order, messages between neighbours, a bound from below, and Gibbs sampling
- [Deep learning theory](https://gmadsen.github.io/Math-Visualization/deep-learning-theory.html) — networks as broken lines and approximation, regions and folds (depth), very wide networks and the tangent kernel, gradient descent on a loss that is not convex, double descent, and which solution gradient descent chooses.
- [Information geometry](https://gmadsen.github.io/Math-Visualization/information-geometry.html) — families of distributions as curved spaces: the score, the Fisher length and shortest paths, the divergence as half of a squared length, the natural gradient, exponential families with one convex function, and right angles between distributions.
- [Diffusion and score-based models](https://gmadsen.github.io/Math-Visualization/diffusion-and-score-based-models.html) — how data are made from noise: the score of a density, walkers with random pushes, the way from data to noise and back, learning the score by removing noise, and the flow without chance.
- [Causal inference](https://gmadsen.github.io/Math-Visualization/causal-inference.html) — what data show and what an action does: machines with the same data, setting a variable, common causes and Simpson's paradox, back doors and the front door, what would have been, and estimates of the average effect.

## Resetting progress

Clear all mastery from the browser devtools console:

```js
MVProgress.clearAll()
```

## References

The arithmetic / automorphic arc of the notebook draws primarily on:

- **Fearless Symmetry** — Avner Ash & Robert Gross. Pre-Langlands primer on reciprocity, Galois representations, and the road to Wiles.
- **Summing It Up** — Ash & Gross. Modular forms, $\theta$-series, and partition generating functions from first principles.
- **Elliptic Tales** — Ash & Gross. Elliptic curves, BSD, and the analytic / algebraic dictionary.
- **The Rising Sea: Foundations of Algebraic Geometry** — Ravi Vakil. Schemes, sheaves, cohomology; long-form companion to the algebraic-geometry section.
- **The [Stacks Project](https://stacks.math.columbia.edu/)** — community-maintained open reference for schemes, sheaves, descent, algebraic spaces, and stacks.
- **EGA / SGA** — Alexander Grothendieck. The original sources for schemes, étale cohomology, and the Weil-conjecture program that underlies `etale-cohomology.html`.

---

Contributing, or directing an agent on this repo? See [`AGENTS.md`](./AGENTS.md) for authoring conventions, helper scripts, and the quiz/progression wiring. Forward priorities live in [`PLAN.md`](./PLAN.md), and [`widgets/README.md`](./widgets/README.md) documents the widget registry pattern used by the structured content pipeline.
