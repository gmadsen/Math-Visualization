// ABOUTME: The globe that stands beside the history page's chapters: it shows the chapter being read, lists that
// ABOUTME: chapter's breakthroughs, and turns to a mathematician's city as their entry is reached or clicked.
(function(){
  'use strict';

  function init(root, data){
    const { eventHTML, year } = window.MVHistoryStage;
    const list = root.querySelector('.hx-list'), title = root.querySelector('.hx-side-title');
    const globe = window.MVHistoryGlobe.create(root.querySelector('.hx-side-globe'), {
      label: 'A globe showing the cities of this chapter’s breakthroughs, listed below it.', maxZoom: 3, onPick: evs => open(evs[0].i),
    });
    const chapters = data.eras.map(era => ({ era, el: document.getElementById(era.id), events: data.events.filter(ev => ev.era === era.id) }));
    let chapter = null, now = null;

    function show(next){
      if (next === chapter) return;
      chapter = next; now = null;
      root.style.setProperty('--era-color', chapter.era.color);
      title.textContent = chapter.era.label;
      list.replaceChildren(...chapter.events.map(ev => {
        const li = document.createElement('li'), b = document.createElement('button'), more = document.createElement('div');
        b.type = 'button'; b.dataset.i = ev.i; b.setAttribute('aria-expanded', 'false');
        b.innerHTML = '<span class="hx-list-year"></span><span class="hx-list-title"></span>';
        b.firstChild.textContent = ev.display || year(ev.year); b.lastChild.textContent = ev.title;
        window.MVHistoryTypeset(b);
        more.className = 'hx-list-more'; more.hidden = true;
        b.addEventListener('click', () => (now === ev.i ? open(null) : open(ev.i)));
        li.append(b, more);
        return li;
      }));
      list.scrollTop = 0;
      draw();
    }
    function draw(){
      const ev = data.events[now];
      globe.show(chapter.events, ev, ev ? [ev] : chapter.events);
    }
    /** Opens breakthrough i in the list and turns the globe to it; null closes the open one. */
    function open(i){
      now = i;
      for (const b of list.querySelectorAll('button')){
        const on = +b.dataset.i === i, more = b.nextElementSibling;
        b.setAttribute('aria-expanded', on); more.hidden = !on;
        if (on && !more.firstChild){
          more.innerHTML = eventHTML(data.events[i], { heading: 'p', dated: false });
          more.querySelector('.hx-ev-title').remove();
          window.MVHistoryTypeset(more);
        }
        if (on) list.scrollTo({ top: b.offsetTop - 40, behavior: 'auto' });
      }
      draw();
    }

    // ----- What is being read decides the chapter and the city. -----
    const cards = [...document.querySelectorAll('.person[data-person-id]')].map(el => ({ el, id: el.dataset.personId }));
    const eventOf = id => chapter && chapter.events.find(ev => (ev.who || []).includes(id));
    let raf = 0, passed = null;
    function read(){
      raf = 0;
      const line = innerHeight * 0.45;
      // Above the first chapter the rail keeps the site's own accent.
      const before = chapters[0].el.getBoundingClientRect().top >= line;
      show(chapters.filter(c => c.el.getBoundingClientRect().top < line).pop() || chapters[0]);
      document.documentElement.style.setProperty('--section-accent', before ? 'var(--yellow)' : chapter.era.color);
      const here = cards.filter(c => c.el.offsetParent && chapter.el.contains(c.el) && c.el.getBoundingClientRect().top < line).pop();
      if ((here && here.id) === passed) return;
      passed = here && here.id;
      const ev = passed && eventOf(passed);
      if (ev) open(ev.i); else if (!here && now !== null) open(null);
    }
    addEventListener('scroll', () => { if (!raf) raf = requestAnimationFrame(read); }, { passive: true });
    addEventListener('resize', read);
    for (const { el, id } of cards){
      const go = e => {
        if (e.target.closest('a')) return;
        const c = chapters.find(o => o.el.contains(el));
        show(c);
        const ev = eventOf(id);
        if (ev) open(ev.i);
      };
      el.addEventListener('click', go);
    }
    read();
  }

  window.MVHistorySide = { init };
})();
