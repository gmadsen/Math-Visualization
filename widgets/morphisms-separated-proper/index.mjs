// morphisms-separated-proper widget — bespoke semantic registry entry.
//
//   renderMarkup(params)  -> <div class="widget" id="..."> ... </div>
//   renderScript(params)  -> <script> ... </script>
//
// Pure functions of params. The valuative criterion as contrasting cases: one
// arc, x = t or x = 1/t, drawn on the real points of A^1, P^1 and the line with
// two origins, all three on the same circle so that only the added or missing
// points differ. The reader predicts where the arc has exactly one limit
// (MVTeach.commit); the limits are computed from the points each space has.

import { escapeHtml } from '../_shared/escape.mjs';

export function renderMarkup(params) {
  const { widgetId: w, title, hint } = params;
  const hintHtml = hint ? `<div class="hint">${escapeHtml(hint)}</div>` : '';
  return `<div class="widget" id="${w}">
  <div class="hd"><div class="ttl">${escapeHtml(title)}</div>${hintHtml}</div>
  <div class="row" id="${w}-btns" role="group" aria-label="arc">
    <button type="button" data-k="t" aria-pressed="true" class="active">arc $x = t$</button>
    <button type="button" data-k="inv" aria-pressed="false">arc $x = 1/t$</button>
    <label for="${w}-t">$t$</label>
    <input type="range" id="${w}-t" min="0" max="100" value="100" step="1">
    <span class="pill" id="${w}-tv"></span>
  </div>
  <svg id="${w}-svg" viewBox="0 0 720 290" width="720" height="290"><title>The real points of the affine line, the projective line and the line with two origins, each drawn on a circle, with a point moving along an arc as t tends to 0</title></svg>
  <div id="${w}-teach"></div>
</div>`;
}

export function renderScript(params) {
  const { widgetId: w } = params;
  return `<script>
/* morphisms-separated-proper widget: ${w} */
(function(){
  const svg=$('#${w}-svg'), st=$('#${w}-t'), tv=$('#${w}-tv'), btns=$('#${w}-btns');
  // Each space: its points over x = 0 and over x = \\u221e. x sits on the circle at angle 2 atan x from the bottom.
  const SPACES=[
    {name:'affine line \\ud835\\udd38\\u00b9', zero:['0'], inf:[]},
    {name:'projective line \\u2119\\u00b9', zero:['0'], inf:['\\u221e']},
    {name:'line with two origins', zero:['0\\u2097','0\\u1d63'], inf:[]}
  ];
  const R=82, CY=135;
  let arc='t';
  const limits=s=>arc==='t'?s.zero:s.inf;
  const one=()=>SPACES.map((s,i)=>limits(s).length===1?i:-1).filter(i=>i>=0).join();
  const layer=SVG('g',{}); svg.appendChild(layer);
  function text(x,y,s,o){ const e=SVG('text',Object.assign({x,y,'text-anchor':'middle','font-size':13,fill:'var(--ink)'},o)); e.textContent=s; layer.appendChild(e); }
  function draw(){
    layer.innerHTML='';
    const t=Math.pow(10,-2*(1-st.value/100)), x=arc==='t'?t:1/t, th=2*Math.atan(x);
    tv.textContent='t = '+t.toFixed(t<0.1?3:2);
    SPACES.forEach((s,i)=>{
      const cx=125+235*i;
      text(cx,22,s.name,{'font-size':14,'font-weight':600});
      layer.appendChild(SVG('circle',{cx,cy:CY,r:R,fill:'none',stroke:'var(--cyan)','stroke-width':2}));
      const shown=quiz&&quiz.revealed, L=limits(s);
      const spot=(px,py,lab,isLim,tx,ty,anchor)=>{
        layer.appendChild(SVG('circle',{cx:px,cy:py,r:5.5,fill:'var(--ink)',stroke:'var(--panel)','stroke-width':1.5}));
        if(isLim&&shown) layer.appendChild(SVG('circle',{cx:px,cy:py,r:10.5,fill:'none',stroke:'var(--green)','stroke-width':2.6}));
        text(tx,ty,lab,{'text-anchor':anchor});
      };
      // over infinity, at the top
      if(s.inf.length) spot(cx,CY-R,s.inf[0],arc==='inv',cx-18,CY-R+22,'end');
      else { layer.appendChild(SVG('circle',{cx,cy:CY-R,r:6,fill:'var(--panel)',stroke:'var(--mute)','stroke-width':1.8,'stroke-dasharray':'3 2'}));
        text(cx-10,CY-R+24,'no point here',{'font-size':12,fill:'var(--mute)'}); }
      // over 0, at the bottom
      if(s.zero.length===1) spot(cx,CY+R,s.zero[0],arc==='t',cx-16,CY+R-10,'end');
      else { layer.appendChild(SVG('circle',{cx,cy:CY+R,r:7,fill:'var(--panel)',stroke:'none'}));
        spot(cx,CY+R-11,s.zero[0],arc==='t',cx-17,CY+R-15,'end'); spot(cx,CY+R+13,s.zero[1],arc==='t',cx-17,CY+R+20,'end'); }
      layer.appendChild(SVG('circle',{cx:cx+R*Math.sin(th),cy:CY+R*Math.cos(th),r:6.5,fill:'var(--yellow)',stroke:'var(--panel)','stroke-width':1.5}));
      if(shown) text(cx,268,L.length===0?'no limit':L.length===1?'one limit':'two limits',{'font-weight':600,fill:L.length===1?'var(--green)':'var(--pink)'});
    });
  }
  let quiz=null;
  quiz=MVTeach.commit($('#${w}-teach'),{
    prompt:'As $t\\\\to 0$, in which of these spaces does the yellow point have <em>exactly one</em> limit?',
    options:[{value:'0,1,2',label:'all three'},{value:'0,1',label:'$\\\\mathbb{A}^1$ and $\\\\mathbb{P}^1$'},{value:'1',label:'$\\\\mathbb{P}^1$ only'},{value:'',label:'none of them'}],
    answer:one,
    explain:()=>arc==='t'
      ?'On the line with two origins every neighbourhood of either origin contains the point once $t$ is small, so both are limits.'
      :'The coordinate $1/t$ grows without bound. Only $\\\\mathbb{P}^1$ has a point at infinity to receive it.',
    onReveal:draw, onHide:draw
  });
  st.addEventListener('input',draw);
  btns.addEventListener('click',e=>{ const b=e.target.closest('button'); if(!b||b.dataset.k===arc) return; arc=b.dataset.k;
    btns.querySelectorAll('button').forEach(x=>{ x.classList.toggle('active',x===b); x.setAttribute('aria-pressed',x===b?'true':'false'); });
    quiz.reset(); draw(); });
  draw();
})();
</script>`;
}
