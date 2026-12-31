// galois-representations-semisimplification widget — bespoke semantic registry entry.
//
//   renderMarkup(params)  -> <div class="widget" id="..."> ... </div>
//   renderScript(params)  -> <script> ... </script>
//
// Pure functions of params. A 2x2 upper-triangular rho(Frob_p) = [[a,b],[0,a]]
// with a REPEATED eigenvalue: a non-scalar Jordan block (b != 0) is reducible
// (fixes <e1>) but genuinely NOT semisimple -- <e1> is its only invariant line,
// so there is no invariant complement. Semisimple iff b = 0 (then rho = a*I).
// Trace 2a and det a^2 are independent of b, so Frobenius traces see only the
// semisimplification diag(a, a).
//
// Layout: a small plane picture (SVG, Unicode labels) beside an HTML panel
// whose matrices and trace/det are typeset by KaTeX through the page-global
// setMathHTML. The explanation lives in the section prose; the readout only
// states what is true at the current b.

import { escapeHtml } from '../_shared/escape.mjs';

export function renderMarkup(params) {
  const { widgetId, title, hint } = params;
  const hintHtml = hint ? `<div class="hint">${escapeHtml(hint)}</div>` : '';
  return (
    `<div class="widget" id="${widgetId}">\n` +
    `  <div class="hd"><div class="ttl">${escapeHtml(title)}</div>${hintHtml}</div>\n` +
    `  <div class="row">\n` +
    `    <label for="${widgetId}-b">extension class $b$ (off-diagonal)</label>\n` +
    `    <input type="range" id="${widgetId}-b" min="-4" max="4" value="2" step="0.1">\n` +
    `    <span class="pill" id="${widgetId}-bv">b = …</span>\n` +
    `  </div>\n` +
    `  <div class="ss-grid">\n` +
    `    <svg id="${widgetId}-svg" viewBox="0 0 300 250" width="300" height="250" role="img" aria-label="The plane with basis e1, e2: rho fixes the line spanned by e1 and sends e2 to b e1 + e2"><title>The action of rho(Frob_p) = [[1, b], [0, 1]] on the plane: e1 is fixed, e2 goes to b e1 + e2, so the span of e1 is invariant for every b and, when b is nonzero, it is the only invariant line</title></svg>\n` +
    `    <div class="ss-panel" id="${widgetId}-panel">\n` +
    `      <div id="${widgetId}-mat"></div>\n` +
    `      <div id="${widgetId}-trace" class="ss-fixed"></div>\n` +
    `      <div id="${widgetId}-ss"></div>\n` +
    `    </div>\n` +
    `  </div>\n` +
    `  <div class="readout" id="${widgetId}-out"></div>\n` +
    `</div>`
  );
}

// The client script is written as a raw template so it reads as the JS the
// browser runs: a TeX backslash is doubled once, for the client's own string
// literals, and nothing else is escaped.
export function renderScript(params) {
  const { widgetId } = params;
  return String.raw`<script>
/* galois-representations-semisimplification widget: ${widgetId} */
(function(){
  var svg=document.getElementById('${widgetId}-svg'), out=document.getElementById('${widgetId}-out');
  var sb=document.getElementById('${widgetId}-b'), bv=document.getElementById('${widgetId}-bv');
  var mat=document.getElementById('${widgetId}-mat'), tr=document.getElementById('${widgetId}-trace');
  var ssEl=document.getElementById('${widgetId}-ss');
  if(!svg||!out||!sb||!bv||!mat||!tr||!ssEl) return;
  var NS='http://www.w3.org/2000/svg';
  function mk(tag,attrs,text){ var e=document.createElementNS(NS,tag); for(var k in attrs){ e.setAttribute(k,attrs[k]); } if(text!=null) e.textContent=text; return e; }
  function txt(x,y,s,opt){ opt=opt||{}; var t=mk('text',{x:x,y:y,'text-anchor':opt.anchor||'start','font-size':opt.size||14,fill:opt.fill||'var(--ink)'},s); if(opt.halo) t.setAttribute('class','halo'); svg.appendChild(t); }
  var A=1;                  // the single repeated eigenvalue: trace 2, det 1
  var CX=150, CY=120, U=32; // plane for the basis-vector action
  function fmt(b){ return (b<0?'-':'')+Math.abs(b).toFixed(1); }
  function draw(){
    while(svg.firstChild) svg.removeChild(svg.firstChild);
    var b=parseFloat(sb.value); if(!isFinite(b)) b=0;
    var bs=(b<0?'−':'')+Math.abs(b).toFixed(1);
    bv.textContent='b = '+bs; sb.setAttribute('aria-valuetext','b = '+bs);
    var ss=(Math.abs(b)<1e-9);
    // plane: axes, the invariant line, e1 and its image, e2 and its image
    svg.appendChild(mk('line',{x1:CX-4.4*U,y1:CY,x2:CX+4.4*U,y2:CY,stroke:'var(--green)','stroke-width':3,'stroke-opacity':0.5}));
    svg.appendChild(mk('line',{x1:CX,y1:CY-3*U,x2:CX,y2:CY+0.8*U,stroke:'var(--line)','stroke-width':1}));
    txt(CX, CY+60, '⟨e₁⟩ is invariant for every b', {anchor:'middle', size:14, fill:'var(--green)'});
    var defs=mk('defs',{}); var m=mk('marker',{id:'${widgetId}-ar',viewBox:'0 0 10 10',refX:8,refY:5,markerWidth:6,markerHeight:6,orient:'auto'}); m.appendChild(mk('path',{d:'M0 0 L10 5 L0 10 z',fill:'var(--ink)'})); defs.appendChild(m); svg.appendChild(defs);
    function vec(vx,vy,col,lab,lx,ly){ var x2=CX+vx*U, y2=CY-vy*U; svg.appendChild(mk('line',{x1:CX,y1:CY,x2:x2,y2:y2,stroke:col,'stroke-width':2.5,'marker-end':'url(#${widgetId}-ar)'})); txt(lx, ly, lab, {anchor:'middle', size:14, fill:col, halo:true}); }
    vec(A,0,'var(--cyan)','ρ(e₁) = e₁', CX+U, CY+24);
    vec(b,A,'var(--pink)', ss ? 'ρ(e₂) = e₂' : 'ρ(e₂) = '+bs+'e₁ + e₂', Math.max(75,Math.min(225,CX+b*U)), CY-A*U-12);
    txt(CX, CY+90, ss ? 'every line is invariant' : '⟨e₁⟩ is the only invariant line', {anchor:'middle', size:14, fill: ss?'var(--green)':'var(--pink)'});
    // panel: the matrix (changes), trace and det (do not), the semisimplification
    setMathHTML(mat, '$\\rho(\\mathrm{Frob}_p) = \\begin{pmatrix} a & b \\\\ 0 & a \\end{pmatrix} = \\begin{pmatrix} '+A+' & '+fmt(b)+' \\\\ 0 & '+A+' \\end{pmatrix}$');
    setMathHTML(tr, '$\\operatorname{tr} = 2a = '+(2*A)+',\\quad \\det = a^2 = '+(A*A)+'$');
    setMathHTML(ssEl, '$\\rho^{\\mathrm{ss}} = \\begin{pmatrix} '+A+' & 0 \\\\ 0 & '+A+' \\end{pmatrix}$');
    setMathHTML(out, ss
      ? '$b = 0$: $\\rho(\\mathrm{Frob}_p)$ is the scalar $I$, so it is semisimple and equals $\\rho^{\\mathrm{ss}}$. Trace $'+(2*A)+'$, determinant $'+(A*A)+'$.'
      : '$b = '+fmt(b)+'$: a Jordan block, reducible but not semisimple. Trace $'+(2*A)+'$ and determinant $'+(A*A)+'$ are the same as at $b = 0$.');
  }
  sb.addEventListener('input', draw);
  draw();
})();
</script>`;
}
