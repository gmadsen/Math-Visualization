// draggable-points-2d widget — shared registry renderer for direct-manipulation
// (drag-a-handle) interactions.
//
//   renderMarkup(params)  -> <div class="widget" id="..."> ... </div>
//   renderScript(params)  -> <script> ... </script>
//
// The renderer supplies the drag engine: it creates a handle circle per point,
// wires pointer-capture drag and arrow-key moves with viewBox/per-point clamping,
// names each handle and its value for a screen reader, keeps the handles
// in a top layer, and exposes a base group `G` plus the live `pts` array to the
// author's `draw()` (defined in params.bodyScript). The author writes only the
// math + redraw, never the drag plumbing. Coordinates are SVG/pixel coords.
//
// A non-HTML frontend can ignore renderScript and drive its own handles from
// params.points (validated against ./schema.json).

export function renderMarkup(params) {
  const { widgetId, svgId, outputId, title, hint, viewBox, svgWidth, svgHeight } = params;
  const svgTitle = params.svgTitle || title;
  const outputInitial = params.outputInitial != null ? params.outputInitial : '&nbsp;';
  const hintHtml = hint ? `<div class="hint">${hint}</div>` : '';
  const movable = params.points.some((p) => !(p.lockX && p.lockY));
  return (
    `<div class="widget" id="${widgetId}">\n` +
    `  <div class="hd"><div class="ttl">${title}</div>${hintHtml}</div>\n` +
    `  <svg id="${svgId}" viewBox="${viewBox}" width="${svgWidth}" height="${svgHeight}" style="touch-action:none"><title>${svgTitle}</title></svg>\n` +
    (movable
      ? `  <p class="drag-keys" id="${svgId}-keys">Keyboard: Tab to a point and move it with the arrow keys, more finely with Shift. Tab goes on to the next point, then out of the figure.</p>\n`
      : '') +
    `  <div class="readout" id="${outputId}">${outputInitial}</div>\n` +
    `</div>`
  );
}

export function renderScript(params) {
  const { svgId, outputId, points, bodyScript } = params;
  const ptsJson = JSON.stringify(points);
  return (
    `<script>\n` +
    `(function(){\n` +
    `  const svg=$('#${svgId}'), out=$('#${outputId}');\n` +
    `  const G=SVG('g'); svg.appendChild(G);\n` +
    `  const pts=${ptsJson};\n` +
    `  pts.byId={}; for(const p of pts) pts.byId[p.id]=p;\n` +
    `  // ---- author draw() (reads pts, clears+fills G, writes out) ----\n` +
    bodyScript + `\n` +
    `  // ---- drag engine (supplied by draggable-points-2d) ----\n` +
    `  const HL=SVG('g'); svg.appendChild(HL);\n` +
    `  const _vb=(svg.getAttribute('viewBox')||'0 0 640 400').split(/\\s+/).map(Number);\n` +
    `  const vb={x:_vb[0],y:_vb[1],width:_vb[2],height:_vb[3]};\n` +
    `  function bounds(p){ const r=p.r||7; return {\n` +
    `    x0:(p.minX!=null?p.minX:vb.x+r), x1:(p.maxX!=null?p.maxX:vb.x+vb.width-r),\n` +
    `    y0:(p.minY!=null?p.minY:vb.y+r), y1:(p.maxY!=null?p.maxY:vb.y+vb.height-r) }; }\n` +
    `  function clampPt(p){ const b=bounds(p);\n` +
    `    if(!p.lockX) p.x=Math.max(b.x0,Math.min(b.x1,p.x));\n` +
    `    if(!p.lockY) p.y=Math.max(b.y0,Math.min(b.y1,p.y));\n` +
    `  }\n` +
    `  // What a screen reader says: the author's pointValue(p) if there is one, else the place in the picture.\n` +
    `  const across=function(x){ return Math.round(x-vb.x); }, up=function(y){ return Math.round(vb.y+vb.height-y); };\n` +
    `  function valueText(p){ if(typeof pointValue==='function') return pointValue(p);\n` +
    `    return [p.lockX?'':across(p.x)+' across', p.lockY?'':up(p.y)+' up'].filter(Boolean).join(', '); }\n` +
    `  function say(h,p){ h.setAttribute('aria-valuenow',p.lockX?up(p.y):across(p.x)); h.setAttribute('aria-valuetext',valueText(p)); }\n` +
    `  // Arrow keys: a point free on both axes goes the way the arrow points; one that keeps to a line goes\n` +
    `  // forward on Right and Up, back on Left and Down, as a slider does, and to its ends on Home and End.\n` +
    `  function onKey(ev,p){ if(ev.ctrlKey||ev.altKey||ev.metaKey) return;\n` +
    `    const b=bounds(p), dir={ArrowRight:[1,0],ArrowLeft:[-1,0],ArrowUp:[0,-1],ArrowDown:[0,1]}[ev.key];\n` +
    `    if(dir){ const s=ev.shiftKey?1:5, fwd=(dir[0]-dir[1])*s;\n` +
    `      if(p.lockX) p.y-=fwd; else if(p.lockY) p.x+=fwd; else { p.x+=dir[0]*s; p.y+=dir[1]*s; } }\n` +
    `    else if((ev.key==='Home'||ev.key==='End')&&(p.lockX||p.lockY)){ const end=ev.key==='End';\n` +
    `      if(p.lockX) p.y=end?b.y0:b.y1; else p.x=end?b.x1:b.x0; }\n` +
    `    else return;\n` +
    `    ev.preventDefault(); clampPt(p); render(); }\n` +
    `  const handles=[]; let drag=null, dragId=null;\n` +
    `  function toSvg(ev){ const q=svg.createSVGPoint(); q.x=ev.clientX; q.y=ev.clientY; return q.matrixTransform(svg.getScreenCTM().inverse()); }\n` +
    `  pts.forEach(function(p,i){ const r=p.r||7;\n` +
    `    const h=SVG('circle',{cx:p.x,cy:p.y,r:r,fill:(p.color||'var(--cyan)'),stroke:'var(--bg)','stroke-width':1.5});\n` +
    `    // A point locked on both axes is a fixed marker, not a handle: no grab cursor, no drag.\n` +
    `    const pinned=p.lockX&&p.lockY;\n` +
    `    let ring=null;\n` +
    `    if(!pinned){ h.style.cursor='grab'; const b=bounds(p);\n` +
    `      const a={'class':'drag-handle',tabindex:0,role:'slider','aria-roledescription':'movable point','aria-label':p.name||p.label||'Point '+(i+1),'aria-describedby':'${svgId}-keys',\n` +
    `        'aria-orientation':p.lockX?'vertical':'horizontal','aria-valuemin':p.lockX?up(b.y1):across(b.x0),'aria-valuemax':p.lockX?up(b.y0):across(b.x1)};\n` +
    `      for(const k in a) h.setAttribute(k,a[k]);\n` +
    `      h.addEventListener('keydown',function(ev){ onKey(ev,p); }); }\n` +
    `    HL.appendChild(h);\n` +
    `    if(!pinned){ ring=SVG('circle',{'class':'drag-ring',fill:'none',cx:p.x,cy:p.y,r:r+4}); HL.appendChild(ring); }\n` +
    `    let lab=null; if(p.label){ lab=SVG('text',{x:p.x+r+5,y:p.y-r-3,'font-size':12,fill:(p.color||'var(--cyan)')}); lab.textContent=p.label; HL.appendChild(lab); }\n` +
    `    handles.push({h:h,ring:ring,lab:lab,p:p,r:r});\n` +
    `    // The press takes focus, so the arrow keys carry on from the drag. Capture on persistent svg so iPadOS Safari keeps tracking.\n` +
    `    if(!pinned) h.addEventListener('pointerdown',function(ev){ if(ev.isPrimary===false) return; ev.preventDefault(); h.focus({preventScroll:true}); drag=p; dragId=ev.pointerId!=null?ev.pointerId:null; h.style.cursor='grabbing'; if(ev.pointerId!=null) try{svg.setPointerCapture(ev.pointerId);}catch(e){} });\n` +
    `  });\n` +
    `  window.addEventListener('pointermove',function(ev){ if(!drag) return; if(dragId!=null&&ev.pointerId!=null&&ev.pointerId!==dragId) return; const q=toSvg(ev); if(!drag.lockX)drag.x=q.x; if(!drag.lockY)drag.y=q.y; clampPt(drag); render(); });\n` +
    // A touch drag the browser takes over (scroll, pinch) ends with pointercancel, never pointerup.
    // Without it the drag stays armed and the next touch anywhere moves the point.
    `  function endDrag(ev){ if(!drag) return; if(ev&&dragId!=null&&ev.pointerId!=null&&ev.pointerId!==dragId) return; const pid=dragId; drag=null; dragId=null; if(pid!=null) try{svg.releasePointerCapture(pid);}catch(e){} for(const o of handles) if(!(o.p.lockX&&o.p.lockY)) o.h.style.cursor='grab'; }\n` +
    `  window.addEventListener('pointerup',endDrag); window.addEventListener('pointercancel',endDrag);\n` +
    `  function render(){ draw(); for(const o of handles){ o.h.setAttribute('cx',o.p.x); o.h.setAttribute('cy',o.p.y); if(o.ring){ o.ring.setAttribute('cx',o.p.x); o.ring.setAttribute('cy',o.p.y); say(o.h,o.p); } if(o.lab){ o.lab.setAttribute('x',o.p.x+o.r+5); o.lab.setAttribute('y',o.p.y-o.r-3); } } }\n` +
    `  dragSurface(svg);\n` +
    `  pts.forEach(clampPt); render();\n` +
    `})();\n` +
    `</script>`
  );
}
