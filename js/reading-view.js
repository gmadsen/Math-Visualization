// ABOUTME: The topic page's reading views (js/display-prefs.js sets html[data-view]): "beside" moves each section's
// ABOUTME: quizzes into a pane right of its text; "quiz" shows headings and quizzes only. Keeps the reader's place.
//
// Read (no data-view) is the page as rendered. Quiz beside the text: each
// quiz element is moved, not copied, into <div class="quiz-pane"> at the end
// of its section, so its answers, tiers and listeners stay with it; a comment
// marks where it came from and it goes back there when the view is left.
// css/topic.css hangs the pane outside the column and keeps its inner box in
// view while the section scrolls; the section is held at least as tall as its
// pane so one section's quiz never runs into the next one's.
// Quizzes only: css/topic.css hides everything but headings and quizzes; this
// file adds a "Read this section" link under each heading.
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
  function restorePlace(p) {
    if (!p) return;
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
    document.querySelectorAll('main > section > .quiz-pane').forEach(function (pane) {
      var inner = pane.firstChild;
      pane.parentNode.style.minHeight = Math.min(inner.scrollHeight, max) + 'px';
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
    fitSections();
  }
  function leaveBeside() {
    if (sizer) sizer.disconnect();
    moved.forEach(function (m) { m.mark.parentNode.insertBefore(m.q, m.mark); m.mark.remove(); });
    moved = [];
    document.querySelectorAll('main > section > .quiz-pane').forEach(function (pane) {
      pane.parentNode.style.minHeight = '';
      pane.remove();
    });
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
    var sr = s.getBoundingClientRect(), tr = t.getBoundingClientRect();
    holdPlace({ s: s, frac: sr.height ? (tr.top - sr.top) / sr.height : 0 });
  }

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
      if (!raf) raf = requestAnimationFrame(function () { raf = 0; measurePlace(); });
    }, { passive: true });
    window.addEventListener('resize', function () { if (current === 'beside') fitSections(); }, { passive: true });
    document.addEventListener('mvdisplay:change', apply);
  }
  if (document.readyState === 'loading') document.addEventListener('DOMContentLoaded', init);
  else init();
})();
