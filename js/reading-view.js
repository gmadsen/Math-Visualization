// ABOUTME: The topic page's reading views (js/display-prefs.js sets html[data-view]): "beside" shows, right of the
// ABOUTME: text, the next quiz at or after the reader; "quiz" shows only quiz sections. Keeps the reader's place.
//
// Read (no data-view) is the page as rendered. Quiz beside the text: each
// quiz element is moved, not copied, into <div class="quiz-pane"> at the end
// of its own section, so its answers, tiers and listeners stay with it; a
// comment marks where it came from and it goes back there when the view is
// left. Not every section owns a quiz: a quiz at the end of section 6 may
// cover sections 4 to 6. So each pane reaches up from its section to the
// start of the stretch it covers (the section after the previous quiz's) and
// down past its section's end by its own height, and css/topic.css keeps its
// inner box just below the bar while that scrolls. Panes overlap where one
// stretch hands over to the next, so only one is shown: the first whose
// section has not yet scrolled past the top of the screen, which is the quiz
// for what is being read.
// Quizzes only: css/topic.css shows only the sections that own a quiz, their
// headings and quizzes; this file adds a "Read this section" link under each
// heading, and sends a link to a section without a quiz (the rail lists them
// all) to the next quiz below it, the quiz that covers it.
// Switching views keeps the section in view, at the same fraction of its
// height; a link to #section lands on it in any view (the sections stay).
(function () {
  if (typeof document === 'undefined') return;
  var root = document.documentElement;
  var BAR_GAP = 16;

  function view() { return root.getAttribute('data-view') || 'read'; }
  function sections() { return Array.prototype.slice.call(document.querySelectorAll('main > section[id]:not(.hero)')); }
  function barBottom() {
    var nav = document.querySelector('nav.toc');
    return nav ? nav.getBoundingClientRect().bottom : 0;
  }

  // ---- where the reader is ----
  var place = null;
  function measurePlace() {
    var top = barBottom() + BAR_GAP, best = null;
    sections().forEach(function (s) {
      var r = s.getBoundingClientRect();
      if (r.height && r.top <= top) best = { s: s, frac: r.height ? (top - r.top) / r.height : 0 };
    });
    place = best;
  }
  function ownsQuiz(s) { return !!s.querySelector('.quiz'); }
  // The section a reader asking for `s` is shown in the quizzes-only view:
  // itself if it owns a quiz, else the next one that does (or, past the last
  // quiz, the last one).
  function quizSectionFor(s) {
    var all = sections(), i = all.indexOf(s), owners = all.filter(ownsQuiz);
    if (ownsQuiz(s) || !owners.length) return s;
    for (var j = i + 1; j < all.length; j++) if (ownsQuiz(all[j])) return all[j];
    return owners[owners.length - 1];
  }
  function restorePlace(p) {
    if (!p) return;
    if (p.el) { // an element of its own, not a share of a section that may still grow above it
      window.scrollTo(0, Math.max(0, Math.round(window.scrollY + p.el.getBoundingClientRect().top - barBottom() - BAR_GAP)));
      return;
    }
    if (view() === 'quiz' && !ownsQuiz(p.s)) p = { s: quizSectionFor(p.s), frac: 0 };
    var r = p.s.getBoundingClientRect();
    var y = window.scrollY + r.top - barBottom() - BAR_GAP + Math.min(Math.max(p.frac, 0), 1) * r.height;
    window.scrollTo(0, Math.max(0, Math.round(y)));
  }
  // Content shown again by a switch can settle a moment later (figures that
  // size themselves once visible, typeset labels), moving the section after
  // the scroll. Hold the place while the page settles, until the reader
  // scrolls or a second and a half has passed; a link followed meanwhile
  // holds its own target instead (holdTarget).
  var release = null;
  function holdPlace(p) {
    if (release) release();
    restorePlace(p);
    var main = document.querySelector('main');
    if (!p || !main || typeof ResizeObserver !== 'function') return;
    var ro = new ResizeObserver(function () { restorePlace(p); });
    ro.observe(main);
    var timer = setTimeout(stop, 1500);
    var EVENTS = ['wheel', 'touchstart', 'keydown', 'mousedown'];
    function stop() {
      ro.disconnect();
      clearTimeout(timer);
      EVENTS.forEach(function (e) { window.removeEventListener(e, stop, true); });
      release = null;
    }
    EVENTS.forEach(function (e) { window.addEventListener(e, stop, true); });
    release = stop;
  }

  // ---- quiz beside the text ----
  var moved = [];
  var sizer = typeof ResizeObserver === 'function' ? new ResizeObserver(fitSections) : null;
  function fitSections() {
    var max = window.innerHeight - barBottom() - 2 * BAR_GAP;
    var all = sections(), from = all[0];
    var panes = document.querySelectorAll('main > section > .quiz-pane'), last = panes[panes.length - 1];
    all.forEach(function (s, i) {
      var pane = s.querySelector(':scope > .quiz-pane');
      if (!pane) return;
      var top = -Math.round(s.getBoundingClientRect().top - from.getBoundingClientRect().top) + 'px';
      // The last pane reaches no further than the page does: past its end it
      // would only add empty scroll.
      var reach = Math.min(pane.firstChild.scrollHeight, max);
      if (pane === last) reach = Math.max(0, Math.min(reach, Math.floor(pageBottom() - s.getBoundingClientRect().bottom)));
      var bottom = -reach + 'px';
      if (pane.style.top !== top) pane.style.top = top;
      if (pane.style.bottom !== bottom) pane.style.bottom = bottom;
      from = all[i + 1] || s;
    });
    showCurrentPane();
  }
  function pageBottom() {
    var end = document.querySelector('.page-end') || document.querySelector('main');
    return end.getBoundingClientRect().bottom;
  }
  function showCurrentPane() {
    var line = barBottom() + BAR_GAP, found = false;
    document.querySelectorAll('main > section > .quiz-pane').forEach(function (pane) {
      var on = !found && pane.parentNode.getBoundingClientRect().bottom > line;
      if (on) found = true;
      pane.classList.toggle('is-off', !on);
    });
  }
  function enterBeside() {
    var bySection = new Map();
    document.querySelectorAll('main .quiz').forEach(function (q) {
      var s = q.closest('main > section');
      if (!s) return;
      if (!bySection.has(s)) bySection.set(s, []);
      bySection.get(s).push(q);
    });
    bySection.forEach(function (quizzes, s) {
      var pane = document.createElement('div');
      pane.className = 'quiz-pane';
      var inner = document.createElement('div');
      inner.className = 'quiz-pane-inner';
      pane.appendChild(inner);
      quizzes.forEach(function (q) {
        var mark = document.createComment('quiz-pane');
        q.parentNode.insertBefore(mark, q);
        moved.push({ q: q, mark: mark });
        inner.appendChild(q);
        if (sizer) sizer.observe(q);
      });
      s.appendChild(pane);
    });
    // Sections above a pane settle (figures, typeset maths) and move where its
    // stretch starts. Writing the same values again changes no size, so this
    // stops as soon as the layout does.
    var main = document.querySelector('main');
    if (sizer && main) sizer.observe(main);
    fitSections();
  }
  function leaveBeside() {
    if (sizer) sizer.disconnect();
    moved.forEach(function (m) { m.mark.parentNode.insertBefore(m.q, m.mark); m.mark.remove(); });
    moved = [];
    document.querySelectorAll('main > section > .quiz-pane').forEach(function (pane) { pane.remove(); });
  }

  // ---- quizzes only: a way back to each section's text ----
  function addReadLinks() {
    sections().forEach(function (s) {
      var h = s.querySelector(':scope > h2');
      if (!h || s.querySelector(':scope > .mv-read-link')) return;
      var p = document.createElement('p');
      p.className = 'mv-read-link';
      var a = document.createElement('a');
      a.href = '#' + s.id;
      a.textContent = 'Read this section';
      a.addEventListener('click', function (e) {
        e.preventDefault();
        skipRestore = true;
        window.MVDisplay.setView('read');
        history.replaceState(null, '', '#' + s.id);
        holdPlace({ s: s, frac: 0 });
        h.setAttribute('tabindex', '-1');
        h.focus({ preventScroll: true });
      });
      p.appendChild(a);
      h.insertAdjacentElement('afterend', p);
    });
  }

  function holdTarget() {
    var id = location.hash ? decodeURIComponent(location.hash.slice(1)) : '';
    var t = id && document.getElementById(id);
    if (!t) return;
    var s = t.closest('main > section') || t;
    if (current === 'quiz' && s.matches('main > section') && !ownsQuiz(s)) { holdPlace({ s: s, frac: 0 }); return; }
    var sr = s.getBoundingClientRect(), tr = t.getBoundingClientRect();
    holdPlace({ s: s, frac: sr.height ? (tr.top - sr.top) / sr.height : 0 });
  }

  // Brings a quiz to the top of the screen, in whatever view the page is in,
  // and puts the focus on it (js/quiz.js, for a reader sent from review.html).
  // Asked for while the page loads, it is done again at the end of loading,
  // after the browser's own jump to the address's section, unless the reader
  // has started to move by then.
  function showQuiz(q) {
    var EVENTS = ['wheel', 'touchstart', 'keydown', 'mousedown'], moving = false;
    function note() { moving = true; }
    function show() {
      if (moving) return;
      var s = q.closest('main > section');
      holdPlace(current === 'beside' && s ? { s: s, frac: 0 } : { el: q });
      if (current === 'beside') {
        showCurrentPane();
        // A pane can hold several quizzes and scrolls by itself.
        var inner = q.closest('.quiz-pane-inner');
        if (inner) inner.scrollTop += q.getBoundingClientRect().top - inner.getBoundingClientRect().top;
      }
      q.setAttribute('tabindex', '-1');
      q.focus({ preventScroll: true });
    }
    function again() {
      show();
      EVENTS.forEach(function (e) { window.removeEventListener(e, note, true); });
    }
    EVENTS.forEach(function (e) { window.addEventListener(e, note, true); });
    show();
    if (document.readyState === 'complete') again();
    else window.addEventListener('load', function () { requestAnimationFrame(again); }, { once: true });
  }
  window.MVReadingView = { showQuiz: showQuiz };

  var current = 'read', skipRestore = false;
  function apply() {
    var next = view();
    if (next === current) return;
    var p = place;
    if (current === 'beside') leaveBeside();
    if (next === 'beside') enterBeside();
    current = next;
    if (skipRestore) { skipRestore = false; return; }
    holdPlace(p);
  }

  function init() {
    addReadLinks();
    measurePlace();
    apply();
    // A deep link must land on its target in whatever view the page is in;
    // moved quizzes and settling sections can shift it after the jump.
    if (current !== 'read') holdTarget();
    window.addEventListener('hashchange', function () { if (current !== 'read') holdTarget(); else if (release) release(); });
    var raf = 0;
    window.addEventListener('scroll', function () {
      if (!raf) raf = requestAnimationFrame(function () { raf = 0; measurePlace(); if (current === 'beside') showCurrentPane(); });
    }, { passive: true });
    window.addEventListener('resize', function () { if (current === 'beside') fitSections(); }, { passive: true });
    document.addEventListener('mvdisplay:change', apply);
    document.addEventListener('click', function (e) {
      if (current !== 'quiz' || e.defaultPrevented || e.button !== 0) return;
      var a = e.target.closest && e.target.closest('a[href^="#"]');
      var t = a && a.getAttribute('href').length > 1 && document.getElementById(decodeURIComponent(a.getAttribute('href').slice(1)));
      var s = t && t.closest('main > section');
      if (!s || ownsQuiz(s)) return;
      e.preventDefault();
      location.hash = '#' + quizSectionFor(s).id;
    });
  }
  if (document.readyState === 'loading') document.addEventListener('DOMContentLoaded', init);
  else init();
})();
