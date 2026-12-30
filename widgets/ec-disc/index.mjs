// ec-disc widget: the real curve y² = x³ + ax + b beside its point in the (a, b) plane, on elliptic-curves.
//
//   renderMarkup(params)  -> <div class="widget"> ... </div>
//   renderScript(params)  -> <script> ... </script>
//
// The reader drags (a, b) across the curve 4a³ + 27b² = 0 and is asked for each shape the cubic can take.
// The point snaps to that curve through its parametrisation a = −3t², b = 2t³, where the cubic is
// (x − t)²(x + 2t), so a singular curve is exactly singular and never "nearly" so.

import { escapeHtml } from '../_shared/escape.mjs';

export function renderMarkup(params) {
  const { widgetId: id, title, hint } = params;
  return (
    `<div class="widget" id="${id}">\n` +
    `<div class="hd"><div class="ttl">${escapeHtml(title)}</div><div class="hint">${escapeHtml(hint)}</div></div>\n` +
    `<div style="display:flex;flex-wrap:wrap;gap:14px;justify-content:center">\n` +
    `  <svg id="${id}-ab" viewBox="0 0 340 340" width="340" height="340" style="flex:0 1 340px"><title>The plane of coefficients (a, b), with the curve where the discriminant is zero</title></svg>\n` +
    `  <svg id="${id}-xy" viewBox="0 0 340 340" width="340" height="340" style="flex:0 1 340px"><title>The real points of y² = x³ + ax + b</title></svg>\n` +
    `</div>\n` +
    `<div class="readout" id="${id}-out" aria-live="polite"></div>\n` +
    `<div id="${id}-teach"></div>\n` +
    `</div>`
  );
}

const SCRIPT = String.raw`(function(){
  const ab = $('#__ID__-ab'), xy = $('#__ID__-xy'), out = $('#__ID__-out');
  const A = [-4,3], B = [-4,4], clamp = (v,[lo,hi]) => Math.max(lo, Math.min(hi, v));
  const PA = a => 20 + 300*(a - A[0])/(A[1] - A[0]), PB = b => 320 - 300*(b - B[0])/(B[1] - B[0]);
  const X = x => 170 + 50*x, Y = y => 170 - 34*y, XM = 3.4;
  let raw = [__A__, __B__], s = null;

  // Nearest point of 4a³ + 27b² = 0 when it is within reach r; t is its parameter, and the double root.
  function settle(r){
    const [a,b] = raw; let t = 0, d = Infinity;
    for(let k = -462; k <= 462; k++){ const u = k/400, e = Math.hypot(a + 3*u*u, b - 2*u*u*u); if(e < d){ d = e; t = u; } }
    if(Math.hypot(a,b) < r) t = 0;
    s = d < r ? { a:-3*t*t, b:2*t*t*t, t, D:0 } : { a, b, t:null, D:-16*(4*a*a*a + 27*b*b) };
  }
  const f = x => s.t === null ? x*x*x + s.a*x + s.b : (x - s.t)*(x - s.t)*(x + 2*s.t);
  // Simple real roots of the smooth cubic, in order.
  function roots(){
    const r = [], n = 800, at = k => -5 + 10*k/n;
    for(let k = 0; k < n; k++){
      let lo = at(k), hi = at(k + 1); if((f(lo) < 0) === (f(hi) < 0)) continue;
      const up = f(lo) < 0; for(let j = 0; j < 50; j++){ const m = (lo + hi)/2; if((f(m) < 0) === up) lo = m; else hi = m; }
      r.push((lo + hi)/2);
    }
    return r;
  }
  const line = (svg,o) => svg.appendChild(SVG('line',{stroke:'var(--line)','stroke-width':1,...o}));
  const path = (svg,p,o) => svg.appendChild(SVG('path',{d:p.map(([x,y],i)=>(i ? 'L' : 'M') + x.toFixed(1) + ' ' + y.toFixed(1)).join(''),fill:'none','stroke-width':2.4,'stroke-linejoin':'round',...o}));
  const text = (svg,x,y,t,o) => { const e = SVG('text',{x,y,'font-size':14,fill:'var(--mute)',...o}); e.textContent = t; svg.appendChild(e); };
  const clear = svg => svg.querySelectorAll(':scope > :not(title)').forEach(n=>n.remove());

  function drawPlane(){
    clear(ab);
    ab.appendChild(SVG('rect',{x:20,y:20,width:300,height:300,fill:'var(--inset)',stroke:'var(--line)'}));
    line(ab,{x1:PA(0),y1:20,x2:PA(0),y2:320}); line(ab,{x1:20,y1:PB(0),x2:320,y2:PB(0)});
    const c = []; for(let k = -462; k <= 462; k += 6){ const t = k/400; c.push([PA(-3*t*t),PB(2*t*t*t)]); }
    path(ab,c,{stroke:'var(--pink)'});
    text(ab,312,PB(0) - 7,'a',{'text-anchor':'end','font-style':'italic'}); text(ab,PA(0) + 8,36,'b',{'font-style':'italic'});
    text(ab,PA(-3.9),PB(0) - 8,'Δ > 0'); text(ab,PA(1.2),PB(-2.4),'Δ < 0');
    text(ab,PA(-2.3),PB(2.6),'Δ = 0',{fill:'color-mix(in srgb, var(--pink) var(--accent-text-mix), var(--ink))'});
    ab.appendChild(SVG('circle',{cx:PA(s.a),cy:PB(s.b),r:9,fill:'var(--yellow)',stroke:'var(--panel)','stroke-width':2}));
  }
  function drawCurve(){
    clear(xy);
    xy.appendChild(SVG('rect',{x:0,y:20,width:340,height:300,fill:'var(--inset)',stroke:'var(--line)'}));
    line(xy,{x1:170,y1:20,x2:170,y2:320}); line(xy,{x1:0,y1:170,x2:340,y2:170});
    const id = '__ID__-clip', cp = SVG('clipPath',{id}); cp.appendChild(SVG('rect',{x:0,y:20,width:340,height:300})); xy.appendChild(cp);
    const g = SVG('g',{'clip-path':'url(#' + id + ')'}); xy.appendChild(g);
    const half = x => Math.sqrt(Math.max(0, f(x)));
    // closed loop over [p, q]; arm from p to the right, both traced through the x-axis
    const loop = (p,q) => { const v = []; for(let j = 0; j <= 160; j++){ const w = Math.PI*j/80, x = (p + q)/2 - (q - p)/2*Math.cos(w); v.push([X(x),Y((w < Math.PI ? 1 : -1)*half(x))]); } path(g,v,{stroke:'var(--cyan)'}); };
    const arm = p => { const v = []; for(let j = -120; j <= 120; j++){ const x = p + (XM + 0.4 - p)*(j/120)**2; v.push([X(x),Y(Math.sign(j)*half(x))]); } path(g,v,{stroke:'var(--cyan)'}); };
    if(s.t === null){ const r = roots(); if(r.length === 3) loop(r[0],r[1]); arm(r[r.length - 1]); }
    else if(s.t > 0){ loop(-2*s.t,s.t); arm(s.t); }
    else arm(-2*s.t);
    if(s.t !== null) xy.appendChild(SVG('circle',{cx:X(s.t),cy:Y(0),r:6,fill:'var(--pink)',stroke:'var(--panel)','stroke-width':1.5}));
    text(xy,332,162,'x',{'text-anchor':'end','font-style':'italic'}); text(xy,178,36,'y',{'font-style':'italic'});
  }
  const n2 = v => { const r = Math.abs(v) < 0.005 ? 0 : v; return String(+r.toFixed(2)); };
  const shape = () => s.t === null ? (s.D > 0 ? 'smooth, with two pieces' : 'smooth, in one piece') : s.t > 0 ? 'singular: it crosses itself' : s.t < 0 ? 'singular: an isolated point and an arm' : 'singular: a cusp';
  function draw(){
    drawPlane(); drawCurve();
    setMathHTML(out, '$a=' + n2(s.a) + '$, $b=' + n2(s.b) + '$, $\\Delta=' + (Math.abs(s.D) >= 10 ? Math.round(s.D) : n2(s.D)) + '$: ' + shape() + '.');
  }
  const now = () => 'the curve is ' + shape() + '.';
  settle(0.12);
  const goals = MVTeach.targets('#__ID__-teach', {
    state: () => s,
    targets: [
      { goal:'Make a curve whose real points come in two separate pieces.', check:s=>s.D > 0 ? true : now(),
        hint:'Cross the pink curve.', why:'$\\Delta\\gt 0$: the cubic $x^3+ax+b$ has three real roots, and $y^2$ is positive between the first two and after the third.' },
      { goal:'Make a curve that crosses itself.', check:s=>s.t !== null && s.t > 0 ? true : now(),
        hint:'Put the point on the pink curve, so that two roots meet.', why:'The oval and the arm have met at a double root: a node. The curve is no longer elliptic.' },
      { goal:'Make the oval shrink to a single point.', check:s=>s.t !== null && s.t < 0 ? true : now(),
        hint:'The pink curve has two branches. Which two roots meet on the other one?', why:'The first two roots have met. This is a node too: over $\\mathbb C$ two branches cross here, but their slopes are not real.' },
      { goal:'Make a cusp.', check:s=>s.t === 0 ? true : now(),
        hint:'All three roots have to meet.', why:'The roots add up to $0$, so a triple root must be $0$, and $a=b=0$: the curve is $y^2=x^3$.' },
      { goal:'Make a curve with two pieces and $a\\gt 0$.', impossible:true, check:s=>s.a <= 0 ? '$a=' + n2(s.a) + '$ is not positive.' : s.D > 0 ? true : now(),
        why:'For $a\\gt 0$ the cubic $x^3+ax+b$ only increases, so it has one real root. In the formula, $4a^3+27b^2\\gt 0$ makes $\\Delta\\lt 0$.' }
    ]
  });
  const update = r => { settle(r); goals.update(); draw(); };
  let held = false;
  function to(e){
    const p = new DOMPoint(e.clientX,e.clientY).matrixTransform(ab.getScreenCTM().inverse());
    raw = [clamp(A[0] + (p.x - 20)*(A[1] - A[0])/300, A), clamp(B[0] + (320 - p.y)*(B[1] - B[0])/300, B)]; update(0.12);
  }
  ab.style.touchAction = 'none'; ab.style.cursor = 'grab';
  ab.addEventListener('pointerdown', e=>{ held = true; ab.setPointerCapture(e.pointerId); to(e); });
  ab.addEventListener('pointermove', e=>{ if(held) to(e); });
  for(const n of ['pointerup','pointercancel']) ab.addEventListener(n, ()=>{ held = false; });
  ab.setAttribute('tabindex',0); ab.setAttribute('role','application'); ab.setAttribute('aria-label','coefficients a and b; arrow keys move the point');
  ab.addEventListener('keydown', e=>{
    const m = {ArrowLeft:[-1,0],ArrowRight:[1,0],ArrowUp:[0,1],ArrowDown:[0,-1]}[e.key]; if(!m) return;
    e.preventDefault();
    raw = [clamp(Math.round(10*(raw[0] + 0.1*m[0]))/10, A), clamp(Math.round(10*(raw[1] + 0.1*m[1]))/10, B)]; update(0.06);
  });
  draw();
})();`;

export function renderScript(params) {
  const body = SCRIPT.replaceAll('__ID__', params.widgetId).replace('__A__', String(params.a)).replace('__B__', String(params.b));
  return `<script>\n${body}\n</script>`;
}
