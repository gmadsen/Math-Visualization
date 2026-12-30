# complex-planes

The figures of `complex-analysis` that are drawn on one or two planes: points to drag, curves and their images, regions to tap. A figure module on JSXGraph: [`js/figures/complex-planes.mjs`](../../js/figures/complex-planes.mjs) mounts the figures of [`complex-planes-scene.mjs`](../../js/figures/complex-planes-scene.mjs) through [`plane.mjs`](../../js/figures/plane.mjs).

| param | meaning |
|---|---|
| `widgetId` | DOM id; the other ids are derived from it |
| `title`, `hint` | the widget's heading and what the reader can do |
| `figure` | which figure |
| `controls` | HTML of its buttons and sliders, optional |

**A page of plane figures of its own** needs a scene file (a map of names to `{ height, desc, draw }`), a two-line module that calls `mountPlanes()`, and a slug whose renderer calls [`planeFigure()`](../_shared/plane-figure.mjs); both names end in `-planes`, which is how `css/figure.css` finds them. `draw(fig)` draws the whole picture again after each change. `fig.plane(cx, cy, u, a, b)` gives a plane with its centre at that pixel of a frame 580 wide, `u` pixels per unit, showing |x| ≤ a and |y| ≤ b; it has `path`, `dot`, `ring`, `band`, `cell`, `cross`, `text`, `image`, `tap` and `drag`. `fig.write()` and `fig.bar()` draw beside the planes, `fig.choice()`, `fig.press()` and `fig.control()` read the controls, `fig.goals()` sets the goals (`MVTeach.targets`). On a narrow screen the text goes below the planes.

Unit tests: `scripts/test-plane-figures.mjs`.
