// ABOUTME: The mathematics of the de Moivre–Laplace widget (probability-theory w-dml), shared by every rebuild:
// ABOUTME: the standardized Binomial(n, 1/2) bars, the standard normal density, and the largest bar-to-bell gap.
window.DML = (function () {
  const N_MIN = 2, N_MAX = 40, Z = 4;
  const phi = (z) => Math.exp(-z * z / 2) / Math.sqrt(2 * Math.PI);
  // One bar per k with |z| <= 4: centre z, width 1/sigma, height P(S_n = k)·sigma (a density, so it meets phi).
  function bars(n) {
    const sigma = Math.sqrt(n) / 2, mu = n / 2, P = [Math.pow(0.5, n)], out = [];
    for (let k = 1; k <= n; k++) P[k] = P[k - 1] * (n - k + 1) / k;
    for (let k = 0; k <= n; k++) {
      const z = (k - mu) / sigma;
      if (Math.abs(z) <= Z) out.push({ k, z, w: 1 / sigma, h: P[k] * sigma });
    }
    return out;
  }
  function bell(steps = 120) {
    const pts = [];
    for (let i = 0; i <= steps; i++) { const z = -Z + 2 * Z * i / steps; pts.push({ z, d: phi(z) }); }
    return pts;
  }
  // The largest |bar height − phi(bar centre)|: how far the bars still are from the bell.
  function gap(n) { return Math.max(...bars(n).map((b) => Math.abs(b.h - phi(b.z)))); }
  function readout(n) {
    return `n = ${n} fair coin flips · largest gap between a bar and the bell: ${gap(n).toFixed(3)}`;
  }
  return { N_MIN, N_MAX, Z, phi, bars, bell, gap, readout };
})();
