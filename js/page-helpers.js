// ABOUTME: Top-of-body helpers every topic page shares: $ / $$ query shortcuts, SVG element
// ABOUTME: construction, and arrow/node drawing. Loaded synchronously before any widget script.
const $ = (s,r=document)=>r.querySelector(s);
const $$ = (s,r=document)=>[...r.querySelectorAll(s)];
const SVG = (tag,attrs={})=>{
  const e = document.createElementNS('http://www.w3.org/2000/svg',tag);
  for(const[k,v] of Object.entries(attrs)) e.setAttribute(k,v);
  return e;
};
// draw an arrow marker def once per svg (idempotent)
function ensureArrow(svg, id, color){
  let defs = svg.querySelector('defs');
  if(!defs){ defs = SVG('defs'); svg.appendChild(defs); }
  if(defs.querySelector('#'+id)) return;
  const mk = SVG('marker',{id,viewBox:'0 0 10 10',refX:9,refY:5,markerWidth:6,markerHeight:6,orient:'auto'});
  mk.appendChild(SVG('path',{d:'M0,0 L10,5 L0,10 z',fill:color}));
  defs.appendChild(mk);
}
// curved arrow between two pixel points, with optional label
function drawArrow(svg, p1, p2, opts={}){
  const {color='var(--ink)', curve=0, label=null, labelSide=1, markerId='arr-default', dash=null, width=1.5} = opts;
  ensureArrow(svg, markerId, color);
  const [x1,y1]=p1, [x2,y2]=p2;
  const dx=x2-x1, dy=y2-y1;
  const L = Math.hypot(dx,dy) || 1;
  const ux=dx/L, uy=dy/L;
  // shorten endpoints
  const pad1 = opts.pad1 ?? 14, pad2 = opts.pad2 ?? 16;
  const ax=x1+ux*pad1, ay=y1+uy*pad1;
  const bx=x2-ux*pad2, by=y2-uy*pad2;
  const mx=(ax+bx)/2 - uy*curve, my=(ay+by)/2 + ux*curve;
  const path = SVG('path',{
    d:`M${ax} ${ay} Q ${mx} ${my} ${bx} ${by}`,
    fill:'none', stroke:color, 'stroke-width':width,
    'marker-end':`url(#${markerId})`
  });
  if(dash) path.setAttribute('stroke-dasharray', dash);
  svg.appendChild(path);
  if(label){
    const t = SVG('text',{x:mx + (labelSide? -uy*8 : uy*8), y:my + (labelSide? ux*8 : -ux*8) + 4,
      'text-anchor':'middle','font-size':12, fill:color, 'font-style':'italic'});
    t.textContent = label;
    svg.appendChild(t);
  }
  return path;
}
// Set el's HTML and typeset the $…$ maths in it with the page's KaTeX setup —
// for readouts and labels a widget rewrites after load. A widget's first
// render runs while the page is still parsing, before the deferred KaTeX
// scripts arrive; then the TeX is left in place and the template's page-wide
// render pass (scripts/lib/topic-shell.mjs, katexLoader) typesets it. Keep the
// delimiters and options in step with that pass.
function setMathHTML(el, html){
  el.innerHTML = html;
  if(typeof renderMathInElement !== 'function') return;
  renderMathInElement(el, {
    delimiters:[
      {left:'$$',right:'$$',display:true},
      {left:'$',right:'$',display:false},
      {left:'\\(',right:'\\)',display:false},
      {left:'\\[',right:'\\]',display:true}
    ],
    throwOnError:false,
    strict:(c)=>c==='unicodeTextInMathMode'?'ignore':'warn',
    macros:window.MVKatexMacros
  });
}
function drawNode(svg, x, y, label, opts={}){
  const {r=18, fill='var(--panel2)', stroke='var(--blue)', textColor='var(--ink)', fontSize=14} = opts;
  svg.appendChild(SVG('circle',{cx:x,cy:y,r,fill,stroke,'stroke-width':1.5}));
  const t = SVG('text',{x,y:y+fontSize*0.35,'text-anchor':'middle','font-size':fontSize,fill:textColor,'font-weight':600});
  t.textContent = label;
  svg.appendChild(t);
}
// Call once on an <svg> the reader drags things in. A touch anywhere in it never
// scrolls the page; a finger that lands within TOUCH_REACH px of a handle (a shape
// whose own style has a grab or resize cursor) takes it, since on a phone a handle
// is only a few px across; and the drag stays with the svg when a redraw replaces
// the pressed shape. Listen for pointer events, and end a drag on pointercancel too.
function dragSurface(svg){
  const TOUCH_REACH = 24;
  svg.style.touchAction = 'none';
  svg.style.userSelect = svg.style.webkitUserSelect = 'none';   // a drag over labels, or a long press, selects nothing
  svg.addEventListener('pointerdown', e => {
    if(e.pointerType === 'mouse' || !e.isPrimary || !e.isTrusted) return;
    svg.setPointerCapture(e.pointerId);
    let best = null, least = TOUCH_REACH;
    for(const h of $$('[style*="grab"], [style*="resize"]', svg)){
      if(h.contains(e.target)) return;   // on a handle: its own press will do
      const r = h.getBoundingClientRect(), x = r.x + r.width/2, y = r.y + r.height/2;
      const d = Math.hypot(e.clientX - x, e.clientY - y);
      if(d <= least){ least = d; best = {h, x, y}; }
    }
    if(!best) return;
    // Pressed again at the handle's centre in place of this press, so listeners on it and on the svg both find it.
    e.stopImmediatePropagation();
    best.h.dispatchEvent(new PointerEvent('pointerdown', {
      bubbles:true, cancelable:true, pointerId:e.pointerId, pointerType:e.pointerType, isPrimary:true,
      button:0, buttons:1, clientX:best.x, clientY:best.y }));
  });
}
