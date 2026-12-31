# Interactive Mathematics Notebook

[Open the notebook](https://gmadsen.github.io/Math-Visualization/) to explore graduate mathematics through worked examples, interactive figures and short quizzes.

## Where to start

- [Browse topics by field](https://gmadsen.github.io/Math-Visualization/topics.html) or scan the [full topic catalog](docs/topics.md).
- [Pick a figure](https://gmadsen.github.io/Math-Visualization/gallery.html) to try an experiment.
- [Choose a goal](https://gmadsen.github.io/Math-Visualization/pathway.html) to see the prerequisites in study order and where to pick up next.
- [Explore the concept map](https://gmadsen.github.io/Math-Visualization/mindmap.html) to see what a concept builds on and where it leads.

Passing a concept’s first quiz unlocks dependent concepts once their other prerequisites are met. Hard and expert questions are optional. This browser saves your progress locally. To erase all mastery, run `MVProgress.clearAll()` in the developer console on a topic page.

## Run locally

Use Node.js 24 to match CI and Python 3 to serve the files. From the repository root, build the static site and serve it locally.

```bash
npm ci --prefix scripts
npm ci --prefix app
node scripts/build-site.mjs /tmp/mv-site
python3 -m http.server 8000 --bind 127.0.0.1 --directory /tmp/mv-site
```

Open [localhost](http://127.0.0.1:8000/). The build generates the topic pages and includes all runtime dependencies.

For **offline reading**, run `node scripts/package-offline.mjs` after installing the dependencies above. Extract `math-viz-notebook.zip` and run its `serve.sh` for live figures. Opening the extracted `index.html` directly gives some figures a static view.

For the **optional history service**, follow the [Docker Compose instructions](app/README.md).

## Contribute

Start with the [agent guide](AGENTS.md) and [current priorities](PLAN.md). Each topic combines [page content](docs/authoring.md), a [concept graph](concepts/README.md) and a [quiz bank](quizzes/README.md). The [widget guide](widgets/README.md) explains how to choose and build an interaction.

## References

The arithmetic and automorphic topics draw on these texts.

- **Fearless Symmetry** — Avner Ash & Robert Gross. Pre-Langlands primer on reciprocity, Galois representations, and the road to Wiles.
- **Summing It Up** — Ash & Gross. Modular forms, $\theta$-series, and partition generating functions from first principles.
- **Elliptic Tales** — Ash & Gross. Elliptic curves, BSD, and the analytic / algebraic dictionary.
- **The Rising Sea: Foundations of Algebraic Geometry** — Ravi Vakil. Schemes, sheaves, cohomology; long-form companion to the algebraic-geometry section.
- **The [Stacks Project](https://stacks.math.columbia.edu/)** — community-maintained open reference for schemes, sheaves, descent, algebraic spaces, and stacks.
- **EGA / SGA** — Alexander Grothendieck. The original sources for schemes, étale cohomology, and the Weil-conjecture program that underlies `etale-cohomology.html`.
