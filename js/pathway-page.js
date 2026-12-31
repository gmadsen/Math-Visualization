// ABOUTME: pathway.html's behaviour: the reader's goal, their progress and next concept, the route to the goal
// ABOUTME: by topic (open a topic, choose a concept for its details), the goal picker, and the record actions.
//
// The route logic is js/pathway-core.js (unit-tested); this file draws it and
// wires the controls. Data: window.__MVConcepts (concepts/bundle.js); mastery:
// window.MVProgress (js/progress.js). One click rule everywhere: choosing a
// concept shows its details under it, and the details carry the link to its
// page. Mastery is earned by the quiz on that page; "Mark as mastered" is the
// named exception for what the reader already knows.
(function () {
  'use strict';
  // Loaded with defer, so the page is parsed; anything that runs it earlier
  // (a test harness inlining it into <head>) waits for the page.
  if (document.readyState === 'loading') document.addEventListener('DOMContentLoaded', start);
  else start();

  function start() {
  var GOAL_KEY = 'mvnb.pathway.goal';
  var core = window.MVPathwayCore;
  var fold = window.MVMindmapCore ? window.MVMindmapCore.fold : function (s) { return String(s || '').toLowerCase(); };
  var $ = function (id) { return document.getElementById(id); };

  function esc(s) {
    return String(s).replace(/[&<>"']/g, function (c) {
      return { '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;', "'": '&#39;' }[c];
    });
  }
  function typeset(el) {
    if (!el) return;
    if (typeof window.renderMathInElement !== 'function') {
      setTimeout(function () { typeset(el); scheduleRefit(); }, 60);
      return;
    }
    window.renderMathInElement(el, {
      delimiters: [
        { left: '$$', right: '$$', display: true }, { left: '$', right: '$', display: false },
        { left: '\\(', right: '\\)', display: false }, { left: '\\[', right: '\\]', display: true },
      ],
      throwOnError: false,
      strict: function (c) { return c === 'unicodeTextInMathMode' ? 'ignore' : 'warn'; },
      macros: window.MVKatexMacros,
    });
  }
  function plural(n, one, many) { return n + ' ' + (n === 1 ? one : many); }
  function kebab(title) {
    return title.toLowerCase().replace(/&/g, 'and').replace(/[^a-z0-9]+/g, '-').replace(/^-|-$/g, '');
  }

  var B = window.__MVConcepts;
  if (!B || !core || !window.MVProgress) {
    $('pw').innerHTML = '<p class="pw-fail">The concept data did not load, so the route cannot be drawn. ' +
      'Reload the page to try again.</p>';
    console.error('[pathway] concepts/bundle.js did not load; build it with node scripts/rebuild.mjs --build-outputs');
    return;
  }

  // ---------- the concept graph ----------
  var sections = B.sections.sections;
  var capstones = B.capstones.capstones;
  var graph = new Map();        // id -> { topic, prereqs, why }, page order within a topic
  var info = new Map();         // id -> { id, title, blurb, href, topic }
  var topicTitle = {};
  B.index.topics.forEach(function (slug) {
    var t = B.topics[slug];
    if (!t) return;
    topicTitle[t.topic] = t.title;
    t.concepts.forEach(function (c) {
      graph.set(c.id, { topic: t.topic, prereqs: c.prereqs || [], why: c.why || {} });
      info.set(c.id, {
        id: c.id, title: c.title, blurb: c.blurb || '', topic: t.topic, page: t.page,
        href: './' + t.page + (c.anchor ? '#' + c.anchor : ''),
      });
    });
  });
  var fieldOf = {};
  sections.forEach(function (s, i) { s.topics.forEach(function (t) { fieldOf[t] = { index: i, section: s }; }); });
  function topicCmp(a, b) {
    var fa = fieldOf[a] ? fieldOf[a].index : 99, fb = fieldOf[b] ? fieldOf[b].index : 99;
    if (fa !== fb) return fa - fb;
    var ta = topicTitle[a] || a, tb = topicTitle[b] || b;
    return ta < tb ? -1 : ta > tb ? 1 : 0;
  }
  function reason(user, used) { return graph.get(user).why[used]; }
  var prereqMap = new Map();
  graph.forEach(function (c, id) { prereqMap.set(id, { prereqs: c.prereqs }); });
  var capByGoal = new Map(capstones.map(function (c) { return [c.goal, c]; }));
  var capGoalById = new Map(capstones.map(function (c) { return [c.id, c.goal]; }));
  var fieldByTitle = new Map(sections.map(function (s) { return [s.title, s]; }));

  // States are read once per drawing: MVProgress parses its record per call.
  var stateCache = new Map();
  function stateOf(id) {
    if (!stateCache.has(id)) stateCache.set(id, window.MVProgress.stateOf(id, prereqMap));
    return stateCache.get(id).state;
  }
  function tiersOf(id) { stateOf(id); return stateCache.get(id); }

  // ---------- page state ----------
  // fitted: the open topics are still the ones fitRoute chose; once the
  // reader opens, closes or chooses something, a refit would undo it.
  var S = { goal: null, route: null, open: new Set(), selected: null, query: '', fitted: false };

  function readStoredGoal() { try { return localStorage.getItem(GOAL_KEY); } catch (e) { return null; } }
  function storeGoal(id) { try { localStorage.setItem(GOAL_KEY, id); } catch (e) { /* private mode */ } }

  function syncUrl(push) {
    if (location.protocol === 'file:') return;
    var qs = new URLSearchParams();
    qs.set('goal', S.goal);
    if (S.selected) qs.set('selected', S.selected);
    try { history[push ? 'pushState' : 'replaceState'](null, '', '?' + qs.toString()); } catch (e) { /* sandboxed */ }
  }

  // ---------- icons: the state is a shape as well as a colour and a word ----------
  var ICON = {
    mastered: '<svg class="pw-ico is-mastered" viewBox="0 0 16 16" aria-hidden="true"><circle cx="8" cy="8" r="7"/><path d="M4.6 8.3l2.2 2.2 4.6-4.8"/></svg>',
    ready: '<svg class="pw-ico is-ready" viewBox="0 0 16 16" aria-hidden="true"><circle cx="8" cy="8" r="6"/><circle class="dot" cx="8" cy="8" r="2.4"/></svg>',
    locked: '<svg class="pw-ico is-locked" viewBox="0 0 16 16" aria-hidden="true"><rect x="3.5" y="7" width="9" height="7" rx="1.5"/><path d="M5.5 7V5.2a2.5 2.5 0 0 1 5 0V7"/></svg>',
  };
  var GOAL_ICON = '<svg class="pw-ico pw-goal-ico" viewBox="0 0 20 20" aria-hidden="true"><circle cx="10" cy="10" r="8.5"/><circle cx="10" cy="10" r="5"/><circle class="dot" cx="10" cy="10" r="1.8"/></svg>';

  function unmet(id) {
    return graph.get(id).prereqs.filter(function (p) { return graph.has(p) && stateOf(p) !== 'mastered'; });
  }
  function tagFor(id, next) {
    var st = stateOf(id);
    if (st === 'mastered') return '<span class="pw-tag is-mastered">mastered</span>';
    if (id === next) return '<span class="pw-tag is-next">study next</span>';
    if (st === 'ready') return '<span class="pw-tag is-ready">ready</span>';
    var n = unmet(id).length;
    return '<span class="pw-tag is-locked">needs ' + n + ' first</span>';
  }

  // ---------- the left column: goal, progress, next ----------
  function renderStand(next) {
    var g = info.get(S.goal);
    var cap = capByGoal.get(S.goal);
    var field = cap ? fieldByTitle.get(cap.section) : (fieldOf[g.topic] && fieldOf[g.topic].section);
    document.body.setAttribute('data-section', field ? kebab(field.title) : '');
    var fieldLink = $('pw-field');
    fieldLink.textContent = field ? field.title : '';
    fieldLink.href = './topics.html' + (field ? '#' + field.id : '');
    $('pw-goal-title').textContent = cap ? cap.title : g.title;
    $('pw-lede').textContent = cap ? cap.blurb : g.blurb;
    typeset($('pw-goal-title'));
    typeset($('pw-lede'));
    document.title = 'Pathway to ' + (cap ? cap.title : g.title).replace(/\$([^$]*)\$/g, '$1').replace(/\\infty/g, '∞') + ' — Interactive Mathematics Notebook';

    var n = core.counts(S.route.order, stateOf);
    var meter = $('pw-meter');
    meter.style.setProperty('--done', (n.total ? 100 * n.mastered / n.total : 0) + '%');
    meter.setAttribute('aria-valuenow', String(n.mastered));
    meter.setAttribute('aria-valuemax', String(n.total));
    meter.setAttribute('aria-valuetext', n.mastered + ' of ' + n.total + ' concepts mastered');
    $('pw-progress-text').innerHTML = n.mastered === n.total
      ? 'All <b>' + n.total + '</b> concepts on the route mastered.'
      : '<b>' + n.mastered + '</b> of ' + plural(n.total, 'concept', 'concepts') + ' mastered. ' +
        n.ready + ' ready to study, ' + n.locked + ' locked until what they need is mastered.';

    var box = $('pw-next-body');
    if (!next) {
      box.innerHTML = '<p class="pw-next-done">You have mastered this goal. Choose another, or go deeper with the harder questions on its page.</p>';
      return;
    }
    var c = info.get(next);
    var topic = topicTitle[c.topic] || c.topic;
    box.innerHTML =
      '<p class="pw-next-title"><a href="' + esc(c.href) + '">' + esc(c.title) + '</a></p>' +
      '<p class="pw-next-where">in ' + esc(topic) + (next === S.goal ? ', and it is the goal itself' : '') + '</p>' +
      (c.blurb ? '<p class="pw-next-blurb">' + esc(c.blurb) + '</p>' : '') +
      whyNext(next) +
      '<div class="pw-actions">' +
        '<a class="pw-btn pw-primary" href="' + esc(c.href) + '">Study it</a>' +
        '<button type="button" class="pw-btn" data-act="know" data-id="' + esc(next) + '">I know this: mark it mastered</button>' +
        '<button type="button" class="pw-btn pw-quiet" data-act="show" data-id="' + esc(next) + '">Show it in the route</button>' +
      '</div>';
    typeset(box);
  }

  // The reason for the next step: the first concept after it that uses it and says for what.
  function whyNext(next) {
    var u = core.uses(next, S.route.order, graph, reason).filter(function (x) { return x.why; })[0];
    return u ? '<p class="pw-next-why"><b>Why this step?</b> For ' + esc(info.get(u.id).title) + ': ' + esc(u.why) + '</p>' : '';
  }

  // ---------- the route ----------
  function groupOf(id) {
    for (var i = 0; i < S.route.groups.length; i++) if (S.route.groups[i].ids.indexOf(id) >= 0) return i;
    return -1;
  }

  function detailHtml(id, next) {
    var c = info.get(id);
    var t = tiersOf(id);
    var st = t.state;
    function link(p, why) {
      return '<li><button type="button" class="pw-link" data-act="select" data-id="' + esc(p) + '">' +
        ICON[stateOf(p)] + '<span>' + esc(info.get(p).title) + '</span></button>' +
        '<span class="pw-sr"> (' + stateOf(p) + ')</span>' + (why ? '<p class="pw-why">' + esc(why) + '</p>' : '') + '</li>';
    }
    var needs = graph.get(id).prereqs.filter(function (p) { return graph.has(p); });
    var leads = core.uses(id, S.route.order, graph, reason);
    var told = leads.some(function (u) { return u.why; });
    var stateWords = st === 'mastered'
      ? 'Mastered' + (t.expert ? ', with the harder and expert questions passed.' : t.hard ? ', with the harder questions passed.' : '.')
      : st === 'ready' ? (id === next ? 'Ready, and the next one on the route.' : 'Ready: everything it needs is mastered.')
      : 'Locked until ' + plural(unmet(id).length, 'concept it needs is', 'concepts it needs are') + ' mastered.';
    return '<p class="pw-d-state">' + stateWords + '</p>' +
      (c.blurb ? '<p class="pw-d-blurb">' + esc(c.blurb) + '</p>' : '') +
      '<div class="pw-d-lists">' +
        '<div><h4>Needs</h4>' + (needs.length ? '<ul>' + needs.map(function (p) { return link(p, reason(id, p)); }).join('') + '</ul>' : '<p>Nothing else: a place to start.</p>') + '</div>' +
        (leads.length ? '<div><h4>' + (told ? 'Why this step? It is used for' : 'Leads to, on this route') + '</h4><ul>' + leads.map(function (u) { return link(u.id, u.why); }).join('') + '</ul></div>' : '') +
      '</div>' +
      '<div class="pw-actions">' +
        '<a class="pw-btn pw-primary" href="' + esc(c.href) + '">Open it in ' + esc(topicTitle[c.topic] || c.topic) + '</a>' +
        (st === 'mastered'
          ? '<button type="button" class="pw-btn" data-act="unknow" data-id="' + esc(id) + '">Mark as not mastered</button>'
          : '<button type="button" class="pw-btn" data-act="know" data-id="' + esc(id) + '">I know this: mark it mastered</button>') +
      '</div>';
  }

  function conceptRow(id, next, isGoal) {
    var st = stateOf(id);
    var sel = S.selected === id;
    var c = info.get(id);
    return '<li class="pw-c is-' + st + (id === next ? ' is-next' : '') + (isGoal ? ' pw-goal' : '') + (sel ? ' is-selected' : '') + '" data-id="' + esc(id) + '">' +
      '<button type="button" class="pw-row" data-act="toggle" data-id="' + esc(id) + '" aria-expanded="' + sel + '" aria-controls="pw-d-' + esc(id) + '">' +
        (isGoal ? GOAL_ICON : ICON[st]) +
        (isGoal ? '<span class="pw-goal-label">Goal</span>' : '') +
        '<span class="pw-ct">' + esc(c.title) + '</span>' + tagFor(id, next) +
      '</button>' +
      '<div class="pw-detail" id="pw-d-' + esc(id) + '"' + (sel ? '' : ' hidden') + '>' + (sel ? detailHtml(id, next) : '') + '</div>' +
    '</li>';
  }

  function renderRoute(next) {
    var r = S.route;
    var q = fold(S.query);
    var words = q ? q.split(' ') : [];
    function hit(id) {
      if (!words.length) return true;
      var hay = fold(info.get(id).title + ' ' + (topicTitle[info.get(id).topic] || ''));
      return words.every(function (w) { return hay.indexOf(w) >= 0; });
    }
    var nTopics = new Set(r.groups.map(function (g) { return g.topic; })).size;
    var matches = 0;
    var html = r.groups.map(function (g, i) {
      var shown = g.ids.filter(hit);
      matches += shown.length;
      if (words.length && !shown.length) return '';
      var open = words.length ? true : S.open.has(i);
      var n = core.counts(g.ids, stateOf);
      var hasNext = g.ids.indexOf(next) >= 0;
      var cont = r.groups.slice(0, i).some(function (h) { return h.topic === g.topic; });
      var marks = g.ids.map(function (id) { return '<i class="pw-m is-' + stateOf(id) + '"></i>'; }).join('');
      var station = n.mastered === n.total ? 'is-done' : n.mastered ? 'is-part' : '';
      var tf = fieldOf[g.topic];
      return '<li class="pw-stop' + (open ? ' is-open' : '') + '" data-group="' + i + '">' +
        '<button type="button" class="pw-head" data-act="group" data-group="' + i + '" aria-expanded="' + open + '" aria-controls="pw-g-' + i + '">' +
          '<span class="pw-station ' + station + '" aria-hidden="true"></span>' +
          '<span class="pw-topic">' + esc(topicTitle[g.topic] || g.topic) + (cont ? ' <span class="pw-cont">continued</span>' : '') + '</span>' +
          (hasNext && !open ? '<span class="pw-tag is-next">study next</span>' : '') +
          '<span class="pw-marks" aria-hidden="true">' + marks + '</span>' +
          '<span class="pw-count">' + n.mastered + ' of ' + n.total + ' mastered</span>' +
        '</button>' +
        '<div class="pw-group" id="pw-g-' + i + '"' + (open ? '' : ' hidden') + '>' +
          '<ol class="pw-concepts">' + (open ? shown.map(function (id) { return conceptRow(id, next, false); }).join('') : '') + '</ol>' +
          (open && !words.length ? '<p class="pw-topic-link"><a href="./' + esc(g.topic) + '.html">The ' + esc(topicTitle[g.topic] || g.topic) + ' page</a>' +
            (tf ? ', in ' + esc(tf.section.title) : '') + '</p>' : '') +
        '</div>' +
      '</li>';
    }).join('');
    var goalHit = hit(r.goal);
    if (goalHit) matches++;
    html += '<li class="pw-stop pw-terminus"><ol class="pw-concepts">' + (goalHit ? conceptRow(r.goal, next, true) : '') + '</ol></li>';
    var line = $('pw-line');
    line.innerHTML = html;
    $('pw-route-sum').textContent = r.order.length === 1
      ? 'The goal needs nothing else.'
      : plural(r.order.length, 'concept', 'concepts') + ' in ' + plural(nTopics, 'topic', 'topics') + ', in study order.';
    $('pw-find-count').textContent = words.length ? (matches ? plural(matches, 'concept matches', 'concepts match') : 'No concept on this route matches') : '';
    var allOpen = r.groups.every(function (g, i) { return S.open.has(i); });
    var oa = $('pw-open-all');
    oa.textContent = allOpen ? 'Close all topics' : 'Open all topics';
    oa.hidden = !r.groups.length || !!words.length;
    typeset(line);
  }

  function render() {
    stateCache.clear();
    var next = core.nextStep(S.route.order, stateOf);
    renderStand(next);
    renderRoute(next);
    return next;
  }

  // Open what fits: on a desktop the whole route, goal included, stays in the
  // window, so a large route opens only the topic holding the next concept,
  // or none (the reader opens topics from there).
  function fitRoute(next) {
    var groups = S.route.groups;
    var nextGroup = next ? groupOf(next) : -1;
    var narrow = !!window.matchMedia && window.matchMedia('(max-width: 1023px)').matches;
    if (narrow) { S.open = new Set(nextGroup >= 0 ? [nextGroup] : []); renderRoute(next); return; }
    S.open = new Set();
    renderRoute(next);
    var line = $('pw-line');
    var head = line.querySelector('.pw-head');
    var rowH = head ? head.getBoundingClientRect().height : 28;
    var top = line.getBoundingClientRect().top + window.scrollY;
    var capacity = Math.floor((window.innerHeight - top - 12) / rowH);
    S.open = core.chooseOpen(groups, capacity, nextGroup);
    renderRoute(next);
    // Titles that wrap make rows taller than the estimate: while the goal is
    // below the window, close the last open topic.
    while (S.open.size && goalBottom() > window.innerHeight) {
      S.open.delete(Math.max.apply(null, Array.from(S.open)));
      renderRoute(next);
    }
  }
  // The web font and KaTeX arrive after the first fit and change row heights,
  // as does resizing the window: fit again while the fit is still the page's.
  var refitTimer = null;
  function scheduleRefit() {
    clearTimeout(refitTimer);
    refitTimer = setTimeout(function () {
      if (S.fitted && S.route) fitRoute(core.nextStep(S.route.order, stateOf));
    }, 100);
  }
  if (document.fonts && document.fonts.ready) document.fonts.ready.then(scheduleRefit);
  window.addEventListener('resize', scheduleRefit);
  function goalBottom() {
    var g = document.querySelector('.pw-terminus');
    return g ? g.getBoundingClientRect().bottom + window.scrollY : 0;
  }

  function setGoal(id, opts) {
    opts = opts || {};
    S.goal = id;
    S.route = core.route(id, graph, topicCmp);
    S.selected = opts.selected && S.route.order.indexOf(opts.selected) >= 0 ? opts.selected : null;
    S.query = '';
    $('pw-find').value = '';
    storeGoal(id);
    var next = render();
    fitRoute(next);
    S.fitted = true;
    if (S.selected) reveal(S.selected, false);
    updateHistoryLink();
    if (opts.url) syncUrl(opts.url === 'push');
  }

  function updateHistoryLink() {
    var cap = capByGoal.get(S.goal);
    var a = $('pw-history');
    a.hidden = !cap;
    if (cap) a.href = './history.html?capstone=' + encodeURIComponent(cap.id);
  }

  // Open the concept's topic, choose it, and bring it into view.
  function reveal(id, focus) {
    var gi = groupOf(id);
    if (gi >= 0) S.open.add(gi);
    S.fitted = false;
    S.selected = id;
    if (S.query && !fold(info.get(id).title).includes(fold(S.query))) { S.query = ''; $('pw-find').value = ''; }
    render();
    var row = document.querySelector('.pw-c[data-id="' + cssEsc(id) + '"] > .pw-row');
    if (row) {
      row.scrollIntoView({ block: 'nearest' });
      if (focus) row.focus({ preventScroll: true });
    }
    syncUrl(false);
  }
  function cssEsc(s) { return window.CSS && CSS.escape ? CSS.escape(s) : String(s).replace(/[^\w-]/g, '\\$&'); }

  // ---------- marking ----------
  var lastMark = null;
  function mark(id, on) {
    lastMark = { id: id, undo: window.MVProgress.setMastered(id, 'v1', on) };
    var keepFocus = document.activeElement && document.activeElement.closest && document.activeElement.closest('#pw-next') ? 'next' : null;
    render();
    say((on ? 'Marked ' : 'Unmarked ') + info.get(id).title + (on ? ' as mastered.' : ': no longer mastered.'), true);
    if (keepFocus === 'next') {
      var a = document.querySelector('#pw-next-body .pw-primary') || $('pw-next-h');
      if (a) a.focus({ preventScroll: true });
    } else {
      var row = document.querySelector('.pw-c[data-id="' + cssEsc(id) + '"] .pw-detail .pw-btn[data-act]');
      if (row) row.focus({ preventScroll: true });
    }
  }
  function say(text, undo) {
    var el = $('pw-status');
    el.innerHTML = '<span>' + esc(text) + '</span>' + (undo ? ' <button type="button" class="pw-link-btn" data-act="undo">Undo</button>' : '');
    typeset(el);
  }

  // ---------- events ----------
  document.addEventListener('click', function (ev) {
    var t = ev.target.closest && ev.target.closest('[data-act]');
    if (!t || !$('pw').contains(t)) return;
    var act = t.getAttribute('data-act'), id = t.getAttribute('data-id');
    S.fitted = false;
    if (act === 'group') {
      var gi = +t.getAttribute('data-group');
      if (S.open.has(gi)) S.open.delete(gi); else S.open.add(gi);
      renderRoute(core.nextStep(S.route.order, stateOf));
      var h = document.querySelector('.pw-head[data-group="' + gi + '"]');
      if (h) h.focus({ preventScroll: true });
    } else if (act === 'toggle') {
      S.selected = S.selected === id ? null : id;
      renderRoute(core.nextStep(S.route.order, stateOf));
      var r = document.querySelector('.pw-c[data-id="' + cssEsc(id) + '"] > .pw-row');
      if (r) { r.focus({ preventScroll: true }); if (S.selected) { var d = r.nextElementSibling; (d || r).scrollIntoView({ block: 'nearest' }); } }
      syncUrl(false);
    } else if (act === 'select' || act === 'show') {
      reveal(id, true);
    } else if (act === 'know') {
      mark(id, true);
    } else if (act === 'unknow') {
      mark(id, false);
    } else if (act === 'undo' && lastMark) {
      var undone = lastMark.undo();
      var title = info.get(lastMark.id).title;
      lastMark = null;
      render();
      say(undone ? 'Undone: ' + title + ' is as it was.'
        : 'Not undone: your progress on ' + title + ' has changed since.', false);
    }
  });

  $('pw-open-all').addEventListener('click', function () {
    S.fitted = false;
    var all = S.route.groups.every(function (g, i) { return S.open.has(i); });
    S.open = all ? new Set() : new Set(S.route.groups.map(function (g, i) { return i; }));
    renderRoute(core.nextStep(S.route.order, stateOf));
  });

  var findTimer = null;
  $('pw-find').addEventListener('input', function () {
    clearTimeout(findTimer);
    findTimer = setTimeout(function () { S.query = $('pw-find').value; renderRoute(core.nextStep(S.route.order, stateOf)); }, 100);
  });
  $('pw-find').addEventListener('keydown', function (ev) {
    if (ev.key === 'Escape' && this.value) { ev.stopPropagation(); this.value = ''; S.query = ''; renderRoute(core.nextStep(S.route.order, stateOf)); }
  });

  // Up and down move between the route's rows; Home and End to its ends.
  $('pw-line').addEventListener('keydown', function (ev) {
    if (['ArrowDown', 'ArrowUp', 'Home', 'End'].indexOf(ev.key) < 0) return;
    if (!ev.target.matches || !ev.target.matches('.pw-head, .pw-row')) return;
    var rows = [].slice.call(this.querySelectorAll('.pw-head, .pw-row')).filter(function (b) { return b.getClientRects().length; });
    var i = rows.indexOf(ev.target);
    var j = ev.key === 'ArrowDown' ? i + 1 : ev.key === 'ArrowUp' ? i - 1 : ev.key === 'Home' ? 0 : rows.length - 1;
    if (j < 0 || j >= rows.length) return;
    ev.preventDefault();
    rows[j].focus();
    rows[j].scrollIntoView({ block: 'nearest' });
  });

  // Page keys: "/" finds a concept, "n" shows the next one, as before.
  document.addEventListener('keydown', function (ev) {
    var t = ev.target;
    if (ev.metaKey || ev.ctrlKey || ev.altKey) return;
    if (t && (t.tagName === 'INPUT' || t.tagName === 'TEXTAREA' || t.tagName === 'SELECT' || t.isContentEditable)) return;
    if (ev.key === '/') { ev.preventDefault(); $('pw-find').focus(); $('pw-find').select(); }
    else if (ev.key === 'n' || ev.key === 'N') {
      var next = core.nextStep(S.route.order, stateOf);
      if (next) { ev.preventDefault(); reveal(next, true); }
    }
  });

  // ---------- the goal picker: a field, then a goal in it (S2) ----------
  var picker = $('pw-picker'), changeBtn = $('pw-change');
  var pickFields = sections.filter(function (s) { return capstones.some(function (c) { return c.section === s.title; }); });
  var pickField = null;
  function goalProgress(cap) {
    var ids = core.closure(cap.goal, graph);
    var n = 0;
    ids.forEach(function (id) { if (window.MVProgress.isMastered(id, 'v1')) n++; });
    return n ? n + ' of ' + ids.size + ' mastered' : plural(ids.size, 'concept', 'concepts');
  }
  function drawPicker() {
    var fieldsEl = $('pw-pick-fields');
    fieldsEl.innerHTML = pickFields.map(function (s) {
      var k = capstones.filter(function (c) { return c.section === s.title; }).length;
      var on = s.title === pickField;
      return '<button type="button" class="pw-pf" data-field="' + esc(s.title) + '" aria-pressed="' + on + '">' +
        '<span class="pw-pf-dot" style="--accent:var(--' + ({ b: 'blue', y: 'yellow', p: 'pink', v: 'violet', g: 'green', c: 'cyan', o: 'orange' }[s.color] || 'mute') + ')"></span>' +
        '<span>' + esc(s.title) + '</span><span class="pw-pf-n">' + k + '</span></button>';
    }).join('');
    var goals = capstones.filter(function (c) { return c.section === pickField; });
    var list = $('pw-pick-goals');
    list.setAttribute('aria-label', 'Goals in ' + pickField);
    list.innerHTML = goals.map(function (c) {
      var cur = c.goal === S.goal;
      return '<li><button type="button" class="pw-pg" data-goal="' + esc(c.goal) + '"' + (cur ? ' aria-current="true"' : '') + '>' +
        '<span class="pw-pg-t">' + esc(c.title) + '</span>' +
        '<span class="pw-pg-m">' + (cur ? 'Your goal now, ' : '') + goalProgress(c) + '</span></button></li>';
    }).join('');
    typeset(picker);
  }
  function openPicker() {
    var cap = capByGoal.get(S.goal);
    pickField = cap ? cap.section : pickFields[0].title;
    drawPicker();
    picker.hidden = false;
    changeBtn.setAttribute('aria-expanded', 'true');
    var cur = picker.querySelector('.pw-pg[aria-current]') || picker.querySelector('.pw-pg');
    (cur || picker).focus();
  }
  function closePicker(returnFocus) {
    if (picker.hidden) return;
    picker.hidden = true;
    changeBtn.setAttribute('aria-expanded', 'false');
    if (returnFocus) changeBtn.focus();
  }
  changeBtn.addEventListener('click', function () { if (picker.hidden) openPicker(); else closePicker(false); });
  picker.addEventListener('click', function (ev) {
    var f = ev.target.closest('.pw-pf');
    if (f) {
      pickField = f.getAttribute('data-field');
      drawPicker();
      var again = picker.querySelector('.pw-pf[aria-pressed="true"]');
      if (again) again.focus();
      return;
    }
    var g = ev.target.closest('.pw-pg');
    if (g) {
      var id = g.getAttribute('data-goal');
      closePicker(true);
      if (id !== S.goal) { setGoal(id, { url: 'push' }); say('Your goal is now ' + capByGoal.get(id).title + '.', false); }
    }
  });
  picker.addEventListener('keydown', function (ev) {
    if (ev.key === 'Escape') { ev.stopPropagation(); closePicker(true); return; }
    var inFields = ev.target.closest('.pw-pf'), inGoals = ev.target.closest('.pw-pg');
    if (!(inFields || inGoals) || ['ArrowDown', 'ArrowUp', 'ArrowLeft', 'ArrowRight'].indexOf(ev.key) < 0) return;
    ev.preventDefault();
    if (ev.key === 'ArrowRight' && inFields) { var first = picker.querySelector('.pw-pg'); if (first) first.focus(); return; }
    if (ev.key === 'ArrowLeft' && inGoals) { var on = picker.querySelector('.pw-pf[aria-pressed="true"]'); if (on) on.focus(); return; }
    if (ev.key !== 'ArrowDown' && ev.key !== 'ArrowUp') return;
    var sel = inFields ? '.pw-pf' : '.pw-pg';
    var all = [].slice.call(picker.querySelectorAll(sel));
    var i = all.indexOf(ev.target) + (ev.key === 'ArrowDown' ? 1 : -1);
    if (i < 0 || i >= all.length) return;
    if (inFields) {
      pickField = all[i].getAttribute('data-field');
      drawPicker();
      picker.querySelectorAll('.pw-pf')[i].focus();
    } else all[i].focus();
  });
  document.addEventListener('click', function (ev) {
    if (!picker.hidden && !picker.contains(ev.target) && !changeBtn.contains(ev.target)) closePicker(false);
  }, true);

  // ---------- the reader's record ----------
  function copy(text, done) {
    function fallback() {
      var ta = document.createElement('textarea');
      ta.value = text; ta.setAttribute('readonly', ''); ta.className = 'pw-offscreen';
      document.body.appendChild(ta); ta.select();
      var ok = false;
      try { ok = document.execCommand('copy'); } catch (e) { ok = false; }
      document.body.removeChild(ta);
      done(ok);
    }
    if (navigator.clipboard && navigator.clipboard.writeText) navigator.clipboard.writeText(text).then(function () { done(true); }, fallback);
    else fallback();
  }
  $('pw-copy-route').addEventListener('click', function () {
    var cap = capByGoal.get(S.goal);
    var md = core.planMarkdown(cap ? cap.title : info.get(S.goal).title, S.route,
      // Full addresses: the list is pasted into notes, where a relative link leads nowhere.
      function (id) { var c = info.get(id); return { title: c.title, href: new URL(c.href, location.href).href }; },
      function (t) { return topicTitle[t] || t; });
    copy(md, function (ok) { say(ok ? 'Copied the route as a Markdown list.' : 'Copying failed: your browser blocked the clipboard.', false); });
  });
  $('pw-copy-mastered').addEventListener('click', function () {
    var fields = sections.map(function (s) {
      return { title: s.title, topics: s.topics.filter(function (t) { return B.topics[t]; }).map(function (t) {
        return { title: topicTitle[t], concepts: B.topics[t].concepts.map(function (c) {
          return { title: c.title, blurb: c.blurb, mastered: window.MVProgress.isMastered(c.id, 'v1') };
        }) };
      }) };
    });
    copy(core.masteredMarkdown(fields, new Date().toISOString().slice(0, 10)), function (ok) {
      say(ok ? 'Copied what you have mastered as Markdown.' : 'Copying failed: your browser blocked the clipboard.', false);
    });
  });
  var eraseBox = $('pw-erase-confirm');
  $('pw-erase').addEventListener('click', function () {
    var n = 0;
    graph.forEach(function (c, id) { if (window.MVProgress.isMastered(id, 'v1')) n++; });
    $('pw-erase-count').textContent = n
      ? 'This erases your mastery of ' + plural(n, 'concept', 'concepts') + ' across the whole notebook, quizzes and marks alike. It cannot be undone.'
      : 'You have nothing mastered yet, so there is nothing to erase.';
    $('pw-erase-yes').hidden = !n;
    $('pw-erase-no').textContent = n ? 'Keep it' : 'Close';
    eraseBox.hidden = false;
    this.setAttribute('aria-expanded', 'true');
    // Focus the safe choice, so a stray Enter keeps the progress.
    $('pw-erase-no').focus();
  });
  function closeErase() { eraseBox.hidden = true; $('pw-erase').setAttribute('aria-expanded', 'false'); $('pw-erase').focus(); }
  $('pw-erase-no').addEventListener('click', closeErase);
  eraseBox.addEventListener('keydown', function (ev) { if (ev.key === 'Escape') { ev.stopPropagation(); closeErase(); } });
  $('pw-erase-yes').addEventListener('click', function () {
    window.MVProgress.clearAll();
    lastMark = null;
    closeErase();
    render();
    say('All progress erased.', false);
  });

  // Back and forward move between goals the reader chose.
  window.addEventListener('popstate', function () {
    var p = new URLSearchParams(location.search);
    var g = core.resolveGoal(p, readStoredGoal(), function (id) { return graph.has(id); }, capGoalById, capstones[0].goal);
    var sel = p.get('selected');
    if (g !== S.goal) setGoal(g, { selected: sel });
    else if (sel && sel !== S.selected && graph.has(sel)) reveal(sel, false);
  });

  // Another tab (a quiz passed on a topic page) changes mastery: redraw.
  window.addEventListener('storage', function (ev) {
    if (ev.key === 'mvnb.progress.v1' || ev.key === null) render();
  });

  // ---------- start ----------
  var params = new URLSearchParams(location.search);
  var first = core.resolveGoal(params, readStoredGoal(), function (id) { return graph.has(id); }, capGoalById, capstones[0].goal);
  var wantSel = params.get('selected');
  // A ?selected= concept outside the goal's route becomes the goal itself:
  // its own route is the one that contains it.
  if (wantSel && graph.has(wantSel) && !core.closure(first, graph).has(wantSel)) first = wantSel;
  setGoal(first, { selected: wantSel, url: 'replace' });
  }
})();
