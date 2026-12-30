# `ec-disc`

Two linked figures for `elliptic-curves` (§1): the plane of coefficients $(a, b)$ with the curve
$4a^3 + 27b^2 = 0$, and the real points of $y^2 = x^3 + ax + b$ for the point the reader has dragged to.
Goals ask for two pieces, a node, an isolated point and a cusp, and one that cannot be met.

The point snaps to the discriminant curve through $a = -3t^2$, $b = 2t^3$, where the cubic is
$(x - t)^2(x + 2t)$, so a singular curve is exactly singular. Arrow keys move the point by 0.1.

Params: `widgetId`, `title`, `hint`, and the starting `a` and `b` (see [`schema.json`](./schema.json)).
