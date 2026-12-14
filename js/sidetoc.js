// ABOUTME: Builds the contents rail (aside.sidetoc) from the page's section anchors, marks the section being read
// ABOUTME: and each section's quiz state, and wires the Contents button (hide the rail; a drawer on narrow screens).
/*
 * Populates the empty <aside class="sidetoc"> scaffold every page ships with.
 * Two source modes:
 *   1. nav.toc-mirror (default for topic pages, tours, latex-cheatsheet, most
 *      capstones): clone the anchor links inside <nav class="toc">.
 *   2. main > section[id] scan (capstone-style story pages without a top-nav
 *      anchor list): walk the section ids directly.
 *
 * The aside's title is data-title="…" if set (tours.html uses "Tours"), else
 * the topic's name from js/section-map.js, else "On this page". On a topic
 * page each entry is number, title, and a mark for the section's quizzes:
 * a ring until all are passed (MVProgress), then a dot.
 *
 * Self-initializes on DOMContentLoaded — no init call required.
 */
(function(){
  function buildFromNav(aside, topnav){
    const srcs = [...topnav.querySelectorAll('a[href^="#"]')];
    if(!srcs.length) return null;
    const ol = document.createElement('ol');
    const sectionEntries = [];
    srcs.forEach(src => {
      const href = src.getAttribute('href');
      const id = href.slice(1);
      const target = document.getElementById(id);
      if(!target) return;
      const li = document.createElement('li');
      const a = document.createElement('a');
      a.href = href;
      const clone = src.cloneNode(true);
      clone.querySelectorAll('.katex-mathml').forEach(n => n.remove());
      const text = clone.textContent.replace(/[\u00a0]/g, ' ').replace(/\s+/g, ' ').trim();
      // "3 Natural transformations" -> number and title, so the rail can align them.
      const m = text.match(/^(\d+|·)\s+(.*)$/);
      if(m){
        a.appendChild(span('st-num', m[1]));
        a.appendChild(document.createTextNode(' '));
        a.appendChild(span('st-title', m[2]));
      } else {
        a.textContent = text;
      }
      li.appendChild(a);
      ol.appendChild(li);
      sectionEntries.push({a, s: target});
    });
    return sectionEntries.length ? { ol, sectionEntries } : null;
  }

  function span(cls, text){
    const s = document.createElement('span');
    s.className = cls;
    s.textContent = text;
    return s;
  }

  function topicTitle(){
    const map = window.__MV_SECTION_MAP;
    const m = location.pathname.match(/([^/]+)\.html$/);
    return (map && m && map[m[1]] && map[m[1]].title) || null;
  }

  // One mark per section that holds quizzes; refreshed when a quiz is
  // answered (any click inside a .quiz) or another tab changes progress.
  function addQuizMarks(entries){
    const P = window.MVProgress;
    if(!P) return;
    const rows = entries.map(({a, s}) => {
      const ids = [...s.querySelectorAll('.quiz[data-concept]')].map(q => q.getAttribute('data-concept'));
      if(!ids.length) return null;
      const mark = span('st-mark', '');
      a.appendChild(mark);
      return { mark, ids };
    }).filter(Boolean);
    if(!rows.length) return;
    function refresh(){
      const done = P.masteredSet ? P.masteredSet('v1') : null;
      rows.forEach(({mark, ids}) => {
        const n = ids.filter(id => done ? done.has(id) : P.isMastered(id)).length;
        mark.classList.toggle('is-done', n === ids.length);
        mark.classList.toggle('is-part', n > 0 && n < ids.length);
        mark.title = n === ids.length ? (ids.length === 1 ? 'Quiz passed' : 'All quizzes passed')
          : `${n} of ${ids.length} ${ids.length === 1 ? 'quiz' : 'quizzes'} passed`;
      });
    }
    refresh();
    document.addEventListener('click', (e) => {
      if(e.target.closest && e.target.closest('.quiz')) setTimeout(refresh, 0);
    });
    window.addEventListener('storage', (e) => { if(e.key === 'mvnb.progress.v1') refresh(); });
  }

  function buildFromSections(aside){
    const sections = [...document.querySelectorAll('main > section[id]')];
    if(!sections.length) return null;
    const ol = document.createElement('ol');
    const sectionEntries = [];
    for(const s of sections){
      const h = s.querySelector('h1, h2');
      if(!h) continue;
      const li = document.createElement('li');
      const a = document.createElement('a');
      a.href = '#' + s.id;
      a.textContent = h.textContent.trim();
      li.appendChild(a);
      ol.appendChild(li);
      sectionEntries.push({a, s});
    }
    return sectionEntries.length ? { ol, sectionEntries } : null;
  }

  function build(){
    const aside = document.querySelector('aside.sidetoc');
    if(!aside) return;
    const topnav = document.querySelector('nav.toc');
    const built = (topnav && buildFromNav(aside, topnav)) || buildFromSections(aside);
    if(!built) return;
    const titleText = aside.getAttribute('data-title') || topicTitle() || 'On this page';
    const title = document.createElement('div');
    title.className = 'sidetoc-title';
    title.textContent = titleText;
    aside.appendChild(title);
    aside.appendChild(built.ol);
    const links = [...built.ol.querySelectorAll('a')];
    const sections = built.sectionEntries;
    addQuizMarks(sections);
    function update(){
      const threshold = 140;
      let activeLink = sections[0].a;
      for(const {a, s} of sections){
        // A section the view hides (Quizzes only) has an empty box at the top.
        const r = s.getBoundingClientRect();
        if(r.height && r.top <= threshold) activeLink = a;
      }
      if(activeLink.classList.contains('active')) return;
      links.forEach(x => x.classList.remove('active'));
      activeLink.classList.add('active');
      // Keep the entry in view when the rail scrolls on its own (long pages),
      // without scrolling the page.
      const ar = activeLink.getBoundingClientRect(), rr = aside.getBoundingClientRect();
      if(aside.scrollHeight > aside.clientHeight && (ar.top < rr.top || ar.bottom > rr.bottom)){
        aside.scrollTop += ar.top - rr.top - rr.height / 3;
      }
    }
    update();
    let raf = 0;
    function schedule(){
      if(raf) return;
      raf = requestAnimationFrame(() => { raf = 0; update(); });
    }
    window.addEventListener('scroll', schedule, {passive: true});
    window.addEventListener('resize', schedule, {passive: true});

    // Topic pages render a Contents button in the bar: above 1180px it puts
    // the rail away and brings it back (MVDisplay's railHidden), below it
    // opens the rail as a slide-in drawer (notebook.css). Pages without the
    // button get one injected, for the drawer only.
    setupDrawer(aside);
  }

  function setupDrawer(aside){
    const topnav = document.querySelector('nav.toc');
    if(!topnav) return;

    // Inject the toggle button. Anchored to the right of nav.toc; CSS keeps
    // it hidden above 1180px.
    let toggle = topnav.querySelector('.sidetoc-drawer-toggle');
    if(!toggle){
      toggle = document.createElement('button');
      toggle.type = 'button';
      toggle.className = 'sidetoc-drawer-toggle';
      toggle.setAttribute('aria-label', 'Open sections');
      toggle.setAttribute('aria-expanded', 'false');
      toggle.setAttribute('aria-controls', aside.id || 'sidetoc-aside');
      if(!aside.id) aside.id = 'sidetoc-aside';
      toggle.textContent = 'Sections';
      // Topic pages end the bar with a "more" button; Sections goes before it.
      topnav.insertBefore(toggle, topnav.querySelector(':scope > .toc-more-btn'));
    }

    // Backdrop element shared with the drawer.
    let backdrop = document.querySelector('.sidetoc-backdrop');
    if(!backdrop){
      backdrop = document.createElement('div');
      backdrop.className = 'sidetoc-backdrop';
      document.body.appendChild(backdrop);
    }

    // The quiz-beside view tucks the rail away below 1700px (css/topic.css),
    // where the button opens it over the page as on a narrow screen.
    const besideTucked = () => document.documentElement.getAttribute('data-view') === 'beside' && window.innerWidth < 1700;
    const wide = () => window.innerWidth > 1180 && !besideTucked();
    const railShown = () => !document.documentElement.hasAttribute('data-hide-rail');
    // Pages without the reader's rail preference (meta pages) only use the drawer.
    const canHide = !!(window.MVDisplay && window.MVDisplay.toggleRail && toggle.hasAttribute('data-rail-toggle'));
    function syncExpanded(){
      toggle.setAttribute('aria-expanded', String(wide() && canHide ? railShown() : isOpen()));
      toggle.setAttribute('aria-label', wide() && canHide ? (railShown() ? 'Hide contents' : 'Show contents') : 'Open contents');
    }
    let lastFocused = null;
    function open(){
      lastFocused = document.activeElement;
      aside.classList.add('is-drawer-open');
      backdrop.classList.add('is-active');
      document.body.classList.add('sidetoc-locked');
      toggle.setAttribute('aria-expanded', 'true');
      // Focus into the drawer so SR / keyboard users land inside the panel.
      const firstLink = aside.querySelector('a');
      if(firstLink){ try { firstLink.focus({preventScroll: true}); } catch(_) {} }
    }
    function close(){
      aside.classList.remove('is-drawer-open');
      backdrop.classList.remove('is-active');
      document.body.classList.remove('sidetoc-locked');
      toggle.setAttribute('aria-expanded', 'false');
      // Restore focus to the toggle so keyboard tab order resumes naturally.
      if(lastFocused && typeof lastFocused.focus === 'function'){
        try { lastFocused.focus({preventScroll: true}); } catch(_) {}
      } else {
        try { toggle.focus({preventScroll: true}); } catch(_) {}
      }
      lastFocused = null;
    }
    function isOpen(){ return aside.classList.contains('is-drawer-open'); }

    toggle.addEventListener('click', () => {
      if(wide() && canHide){ window.MVDisplay.toggleRail(); syncExpanded(); return; }
      if(isOpen()) close(); else open();
    });
    document.addEventListener('mvdisplay:change', () => { if(wide() && isOpen()) close(); syncExpanded(); });
    syncExpanded();
    backdrop.addEventListener('click', close);
    aside.addEventListener('click', (e) => {
      // Close after the user picks a section so they're not staring at the drawer.
      if(e.target && e.target.closest && e.target.closest('a')) close();
    });
    document.addEventListener('keydown', (e) => {
      if(!isOpen()) return;
      if(e.key === 'Escape'){ close(); return; }
      // Keep Tab inside the open drawer (and its toggle).
      if(e.key !== 'Tab') return;
      const f = [toggle, ...aside.querySelectorAll('a[href]')];
      const i = f.indexOf(document.activeElement);
      e.preventDefault();
      f[e.shiftKey ? (i <= 0 ? f.length - 1 : i - 1) : (i < 0 || i === f.length - 1 ? 0 : i + 1)].focus();
    });
    // Crossing the breakpoint upward: reset drawer state. Always clear the
    // body lock — even if isOpen() reads false, a stale `sidetoc-locked` from
    // any other code path (or a disrupted close) shouldn't leave the page
    // un-scrollable. Reuses the same rAF schedule() throttle as the scroll
    // handler.
    let resizeRaf = 0;
    function onResize(){
      if(resizeRaf) return;
      resizeRaf = requestAnimationFrame(() => {
        resizeRaf = 0;
        if(wide()){
          if(isOpen()) close();
          document.body.classList.remove('sidetoc-locked');
        }
        syncExpanded();
      });
    }
    window.addEventListener('resize', onResize, {passive: true});
  }

  if(document.readyState === 'loading') document.addEventListener('DOMContentLoaded', build);
  else build();
})();
