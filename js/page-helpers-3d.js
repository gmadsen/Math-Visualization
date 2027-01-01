// ABOUTME: 3D helpers for topic pages with rotatable widgets: vector math, proj3 projection,
// ABOUTME: curvature colors, and make3DDraggable. Loaded after page-helpers.js only where used.
/* --- small vector helpers --- */
function vsub(a,b){return a.map((_,i)=>a[i]-b[i])}
function vadd(a,b){return a.map((_,i)=>a[i]+b[i])}
function vscl(a,s){return a.map(x=>x*s)}
function vdot(a,b){let s=0; for(let i=0;i<a.length;i++) s+=a[i]*b[i]; return s}
function vlen(a){return Math.sqrt(vdot(a,a))}
function vnorm(a){const L=vlen(a)||1; return a.map(x=>x/L)}
function vcross(a,b){return [a[1]*b[2]-a[2]*b[1], a[2]*b[0]-a[0]*b[2], a[0]*b[1]-a[1]*b[0]]}
/* isometric projection: world (x,y,z) → 2d screen with a configurable rotation angle */
function proj3(p, yaw=0.6, pitch=0.45){
  const [x,y,z]=p;
  // yaw around z-axis
  const c1=Math.cos(yaw), s1=Math.sin(yaw);
  const x1 = c1*x - s1*y;
  const y1 = s1*x + c1*y;
  const z1 = z;
  // pitch around x-axis
  const c2=Math.cos(pitch), s2=Math.sin(pitch);
  const y2 = c2*y1 - s2*z1;
  const z2 = s2*y1 + c2*z1;
  return [x1, y2, z2]; // z2 acts as depth (higher = closer to viewer)
}
/* RGB color helpers for curvature heatmaps */
function curvColor(K){
  const k = Math.max(-1, Math.min(1, K));
  if(k>=0){
    // white → green for positive K
    const t = k; // 0..1
    const r = Math.round(255*(1-t) + 131*t);
    const g = Math.round(255*(1-t) + 193*t);
    const b = Math.round(255*(1-t) + 103*t);
    return `rgb(${r},${g},${b})`;
  } else {
    const t = -k;
    const r = Math.round(255*(1-t) + 224*t);
    const g = Math.round(255*(1-t) + 122*t);
    const b = Math.round(255*(1-t) + 95*t);
    return `rgb(${r},${g},${b})`;
  }
}
/* make3DDraggable: wire pointer drag on an <svg> to a { yaw, pitch } state object,
   calling draw() (rAF-throttled) on each move. Returns the state object so callers
   can mutate defaults before the first draw. Works with pointer events (mouse, touch,
   pen) and uses setPointerCapture so drags survive leaving the svg while held. */
function make3DDraggable(svg, draw, opts={}){
  const state = { yaw: opts.yaw ?? 0.75, pitch: opts.pitch ?? 0.55, dragging: false };
  const sens = opts.sensitivity ?? 0.01;
  const pitchMin = opts.pitchMin ?? -Math.PI/2 + 0.05;
  const pitchMax = opts.pitchMax ??  Math.PI/2 - 0.05;
  let start = null, dragId = null, rafId = 0, pending = false;
  const schedule = () => {
    if(pending) return;
    pending = true;
    rafId = requestAnimationFrame(() => { pending = false; draw(); });
  };
  svg.style.cursor = 'grab';
  svg.style.touchAction = 'none';
  svg.style.userSelect = svg.style.webkitUserSelect = 'none';
  svg.style.webkitTouchCallout = 'none';
  const onMove = e => {
    if(!state.dragging || !start) return;
    if(dragId != null && e.pointerId != null && e.pointerId !== dragId) return;
    state.yaw   = start.yaw   + (e.clientX - start.x) * sens;
    let p = start.pitch + (e.clientY - start.y) * sens;
    state.pitch = Math.max(pitchMin, Math.min(pitchMax, p));
    schedule();
  };
  const onTouchMove = e => {
    if(state.dragging && e.touches && e.touches.length === 1 && e.cancelable !== false) e.preventDefault();
  };
  const end = e => {
    if(!state.dragging) return;
    if(e && dragId != null && e.pointerId != null && e.pointerId !== dragId) return;
    const pid = dragId;
    state.dragging = false;
    dragId = null;
    svg.style.cursor = 'grab';
    window.removeEventListener('pointermove', onMove);
    window.removeEventListener('pointerup', end);
    window.removeEventListener('pointercancel', end);
    window.removeEventListener('touchmove', onTouchMove);
    if(pid != null) try { svg.releasePointerCapture(pid); } catch(_) {}
    schedule();   // final full-resolution redraw at rest
  };
  svg.addEventListener('touchmove', onTouchMove, { passive: false });
  svg.addEventListener('pointerdown', e => {
    if(e.isPrimary === false) return;
    start = { x: e.clientX, y: e.clientY, yaw: state.yaw, pitch: state.pitch };
    state.dragging = true;
    dragId = e.pointerId != null ? e.pointerId : null;
    svg.style.cursor = 'grabbing';
    if(e.pointerId != null) try { svg.setPointerCapture(e.pointerId); } catch(_) {}
    window.addEventListener('pointermove', onMove);
    window.addEventListener('pointerup', end);
    window.addEventListener('pointercancel', end);
    window.addEventListener('touchmove', onTouchMove, { passive: false });
    e.preventDefault();
  });
  return state;
}
