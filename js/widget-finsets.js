// ABOUTME: Finite sets drawn as labelled boxes of dots and functions between them as arrows, with
// ABOUTME: functions the reader edits by tapping (or Enter/Space on) a source dot (window.MVFinSets).
//
// Small finite sets and functions are the concrete model behind most of
// elementary category theory (Set-valued functors, pullbacks, pushouts, free
// objects, Kleisli maps). This engine draws them consistently and makes an
// editable function a direct gesture: activating a source element moves its
// arrow to the next element of the target. Widgets compose it with the
// teaching parts in js/widget-teach.js.
//
//   const fig = MVFinSets.figure(svg, {
//     sets: { A: { label:'A', x:80, y:60, elems:['a₁','a₂'], color:'var(--blue)', anchor:'right' } },
//     maps: [{ id:'f', from:'A', to:'B', values:[0,1], label:'f', color:'var(--yellow)', editable:true }],
//     onEdit(mapId, i, value){ … }        // after the reader changes f(aᵢ)
//   });
//   fig.draw(); fig.values('f'); fig.setValues('f', [1,1]); fig.pos('A', 0);
//   fig.mark({ elems:[['A',0,'is-bad']], arrows:[['f',0,'is-bad']] }); fig.draw();
//   fig.top / fig.under    <g> layers for the widget's own extra marks
//
// Invariants:
//  - Labels sit beside their dots, never on them, at ≥ 14 viewBox units, and
//    every editable dot has a ≥ 20-unit hit radius so it stays a usable touch
//    target when the figure is scaled down on a phone.
//  - Drawing happens inside one <g>; the SVG's <title> (its text alternative)
//    is never removed. Keyboard focus survives a redraw.
//  - `values` arrays hold target indices; a value of -1 means "undefined here"
//    (drawn as no arrow) for partial maps such as Maybe-valued ones.

(function(global){
  'use strict';
  const NS = 'http://www.w3.org/2000/svg';
  function S(tag, attrs){
    const e = document.createElementNS(NS, tag);
    if(attrs) for(const k in attrs) e.setAttribute(k, attrs[k]);
    return e;
  }
  let uid = 0;

  function figure(svg, opts){
    const id = 'mvfs' + (++uid);
    const sets = opts.sets;
    const maps = (opts.maps || []).map(m => Object.assign({ values: [] }, m, { values: (m.values || []).slice() }));
    const byId = {};
    maps.forEach(m => { byId[m.id] = m; });
    const gap = opts.gap || 40;
    const root = S('g', { class: 'mvfs' });
    const under = S('g', { class: 'mvfs-under' });
    const body = S('g', {});
    const top = S('g', { class: 'mvfs-top' });
    root.append(under, body, top);
    svg.appendChild(root);
    let marks = { elems: [], arrows: [] };
    const markerFor = {};

    function setBox(s){
      const n = s.elems.length;
      const w = s.w || 96;
      const h = Math.max(1, n) * gap + 14;
      return { x: s.x - w / 2, y: s.y - 7, w, h };
    }
    // Dot position: column layout, dots on the side named by `anchor`.
    function pos(setId, i){
      const s = sets[setId];
      const b = setBox(s);
      const a = s.anchor || 'center';
      const x = a === 'right' ? b.x + b.w - 20 : a === 'left' ? b.x + 20 : s.x;
      return [x, s.y + gap / 2 + i * gap];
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
      const hit = list.find(m => m[0] === a && m[1] === b);
      return hit ? hit[2] : '';
    }
    function arrow(p, q, color, extra){
      const dx = q[0] - p[0], dy = q[1] - p[1], L = Math.hypot(dx, dy) || 1;
      const ux = dx / L, uy = dy / L;
      const a = [p[0] + ux * 12, p[1] + uy * 12], b = [q[0] - ux * 13, q[1] - uy * 13];
      const bend = (extra && extra.bend) || 0;
      const mx = (a[0] + b[0]) / 2 - uy * bend, my = (a[1] + b[1]) / 2 + ux * bend;
      return S('path', {
        d: `M${a[0]} ${a[1]} Q${mx} ${my} ${b[0]} ${b[1]}`, fill: 'none', stroke: color,
        'stroke-width': (extra && extra.width) || 1.8, 'marker-end': `url(#${marker(color)})`,
        class: 'mvfs-arrow ' + ((extra && extra.cls) || ''),
      });
    }

    function draw(){
      const focused = document.activeElement && svg.contains(document.activeElement)
        ? document.activeElement.getAttribute('data-key') : null;
      while(body.firstChild) body.removeChild(body.firstChild);
      // boxes and set labels
      for(const k in sets){
        const s = sets[k];
        if(s.hidden) continue;
        const b = setBox(s);
        body.appendChild(S('rect', { x: b.x, y: b.y, width: b.w, height: b.h, rx: 10, fill: 'var(--panel2)', stroke: s.color || 'var(--line)', 'stroke-dasharray': '4 3', class: 'mvfs-set ' + cls(marks.sets || [], k, 0) }));
        const t = S('text', { x: s.x, y: b.y - 8, 'text-anchor': 'middle', 'font-size': 15, 'font-weight': 600, fill: s.color || 'var(--ink)', class: 'mvfs-setlabel' });
        t.textContent = s.label != null ? s.label : k;
        body.appendChild(t);
      }
      // arrows
      for(const m of maps){
        if(m.hidden) continue;
        m.values.forEach((v, i) => {
          if(v == null || v < 0) return;
          const c = cls(marks.arrows, m.id, i);
          const color = c === 'is-bad' ? 'var(--pink)' : c === 'is-good' ? 'var(--green)' : (m.color || 'var(--mute)');
          body.appendChild(arrow(pos(m.from, i), pos(m.to, v), color, { bend: m.bend, cls: c, width: c ? 2.6 : 1.8 }));
        });
      }
      // dots and element labels
      const editable = {};
      maps.forEach(m => { if(m.editable && !m.hidden) (editable[m.from] = editable[m.from] || []).push(m); });
      for(const k in sets){
        const s = sets[k];
        if(s.hidden) continue;
        const a = s.anchor || 'center';
        s.elems.forEach((label, i) => {
          const [x, y] = pos(k, i);
          const c = cls(marks.elems, k, i);
          const g = S('g', { class: 'mvfs-elem ' + c });
          const fill = c === 'is-bad' ? 'var(--pink)' : c === 'is-good' ? 'var(--green)' : c === 'is-focus' ? 'var(--yellow)' : (s.color || 'var(--ink)');
          g.appendChild(S('circle', { cx: x, cy: y, r: c ? 8 : 7, fill, stroke: 'var(--panel)', 'stroke-width': 1.5 }));
          const lx = a === 'right' ? x - 14 : x + 14;
          const t = S('text', { x: lx, y: y + 5, 'text-anchor': a === 'right' ? 'end' : 'start', 'font-size': 15, class: 'mvfs-label' });
          t.textContent = label;
          g.appendChild(t);
          const eds = editable[k];
          if(eds && eds.length === 1){
            const m = eds[0];
            const key = m.id + ':' + i;
            const tgt = sets[m.to].elems;
            const cur = m.values[i];
            g.setAttribute('class', g.getAttribute('class') + ' mvfs-src');
            g.setAttribute('tabindex', '0');
            g.setAttribute('role', 'button');
            g.setAttribute('data-key', key);
            g.setAttribute('aria-label', `${m.label || m.id} sends ${label} to ${cur >= 0 ? tgt[cur] : 'nothing'}; activate to change`);
            g.insertBefore(S('circle', { cx: x, cy: y, r: 20, fill: 'transparent', class: 'mvfs-hit' }), g.firstChild);
            g.appendChild(S('circle', { cx: x, cy: y, r: 12, fill: 'none', class: 'mvfs-ring' }));
            const act = (e) => {
              e.preventDefault();
              const n = tgt.length + (m.partial ? 1 : 0);
              let nv = (cur + 1 + (m.partial ? 1 : 0)) % n - (m.partial ? 1 : 0);
              m.values[i] = nv;
              if(opts.onEdit) opts.onEdit(m.id, i, nv);
              draw();
            };
            g.addEventListener('click', act);
            g.addEventListener('keydown', (e) => { if(e.key === 'Enter' || e.key === ' ') act(e); });
          }
          body.appendChild(g);
        });
      }
      if(focused){
        const f = body.querySelector(`[data-key="${focused}"]`);
        if(f) f.focus({ preventScroll: true });
      }
    }

    return {
      draw, pos,
      values: (mid) => byId[mid].values.slice(),
      setValues: (mid, vals) => { byId[mid].values = vals.slice(); },
      map: (mid) => byId[mid],
      mark: (m) => { marks = Object.assign({ elems: [], arrows: [], sets: [] }, m || {}); },
      arrow: (p, q, color, extra) => arrow(p, q, color, extra),
      sets, top, under,
    };
  }

  global.MVFinSets = { figure };
})(typeof window !== 'undefined' ? window : globalThis);
