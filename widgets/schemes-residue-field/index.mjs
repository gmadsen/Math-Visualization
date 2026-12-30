// schemes-residue-field widget: the values of a quadratic f ∈ ℤ[x] at points of Spec ℤ[x], on schemes.
//
//   renderMarkup(params)  -> <div class="widget" id="..."> ... </div>
//   renderScript(params)  -> <script> ... </script>
//
// One column for each prime p = 2, 3, 5: its dots are the points (p, x − a), with κ = 𝔽_p, and its head is
// the point (p), with κ = 𝔽_p(x). The point (0), with κ = ℚ(x), spans the top. The reader sets f and is asked to
// make it vanish at chosen points; the last goal fails because a nonzero quadratic mod 3 has at most two roots.

import { escapeHtml } from '../_shared/escape.mjs';

export function renderMarkup(params) {
  const { widgetId: id, title, hint } = params;
  const slider = (name, label, value) => `<span style="display:inline-flex;align-items:center;gap:.5rem;flex:1 1 210px"><label for="${id}-${name}">${label}</label><input type="range" id="${id}-${name}" min="-10" max="10" step="1" value="${value}" style="flex:1 1 90px;min-width:80px"></span>`;
  return (
    `<div class="widget" id="${id}">\n` +
    `<div class="hd"><div class="ttl">${escapeHtml(title)}</div><div class="hint">${escapeHtml(hint)}</div></div>\n` +
    `<div class="row"><span id="${id}-f" style="flex:1 1 100%"></span>${slider('a', 'coefficient of $x^2$', 1)}${slider('b', 'coefficient of $x$', 0)}${slider('c', 'constant term', 1)}</div>\n` +
    `<svg id="${id}-svg" viewBox="0 0 340 312" width="400" height="367" role="group"><title>Points of Spec ℤ[x] over the primes 2, 3 and 5, each with the value of f there</title></svg>\n` +
    `<div class="readout" id="${id}-out" aria-live="polite"></div>\n` +
    `<div id="${id}-teach"></div>\n` +
    `</div>`
  );
}

const SCRIPT = String.raw`(function(){
  const svg = $('#__ID__-svg'), out = $('#__ID__-out'), shown = $('#__ID__-f'), inputs = ['#__ID__-a','#__ID__-b','#__ID__-c'].map(q => $(q));
  const PRIMES = [2,3,5], md = (v,p) => ((v % p) + p) % p, SUBS = '₀₁₂₃₄₅₆₇₈₉';
  let f = [1,0,1];
  // f as a polynomial, in TeX or (plain) for the figure
  function poly(c, plain){
    let s = '';
    c.forEach((k,i) => { if(!k) return; const x = ['x' + (plain ? '²' : '^2'),'x',''][i], n = Math.abs(k); s += (k < 0 ? (plain ? '−' : '-') : s ? '+' : '') + (n === 1 && x ? '' : n) + x; });
    return s || '0';
  }
  const mod = p => f.map(k => md(k,p)), at = (p,a) => md(f[0]*a*a + f[1]*a + f[2], p), zeroAt = p => mod(p).every(k => k === 0);
  // Columns of points: (0) alone, then for each p its points (p, x − a) from a = 0 up, with (p) last, at the head.
  const COLS = [[{ x:190, y:20, w:140 }]].concat(PRIMES.map((p,i) => [...Array(p).keys()].map(a => ({ p, a, x:100 + 90*i, y:264 - 30*a })).concat([{ p, x:100 + 90*i, y:94, w:80 }])));
  let sel = [1,1];
  const ideal = q => q.p === undefined ? '(0)' : q.a === undefined ? '(' + q.p + ')' : '(' + q.p + ',\\,x' + (q.a ? '-' + q.a : '') + ')';
  function draw(focus){
    svg.querySelectorAll(':scope > :not(title)').forEach(n => n.remove());
    const text = (host,x,y,t,o) => { const e = SVG('text',{x,y,'font-size':13,'text-anchor':'middle',...o}); e.textContent = t; host.appendChild(e); };
    PRIMES.forEach((p,i) => {
      const x = 100 + 90*i;
      svg.appendChild(SVG('line',{x1:x,y1:106,x2:x,y2:264,stroke:'var(--line)','stroke-width':2}));
      text(svg,x,74,'(' + p + ')',{'font-weight':700}); text(svg,x,300,'κ = 𝔽' + SUBS[p],{fill:'var(--mute)'});
    });
    text(svg,100,25,'(0)',{'font-weight':700}); text(svg,300,25,'κ = ℚ(x)',{fill:'var(--mute)'});
    for(let a = 0; a < 5; a++) text(svg,34,268 - 30*a,'x = ' + a,{'font-size':12,fill:'var(--mute)'});
    COLS.forEach((col,i) => col.forEach((q,j) => {
      const on = sel[0] === i && sel[1] === j, dot = q.a !== undefined;
      const value = dot ? String(at(q.p,q.a)) : poly(q.p ? mod(q.p) : f, true), zero = value === '0', w = q.w || 24;
      const g = SVG('g',{role:'button',tabindex:on ? 0 : -1,'aria-pressed':String(on),'aria-label':(dot ? 'the point (' + q.p + ', x − ' + q.a + ')' : q.p ? 'the point (' + q.p + ')' : 'the point (0)') + ', value ' + value,style:'cursor:pointer'});
      g.appendChild(SVG('rect',{x:q.x - w/2,y:q.y - 12,width:w,height:24,rx:12,fill:zero ? 'var(--yellow)' : 'var(--panel2)',stroke:on ? 'var(--ink)' : zero ? 'var(--yellow)' : 'var(--cyan)','stroke-width':on ? 3 : 1.5}));
      text(g,q.x,q.y + 4.5,value,{'font-size':value.length > 9 && q.p ? 12 : 13,fill:zero ? 'var(--on-accent)' : 'var(--ink)'});
      g.addEventListener('click',() => { sel = [i,j]; draw(true); });
      svg.appendChild(g);
      if(on && focus) g.focus({ preventScroll:true });
    }));
    setMathHTML(shown,'$f=' + poly(f) + '$');
    const q = COLS[sel[0]][sel[1]];
    setMathHTML(out,q.p === undefined ? 'At $(0)$ nothing is set to $0$: $\\kappa=\\mathbb{Q}(x)$, and the value is $f=' + poly(f) + '$ itself.'
      : q.a === undefined ? 'At $(' + q.p + ')$ only $' + q.p + '$ is set to $0$: $\\kappa=\\mathbb{F}_' + q.p + '(x)$, and the value is $' + poly(mod(q.p)) + '$.'
      : 'At $' + ideal(q) + '$ both $' + q.p + '=0$ and $x=' + q.a + '$: $\\kappa=\\mathbb{F}_' + q.p + '$, and the value is $' + at(q.p,q.a) + '$.');
  }
  svg.addEventListener('keydown',e => {
    const d = { ArrowLeft:[-1,0], ArrowRight:[1,0], ArrowUp:[0,1], ArrowDown:[0,-1] }[e.key];
    if(!d) return;
    e.preventDefault();
    const i = Math.max(0,Math.min(COLS.length - 1,sel[0] + d[0]));
    sel = [i,Math.max(0,Math.min(COLS[i].length - 1,sel[1] + d[1]))]; draw(true);
  });
  // true when f vanishes at every point (p, x − a) of the column but not at (p)
  function dotsOnly(p){
    for(let a = 0; a < p; a++) if(at(p,a)) return 'at $' + ideal({ p, a }) + '$ the value is $' + at(p,a) + '$.';
    return zeroAt(p) ? '$f$ vanishes at $(' + p + ')$ too.' : true;
  }
  const goals = MVTeach.targets('#__ID__-teach',{
    state:() => f,
    targets:[
      { goal:'Make $f$ vanish at $(5)$, but not at $(0)$.', check:() => !zeroAt(5) ? 'at $(5)$ the value is $' + poly(mod(5)) + '$.' : f.some(k => k) ? true : '$f=0$ vanishes everywhere.',
        hint:'Its value there is $f$ with the coefficients read mod $5$.', why:'Now $f$ lies in the ideal $(5)$, so it lies in every $(5,\\,x-a)$ as well, and the whole column vanishes with it.' },
      { goal:'Make $f$ vanish at both dots of the column of $2$, but not at $(2)$.', check:() => dotsOnly(2),
        hint:'Which quadratic has both $0$ and $1$ as roots?', why:'Mod $2$ this is $x^2+x$: zero at every element of $\\mathbb{F}_2$, yet not the zero polynomial. The point $(2)$ sees that. So does $(2,\\,x^2+x+1)$, which is not drawn: there $\\kappa=\\mathbb{F}_4$ and $f=1$.' },
      { goal:'Do the same in the column of $3$.', impossible:true, check:() => dotsOnly(3),
        why:'A quadratic that is not zero mod $3$ has at most two roots in the field $\\mathbb{F}_3$. Three zeros force $f\\in(3)$. The cubic $x^3-x$ could do it.' }
    ]
  });
  inputs.forEach((s,i) => { s.value = f[i]; s.addEventListener('input',() => { f = f.slice(); f[i] = +s.value; draw(); goals.update(); }); });
  draw();
})();`;

export function renderScript(params) {
  return `<script>\n/* schemes-residue-field widget: ${params.widgetId} */\n${SCRIPT.replaceAll('__ID__', params.widgetId)}\n</script>`;
}
