// ABOUTME: topics.html's two panes: a rail of the fields beside the topics of the selected field, grouped by
// ABOUTME: level, with progress in words and a filter across every field. Without it the page is one long list.
//
// The page's markup stays the source of truth (many build scripts read it):
// the field links in nav.section-jump, then one div.sec heading + div.grid of
// a.card per field. This script, loaded deferred after js/progress.js,
// concepts/bundle.js, js/mindmap-core.js and js/topics-core.js, rearranges
// that markup once; it runs before DOMContentLoaded, so it reads the card
// descriptions before KaTeX typesets them. The selected field lives in the
// URL hash (#<field id> from concepts/sections.json), never in storage.
(function () {
  'use strict';
  var C = window.MVTopicsCore;
  var fold = window.MVMindmapCore && window.MVMindmapCore.fold;
  var main = document.querySelector('main');
  var jump = document.querySelector('nav.section-jump');
  if (!C || !fold || !main || !jump) return;

  var GLOSS = {
    prereq: 'background the field builds on',
    standard: 'the core of the field',
    advanced: 'builds on the core',
    capstone: 'where several threads meet',
  };

  function el(tag, cls, text) {
    var e = document.createElement(tag);
    if (cls) e.className = cls;
    if (text != null) e.textContent = text;
    return e;
  }
  function plural(n, one, many) { return n + ' ' + (n === 1 ? one : many); }
  function bar(fraction) {
    var b = el('span', 'tp-bar');
    var fill = el('span');
    fill.style.width = (100 * fraction).toFixed(1) + '%';
    b.appendChild(fill);
    b.setAttribute('aria-hidden', 'true');
    return b;
  }

  // ---- read the page and the reader's progress ----
  var bundle = window.__MVConcepts || {};
  var bundleTopics = bundle.topics || {};
  var fieldDesc = {};
  ((bundle.sections && bundle.sections.sections) || []).forEach(function (s) { fieldDesc[s.title] = s.description; });
  var P = window.MVProgress;
  var mastered = P && P.masteredSet ? P.masteredSet('v1') : new Set();

  var headings = {};
  Array.prototype.forEach.call(main.querySelectorAll(':scope > .sec'), function (s) {
    headings[s.textContent.trim()] = s;
  });

  var fields = [];
  Array.prototype.forEach.call(jump.querySelectorAll('a.sj-link'), function (link) {
    var name = link.textContent.trim();
    var sec = headings[name];
    var grid = sec && sec.nextElementSibling;
    if (!grid || !grid.classList.contains('grid')) return;
    var topics = Array.prototype.map.call(grid.querySelectorAll(':scope > a.card'), function (card) {
      var slug = (card.getAttribute('href') || '').replace(/^\.\//, '').replace(/\.html.*$/, '');
      var tt = card.querySelector('.tt');
      var badge = tt && tt.querySelector('.level');
      var title = tt ? tt.cloneNode(true) : null;
      if (title) Array.prototype.forEach.call(title.querySelectorAll('.level'), function (b) { b.remove(); });
      var text = function (sel) { var e = card.querySelector(sel); return e ? e.textContent : ''; };
      // The description is clamped to two lines; the whole of it, TeX made
      // readable, is the plate's tooltip.
      card.title = window.MVMindmapCore.texToText(text('.desc')).trim();
      var ids = ((bundleTopics[slug] || {}).concepts || []).map(function (c) { return c.id; });
      return {
        card: card, slug: slug,
        level: badge ? badge.classList[1] : 'standard',
        text: C.topicText(title ? title.textContent : '', text('.desc'), text('.tag'), fold),
        progress: C.topicProgress(ids, function (id) { return mastered.has(id); }),
      };
    });
    fields.push({
      id: link.getAttribute('href').replace(/^#/, ''), name: name, link: link, sec: sec, grid: grid, topics: topics,
      color: (link.className.match(/\bs-([a-z])\b/) || [])[1] || 'b',
    });
  });
  if (!fields.length) return;
  var ids = fields.map(function (f) { return f.id; });

  // ---- build the panes ----
  var panes = el('div', 'tp-panes');
  var rail = el('aside', 'tp-rail');
  var pane = el('div', 'tp-pane');
  jump.parentNode.insertBefore(panes, jump);
  rail.appendChild(jump);
  panes.appendChild(rail);
  panes.appendChild(pane);

  var find = el('div', 'tp-find');
  find.setAttribute('role', 'search');
  var input = el('input');
  input.id = 'tp-q';
  input.type = 'search';
  input.placeholder = 'Filter topics';
  input.setAttribute('aria-label', 'Filter topics in every field by title, description or keyword');
  input.setAttribute('aria-keyshortcuts', '/');
  input.setAttribute('aria-describedby', 'tp-hint');
  input.autocomplete = 'off';
  input.spellcheck = false;
  var hint = el('p', 'tp-hint');
  hint.id = 'tp-hint';
  var total = fields.reduce(function (n, f) { return n + f.topics.length; }, 0);
  hint.appendChild(document.createTextNode('Matches the names, descriptions and keywords of all ' + total + ' topics. ' +
    'To find a concept, use the search on the '));
  var homeLink = el('a', null, 'home page');
  homeLink.href = './index.html';
  hint.appendChild(homeLink);
  hint.appendChild(document.createTextNode('.'));
  var status = el('p', 'tp-status');
  status.setAttribute('role', 'status');
  find.appendChild(input);
  find.appendChild(hint);
  find.appendChild(status);
  pane.appendChild(find);

  fields.forEach(function (f) {
    var section = el('section', 'tp-field');
    section.hidden = true;
    f.sec.id = 'tp-h-' + f.id;
    f.sec.setAttribute('role', 'heading');
    f.sec.setAttribute('aria-level', '2');
    f.sec.setAttribute('data-color', f.color);
    f.sec.textContent = '';
    f.sec.appendChild(el('span', 'tp-name', f.name));
    f.count = el('span', 'tp-count', plural(f.topics.length, 'topic', 'topics'));
    f.sec.appendChild(f.count);
    section.setAttribute('aria-labelledby', f.sec.id);
    section.appendChild(f.sec);
    if (fieldDesc[f.name]) section.appendChild(el('p', 'tp-fdesc', fieldDesc[f.name]));
    // While filtering, the groups' grids dissolve into this one, so a field's
    // matches flow as one grid.
    var groups = el('div', 'tp-groups');
    section.appendChild(groups);
    f.groups = C.groupByLevel(f.topics).map(function (g) {
      var h = el('h3', 'tp-level');
      h.appendChild(el('span', 'tp-lv', g.level));
      h.appendChild(el('span', 'tp-gloss', GLOSS[g.level]));
      var grid = el('div', 'grid');
      g.items.forEach(function (t) { grid.appendChild(t.card); });
      groups.appendChild(h);
      groups.appendChild(grid);
      return { heading: h, grid: grid, items: g.items };
    });
    f.grid.remove();
    f.section = section;
    pane.appendChild(section);

    // Progress: on each started card, and summed on the field's rail link.
    f.topics.forEach(function (t) {
      var words = C.topicProgressText(t.progress);
      if (!words) return;
      var row = el('span', 'tp-prog' + (t.progress.complete ? ' done' : ''));
      row.appendChild(bar(t.progress.mastered / t.progress.total));
      row.appendChild(el('span', null, words));
      t.card.querySelector('.body').appendChild(row);
      if (t.progress.complete) t.card.classList.add('is-complete');
    });
    var fp = C.fieldProgress(f.topics.map(function (t) { return t.progress; }));
    f.link.appendChild(el('span', 'sj-count', String(f.topics.length)));
    if (fp.started) {
      f.link.appendChild(bar(fp.total ? fp.mastered / fp.total : 0));
      f.link.title = fp.mastered + ' of ' + fp.total + ' concepts done';
    }
    f.link.setAttribute('aria-label', C.fieldLabel(f.name, fp));
  });

  // ---- selecting a field ----
  var selected = null;
  var baseTitle = document.title;
  function byId(id) { for (var i = 0; i < fields.length; i++) if (fields[i].id === id) return fields[i]; return null; }

  // With no hash: the field of the topic the reader last mastered a concept
  // in, else the first field.
  function defaultField() {
    if (P && typeof P.entries === 'function') {
      var owner = {};
      Object.keys(bundleTopics).forEach(function (slug) {
        (bundleTopics[slug].concepts || []).forEach(function (c) { owner[c.id] = slug; });
      });
      var slug = C.latestTopic(P.entries(), function (id) { return owner[id]; });
      for (var i = 0; slug && i < fields.length; i++) {
        if (fields[i].topics.some(function (t) { return t.slug === slug; })) return fields[i].id;
      }
    }
    return fields[0].id;
  }

  function show(id) {
    if (input.value) { input.value = ''; applyFilter(); }
    selected = id;
    fields.forEach(function (f) {
      f.section.hidden = f.id !== id;
      if (f.id === id) f.link.setAttribute('aria-current', 'true');
      else f.link.removeAttribute('aria-current');
    });
    document.title = byId(id).name + ' — ' + baseTitle;
    if (panes.getBoundingClientRect().top < 0) panes.scrollIntoView({ block: 'start' });
    revealInStrip();
  }

  // On a narrow screen the field links are one row that scrolls sideways:
  // move it just far enough to show the selected field and the edge of the
  // next one. Only the row moves, never the page or the focus.
  var strip = jump.querySelector('ul');
  function revealInStrip() {
    if (!selected || strip.scrollWidth <= strip.clientWidth) return;
    var link = byId(selected).link.getBoundingClientRect();
    var row = strip.getBoundingClientRect();
    var spare = Math.max(0, Math.min(48, (row.width - link.width) / 2));
    if (link.left < row.left + spare) strip.scrollLeft -= row.left + spare - link.left;
    else if (link.right > row.right - spare) strip.scrollLeft += link.right - row.right + spare;
  }
  // Again when the row's own width changes (the rail becomes a row, a phone is
  // turned) and when the text face arrives and changes every link's.
  if (typeof ResizeObserver === 'function') new ResizeObserver(revealInStrip).observe(strip);
  if (document.fonts && document.fonts.ready) document.fonts.ready.then(revealInStrip);

  function fromLocation() { show(C.fieldFromHash(location.hash, ids) || defaultField()); }
  window.addEventListener('hashchange', fromLocation);
  // A click on the field already in the hash fires no hashchange; it still
  // has to end a filter and show the field.
  jump.addEventListener('click', function (e) {
    var a = e.target.closest('a.sj-link');
    var f = a && byId(a.getAttribute('href').replace(/^#/, ''));
    if (f && ('#' + f.id === location.hash || input.value)) show(f.id);
  });
  // Up and down move between the field links (Tab works too).
  jump.addEventListener('keydown', function (e) {
    var links = fields.map(function (f) { return f.link; });
    var i = links.indexOf(document.activeElement);
    if (i < 0) return;
    var j = { ArrowDown: i + 1, ArrowUp: i - 1, Home: 0, End: links.length - 1 }[e.key];
    if (j == null) return;
    e.preventDefault();
    links[(j + links.length) % links.length].focus();
  });

  // ---- the filter ----
  function applyFilter() {
    var q = input.value.trim();
    var r = C.filterTopics(fields, q, fold);
    var on = !!fold(q);
    pane.classList.toggle('tp-filtering', on);
    var hits = new Set();
    r.fields.forEach(function (f) { f.topics.forEach(function (t) { hits.add(t); }); });
    fields.forEach(function (f) {
      var n = 0;
      f.topics.forEach(function (t) {
        t.card.hidden = on && !hits.has(t);
        if (hits.has(t)) n++;
      });
      f.groups.forEach(function (g) {
        g.grid.hidden = on && !g.items.some(function (t) { return hits.has(t); });
      });
      f.section.hidden = on ? n === 0 : f.id !== selected;
      f.count.textContent = on ? n + ' of ' + plural(f.topics.length, 'topic', 'topics')
        : plural(f.topics.length, 'topic', 'topics');
    });
    status.textContent = '';
    if (!on) return;
    var quoted = '“' + q + '”';
    if (r.total) {
      status.textContent = (r.total === 1 ? '1 topic matches ' : r.total + ' topics match ') + quoted + ', in ' +
        plural(r.fields.length, 'field', 'fields') + '. Press Escape to see one field again.';
    } else {
      status.appendChild(document.createTextNode('No topic matches ' + quoted + '. Check the spelling or use fewer words, or '));
      var a = el('a', null, 'search the full text of every page');
      a.href = './search.html?q=' + encodeURIComponent(q);
      status.appendChild(a);
      status.appendChild(document.createTextNode('.'));
    }
  }
  input.addEventListener('input', applyFilter);
  input.addEventListener('keydown', function (e) {
    if (e.key === 'Escape' && input.value) {
      e.preventDefault();
      input.value = '';
      applyFilter();
    } else if (e.key === 'ArrowDown') {
      var first = pane.querySelector('.tp-field:not([hidden]) a.card:not([hidden])');
      if (first) { e.preventDefault(); first.focus(); }
    }
  });
  // "/" focuses the filter from anywhere, unless the reader is typing elsewhere;
  // Escape anywhere ends a filter.
  document.addEventListener('keydown', function (e) {
    if (e.defaultPrevented || e.ctrlKey || e.metaKey || e.altKey) return;
    var t = e.target;
    var typing = t && (t.isContentEditable || /^(INPUT|TEXTAREA|SELECT)$/.test(t.tagName));
    if (e.key === '/' && !typing) {
      e.preventDefault();
      input.focus();
      input.select();
    } else if (e.key === 'Escape' && input.value && t !== input) {
      input.value = '';
      applyFilter();
    }
  });

  fromLocation();
})();
