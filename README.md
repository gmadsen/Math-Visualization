# Interactive Mathematics Notebook

A library of single-page, interactive explainers for graduate-level mathematics. Each topic is one static HTML page with a dark 3Blue1Brown-style aesthetic, KaTeX for math, and hand-written SVG + JavaScript widgets.

Topics are grouped into thirteen sections: Logic & Foundations · Algebra & homological · Higher categories & toposes · Analysis · Probability & statistics · Geometry & topology · Number theory · Modular forms & L-functions · Algebraic geometry · Combinatorics & graph theory · Mathematical physics · Control theory & optimization · Learning theory & data science. Open [`index.html`](./index.html) in any modern browser and start wherever you like.

Vanilla HTML/CSS/JS — no framework, nothing to install to read it. A small set of Node scripts generates the pages and data files.

## How to use

The topic pages and the data files they load (concept graph, quiz banks, search index) are generated, not committed. In a fresh clone, build them once (Node ≥ 20), and again after pulling changes (`git config core.hooksPath .githooks` makes git do that for you):

```bash
npm ci --prefix scripts
node scripts/rebuild.mjs --build-outputs
```

Then open the files in a browser — either by double-clicking `index.html` or serving the folder locally:

```bash
python3 -m http.server 8000      # Python 3
npx serve .                      # Node
```

Math rendering loads KaTeX from a CDN, so the first visit needs a network connection.

## How the notebook is organized

Each topic is one `<topic>.html` page, plus a concept-graph entry under `concepts/<topic>.json` and a quiz bank under `quizzes/<topic>.json`. The concept graph (`concepts/index.json` + per-topic files + `concepts/capstones.json`) drives [`pathway.html`](./pathway.html); the quiz banks drive the in-page quizzes.

Each `<topic>.html` is generated from `content/<topic>.json` — the page's hero, numbered sections (prose, widgets, widget scripts, quiz placeholders) — poured into one shared page template by `scripts/build-pages.mjs`. The pages are build outputs, not in git: edit and commit the JSON, never the HTML. Widgets come from a registry under `widgets/<slug>/` (a JSON Schema for the parameters plus a renderer); see [`widgets/README.md`](./widgets/README.md).

## Learning pathways

Start from [`pathway.html`](./pathway.html) to explore prerequisite graphs for capstone goals — pick any of the 34 capstones and the DAG layers every prereq concept by depth. For free-form exploration over the entire 1446-concept graph (no goal required), [`mindmap.html`](./mindmap.html) lays the whole graph out as thirteen section islands that fill the window: click a section's name to fly there, find or click a concept to see what it needs first and what it leads to (and jump to the section that teaches it), filter by section, level or your mastery; a folded-away statistics panel at the bottom surfaces uneven prereq density for maintainers. Both views read the same concept graph; pathway is goal-targeted, mindmap is free-explore.

Each concept carries up to three quiz tiers — v1 (required), hard (unlocked after v1), and expert (unlocked after hard). Mastery is tracked in `localStorage` and lights up downstream concepts `locked → ready → mastered`, Brilliant-style. Topic cards on [`topics.html`](./topics.html) (all topics, by field) may carry a level badge: `prereq`, `advanced`, or `capstone`.

## Contents

### Logic & Foundations
- [Naive set theory](./naive-set-theory.html) — sets, functions, equivalence relations, quotients, countability, Cantor's diagonal
- [First-order logic and completeness](./first-order-logic-and-completeness.html) — formal deductions, Gödel completeness, compactness, Löwenheim–Skolem
- [ZFC and ordinals](./zfc-and-ordinals.html) — axioms, well-ordering, transfinite recursion, the cumulative hierarchy
- [Model theory](./model-theory-basics.html) — structures, elementary equivalence, types, $\omega$-stable theories
- [Computability theory](./computability-and-decidability.html) — Turing machines, halting problem, recursion theorem, $m$-degrees
- [Complexity theory](./complexity-theory.html) — P, NP, polynomial reductions, oracles, P vs NP barriers
- [Type theory and HoTT](./type-theory-and-hott.html) — Martin-Löf types, identity, univalence, propositions-as-types
- [Forcing and independence](./forcing-and-independence.html) — generic filters, CH and AC independence, large cardinals

### Algebra & homological
- [Abstract algebra](./algebra.html) — groups, rings, fields
- [Category theory](./category-theory.html) — objects, arrows, functors, Yoneda, adjunctions
- [Representation theory](./representation-theory.html) — characters, orthogonality, $\mathfrak{sl}_2$
- [Commutative algebra](./commutative-algebra.html) — ideals, localization, tensor, flatness
- [Homological algebra](./homological.html) — chain complexes, Ext, Tor, spectral sequences
- [Derived categories](./derived-categories.html) — $K(\mathcal{A}) \to D(\mathcal{A})$, triangulated structure, derived functors, $t$-structures
- [Group cohomology](./group-cohomology.html) — bar resolution, $H^0=M^G$ → $H^1$ crossed homs (Hilbert 90) → $H^2$ extensions; Galois cohomology + Brauer
- [Lie algebras](./lie-algebras.html) — Lie brackets, Killing form, Cartan subalgebras, root systems, Dynkin classification
- [Galois cohomology and Brauer groups](./galois-cohomology-and-brauer.html) — $H^1$ cocycles, Brauer $\mathrm{Br}(k)$, Skolem–Noether, central simple algebras
- [Quaternions, octonions, and division algebras](./quaternions-octonions-and-division-algebras.html) — $\mathbb{H}$, $\mathbb{O}$, Hurwitz's theorem, composition algebras
- [Quantum groups](./quantum-groups.html) — Drinfeld–Jimbo $U_q(\mathfrak{g})$, $R$-matrices, $q$-Yang–Baxter, ribbon categories
- [Geometric and combinatorial group theory](./geometric-and-combinatorial-group-theory.html) — Cayley graphs, growth, hyperbolic groups, ends, quasi-isometry
- [Gröbner bases](./groebner-bases.html) — capstone of computational commutative algebra: monomial orders (lex / grlex / grevlex), the multivariable division algorithm and the non-uniqueness of remainders, S-polynomials and Buchberger's criterion, the algorithm and its termination, reduced bases as canonical representatives, elimination ideals, and triangular solving / implicitization.
- [Algebraic K-theory foundations](./algebraic-k-theory-foundations.html) — $K_0$ / $K_1$ / $K_2$ of a ring, Steinberg symbols and Matsumoto, Quillen's Q-construction, the localization long exact sequence, and applications: Bass-Quillen, Wall finiteness obstruction, motivic K-theory
- [Model categories](./model-categories.html) — Quillen's axioms ($W$, $F$, $C$ + 2-of-3, retracts, factorization, lifting), standard examples on $\mathrm{Top}$ / $\mathrm{sSet}$ / $\mathrm{Ch}(R)$, cofibrant–fibrant replacement, Quillen functors and equivalences ($|\cdot|\dashv\mathrm{Sing}$ as the prototype), monoidal model structures and the pushout-product axiom, and the simplicial nerve $N_\Delta(\mathcal{M}^{cf})$ that bridges to $\infty$-categories
- [Condensed mathematics](./condensed-mathematics.html) — Clausen–Scholze: condensed sets, solid + liquid abelian groups, the Liquid Tensor Experiment, applications to $p$-adic Hodge theory and analytic stacks (capstone)
- [Cluster algebras](./cluster-algebras.html) — quivers and seeds, mutation and the exchange relation, the Laurent phenomenon, ADE classification of finite type, cluster categories and τ-tilting, applications to Grassmannians and Teichmüller theory

### Higher categories & toposes
- [Elementary topos theory](./elementary-topos-theory.html) — finitely complete cartesian closed + subobject classifier $\Omega$
- [Heyting algebras and toposes](./heyting-algebras-toposes.html) — internal language, Kripke–Joyal forcing, double-negation
- [Grothendieck topologies and sites](./grothendieck-topologies-sites.html) — sieves, sheafification, Giraud
- [Simplicial sets and the nerve](./simplicial-sets-and-nerve.html) — $\Delta$, geometric realization, nerve $N(C)$, Kan complexes, inner-horn filling
- [∞-categories (quasi-categories)](./infinity-categories.html) — Joyal's model, $h(\mathcal{C})$, ∞-functors / limits / adjunctions / Kan extensions
- [Cocartesian fibrations & the Grothendieck construction](./cocartesian-fibrations.html) — left/right/cocartesian fibrations, straightening ↔ functors $\mathcal{B} \to \mathrm{Cat}_\infty$
- [∞-topoi (Lurie)](./infinity-topoi.html) — accessible left-exact localization, ∞-Giraud, hypercompletion, internal HoTT — capstone

### Analysis
- [Real analysis](./real-analysis.html) — completeness of $\mathbb{R}$, $\varepsilon$–$\delta$ continuity, differentiation, uniform convergence, Riemann integration, multivariable diff/int, inverse function theorem
- [Measure theory](./measure-theory.html) — Lebesgue measure, $L^p$, DCT
- [Complex analysis](./complex-analysis.html) — Needham-style: amplitwist, residues, Möbius
- [Functional analysis](./functional-analysis.html) — Banach/Hilbert, four pillars, spectrum
- [Operator algebras](./operator-algebras.html) — C*-algebras, Gelfand duality, noncommutative geometry
- [Dynamical systems](./dynamical-systems.html) — flows, invariant sets, ergodicity teasers
- [Harmonic analysis & Fourier theory](./harmonic-analysis-fourier.html) — Fourier series + transform, Plancherel, convolution, Schwartz space, uncertainty, Poisson summation, Pontryagin duality
- [Sobolev spaces & distributions](./sobolev-spaces-distributions.html) — test functions, $\mathcal{D}'$, weak derivatives, $W^{k,p}$ embeddings, traces, fundamental solutions, variational $-\Delta u = f$
- [Advanced complex analysis](./advanced-complex-analysis.html) — graduate sequel: Picard's theorems, Weierstrass factorization, Mittag-Leffler, Phragmén-Lindelöf, Hadamard three-circles, Hardy spaces and Fatou boundary behavior
- [Partial differential equations](./partial-differential-equations.html) — heat / wave / Laplace, characteristics, weak solutions, energy methods
- [Harmonic functions](./harmonic-functions.html) — mean-value, maximum principle, Harnack, Poisson integral, capacity
- [Spectral theory](./spectral-theory.html) — bounded vs unbounded operators, spectrum, Stone's theorem, functional calculus
- [Wavelets](./wavelets.html) — multiresolution, Haar / Daubechies / CDF, lifting, fast wavelet transform
- [Numerical analysis](./numerical-analysis.html) — floating point, conditioning, finite differences, quadrature, iterative solvers
- [Variational methods](./variational-methods.html) — Euler–Lagrange, direct method, $\Gamma$-convergence, mountain-pass
- [Fixed-point theorems](./fixed-point-theorems.html) — Banach, Brouwer, Schauder, Kakutani, Caristi, KKM
- [Microlocal analysis](./microlocal-analysis.html) — wavefront sets, pseudodifferential and Fourier integral operators, Hörmander's propagation of singularities, parametrices, applications to scattering and X-ray transforms
- [Geometric measure theory](./geometric-measure-theory.html) — BV functions, sets of finite perimeter, rectifiable sets, area / coarea formulas, currents, Federer-Fleming compactness, Plateau's problem, Mumford-Shah image segmentation
- [Semigroup theory & evolution equations](./semigroup-theory-evolution-equations.html) — $C_0$ semigroups, Hille–Yosida, analytic semigroups, abstract Cauchy problems, applications to nonlinear PDE / control / stochastic flows
- [Several complex variables](./several-complex-variables.html) — Hartogs phenomenon, plurisubharmonic functions and the Levi form, the $\bar\partial$-equation with Hörmander's $L^2$ estimates, Levi pseudoconvexity, Stein manifolds + Cartan's Theorems A and B, Cousin problems
- [Mathematical chaos](./mathematical-chaos.html) — Lyapunov exponents (Oseledec), Feigenbaum universality of period-doubling, strange attractors + Smale's horseshoe, symbolic dynamics + topological entropy, ergodic theory + SRB measures, KAM + Chirikov standard map, Sharkovsky's order
- [Optimal transport](./optimal-transport.html) — moving mass at least cost: the Monge and Kantorovich problems, Kantorovich duality, Wasserstein distances, Brenier maps, displacement geodesics, and diffusion as a gradient flow.
- [Ergodic theory](./ergodic-theory.html) — the long-run statistics of measure-preserving dynamics: Poincaré recurrence, ergodicity and Birkhoff's theorem, the mixing hierarchy, Kolmogorov–Sinai entropy, and Weyl equidistribution.

### Probability & statistics
- [Probability theory](./probability-theory.html) — measure-theoretic foundations, expectation, independence, limit theorems, characteristic functions
- [Stochastic processes and martingales](./stochastic-processes-and-martingales.html) — filtrations, Markov chains, martingale convergence, optional stopping
- [Stochastic calculus](./stochastic-calculus.html) — Brownian motion, Itô integral, SDEs, Girsanov, Feynman–Kac
- [Random walks and mixing](./random-walks-and-mixing.html) — recurrence, return times, mixing time, spectral gap, expander mixing
- [Information theory](./information-theory.html) — entropy, KL divergence, mutual information, Shannon coding, AEP, Fisher–Cramér–Rao
- [Large deviations](./large-deviations.html) — Cramér, Sanov, Varadhan's lemma, rate functions
- [Mathematical statistics](./mathematical-statistics.html) — sufficiency, MLE, Cramér–Rao, asymptotic normality, hypothesis tests
- [High-dimensional geometry](./high-dimensional-geometry.html) — concentration of measure, Johnson–Lindenstrauss, isoperimetry, random projections
- [Random matrix theory](./random-matrix-theory.html) — eigenvalue statistics of large random matrices: Wigner's semicircle, Marchenko–Pastur, Tracy–Widom universality, Voiculescu's free probability, and the Katz–Sarnak dictionary between $L$-function families and random-matrix ensembles.
- [Computational molecular biology](./computational-molecular-biology.html) — sequence alignment (Needleman–Wunsch, Smith–Waterman), suffix arrays and the Burrows–Wheeler transform, HMMs and Viterbi, phylogenetic inference (UPGMA, neighbor-joining, Felsenstein pruning), the coalescent in inference, RNA secondary-structure DP, and protein contact maps

### Geometry & topology
- [Point-set topology](./point-set-topology.html) — metric spaces, open sets, continuity, compactness, connectedness, separation axioms
- [Algebraic topology](./algebraic-topology.html) — fundamental groups, covers, homology
- [Smooth manifolds](./smooth-manifolds.html) — charts, tangent spaces, Lie brackets
- [Differential forms](./differential-forms.html) — $k$-forms, wedge, Stokes
- [Differential geometry](./differential-geometry.html) — curves, surfaces, Gauss–Bonnet
- [Riemannian geometry](./riemannian-geometry.html) — metric, connection, curvature, geodesics
- [Lie groups & algebras](./lie-groups.html) — matrix groups, exponential map, root systems
- [Riemann surfaces](./riemann-surfaces.html) — branched covers, uniformization
- [Characteristic classes](./characteristic-classes.html) — Stiefel–Whitney, Chern, Pontryagin, Euler; obstruction theory
- [Morse theory](./morse-theory.html) — critical points, gradient flows, handle decompositions, Morse inequalities
- [K-theory](./k-theory.html) — topological $K^0/K^1$, Bott periodicity, $K$-homology, Atiyah index pairing
- [Symplectic manifolds](./symplectic-manifolds.html) — Darboux, Hamiltonian vector fields, Lagrangian submanifolds, Floer hints
- [Knot polynomials](./knot-polynomials.html) — Alexander, Jones, HOMFLY, Vassiliev invariants, Khovanov categorification
- [Ricci flow](./ricci-flow.html) — Hamilton's equation, neckpinches, Perelman entropy, geometrization
- [Atiyah–Singer index theorem](./atiyah-singer-index-theorem.html) — Dirac operators, analytic vs topological index, heat-kernel proof
- [Mostow rigidity](./mostow-rigidity.html) — hyperbolic $n\ge 3$ lattices are rigid; quasiconformal maps on the boundary
- [Cohomology and duality](./cohomology-and-duality.html) — singular cohomology, cup product, Mayer–Vietoris, Künneth, Poincaré duality, de Rham, spectral sequences
- [Cobordism](./cobordism.html) — cobordism as equivalence relation, Stiefel–Whitney/Pontryagin numbers, Thom spectrum $MO$, $\Omega_*^{SO}$, surgery, $h$-cobordism, TQFT
- [Homotopy theory](./homotopy-theory.html) — higher homotopy groups, Hurewicz/Whitehead, Eilenberg–MacLane spaces, stable homotopy and spectra, loop spaces, Bott periodicity
- [Kähler geometry](./kahler-geometry.html) — almost complex structures, Hermitian metrics, Kähler identities and Hodge decomposition, hard Lefschetz, Calabi conjecture, K-stability
- [Mapping class groups & 4-manifolds](./mapping-class-groups.html) — $\mathrm{Mod}(S)$ and Dehn twists, Nielsen–Thurston classification, Teichmüller space and Fenchel–Nielsen coordinates, smooth vs topological 4-manifolds and intersection forms, Casson invariant
- [Khovanov homology](./khovanov-homology.html) — a categorification of the Jones polynomial: each cube-of-resolutions vertex becomes a Frobenius-algebra tensor, edges become module maps, and the bigraded chain complex recovers $V_K(q)$ as Euler characteristic — plus the Rasmussen slice-genus bound.
- [Surgery theory](./surgery-theory.html) — cut out a solid torus and glue it back via a different diffeomorphism: the surgery exact sequence + Wall obstructions classify smooth/PL/TOP manifold structures, with Casson, Browder–Quinn, and the Kirby calculus at the technical core.
- [Heegaard Floer homology](./heegaard-floer.html) — cut a 3-manifold along a Heegaard surface, count holomorphic disks between two Lagrangian tori in the symmetric product, and out drops $\widehat{HF}$, $HF^\pm$, the $d$-invariant, and a smooth slice-genus bound for knots.
- [Topological data analysis](./topological-data-analysis.html) — point clouds and Vietoris–Rips filtrations, simplicial homology as a tool, persistent homology and barcodes, the Cohen-Steiner–Edelsbrunner–Harer stability theorem, structure theorem for persistence modules, Mapper, persistent cohomology + zigzag + software ecosystem

### Number theory
- [Galois theory & the quintic](./galois.html) — constructibility, correspondence, unsolvability
- [Quadratic reciprocity](./quadratic-reciprocity.html) — Legendre symbols and reciprocity law
- [Quadratic forms & genus theory](./quadratic-forms-genus-theory.html) — binary forms, genus classes, representation of primes
- [Algebraic number theory](./algebraic-number-theory.html) — rings of integers, class groups, Minkowski
- [p-adic numbers](./p-adic-numbers.html) — inverse limits, Hensel lifting, p-adic metrics
- [Adèles & idèles](./adeles-and-ideles.html) — restricted products, strong approximation, Tate's thesis sketch
- [Frobenius & reciprocity](./frobenius-and-reciprocity.html) — splitting types, Frobenius classes, reciprocity dictionary
- [Class field theory](./class-field-theory.html) — Artin reciprocity, ideles, abelian extensions
- [Heights in arithmetic geometry](./heights-arithmetic-geometry.html) — naive & Weil heights, Northcott finiteness, Néron–Tate canonical $\hat h$, Mahler measure, Mordell–Faltings via heights
- [Additive number theory](./additive-number-theory.html) — Schnirelmann / Erdős densities, sumsets, Plünnecke, Freiman, Goldbach-style problems
- [Analytic number theory](./analytic-number-theory.html) — prime counting, Dirichlet's theorem, sieves, $\zeta$-zeros, prime number theorem
- [Mathematics and cryptography](./mathematics-and-cryptography.html) — RSA, elliptic-curve cryptography, lattice-based / post-quantum schemes
- [Computational number theory](./computational-number-theory.html) — primality testing, factorization, $L^3$ lattice reduction, point-counting
- [Iwasawa theory](./iwasawa-theory.html) — cyclotomic $\mathbb{Z}_p$-extensions, Iwasawa algebra $\Lambda$, class groups along the tower, Kubota–Leopoldt $p$-adic $L$-function, Iwasawa main conjecture
- [Continued fractions & Diophantine approximation](./continued-fractions.html) — convergents, Hurwitz, Liouville, Roth's theorem, Markoff spectrum, $p$-adic Roth and the subspace theorem
- [Dirichlet's unit theorem](./dirichlet-unit-theorem.html) — logarithmic embedding of units, the regulator $R_K$, analytic class number formula, real quadratic units & Pell, $S$-units
- [Complex multiplication of elliptic curves](./complex-multiplication.html) — CM elliptic curves, Hilbert class polynomial, Heegner points on modular curves, the main theorem of CM (explicit CFT for imaginary quadratic), CM abelian varieties (Shimura–Taniyama), Heegner numbers and Gross–Zagier

### Modular forms & L-functions
- [Upper half-plane](./upper-half-plane-hyperbolic.html) — hyperbolic geometry and Möbius action
- [Modular forms](./modular-forms.html) — $\mathrm{SL}_2(\mathbb{Z})$ action, q-expansions, Eisenstein series
- [Theta functions](./theta-functions.html) — Jacobi theta series and modular transforms
- [Partitions & generating functions](./partitions-generating-functions.html) — Euler's pentagonal number theorem, $p(n)$
- [Hecke operators](./hecke-operators.html) — Hecke algebra, eigenforms, coefficient multiplicativity
- [Dirichlet series & Euler products](./dirichlet-series-euler-products.html) — analytic continuation and Euler factorizations
- [Analytic continuation](./analytic-continuation.html) — zeta at negative integers, reflection formula, functional-equation narrative
- [Zeta values](./zeta-values.html) — $\zeta(2)=\pi^2/6$, Apéry's $\zeta(3)$, $\zeta(-2n)=0$ trivial zeros
- [L-functions](./L-functions.html) — functional equations and arithmetic avatars
- [Galois representations](./galois-representations.html) — linear actions of Galois groups, Frobenius traces, modularity
- [Moonshine](./moonshine.html) — $j$-function coefficients and the monster, McKay–Thompson series
- [Sato–Tate](./sato-tate.html) — Frobenius angles, the semicircular measure, symmetric-power $L$-functions
- [Birch & Swinnerton-Dyer](./bsd.html) — Mordell–Weil, $L$-function order of vanishing, rank equality
- [Modularity & FLT](./modularity-and-flt.html) — Frey curve, Ribet's level lowering, Taylor–Wiles
- [Modular curves](./modular-curves.html) — $X(N)$, $X_0(N)$, $Y_1(N)$, moduli of elliptic curves with level structure
- [Automorphic forms (adelic)](./automorphic-forms-adelic.html) — $\mathrm{GL}_2$ over adèles, automorphic representations, Tate's thesis full sketch
- [Vertex operator algebras](./vertex-operator-algebras.html) — chiral algebras, the Monster VOA, Borcherds proof of moonshine
- [Langlands program](./langlands-program.html) — capstone of modular forms / L-functions: arithmetic side (Galois reps from cohomology) and analytic side (cuspidal automorphic reps of $\mathrm{GL}_n$) bridged by L-function matching. CFT as the proven $\mathrm{GL}_1$ case, modularity + Sato-Tate as proven $\mathrm{GL}_2$ corners, functoriality and the Langlands group $L_F$, universal reciprocity
- [Maass forms](./maass-forms.html) — Maass forms and the hyperbolic Laplacian, spectral decomposition of $L^2(\Gamma\backslash\mathbb{H})$, Selberg eigenvalue conjecture, Eisenstein series, Selberg trace formula, Weyl law
- [Half-integral weight forms](./half-integral-weight-forms.html) — metaplectic group and theta cocycle, Shimura's lift, Kohnen's plus space, Waldspurger's formula, Tunnell and the congruent number problem
- [Shimura varieties](./shimura-varieties.html) — higher-dimensional generalizations of modular curves: each parametrizes abelian varieties with polarization, endomorphism, and level structure — and sits at the geometric core of Langlands, where Galois representations, automorphic forms, and $L$-functions meet.

### Algebraic geometry
- [Projective plane](./projective-plane.html) — homogeneous coordinates, points at infinity, affine patches
- [Bézout's theorem](./bezout.html) — intersection multiplicities and $de$ points for plane curves
- [Schemes](./schemes.html) — $\mathrm{Spec}$ of a ring, locally ringed spaces, generic points
- [Sheaves](./sheaves.html) — presheaves, gluing, stalks, sheafification, quasi-coherent sheaves
- [Morphisms & fiber products](./morphisms-fiber-products.html) — base change and families with ramified fibers
- [Functor of points](./functor-of-points.html) — $h_X = \mathrm{Hom}(-,X)$, Yoneda, representability
- [Elliptic curves](./elliptic-curves.html) — Weierstrass cubics, chord–tangent law, $j$-invariant, uniformization
- [Singular cubics & reduction](./singular-cubics-reduction.html) — nodal/cuspidal degenerations, Hasse counting
- [Moduli spaces](./moduli-spaces.html) — $j$-line, stable curves, Deligne–Mumford compactification
- [Sheaf cohomology](./sheaf-cohomology.html) — Čech cohomology, $H^i(\mathbb{P}^n,\mathcal{O}(d))$, $\mathrm{Pic}(\mathbb{P}^n)=\mathbb{Z}$
- [Stacks (Deligne–Mumford)](./stacks.html) — groupoid-valued functors, $BG$, $\mathcal{M}_{1,1}$
- [Étale cohomology](./etale-cohomology.html) — étale morphisms, $\ell$-adic cohomology, the Weil conjectures
- [Algebraic spaces](./algebraic-spaces.html) — étale equivalence relations, the rung between schemes and DM stacks
- [Intersection theory & Chow groups](./intersection-theory-chow.html) — cycles modulo rational equivalence, Chow ring of $\mathbb{P}^n$, Chern classes, GRR
- [The étale fundamental group](./etale-fundamental-group.html) — finite étale covers, fiber functor, $\pi_1^{\acute{e}t}(\mathrm{Spec}\,k) = \mathrm{Gal}(\bar{k}/k)$
- [Algebraic curves: higher genus](./algebraic-curves-higher-genus.html) — $g \ge 2$, Riemann–Roch, canonical embedding, hyperelliptic, $\mathcal{M}_g$
- [Group schemes](./group-schemes.html) — $\mathbb{G}_a, \mathbb{G}_m, \mu_n, \alpha_p$, Hopf algebras, étale-vs-connected, $\mathrm{Lie}(G)$, torsors
- [Deformation theory](./deformation-theory.html) — first-order $H^1(T)$, obstructions $H^2(T)$, Schlessinger, cotangent complex
- [Algebraic de Rham cohomology](./algebraic-de-rham-cohomology.html) — Kähler differentials, $H^*_{dR}$, Hodge filtration, Hodge diamond
- [Calabi–Yau manifolds](./calabi-yau-manifolds.html) — Ricci-flat Kähler, holonomy $\mathrm{SU}(n)$, mirror pairs, string compactifications
- [Mirror symmetry](./mirror-symmetry.html) — A- and B-models, SYZ, homological mirror symmetry
- [Resolution of singularities](./resolution-of-singularities.html) — Hironaka in characteristic 0, blowups, log resolution
- [Motives](./motives.html) — capstone of cohomology fanout: Tannakian categories, the motivic Galois group, realizations (Betti / de Rham / $\ell$-adic / crystalline), Tate twists, the standard conjectures and how Grothendieck's vision unifies the cohomology theories
- [Hodge theory](./hodge-theory.html) — capstone of complex algebraic geometry: pure Hodge decomposition for smooth projective varieties, the Hodge filtration as a structure in its own right, mixed Hodge structures (Deligne), period domains, the Hodge conjecture
- [Toric varieties](./toric-varieties.html) — lattices/cones/fans, affine $U_\sigma$, the toric dictionary, $\mathbb{P}^n$ / $\mathbb{P}^1\times\mathbb{P}^1$ / blowups, Cox ring, reflexive polytopes and Batyrev mirrors
- [Abelian varieties](./abelian-varieties.html) — complex tori, polarizations and the dual, isogenies & Tate modules, Jacobians and Torelli, Néron models, Mordell–Weil & Faltings
- [Positivity & ample line bundles](./positivity-and-ample-line-bundles.html) — divisors, Picard, very ample / ample / nef / big, Nakai–Moishezon, the cone of curves, Kodaira embedding, Kawamata–Viehweg vanishing
- [MMP & birational geometry](./mmp-and-birational-geometry.html) — Kodaira dimension, the cone theorem, surface MMP (Castelnuovo / Enriques), threefold MMP and flips, singularities of pairs, Mori fibre spaces and Sarkisov
- [D-modules & the Riemann–Hilbert correspondence](./d-modules.html) — the Weyl algebra, $\mathcal{D}_X$-modules, holonomicity and characteristic varieties, hypergeometric systems, the Bernstein–Sato polynomial
- [Crystalline cohomology](./crystalline-cohomology.html) — the $\ell=p$ gap, divided powers and the crystalline site, comparison with de Rham of a lift, Frobenius and Katz–Messing, F-isocrystals, period rings $B_{\mathrm{cris}} / B_{\mathrm{dR}}$
- [Tropical geometry](./tropical-geometry.html) — $(\min, +)$ in place of $(+, \cdot)$: algebraic geometry collapses to piecewise-linear combinatorics, and Bézout, Riemann–Roch, and Gromov–Witten survive as mixed volumes, chip-firing, and Mikhalkin's lattice counts.
- [Geometric invariant theory](./geometric-invariant-theory.html) — invariants of group actions, reductive groups + the Reynolds operator, GIT quotients $X/\!/G$, Hilbert–Mumford numerical criterion, Kempf–Ness as symplectic reduction, VGIT wall-crossing, moduli applications ($M_g$, quiver moduli, $\mathrm{Bun}_G$)
- [Brill–Noether theory](./brill-noether.html) — special divisors and linear series, Riemann–Roch as the dimension-counting tool, the Brill–Noether number $\rho(g,r,d)$, the determinantal locus $W^r_d(C)$, existence (Kempf / Kleiman–Laksov), Petri's smoothness theorem, Brill–Noether divisors in $\overline{\mathcal{M}}_g$ and limit linear series

### Combinatorics & graph theory
- [Spectral graph theory](./spectral-graph-theory.html) — adjacency, Laplacian, Cheeger inequality, expanders — graphs as discrete differential geometry
- [Matroid theory](./matroid-theory.html) — Whitney's combinatorial abstraction of independence; bases, rank, duality, the Tutte polynomial
- [Probabilistic method](./probabilistic-method.html) — existence by expectation, Ramsey lower bounds, Lovász Local Lemma, $G(n,p)$ thresholds, concentration
- [Extremal combinatorics](./extremal-combinatorics.html) — Turán's theorem, Kővári–Sós–Turán, Erdős–Stone, Ramsey numbers, Sperner & LYM, removal lemma
- [Simplicial complexes (combinatorial)](./simplicial-complexes-combinatorial.html) — abstract complexes, $f$/$h$-vectors, Dehn–Sommerville, Stanley–Reisner ring, persistent homology
- [Enumerative combinatorics](./enumerative-combinatorics.html) — generating functions, the twelvefold way, species, exponential structures
- [Designs](./designs.html) — block designs, Steiner systems, projective planes, Latin squares, Bruck–Ryser–Chowla
- [Expanders](./expanders.html) — spectral expansion, Cheeger inequality, zigzag product, Ramanujan graphs
- [Graph theory fundamentals](./graph-theory-fundamentals.html) — the foundational layer: degrees and the handshake lemma, trees and Cayley's formula, Eulerian/Hamiltonian paths, planarity and Euler's formula, chromatic number (greedy/Brooks/5-color), and matchings via Hall and König.
- [Ramsey theory](./ramsey-theory.html) — "complete disorder is impossible": pigeonhole and R(3,3)=6, Ramsey numbers and the recurrence/exponential bounds, infinite Ramsey, and the Van der Waerden / Hales–Jewett theorems on monochromatic arithmetic progressions and combinatorial lines.
- [Order theory and lattices](./order-theory-and-lattices.html) — posets and Hasse diagrams, lattices with meet/join, Dilworth's and Sperner's theorems on chains and antichains, Möbius functions and inversion (generalizing inclusion–exclusion), and Knaster–Tarski fixed points on complete lattices.
- [Algebraic combinatorics](./algebraic-combinatorics.html) — integer partitions and Young tableaux, the hook length formula, symmetric functions (monomial/elementary/complete/power-sum) and the Schur basis, the RSK correspondence, and the partition-indexed irreducibles of Sₙ and GLₙ.
- [Polytopes and Ehrhart theory](./polytopes-and-ehrhart.html) — convex polytopes (V/H-representations, the face lattice, the Euler relation), Pick's theorem, the Ehrhart polynomial counting lattice points in dilates, Ehrhart–Macdonald reciprocity, and the h\*-vector / Ehrhart series.

### Mathematical physics
- [Schrödinger equation](./schrodinger-equation.html) — wave functions, eigenstates, harmonic oscillator, hydrogen atom, scattering
- [Hamiltonians and classical mechanics](./hamiltonians-classical-mechanics.html) — symplectic phase space, Liouville's theorem, integrability, action-angle
- [General relativity](./general-relativity.html) — Einstein field equations, Schwarzschild, black holes, gravitational waves
- [The three-body problem](./three-body-problem.html) — Lagrange points, restricted three-body, KAM tori, chaos
- [Statistical mechanics](./statistical-mechanics.html) — capstone of equilibrium statistical mechanics: phase-space ensembles, the Boltzmann/Gibbs distribution, free energy from $\log Z$, the grand canonical with chemical potential, Ising phase transitions and the renormalization group, large-deviations fluctuations and the Legendre bridge to thermodynamics.
- [Gauge theory](./gauge-theory.html) — capstone of differential gauge theory: connections on principal bundles, curvature and Yang-Mills, gauge transformations and Wilson loops, BPST instantons and Chern-Simons, lattice gauge theory and confinement, the Donaldson and Seiberg-Witten 4-manifold invariants.
- [String theory](./string-theory.html) — capstone of mathematical string theory: world-sheet action and 2D CFT, bosonic critical dimension $D=26$, superstrings in $D=10$, Calabi-Yau compactification, T-duality and mirror symmetry, branes and AdS/CFT, and the math output (mirror symmetry, monstrous moonshine, geometric Langlands).
- [Special relativity](./special-relativity.html) — Einstein's postulates, Lorentz transformations, Minkowski metric and the spacetime interval, time dilation, relativistic energy-momentum, light cones and causality
- [Klein–Gordon equation](./klein-gordon-equation.html) — from $E^2=p^2+m^2$ to a wave operator, plane-wave solutions, negative-energy / antiparticle interpretation, conserved current, non-relativistic limit
- [Dirac equation](./dirac-equation.html) — first-order operator from $E^2=p^2+m^2$, covariant form, spin-½, positive-definite probability current, Dirac sea & antimatter, Pauli equation as the non-relativistic limit
- [Quantum field theory](./quantum-field-theory.html) — operator-valued distributions, Fock space, Feynman path integral, Feynman diagrams, renormalization and running couplings, gauge fields and the Standard Model
- [Quantum information](./quantum-information.html) — computing with vectors in ℂ²: qubits and the Bloch sphere, unitary gates, entanglement and Bell states, the Born rule and no-cloning, Grover interference, and stabilizer error correction.
- [Integrable systems](./integrable-systems.html) — exactly solvable nonlinearity: Liouville integrability and action-angle tori, KdV solitons, Lax pairs and isospectral flow, the inverse scattering transform, the Toda lattice, and the soliton zoo.

### Control theory & optimization
- [Optimal control and dynamic programming](./optimal-control-and-dynamic-programming.html) — Pontryagin's maximum principle, Hamilton–Jacobi–Bellman PDE, linear-quadratic regulator and the Riccati equation, discrete-time Bellman equation with value/policy iteration, stochastic dynamic programming and the Merton portfolio problem.
- [Convex optimization](./convex-optimization.html) — convex sets/functions and the Legendre–Fenchel transform, subgradients and the constrained first-order condition, Lagrangian duality with Slater + KKT, conic programming (LP/QP/SOCP/SDP) and the Goemans–Williamson MAX-CUT relaxation, gradient and proximal methods (Nesterov acceleration, ISTA/FISTA), interior-point methods and self-concordance, stochastic and online convex optimization (SGD, mirror descent).
- [Kalman filtering and state estimation](./kalman-filtering-and-state-estimation.html) — tracking a hidden state through noisy measurements: Bayesian fusion of two Gaussians, the predict/update cycle, the Kalman gain as a precision-weighted compromise, and 2D target tracking with covariance ellipses.
- [Markov decision processes](./markov-decision-processes.html) — sequential decision-making under uncertainty: the MDP model, Bellman expectation/optimality equations, the γ-contraction behind value iteration, policy iteration, and discounted/finite/average-reward horizons.
- [Game theory](./game-theory.html) — normal-form games and dominance, Nash equilibrium (existence via Kakutani), the von Neumann minimax theorem and its equivalence to LP duality, mixed strategies and the indifference principle, cooperative games (core, Shapley value), and mechanism design (second-price/Vickrey auctions).
- [Reinforcement learning](./reinforcement-learning.html) — learning to act when the MDP's dynamics and rewards are unknown: Monte Carlo and temporal-difference prediction, the TD error, Q-learning and SARSA, function approximation and the deadly triad, and the policy-gradient theorem (REINFORCE, actor–critic).
- [POMDPs and belief states](./pomdps-and-belief-states.html) — partially-observable MDPs: the belief state and Bayes filtering, the belief MDP, the piecewise-linear convex value function and its α-vectors, exact value iteration with pruning, and point-based methods (PBVI/SARSOP), via the Tiger problem.

### Learning theory & data science
- [Statistical learning theory](./statistical-learning-theory.html) — when minimizing training error controls true error: empirical risk minimization, PAC learnability, VC dimension and shattering, uniform-convergence and Rademacher generalization bounds, and the bias–variance tradeoff behind regularization.
- [Kernel methods and RKHS](./kernel-methods-and-rkhs.html) — positive-definite kernels and the kernel trick, reproducing kernel Hilbert spaces (reproducing property, Moore–Aronszajn), the representer theorem, support vector machines, Gaussian-process regression, and Mercer's theorem with random Fourier features.
- [Probabilistic graphical models](./probabilistic-graphical-models.html) — Bayesian networks and d-separation, Markov random fields and the Hammersley–Clifford / Gibbs factorization, exact inference (variable elimination, sum–product belief propagation), and approximate inference (the ELBO + mean-field variational inference, Gibbs/MCMC sampling).
- [Deep learning theory](./deep-learning-theory.html) — universal approximation, depth/expressivity and ReLU linear regions, the neural tangent kernel (training as kernel regression), non-convex optimization and the PL condition, the double-descent generalization puzzle, and the implicit bias of gradient descent (min-norm / max-margin).
- [Information geometry](./information-geometry.html) — statistical manifolds and the Fisher information metric, KL divergence as its local quadratic form, the natural gradient (reparameterization-invariant steepest descent), exponential families as dually-flat manifolds (Legendre duality), and the KL Pythagorean theorem.
- [Diffusion and score-based models](./diffusion-and-score-based-models.html) — the score function ∇log p, Langevin dynamics, the forward noising SDE, Anderson's reverse-time SDE, denoising score matching (the ε-prediction objective), and the probability-flow ODE.
- [Causal inference](./causal-inference.html) — structural causal models and the do-operator, confounding and the backdoor/front-door criteria, Pearl's do-calculus and identifiability, counterfactuals (abduction–action–prediction), and estimating average treatment effects (adjustment, IPW) under ignorability.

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
