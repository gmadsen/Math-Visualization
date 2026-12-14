// ABOUTME: The surfaces of the curvature-heatmap widget (differential-geometry w-khm), copied verbatim, plus a mesh
// ABOUTME: sampler shared by the rebuilds: parametrisation x(u,v), Gaussian curvature K(u,v) and a label per surface.
window.KH = (function () {
  const SURF = {
    sphere: {
      uMin:0.05, uMax:Math.PI-0.05, vMin:0, vMax:2*Math.PI,
      x: (u,v) => [Math.sin(u)*Math.cos(v), Math.sin(u)*Math.sin(v), Math.cos(u)],
      K: (u,v) => 1,
      label:'sphere: K = 1/R² = 1 (R=1)'
    },
    plane: {
      uMin:-1, uMax:1, vMin:-1, vMax:1,
      x: (u,v) => [u, v, 0],
      K: (u,v) => 0,
      label:'plane: K = 0'
    },
    cylinder: {
      uMin:0, uMax:2*Math.PI, vMin:-1.2, vMax:1.2,
      x: (u,v) => [Math.cos(u), Math.sin(u), v],
      K: (u,v) => 0,
      label:'cylinder: K = 0 (developable)'
    },
    torus: {
      uMin:0, uMax:2*Math.PI, vMin:0, vMax:2*Math.PI,
      x: (u,v) => { const R=1, r=0.4;
        return [(R+r*Math.cos(v))*Math.cos(u), (R+r*Math.cos(v))*Math.sin(u), r*Math.sin(v)];},
      K: (u,v) => {
        const R=1, r=0.4;
        return Math.cos(v)/(r*(R+r*Math.cos(v)));
      },
      label:'torus: K = cos v / (r(R+r cos v)) — mixed sign'
    },
    saddle: {
      uMin:-1, uMax:1, vMin:-1, vMax:1,
      x: (u,v) => [u, v, u*u - v*v],
      K: (u,v) => -4/Math.pow(1 + 4*u*u + 4*v*v, 2),
      label:'saddle z = x² − y²: K < 0'
    },
    hyp: {
      uMin:-1, uMax:1, vMin:0, vMax:2*Math.PI,
      x: (u,v) => [Math.cosh(u)*Math.cos(v), Math.cosh(u)*Math.sin(v), Math.sinh(u)],
      K: (u,v) => -1/Math.pow(Math.cosh(2*u), 2),
      label:'hyperboloid (1-sheet): K < 0'
    },
    pseudo: {
      uMin:0.4, uMax:2.0, vMin:0, vMax:2*Math.PI,
      x: (u,v) => { const s=1/Math.cosh(u); return [s*Math.cos(v), s*Math.sin(v), u - Math.tanh(u)]; },
      K: (u,v) => -1,
      label:'pseudosphere: K = −1 identically'
    },
    ellipsoid: {
      uMin:0.05, uMax:Math.PI-0.05, vMin:0, vMax:2*Math.PI,
      x: (u,v) => [1.5*Math.sin(u)*Math.cos(v), Math.sin(u)*Math.sin(v), 0.7*Math.cos(u)],
      K: (u,v) => {
        const a=1.5, b=1, c=0.7;
        const s=Math.sin(u), cu=Math.cos(u);
        const num = a*a*b*b*c*c;
        const den = Math.pow(a*a*b*b*cu*cu + c*c*(b*b*Math.cos(v)*Math.cos(v) + a*a*Math.sin(v)*Math.sin(v))*s*s, 2);
        return num/den;
      },
      label:'ellipsoid: K > 0 everywhere, non-constant'
    }
  };
  // Vertices on an (NU+1) x (NV+1) grid with K at each, and max |K| for the colour scale.
  function sample(key, NU, NV) {
    const S = SURF[key], verts = [];
    let Kabs = 0;
    for (let i = 0; i <= NU; i++) for (let j = 0; j <= NV; j++) {
      const u = S.uMin + (S.uMax - S.uMin) * i / NU, v = S.vMin + (S.vMax - S.vMin) * j / NV;
      const K = S.K(u, v);
      if (isFinite(K)) Kabs = Math.max(Kabs, Math.abs(K));
      verts.push({ P: S.x(u, v), u, v, K });
    }
    return { verts, Kabs: Kabs < 1e-6 ? 1 : Kabs };
  }
  return { SURF, sample };
})();
