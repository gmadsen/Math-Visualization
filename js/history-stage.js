// ABOUTME: The opening figure of the history page: a timeline laid out by region, the globe, and the breakthrough under
// ABOUTME: the playhead, one state for all three. window.MVHistoryStage.init(root, data). Scales and dragging are D3's.
(function(){
  'use strict';
  const FIRST = -38500, LAST = 2030, TODAY = 2025;
  // The stretched line: which years sit at which share of its width.
  const YEARS = [FIRST, -3500, -600, 1500, 1700, 1900, LAST], SHARE = [0, 0.09, 0.22, 0.43, 0.56, 0.78, 1];
  const REGIONS = ['Americas', 'Europe', 'Africa', 'Near East', 'South Asia', 'East Asia'];
  const regionOf = ({ lat, lng }) => lng < -30 ? 'Americas' : lng > 100 ? 'East Asia' : lng > 65 ? 'South Asia'
    : lng > 34 && lat < 42 ? 'Near East' : lat < 33 ? 'Africa' : 'Europe';
  const TICKS = [-3000, -1000, 1, 500, 1000, 1500, 1600, 1700, 1800, 1900, 2000], TRUE_TICKS = [-30000, -20000, -10000, 1];
  const year = y => y < 0 ? `${(-y).toLocaleString('en')} BCE` : y < 1000 ? `${y} CE` : String(y);
  const esc = s => String(s).replace(/[&<>"]/g, c => ({ '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;' }[c]));
  const plain = s => s.replace(/\$/g, '');
  const still = () => matchMedia('(prefers-reduced-motion: reduce)').matches;

  /** Who made it, each name a link to their card in who's who. */
  const peopleHTML = ev => ev.people.map(p => `<a class="hx-who" href="./whos-who.html#who-${esc(p.id)}">${esc(p.name.replace(/ \(.*\)$/, ''))}</a>`).join(' and ');

  /** The title, place, summary and page link of a breakthrough, as HTML. */
  function eventHTML(ev, { heading = 'h2', dated = true, chapter } = {}){
    return `<${heading} class="hx-ev-title">${esc(ev.title)}</${heading}>` +
      `<p class="hx-ev-place">${[peopleHTML(ev), esc(ev.city || ''), dated && esc(ev.display || year(ev.year))].filter(Boolean).join(', ')}</p>` +
      `<p class="hx-ev-text">${esc(ev.summary)}</p>` +
      (ev.topicAnchor || chapter ? `<p class="hx-ev-more">${chapter ? `<a class="hx-chapter-link" href="#${chapter.id}">Chapter: ${esc(chapter.label)}</a>` : ''}` +
        `${ev.topicAnchor ? `<a href="${esc(ev.topicAnchor)}">${chapter ? 'Topic: ' : ''}${esc(ev.topicTitle)}</a>` : ''}</p>` : '');
  }

  function init(root, data){
    const d3 = window.d3, events = data.events, $ = sel => root.querySelector(sel);
    const card = $('.hx-now'), note = $('.hx-note'), plot = $('.hx-plot');
    const playBtn = $('.hx-play'), scaleBtn = $('.hx-scale'), search = $('.hx-search');
    let at = 0, query = '', hits = null, mix = 0, playing = 0, width = 0, x = null, toScale = false;

    const globe = window.MVHistoryGlobe.create($('.hx-globe'), {
      label: 'A globe showing the cities where the breakthroughs so far were made. The timeline below moves it.',
      onPick: list => { const next = list.find(ev => ev.i > at) || list[0]; stop(); go(next.i); },
    });

    const svg = d3.select(plot).append('svg').attr('class', 'hx-line').attr('role', 'slider').attr('tabindex', 0)
      .attr('aria-label', 'Timeline of breakthroughs. Left and right arrow keys step through them.')
      .attr('aria-valuemin', 1).attr('aria-valuemax', events.length);
    const rowLayer = svg.append('g'), axisLayer = svg.append('g'), eraLayer = svg.append('g');
    const head = svg.append('g').attr('class', 'hx-head');
    head.append('line'); head.append('circle').attr('r', 7);
    const dotLayer = svg.append('g');
    const flag = svg.append('text').attr('class', 'hx-flag');

    const GUTTER = 84;
    let R = 4.2, GAP = 9.6, PAD = 8, narrow = false;
    const rows = REGIONS.map(name => ({ name, events: events.filter(ev => regionOf(ev) === name) }));
    let bottom = 0, height = 0;
    const stretched = () => d3.scaleLinear().domain(YEARS).range(SHARE.map(s => GUTTER + s * (width - GUTTER - 14)));
    const scaleAt = t => {
      const a = stretched(), b = d3.scaleLinear().domain([FIRST, LAST]).range([GUTTER, width - 14]);
      return y => (1 - t) * a(y) + t * b(y);
    };

    // Every mark sits on its region's row, moved up or down only as far as its neighbours need.
    function layout(){
      const s = stretched();
      // On a phone the marks and rows close up, so that the globe stays on the screen above them.
      narrow = width < 560; R = narrow ? 3 : 4.2; GAP = 2 * R + (narrow ? 0.6 : 1.2); PAD = narrow ? 4 : 8;
      let top = 24;
      for (const row of rows){
        const done = [];
        for (const ev of row.events){
          const px = s(ev.year), near = done.filter(o => px - o.px < GAP);
          let k = 0;
          const off = n => (n % 2 ? 1 : -1) * Math.ceil(n / 2) * GAP * 0.5;
          while (near.some(o => Math.hypot(px - o.px, off(k) - o.dy) < GAP)) k++;
          ev.dy = off(k); done.push({ px, dy: ev.dy });
        }
        const lo = Math.min(...done.map(o => o.dy)), hi = Math.max(...done.map(o => o.dy));
        row.top = top; row.mid = top + PAD + R - 4.2 - lo + (narrow ? 4 : 0); row.end = row.mid + hi + PAD + (narrow ? 3 : 0); top = row.end;
      }
      bottom = top + 4; height = bottom + 66;
    }

    function drawAxis(){
      x = scaleAt(mix);
      rowLayer.selectAll('g').data(rows).join(e => { const g = e.append('g'); g.append('line'); g.append('text'); return g; }).each(function(row){
        const g = d3.select(this);
        g.select('line').attr('x1', 0).attr('x2', width).attr('y1', row.end).attr('y2', row.end);
        g.select('text').attr('x', 0).attr('y', row.mid + 4).text(row.name);
      });
      let free = -99;
      const ticks = (mix > 0.5 ? TRUE_TICKS : TICKS).map(y => ({ y, px: x(y), half: year(y).length * 3.3 }))
        .filter(t => t.px - t.half > free + 6 && (free = t.px + t.half));
      axisLayer.selectAll('text').data(ticks, t => t.y).join('text').attr('class', 'hx-tick').attr('x', t => t.px).attr('y', bottom + 16).text(t => year(t.y));
      const lanes = [-99, -99];
      const bars = data.eras.map(era => {
        const a = Math.max(x(Math.max(era.yearStart, FIRST)), GUTTER), b = x(Math.min(era.yearEnd, TODAY)), lane = a >= lanes[0] - 1 ? 0 : 1;
        lanes[lane] = b;
        return { era, a, b, lane };
      });
      // A name may run past its own bar as far as the next bar of its lane.
      const room = o => 2 * Math.min(width - (o.a + o.b) / 2, ...bars.filter(p => p !== o && p.lane === o.lane).map(p => p.a > o.a ? p.a - (o.a + o.b) / 2 : (o.a + o.b) / 2 - p.b));
      const g = eraLayer.selectAll('a').data(bars, b => b.era.id).join(e => {
        const link = e.append('a').attr('class', 'hx-era').attr('href', b => '#' + b.era.id).attr('aria-label', b => 'Read the chapter: ' + b.era.label);
        link.append('rect').attr('height', 3).attr('rx', 1.5); link.append('text'); return link;
      }).style('--era-color', b => b.era.color);
      g.select('rect').attr('x', b => b.a + 1).attr('width', b => Math.max(1.5, b.b - b.a - 2)).attr('y', b => bottom + 26 + b.lane * 21);
      g.select('text').attr('x', b => (b.a + b.b) / 2).attr('y', b => bottom + 42 + b.lane * 21)
        .text(b => narrow ? '' : [b.era.label, b.era.short].find(s => s && s.length * 6.4 + 6 < room(b)) || '');
      nameEra();
    }
    // A phone has room for one era's name: the one under the playhead.
    function nameEra(){
      if (!narrow) return;
      eraLayer.selectAll('a').select('text').attr('y', bottom + 62)
        .attr('x', b => { const half = b.era.label.length * 3.4; return Math.max(half, Math.min(width - half, (b.a + b.b) / 2)); })
        .text(b => b.era.id === events[at].era ? b.era.label : '');
    }

    function drawDots(){
      dotLayer.selectAll('circle').data(events).join(e => {
        const c = e.append('circle').attr('class', 'hx-ev').style('--era-color', ev => ev.color);
        c.append('title').text(ev => `${ev.display || year(ev.year)}: ${plain(ev.title)}`);
        return c;
      }).attr('cx', ev => x(ev.year)).attr('cy', ev => rows.find(r => r.name === ev.region6).mid + ev.dy)
        .attr('r', ev => ev.i === at ? R + 2 : R)
        .classed('is-past', ev => ev.i <= at).classed('is-now', ev => ev.i === at)
        .classed('is-hit', ev => !!hits && hits.has(ev.i)).classed('is-out', ev => !!hits && !hits.has(ev.i));
    }
    function drawHead(px){
      const right = px > width - 60, ev = events[at];
      head.select('line').attr('x1', px).attr('x2', px).attr('y1', 20).attr('y2', bottom);
      head.select('circle').attr('cx', px).attr('cy', bottom);
      flag.attr('x', right ? width : px).attr('y', 13).attr('text-anchor', right ? 'end' : 'middle').text(ev.display || year(ev.year));
    }

    function drawNote(){
      const recent = events.filter(ev => ev.year >= -3500).length, share = (LAST + 3500) / (LAST - FIRST);
      note.textContent = hits
        ? (hits.size ? `${hits.size} of ${events.length} match “${query}”. Press Enter for the next one.` : `Nothing matches “${query}”.`)
        : mix > 0.5 ? `To scale. Everything since the first writing, ${recent} of these ${events.length} marks, fits in the last ${Math.round(100 * share)}% of the line.`
          : 'The line is stretched so that recent centuries have room.';
    }

    function drawCard(){
      const ev = events[at], era = data.eras.find(e => e.id === ev.era);
      card.style.setProperty('--era-color', ev.color);
      const body = card.querySelector('.hx-ev');
      body.innerHTML = eventHTML(ev, { chapter: era });
      window.MVHistoryTypeset(body);
      $('.hx-prev').disabled = !at; $('.hx-next').disabled = at === events.length - 1;
      svg.attr('aria-valuenow', at + 1).attr('aria-valuetext', `${ev.display || year(ev.year)}, ${plain(ev.title)}`);
    }

    /** Makes breakthrough i the current one; the playhead slides there over `ms`. */
    function go(i, ms = 260){
      const from = x(events[at].year);
      at = Math.max(0, Math.min(events.length - 1, i));
      drawCard(); drawDots(); nameEra();
      const past = events.slice(0, at + 1);
      globe.show(past, events[at], hits && hits.size && hits.has(at) ? past.slice(-3) : past.slice(-6));
      const to = x(events[at].year);
      head.interrupt();
      if (!ms || still()) drawHead(to);
      else head.transition().duration(ms).ease(d3.easeCubicOut).tween('slide', () => t => drawHead(from + (to - from) * t));
    }

    // ----- Play: one breakthrough after another, faster once they come thick. -----
    function stop(){
      if (!playing) return;
      clearTimeout(playing); playing = 0;
      playBtn.setAttribute('aria-pressed', 'false'); playBtn.querySelector('span').textContent = 'Play'; card.setAttribute('aria-live', 'polite');
    }
    function tick(){
      if (at >= events.length - 1){ stop(); return; }
      const ms = at < 30 ? 1500 : 750;
      go(at + 1, ms * 0.7);
      playing = setTimeout(tick, ms);
    }
    playBtn.addEventListener('click', () => {
      if (playing){ stop(); return; }
      playBtn.setAttribute('aria-pressed', 'true'); playBtn.querySelector('span').textContent = 'Pause'; card.setAttribute('aria-live', 'off');
      if (at >= events.length - 1) go(0);
      playing = setTimeout(tick, 400);
    });

    // ----- True scale: the same marks on a line where every year is the same width. -----
    scaleBtn.addEventListener('click', () => {
      stop();
      const on = !toScale, from = mix, to = on ? 1 : 0;
      toScale = on; scaleBtn.textContent = on ? 'Stretch it again' : 'Draw to scale';
      const set = t => { mix = from + (to - from) * t; drawAxis(); drawDots(); drawHead(x(events[at].year)); drawNote(); };
      if (still()) set(1);
      else d3.select(plot).interrupt().transition().duration(1100).ease(d3.easeCubicInOut).tween('scale', () => set);
    });

    // ----- Pressing or dragging anywhere on the line takes the nearest mark. -----
    function nearest(e){
      const [px, py] = d3.pointer(e.sourceEvent || e, svg.node());
      const row = e.type === 'start' && events.find(ev => Math.hypot(x(ev.year) - px, rows.find(r => r.name === ev.region6).mid + ev.dy - py) < R + 3);
      return row ? row.i : d3.least(events, ev => Math.abs(x(ev.year) - px)).i;
    }
    svg.call(d3.drag().container(svg.node()).filter(e => !e.button && !e.target.closest('.hx-era'))
      .on('start', e => { stop(); svg.node().focus({ preventScroll: true }); go(nearest(e), 120); })
      .on('drag', e => { const i = nearest(e); if (i !== at) go(i, 90); }));
    svg.on('keydown', e => {
      const eraStart = d => { const ids = data.eras.map(o => o.id), k = ids.indexOf(events[at].era) + d; return events.findIndex(ev => ev.era === ids[k]); };
      const to = { ArrowRight: at + 1, ArrowUp: at + 1, ArrowLeft: at - 1, ArrowDown: at - 1, Home: 0, End: events.length - 1 }[e.key]
        ?? (e.key === 'PageUp' ? eraStart(1) : e.key === 'PageDown' ? eraStart(-1) : null);
      if (to === null) return;
      e.preventDefault(); stop(); if (to >= 0) go(to);
    });
    $('.hx-prev').addEventListener('click', () => { stop(); go(at - 1); });
    $('.hx-next').addEventListener('click', () => { stop(); go(at + 1); });

    // ----- Search. -----
    function find(q){
      query = q.trim();
      const low = window.MVMindmapCore.fold(query);   // as who's who: case and accents do not count
      hits = query ? new Set(events.filter(ev => low && ev.hay.includes(low)).map(ev => ev.i)) : null;
      drawDots(); drawNote();
      if (hits && hits.size && !hits.has(at)) go([...hits][0]);
    }
    search.addEventListener('input', () => { stop(); find(search.value); });
    search.addEventListener('keydown', e => {
      if (e.key !== 'Enter' || !hits || !hits.size) return;
      e.preventDefault(); stop();
      go([...hits].find(i => i > at) ?? [...hits][0]);
    });

    for (const ev of events) ev.region6 = regionOf(ev);
    function resize(){
      width = plot.clientWidth || width || 960; // no width of its own while figures are hidden
      layout();
      svg.attr('width', width).attr('height', height).attr('viewBox', `0 0 ${width} ${height}`);
      drawAxis(); drawDots(); drawHead(x(events[at].year));
    }
    new ResizeObserver(() => { if (plot.clientWidth && plot.clientWidth !== width) resize(); }).observe(plot);
    at = events.findIndex(ev => ev.year === 820);
    resize(); go(at, 0); drawNote();
    if (data.initialQuery){ search.value = data.initialQuery; find(data.initialQuery); }
    if (data.initialEvent >= 0) go(data.initialEvent, 0);

    // A name leads to who's who. This entry of the history keeps the breakthrough, the search and the link,
    // so that Back returns to them.
    card.addEventListener('click', e => {
      const a = e.target.closest('.hx-who');
      if (!a) return;
      const url = new URL(location.href);
      url.searchParams.delete('capstone');
      url.searchParams.set('event', events[at].id);
      if (query) url.searchParams.set('q', query); else url.searchParams.delete('q');
      history.replaceState({ who: a.getAttribute('href') }, '', url);
    });
    const left = history.state && history.state.who;
    const link = left && [...card.querySelectorAll('.hx-who')].find(a => a.getAttribute('href') === left);
    if (link) link.focus({ preventScroll: true });
    else if (data.initialEvent >= 0 && (performance.getEntriesByType('navigation')[0] || {}).type === 'navigate'){
      // Arriving at a breakthrough: its text takes the focus, on the screen (a phone has the globe above it).
      const title = card.querySelector('.hx-ev-title');
      title.tabIndex = -1;
      title.focus({ preventScroll: true });
      if (card.getBoundingClientRect().bottom > innerHeight) card.scrollIntoView({ block: 'center', behavior: 'instant' });
    }
  }

  window.MVHistoryStage = { init, eventHTML, year };
})();
