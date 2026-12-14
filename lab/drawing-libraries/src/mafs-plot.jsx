// ABOUTME: The mean-value-theorem widget (real-analysis w-mvt) on Mafs, the React library: a movable point
// ABOUTME: constrained to the curve, its tangent, the secant and c; bundled by build.mjs to ../vendor/built/.
import React, { useState } from 'react';
import { createRoot } from 'react-dom/client';
import { Mafs, Coordinates, Plot, Line, Point, Text, useMovablePoint } from 'mafs';
import 'mafs/core.css';

const { FNS, X0, X1, A_MIN, A_MAX } = window.MVT;
const clampA = (a) => Math.min(A_MAX, Math.max(A_MIN, a));

function yRange(F) {
  let lo = -1.6, hi = 1.6;
  for (let i = 0; i <= 60; i++) { const v = F.f(X0 + (X1 - X0) * i / 60); lo = Math.min(lo, v - 0.25); hi = Math.max(hi, v + 0.25); }
  return [lo, hi];
}

function MeanValue() {
  const [key, setKey] = useState('poly');
  const F = FNS[key];
  // Mafs moves a point by drag and by arrow keys once it has focus; the
  // constraint projects every move onto the curve and the original's [0.1, 2.9].
  const a = useMovablePoint([1.2, F.f(1.2)], {
    color: 'var(--yellow)',
    constrain: ([x]) => [clampA(x), F.f(clampA(x))],
  });
  const ax = a.x, c = window.MVT.meanValuePoint(F);
  const [lo, hi] = yRange(F);
  return (
    <>
      <div className="fig" role="img" aria-label="Graph of f on [0, 3] with the tangent at a, the secant from 0 to 3, and the mean-value point c">
        <Mafs height={300} viewBox={{ x: [-0.2, 3.2], y: [lo, hi], padding: 0 }} preserveAspectRatio={false} pan={false} zoom={false}>
          <Coordinates.Cartesian xAxis={{ lines: 0.5 }} yAxis={{ lines: 0.5 }} />
          <Plot.OfX y={F.f} domain={[X0, X1]} color="var(--pink)" />
          <Line.Segment point1={[X0, F.f(X0)]} point2={[X1, F.f(X1)]} color="var(--violet)" style="dashed" />
          <Line.PointSlope point={[ax, F.f(ax)]} slope={F.df(ax)} color="var(--yellow)" />
          <Point x={X0} y={F.f(X0)} color="var(--violet)" />
          <Point x={X1} y={F.f(X1)} color="var(--violet)" />
          <Text x={X1} y={F.f(X1)} attach="w" attachDistance={20} color="var(--violet)">secant</Text>
          {c !== null && <Point x={c} y={F.f(c)} color="var(--green)" />}
          {c !== null && <Text x={c} y={F.f(c)} attach="ne" color="var(--green)">c</Text>}
          <Text x={ax} y={F.f(ax)} attach="se" color="var(--yellow)">a</Text>
          {a.element}
        </Mafs>
      </div>
      <div className="row">
        <label htmlFor="mvt-a">a</label>
        <input type="range" id="mvt-a" min="0.1" max="2.9" step="0.01" value={ax}
          onChange={(e) => a.setPoint([+e.target.value, F.f(+e.target.value)])} />
        <label htmlFor="mvt-fn">function</label>
        <select id="mvt-fn" value={key} onChange={(e) => { const k = e.target.value; setKey(k); a.setPoint([ax, FNS[k].f(ax)]); }}>
          <option value="sin">f(x) = sin x</option><option value="poly">f(x) = x³/6 − x</option><option value="exp">f(x) = e^(x/2) − 1</option>
        </select>
      </div>
      <div className="readout">{window.MVT.readout(key, ax)}</div>
    </>
  );
}

createRoot(document.getElementById('mvt-root')).render(<MeanValue />);
