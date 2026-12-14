// ABOUTME: Finite sets drawn as labelled boxes of dots and functions between them as arrows; the reader
// ABOUTME: edits a function by tapping a source element, then where it should go (window.MVFinSets).
//
// Small finite sets and functions are the concrete model behind most of
// elementary category theory (Set-valued functors, pullbacks, pushouts, free
// objects, cones). This engine draws them one consistent way and makes
// editing a function a direct gesture. Widgets compose it with the teaching
// parts in js/widget-teach.js.
//
//   const fig = MVFinSets.figure(svg, {
//     sets: {
//       A: { label:'A', x:80, y:60, elems:['a₁','a₂'], color:'var(--blue)', anchor:'right' },
//       B: { label:'B', x:300, y:60, elems:['1','2','3'], anchor:'left' },
//       R: { label:'R', x:200, y:220, elems:['p','q'], row:true, labelPos:'left' },
//     },
//     maps: [{ id:'f', from:'A', to:'B', values:[0,2], label:'f', color:'var(--yellow)', editable:true, arc:0 }],
//     onEdit(mapId, i, value){ … }        // after the reader sets f(aᵢ)
//   });
//   fig.draw(); fig.values('f'); fig.setValues('f', [1,1]); fig.pos('A', 0);
//   fig.mark({ elems:[['A',0,'is-bad']], arrows:[['f',0,'is-bad']] }); fig.draw();
//   fig.top / fig.under    <g> layers for the widget's own marks
//
// Gesture: tap (or Enter/Space on) a source element to pick it up; the
// elements it may go to light up; tap one to set the value. Tapping the
// picked element again, empty space, or Escape puts it down. A source with
// several editable maps (a span, a cone) is handled by the same gesture,
// because the target set decides which map changes.
//
// Layout: a set is a column of dots (dots on the side named by `anchor`:
// 'right', 'left', or 'center' with labels above) or, with `row:true`, a row
// of dots with labels below (`labelSide:'above'` or `'right'` moves them;
// 'right' keeps both the space above and below a row free for arrows).
// `labelPos` places the set's name: 'top' (default), 'left' or 'right'.
// A map's `arc` bends its arrows by that fraction of their length (sign
// picks the side); `bend` bends by a fixed amount.
//
// Invariants:
//  - Labels sit beside their dots, never on them, at 15 viewBox units, and
//    every interactive dot has a 20-unit hit radius so it stays a usable touch
//    target when the figure is scaled down on a phone.
//  - An arrow that would cross an element's label (arriving from above at a
//    set labelled above, or leaving downwards from a row labelled below) stops
//    short of the label, so no arrowhead or shaft is drawn over it.
//  - Marks differ in more than hue: an `is-bad` arrow is dashed and an
//    `is-good` one solid, both drawn thicker than the map's own arrows.
//  - Drawing happens inside one <g>; the SVG's <title> (its text alternative)
//    is never removed. Keyboard focus survives a redraw.
//  - `values` hold target indices; -1 means "undefined here" and draws no
//    arrow (the gesture only ever sets a defined value).

(function(global){
  'use strict';
  const NS = 'http://www.w3.org/2000/svg';
  function S(tag, attrs){
    const e = document.createElementNS(NS, tag);
    if(attrs) for(const k in attrs) e.setAttribute(k, attrs[k]);
    return e;
  }
  let uid = 0;
  // Room a label takes beside its dot, measured along an arrow's end tangent.
  const LABEL_CLEAR = 32;

  function figure(svg, opts){
    const id = 'mvfs' + (++uid);
    const sets = opts.sets;
    const maps = (opts.maps || []).map(m => Object.assign({}, m, { values: (m.values || []).slice() }));
    const byId = {};
    maps.forEach(m => { byId[m.id] = m; });
    const gap = opts.gap || 40;
    const root = S('g', { class: 'mvfs' });
    const under = S('g', { class: 'mvfs-under' });
    const body = S('g', {});
    const top = S('g', { class: 'mvfs-top' });
    root.append(under, body, top);
    svg.appendChild(root);
    let marks = { elems: [], arrows: [], sets: [] };
    let held = null;            // { set, i } picked-up source element
    const markerFor = {};

    function setBox(s){
      const n = Math.max(1, s.elems.length);
      if(s.row){
        const w = s.w || n * gap + 16;
        return { x: s.x - w / 2, y: s.y - 20, w, h: s.h || 52 };
      }
      const w = s.w || 96;
      return { x: s.x - w / 2, y: s.y - 7, w, h: n * gap + 14 };
    }
    function pos(setId, i){
      const s = sets[setId];
      const b = setBox(s);
      if(s.row) return [b.x + 8 + gap / 2 + i * gap, s.y + (s.labelSide === 'above' ? 10 : s.labelSide === 'right' ? 6 : -2)];
      const a = s.anchor || 'center';
      const x = a === 'right' ? b.x + b.w - 20 : a === 'left' ? b.x + 20 : s.x;
      return [x, s.y + gap / 2 + i * gap + (a === 'center' ? 6 : 0)];
    }
    function marker(color){
      if(markerFor[color]) return markerFor[color];
      let defs = svg.querySelector('defs');
      if(!defs){ defs = S('defs'); svg.insertBefore(defs, root); }
      const mid = id + '-m' + Object.keys(markerFor).length;
      const mk = S('marker', { id: mid, viewBox: '0 0 10 10', refX: 9, refY: 5, markerWidth: 7, markerHeight: 7, orient: 'auto' });
      mk.appendChild(S('path', { d: 'M0,0 L10,5 L0,10 z', fill: color }));
      defs.appendChild(mk);
      markerFor[color] = mid;
      return mid;
    }
    function cls(list, a, b){
      const hit = (list || []).find(m => m[0] === a && m[1] === b);
      return hit ? hit[2] : '';
    }
    function arrow(p, q, color, extra){
      extra = extra || {};
      const dx = q[0] - p[0], dy = q[1] - p[1], L = Math.hypot(dx, dy) || 1;
      const ux = dx / L, uy = dy / L;
      const bend = extra.arc ? extra.arc * L : (extra.bend || 0);
      const mx = (p[0] + q[0]) / 2 - uy * bend, my = (p[1] + q[1]) / 2 + ux * bend;
      // shorten along the curve's end tangents so heads meet the dot edge
      const t0 = [mx - p[0], my - p[1]], t1 = [q[0] - mx, q[1] - my];
      const n0 = Math.hypot(...t0) || 1, n1 = Math.hypot(...t1) || 1;
      const pad0 = extra.pad0 != null ? extra.pad0 : 11, pad1 = extra.pad1 != null ? extra.pad1 : 12;
      const a = [p[0] + t0[0] / n0 * pad0, p[1] + t0[1] / n0 * pad0];
      const b = [q[0] - t1[0] / n1 * pad1, q[1] - t1[1] / n1 * pad1];
      const path = S('path', {
        d: `M${a[0].toFixed(1)} ${a[1].toFixed(1)} Q${mx.toFixed(1)} ${my.toFixed(1)} ${b[0].toFixed(1)} ${b[1].toFixed(1)}`,
        fill: 'none', stroke: color, 'stroke-width': extra.width || 1.8, 'marker-end': `url(#${marker(color)})`,
        class: 'mvfs-arrow ' + (extra.cls || ''),
      });
      if(extra.dash) path.setAttribute('stroke-dasharray', extra.dash);
      return path;
    }
    function editableFrom(setId){ return maps.filter(m => m.editable && !m.hidden && m.from === setId); }
    function heldMapTo(setId){
      if(!held) return null;
      return editableFrom(held.set).find(m => m.to === setId) || null;
    }
    function nameOf(setId, i){ return sets[setId].elems[i]; }

    function activate(setId, i){
      if(held && held.set === setId && held.i === i){ held = null; draw(); return; }
      const m = heldMapTo(setId);
      if(m){
        const src = held.i;
        held = null;
        m.values[src] = i;
        if(opts.onEdit) opts.onEdit(m.id, src, i);
        draw();
        return;
      }
      if(editableFrom(setId).length){ held = { set: setId, i }; draw(); return; }
      held = null; draw();
    }
    function draw(){
      const focused = document.activeElement && svg.contains(document.activeElement)
        ? document.activeElement.getAttribute('data-key') : null;
      while(body.firstChild) body.removeChild(body.firstChild);
      for(const k in sets){
        const s = sets[k];
        if(s.hidden) continue;
        const b = setBox(s);
        const live = !!heldMapTo(k);
        body.appendChild(S('rect', { x: b.x, y: b.y, width: b.w, height: b.h, rx: 10, fill: 'var(--panel2)',
          stroke: live ? 'var(--yellow)' : (s.color || 'var(--line)'), 'stroke-width': live ? 2 : 1,
          'stroke-dasharray': live ? '' : '4 3', class: 'mvfs-set ' + cls(marks.sets, k, 0) }));
        const lp = s.labelPos || 'top';
        const t = S('text', {
          x: lp === 'left' ? b.x - 8 : lp === 'right' ? b.x + b.w + 8 : s.x,
          y: lp === 'top' ? b.y - 8 : b.y + b.h / 2 + 5,
          'text-anchor': lp === 'left' ? 'end' : lp === 'right' ? 'start' : 'middle',
          'font-size': 15, 'font-weight': 600, fill: s.color || 'var(--ink)', class: 'mvfs-setlabel' });
        t.textContent = s.label != null ? s.label : k;
        body.appendChild(t);
      }
      for(const m of maps){
        if(m.hidden) continue;
        m.values.forEach((v, i) => {
          if(v == null || v < 0) return;
          const c = cls(marks.arrows, m.id, i);
          const color = c === 'is-bad' ? 'var(--pink)' : c === 'is-good' ? 'var(--green)' : (m.color || 'var(--mute)');
          const p = pos(m.from, i), q = pos(m.to, v), src = sets[m.from], tgt = sets[m.to];
          const labelsAbove = tgt.row ? tgt.labelSide === 'above' : (tgt.anchor || 'center') === 'center';
          const pad1 = labelsAbove && p[1] < q[1] - 20 ? LABEL_CLEAR : undefined;
          const pad0 = src.row && !src.labelSide && q[1] > p[1] + 20 ? LABEL_CLEAR : undefined;
          const dash = c === 'is-bad' ? '7 4' : c === 'is-good' ? '' : m.dash;
          body.appendChild(arrow(p, q, color, { arc: m.arc, bend: m.bend, cls: c, width: c ? 2.8 : 1.8, dash, pad0, pad1 }));
        });
      }
      for(const k in sets){
        const s = sets[k];
        if(s.hidden) continue;
        const a = s.row ? 'row' : (s.anchor || 'center');
        const isSource = editableFrom(k).length > 0;
        const isTarget = !!heldMapTo(k);
        s.elems.forEach((label, i) => {
          const [x, y] = pos(k, i);
          const c = cls(marks.elems, k, i);
          const isHeld = held && held.set === k && held.i === i;
          const g = S('g', { class: 'mvfs-elem ' + c + (isHeld ? ' is-held' : '') });
          const fill = c === 'is-bad' ? 'var(--pink)' : c === 'is-good' ? 'var(--green)' : c === 'is-focus' ? 'var(--yellow)' : (s.dotColor ? s.dotColor(i) : (s.color || 'var(--ink)'));
          g.appendChild(S('circle', { cx: x, cy: y, r: c ? 8 : 7, fill, stroke: 'var(--panel)', 'stroke-width': 1.5 }));
          const t = S('text', { 'font-size': 15, class: 'mvfs-label' });
          if(a === 'row' && s.labelSide === 'right'){ t.setAttribute('x', x + 11); t.setAttribute('y', y + 5); }
          else if(a === 'row'){ t.setAttribute('x', x); t.setAttribute('y', s.labelSide === 'above' ? y - 13 : y + 23); t.setAttribute('text-anchor', 'middle'); }
          else if(a === 'center'){ t.setAttribute('x', x); t.setAttribute('y', y - 13); t.setAttribute('text-anchor', 'middle'); }
          else { t.setAttribute('x', a === 'right' ? x - 14 : x + 14); t.setAttribute('y', y + 5); t.setAttribute('text-anchor', a === 'right' ? 'end' : 'start'); }
          t.textContent = label;
          g.appendChild(t);
          if(isSource || isTarget){
            const key = k + ':' + i;
            g.setAttribute('class', g.getAttribute('class') + ' mvfs-src' + (isTarget ? ' is-target' : ''));
            g.setAttribute('tabindex', '0');
            g.setAttribute('role', 'button');
            g.setAttribute('data-key', key);
            let desc;
            if(isTarget){
              const m = heldMapTo(k);
              desc = `set ${m.label || m.id} of ${nameOf(held.set, held.i)} to ${label}`;
            } else if(isHeld){
              desc = `${label} picked up; choose where it goes, or activate again to cancel`;
            } else {
              const parts = editableFrom(k).map(m => {
                const v = m.values[i];
                return `${m.label || m.id} sends ${label} to ${v >= 0 ? sets[m.to].elems[v] : 'nothing'}`;
              });
              desc = parts.join('; ') + '; activate to change';
            }
            g.setAttribute('aria-label', desc);
            if(!isTarget) g.setAttribute('aria-pressed', isHeld ? 'true' : 'false');
            g.insertBefore(S('circle', { cx: x, cy: y, r: 20, fill: 'transparent', class: 'mvfs-hit' }), g.firstChild);
            g.appendChild(S('circle', { cx: x, cy: y, r: 12, fill: 'none', class: 'mvfs-ring' }));
            const act = (e) => { e.preventDefault(); e.stopPropagation(); activate(k, i); };
            g.addEventListener('click', act);
            g.addEventListener('keydown', (e) => {
              if(e.key === 'Enter' || e.key === ' ') act(e);
              else if(e.key === 'Escape' && held){ held = null; draw(); }
            });
          }
          body.appendChild(g);
        });
      }
      if(focused){
        const f = body.querySelector(`[data-key="${focused}"]`);
        if(f) f.focus({ preventScroll: true });
      }
    }
    // A tap on empty space puts a picked-up element down.
    svg.addEventListener('click', (e) => {
      if(held && !(e.target.closest && e.target.closest('.mvfs-src'))){ held = null; draw(); }
    });

    return {
      draw, pos,
      values: (mid) => byId[mid].values.slice(),
      setValues: (mid, vals) => { byId[mid].values = vals.slice(); held = null; },
      map: (mid) => byId[mid],
      mark: (m) => { marks = Object.assign({ elems: [], arrows: [], sets: [] }, m || {}); },
      clearHeld: () => { held = null; },
      get held(){ return held ? Object.assign({}, held) : null; },
      arrow: (p, q, color, extra) => arrow(p, q, color, extra),
      sets, top, under,
    };
  }

  global.MVFinSets = { figure };
})(typeof window !== 'undefined' ? window : globalThis);
