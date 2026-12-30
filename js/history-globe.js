// ABOUTME: The globe of the history page: coastlines, the cities where the work was done, and a camera that turns
// ABOUTME: and closes in on the places it is given. window.MVHistoryGlobe.create(host, options); drawing is D3's (d3-geo).
(function(){
  'use strict';
  const D = 180 / Math.PI;
  const still = () => matchMedia('(prefers-reduced-motion: reduce)').matches;
  const cityKey = ev => ev.lat.toFixed(0) + ',' + ev.lng.toFixed(0);

  // The point the given places surround, and how far (degrees) the furthest is from it.
  function around(events){
    let x = 0, y = 0, z = 0;
    events.forEach((ev, i) => {
      const w = i === events.length - 1 ? 3 : 1, a = ev.lat / D, b = ev.lng / D;
      x += w * Math.cos(a) * Math.cos(b); y += w * Math.cos(a) * Math.sin(b); z += w * Math.sin(a);
    });
    let c = [Math.atan2(y, x) * D, Math.atan2(z, Math.hypot(x, y)) * D];
    // The latest place stays well inside the view, however far off the others are.
    const last = events[events.length - 1], here = [last.lng, last.lat], off = window.d3.geoDistance(c, here) * D;
    if (off > 24) c = window.d3.geoInterpolate(c, here)(1 - 24 / off);
    return { c, far: Math.max(...events.map(ev => window.d3.geoDistance(c, [ev.lng, ev.lat]))) * D };
  }

  function create(host, { label, maxZoom = 2.6, onPick }){
    const d3 = window.d3, S = 460, R = S / 2 - 3, id = 'hx-clip-' + Math.random().toString(36).slice(2, 8);
    const svg = d3.select(host).append('svg').attr('class', 'hx-globe-svg').attr('viewBox', `0 0 ${S} ${S}`)
      .attr('role', 'img').attr('aria-label', label);
    const defs = svg.append('defs');
    const shade = defs.append('radialGradient').attr('id', id + '-shade').attr('cx', '42%').attr('cy', '38%').attr('r', '66%');
    shade.append('stop').attr('offset', '55%').attr('class', 'hx-shade-in'); shade.append('stop').attr('offset', '100%').attr('class', 'hx-shade-out');
    defs.append('clipPath').attr('id', id).append('circle').attr('cx', S / 2).attr('cy', S / 2).attr('r', R);
    const scene = svg.append('g').attr('clip-path', `url(#${id})`);
    scene.append('circle').attr('class', 'hx-sea').attr('cx', S / 2).attr('cy', S / 2).attr('r', R);
    const grid = scene.append('path').attr('class', 'hx-grid');
    const land = scene.append('path').attr('class', 'hx-land');
    scene.append('circle').attr('cx', S / 2).attr('cy', S / 2).attr('r', R).attr('fill', `url(#${id}-shade)`);
    const dots = scene.append('g'), names = scene.append('g');
    svg.append('circle').attr('class', 'hx-rim').attr('cx', S / 2).attr('cy', S / 2).attr('r', R);

    const proj = d3.geoOrthographic().translate([S / 2, S / 2]).precision(0.5), path = d3.geoPath(proj);
    const graticule = d3.geoGraticule().step([15, 15])();
    let view = { lng: 30, lat: 25, k: 1 }, goal = { ...view }, frame = 0, last = 0;
    let cities = [], current = null, hover = null;

    function draw(){
      // Marks and names keep their size on the screen whatever width the globe has.
      const u = Math.max(0.8, S / (host.clientWidth || S));
      proj.scale(R * view.k).rotate([-view.lng, -view.lat]).clipAngle(view.k > 1.02 ? Math.min(90, Math.asin(1 / view.k) * D + 1) : 90);
      grid.attr('d', path(graticule));
      land.attr('d', path(window.MV_HISTORY_LAND));
      const edge = Math.asin(Math.min(1, 0.985 / view.k));
      const seen = cities.map(c => ({ c, at: proj([c.lng, c.lat]), far: d3.geoDistance([c.lng, c.lat], [view.lng, view.lat]) }))
        .filter(o => o.at && o.far < edge);
      const hot = c => c.key === current || c.key === hover;
      dots.selectAll('g').data(seen, o => o.c.key).join(enter => {
        const g = enter.append('g').attr('class', 'hx-city');
        g.append('circle').attr('class', 'hx-ring');
        g.append('circle').attr('class', 'hx-dot');
        g.on('pointerenter', (e, o) => { hover = o.c.key; draw(); }).on('pointerleave', () => { hover = null; draw(); });
        return g;
      }).attr('transform', o => `translate(${o.at[0].toFixed(1)},${o.at[1].toFixed(1)})`)
        .style('--era-color', o => o.c.color)
        .classed('is-now', o => o.c.key === current)
        .each(function(o){
          d3.select(this).select('.hx-dot').attr('r', u * ((o.c.key === current ? 5 : 2.6) + Math.sqrt(o.c.n)));
          d3.select(this).select('.hx-ring').attr('r', u * 13);
        });
      // Names: the current city, then the latest others that find a clear place.
      const placed = seen.map(o => ({ x0: o.at[0] - 6 * u, x1: o.at[0] + 6 * u, y0: o.at[1] - 6 * u, y1: o.at[1] + 6 * u, key: o.c.key }));
      const inside = (x, y) => Math.hypot(x - S / 2, y - S / 2) < R - 4;
      const texts = [];
      for (const o of seen.slice().sort((a, b) => hot(b.c) - hot(a.c) || b.c.latest - a.c.latest)){
        if (texts.length >= 7) break;
        const w = u * (o.c.name.length * (hot(o.c) ? 8.4 : 6.7) + 4), gap = u * (hot(o.c) ? 16 : 10);
        let best = null;
        for (const [side, dx, dy] of [['start', gap, 4 * u], ['end', -gap, 4 * u], ['middle', 0, -gap - 3 * u], ['middle', 0, gap + 12 * u]]){
          const x = o.at[0] + dx, y = o.at[1] + dy, x0 = side === 'start' ? x : side === 'end' ? x - w : x - w / 2;
          const box = { x0, x1: x0 + w, y0: y - 12 * u, y1: y + 4 * u, key: null };
          if (!inside(box.x0, box.y0) || !inside(box.x1, box.y0) || !inside(box.x0, box.y1) || !inside(box.x1, box.y1)) continue;
          const hits = placed.filter(p => p.key !== o.c.key && p.x0 < box.x1 && p.x1 > box.x0 && p.y0 < box.y1 && p.y1 > box.y0).length;
          if (!best || hits < best.hits) best = { hits, box, text: { o, x, y, side } };
        }
        // The current city is always named, over its neighbours' marks if need be.
        if (best && (!best.hits || hot(o.c))){ placed.push(best.box); texts.push(best.text); }
      }
      names.selectAll('text').data(texts, t => t.o.c.key).join('text')
        .attr('class', t => 'hx-name' + (hot(t.o.c) ? ' is-now' : ''))
        .attr('x', t => t.x).attr('y', t => t.y).attr('text-anchor', t => t.side).style('font-size', t => `${(hot(t.o.c) ? 15 : 12) * u}px`).text(t => t.o.c.name);
    }

    function step(now){
      const dt = Math.min(60, now - last || 16), f = 1 - Math.exp(-dt / 260);
      last = now;
      const turn = d3.geoInterpolate([view.lng, view.lat], [goal.lng, goal.lat])(f);
      view = { lng: turn[0], lat: turn[1], k: view.k + (goal.k - view.k) * f };
      const left = d3.geoDistance([view.lng, view.lat], [goal.lng, goal.lat]) + Math.abs(goal.k - view.k);
      if (left < 0.004){ view = { ...goal }; frame = 0; } else frame = requestAnimationFrame(step);
      draw();
    }
    function aim(to){
      goal = to;
      if (still()){ cancelAnimationFrame(frame); frame = 0; view = { ...goal }; draw(); return; }
      if (!frame){ last = 0; frame = requestAnimationFrame(step); }
    }

    // Turning it by hand; the next change of place takes the camera back.
    svg.call(d3.drag().container(svg.node()).on('start', () => { cancelAnimationFrame(frame); frame = 0; svg.classed('is-held', true); })
      .on('drag', e => {
        view.lng -= e.dx / (R * view.k) * D / Math.max(0.35, Math.cos(view.lat / D));
        view.lat = Math.max(-80, Math.min(80, view.lat + e.dy / (R * view.k) * D));
        goal = { ...view }; draw();
      }).on('end', () => svg.classed('is-held', false)));
    if (onPick) dots.on('click', e => {
      const o = d3.select(e.target.closest('.hx-city')).datum();
      if (o) onPick(o.c.events);
    });

    new ResizeObserver(draw).observe(host);
    return {
      /**
       * Shows `events` (in time order) as cities, names `now` as the current one, and closes in on `focus`.
       */
      show(events, now, focus){
        const by = new Map();
        events.forEach((ev, i) => {
          const key = cityKey(ev), c = by.get(key) || { key, lat: ev.lat, lng: ev.lng, n: 0, events: [] };
          c.n++; c.latest = i; c.name = ev.city; c.color = ev.color; c.events.push(ev);
          by.set(key, c);
        });
        cities = [...by.values()];
        current = now ? cityKey(now) : null;
        if (now && by.has(current)) by.get(current).name = now.city;
        if (focus && focus.length){
          const { c, far } = around(focus);
          aim({ lng: c[0], lat: Math.max(-50, Math.min(55, c[1])), k: Math.max(1, Math.min(maxZoom, 0.8 / Math.sin(Math.max(8, Math.min(90, far)) / D))) });
        }
        draw();
      },
    };
  }

  window.MVHistoryGlobe = { create };
})();
