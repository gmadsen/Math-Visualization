// ABOUTME: The mathematics of the mean-value-theorem widget (real-analysis w-mvt), shared by every rebuild so
// ABOUTME: they differ only in drawing and interaction: the three functions, the secant on [0,3], and the point c.
window.MVT = (function () {
  const FNS = {
    sin:  { f: (x) => Math.sin(x),         df: (x) => Math.cos(x),           name: 'sin x',      d: 'cos x' },
    poly: { f: (x) => x * x * x / 6 - x,   df: (x) => x * x / 2 - 1,         name: 'x³/6 − x',   d: 'x²/2 − 1' },
    exp:  { f: (x) => Math.exp(x / 2) - 1, df: (x) => 0.5 * Math.exp(x / 2), name: 'e^(x/2) − 1', d: '½e^(x/2)' },
  };
  const X0 = 0, X1 = 3, A_MIN = 0.1, A_MAX = 2.9;
  function secantSlope(F) { return (F.f(X1) - F.f(X0)) / (X1 - X0); }
  // The first c in (0,3) with f'(c) equal to the secant slope, by a sign-change scan
  // (the original widget's method), or null.
  function meanValuePoint(F) {
    const s = secantSlope(F);
    let prev = F.df(X0) - s;
    for (let i = 1; i <= 400; i++) {
      const x = X0 + (X1 - X0) * i / 400, cur = F.df(x) - s;
      if (prev * cur <= 0) return x;
      prev = cur;
    }
    return null;
  }
  function readout(key, a) {
    const F = FNS[key], c = meanValuePoint(F);
    return `f(x) = ${F.name},  f′(x) = ${F.d}\n` +
      `tangent slope at a = ${a.toFixed(2)}: f′(a) = ${F.df(a).toFixed(4)}\n` +
      `secant slope (f(3) − f(0))/3 = ${secantSlope(F).toFixed(4)}\n` +
      (c === null ? 'no c found in the scan' : `MVT: some c ∈ (0,3) has f′(c) = secant slope; c ≈ ${c.toFixed(3)}`);
  }
  return { FNS, X0, X1, A_MIN, A_MAX, secantSlope, meanValuePoint, readout };
})();
