// ABOUTME: Sets up the history page: reads history-data.js, links each breakthrough to its people and topic page, and
// ABOUTME: starts the opening figure, the globe beside the chapters, the lineages, the chapters' small figures and links.
(function(){
  'use strict';
  /** Typesets the $…$ maths of text a script has written. */
  window.MVHistoryTypeset = el => {
    if (el.textContent.includes('$') && window.renderMathInElement)
      window.renderMathInElement(el, { delimiters: [{ left: '$$', right: '$$', display: true }, { left: '$', right: '$', display: false }], throwOnError: false });
  };

  function prepare(raw){
    const topics = (window.__MVConcepts && window.__MVConcepts.topics) || {};
    const slugOf = href => href.replace(/^\.\//, '').replace(/\.html.*$/, '');
    const titleOf = href => (topics[slugOf(href)] && topics[slugOf(href)].title) || slugOf(href).replace(/-/g, ' ');
    const people = new Map(raw.people.map(p => [p.id, p])), eras = new Map(raw.eras.map(e => [e.id, e]));
    const short = { 'asian-islamic': 'Asia, Islam', prehistory: 'Prehist.', enlightenment: '18–19th C' };
    const data = { ...raw, personTopics: {} };
    data.eras = raw.eras.map(e => ({ ...e, short: short[e.id] }));
    data.events = raw.events.slice().sort((a, b) => a.year - b.year).map((ev, i) => {
      const who = (ev.who || []).map(id => people.get(id)).filter(Boolean);
      const names = who.map(p => p.name.replace(/ \(.*\)$/, '')).join(' and ');
      const topicTitle = ev.topicAnchor ? titleOf(ev.topicAnchor) : '';
      return { ...ev, i, people: who, topicTitle, color: eras.get(ev.era).color,
        hay: [ev.title, ev.summary, ev.city, ev.region, names, topicTitle].map(window.MVMindmapCore.fold).join(' | ') };
    });
    for (const ev of data.events) if (ev.topicAnchor) for (const id of ev.who || []){
      const list = data.personTopics[id] || (data.personTopics[id] = []);
      if (!list.some(t => t.href === ev.topicAnchor)) list.push({ href: ev.topicAnchor, title: ev.topicTitle });
    }
    // ?capstone=<id> opens on the people behind that goal's topic; ?q= on a search.
    const params = new URLSearchParams(location.search), cap = params.get('capstone');
    if (cap){
      const all = (window.__MVConcepts && window.__MVConcepts.capstones && window.__MVConcepts.capstones.capstones) || [];
      const goal = (all.find(c => c.id === cap) || { goal: cap }).goal;
      const topic = Object.values(topics).find(t => (t.concepts || []).some(c => c.id === goal));
      if (topic && data.events.some(ev => ev.topicTitle === topic.title)) data.initialQuery = topic.title;
    }
    if (!data.initialQuery) data.initialQuery = params.get('q') || '';
    // ?event=<id> opens on that breakthrough (who's who links to it); an id that is not there changes nothing.
    data.initialEvent = data.events.findIndex(ev => ev.id === params.get('event'));
    return data;
  }

  function start(){
    if (!window.HISTORY_DATA_RAW || !window.d3){
      document.querySelector('.hx-now').innerHTML = '<p>The timeline did not load. Reload the page to try again; the chapters below are complete without it.</p>';
      console.error('[history] history-data.js or vendor/d3 did not load');
      return;
    }
    const data = prepare(window.HISTORY_DATA_RAW);
    const part = (name, run) => { try { run(); } catch (err){ console.error(`[history] ${name} failed:`, err); } };

    part('icons', () => {
      for (const el of document.querySelectorAll('.person[data-person-id]')){
        const svg = window.MVHistoryIcons && window.MVHistoryIcons.get(el.dataset.personId);
        if (svg) el.querySelector('.glyph').innerHTML = svg;
      }
    });
    part('chapter figures', () => document.querySelectorAll('.era-toy').forEach(el => window.MVHistoryToys.init(el)));
    part('further', () => {
      const by = new Map();
      for (const x of data.further) by.set(x.section, [...(by.get(x.section) || []), x]);
      const dl = document.getElementById('further-grid');
      for (const [section, links] of by){
        const dt = document.createElement('dt'), dd = document.createElement('dd');
        dt.textContent = section;
        links.forEach((x, i) => { const a = document.createElement('a'); a.href = x.href; a.textContent = x.title; dd.append(i ? ', ' : '', a); });
        dl.append(dt, dd);
      }
    });

    // ----- Chapters open from their button, a link to them, or all at once. -----
    const all = [...document.querySelectorAll('details.era')], openAll = document.querySelector('.hx-open-all');
    openAll.addEventListener('click', () => {
      const on = openAll.getAttribute('aria-pressed') !== 'true';
      openAll.setAttribute('aria-pressed', on); openAll.textContent = on ? 'Close every chapter' : 'Open every chapter';
      all.forEach(d => { d.open = on; });
    });
    const openFor = () => {
      const target = document.getElementById(decodeURIComponent(location.hash.slice(1)));
      const chapter = target && (target.closest('details.era') || target.querySelector(':scope > details.era'));
      if (chapter && !chapter.open){ chapter.open = true; target.scrollIntoView(); }
    };
    openFor();
    addEventListener('hashchange', openFor);

    part('timeline', () => window.MVHistoryStage.init(document.getElementById('timeline'), data));
    part('chapter globe', () => window.MVHistorySide.init(document.querySelector('.hx-side'), data));
    part('lineages', () => window.MVHistoryLineage.init(document.getElementById('lineage-widget'), data));
  }
  if (document.readyState === 'loading') document.addEventListener('DOMContentLoaded', start); else start();
})();
