# schemes-residue-field

Values of a function at points of a scheme, on `schemes` §9 (`w-schemes-residue-field`). The function is a quadratic $f\in\mathbb{Z}[x]$ whose coefficients the reader sets; the points are $(p,x-a)$ for $p=2,3,5$, where the value lies in $\mathbb{F}_p$, $(p)$, where it lies in $\mathbb{F}_p(x)$, and $(0)$, where it lies in $\mathbb{Q}(x)$. Zeros are yellow. Selecting a point says what was set to $0$ there. Three goals ask for $f$ to vanish at chosen points; the last is impossible.

The arithmetic is intrinsic; params carry only chrome.

## Params

See [`schema.json`](./schema.json): `widgetId`, `title`, `hint`. The element ids are `widgetId` with `-a`, `-b`, `-c`, `-f`, `-svg`, `-out`, `-teach`.
