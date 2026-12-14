// ABOUTME: Pure helpers behind index.html (no DOM): the typeahead's ranked topic-then-concept results,
// ABOUTME: the reader's next steps from their mastery, and the lucky button's pick.
//
// Kept apart from the page so the logic is unit-tested (scripts/test-home-core.mjs)
// instead of only exercised through a browser. The ranking itself is
// MVMindmapCore.searchConcepts (js/mindmap-core.js), passed in as `core`, so
// the mindmap's search and the home page's rank a title the same way.
(function (global) {
  'use strict';

  // Expand home-index.js's compact rows (scripts/lib/home-index.mjs) into the
  // {title, topicTitle, id} items searchConcepts ranks. `title` is display
  // text (TeX made readable); `_ft` is the folded raw title searchConcepts
  // matches on, so "zeta" finds `$\zeta$`.
  function prepare(raw, core) {
    var topics = raw.topics.map(function (t) {
      var sec = raw.sections[t[2]] || ['', 'b'];
      return { kind: 'topic', id: t[0], title: core.texToText(t[1]), _ft: core.fold(t[1]),
        topicTitle: sec[0], color: sec[1], href: './' + t[0] + '.html' };
    });
    var concepts = raw.concepts.map(function (c) {
      var t = topics[c[1]];
      return { kind: 'concept', id: '', title: core.texToText(c[0]), _ft: core.fold(c[0]),
        topicTitle: t.title, color: t.color, href: t.href + '#' + c[2] };
    });
    return { topics: topics, concepts: concepts };
  }

  // Topics first, then concepts, at most `limit` rows. Topics get at most
  // three rows when concepts are waiting, so a query that names a field
  // ("analysis") still shows concepts; either side fills the other's unused
  // rows. Returns { topics: [item], concepts: [item], total }.
  var TOPIC_ROWS = 3;
  function search(prepared, query, core, limit) {
    limit = limit || 8;
    var t = core.searchConcepts(prepared.topics, query, limit);
    var c = core.searchConcepts(prepared.concepts, query, limit);
    var nc = Math.min(c.results.length, limit - Math.min(t.results.length, TOPIC_ROWS));
    var nt = Math.min(t.results.length, limit - nc);
    return {
      topics: t.results.slice(0, nt).map(function (i) { return prepared.topics[i]; }),
      concepts: c.results.slice(0, nc).map(function (i) { return prepared.concepts[i]; }),
      total: t.total + c.total,
    };
  }

  // Prerequisite ids may be written "topic:concept"; mastery is keyed by the
  // bare concept id.
  function bareId(p) {
    var k = String(p).indexOf(':');
    return k >= 0 ? String(p).slice(k + 1) : String(p);
  }

  // Up to `limit` next steps, one per topic: in each topic, the first concept
  // (page order) that is not mastered and whose prerequisites all are.
  // Topics the reader has started come first, most-mastered first; then
  // topics they have not started but whose next concept their mastery has
  // unlocked (it has prerequisites, all mastered). A topic whose next concept
  // has no prerequisites is open to anyone, so it is not a step computed from
  // this reader's progress and is left out.
  // `topics` is concepts/bundle.js's __MVConcepts.topics; `isMastered(id)`
  // answers for the v1 tier. Returns [{ topicId, topicTitle, page, concept,
  // mastered, total }].
  function nextSteps(topics, isMastered, limit) {
    limit = limit || 3;
    var started = [], unlocked = [];
    Object.keys(topics).forEach(function (tid, order) {
      var t = topics[tid], cs = t.concepts || [];
      var mastered = 0, next = null;
      for (var i = 0; i < cs.length; i++) {
        if (isMastered(cs[i].id)) { mastered++; continue; }
        if (next) continue;
        var ps = cs[i].prereqs || [], ready = true;
        for (var j = 0; j < ps.length; j++) if (!isMastered(bareId(ps[j]))) { ready = false; break; }
        if (ready) next = cs[i];
      }
      if (!next) return;
      var step = { topicId: tid, topicTitle: t.title || tid, page: t.page || (tid + '.html'),
        concept: next, mastered: mastered, total: cs.length, order: order };
      if (mastered > 0) started.push(step);
      else if ((next.prereqs || []).length) unlocked.push(step);
    });
    started.sort(function (a, b) { return b.mastered - a.mastered || a.order - b.order; });
    return started.concat(unlocked).slice(0, limit);
  }

  // A random entry of the lucky list other than `lastKey` (the "page#widget"
  // picked last time), so two clicks in a row never land on the same widget.
  function luckyKey(entry) { return entry[0] + '#' + entry[1]; }
  function pickLucky(list, lastKey, rand) {
    var pool = list.filter(function (e) { return luckyKey(e) !== lastKey; });
    if (!pool.length) pool = list;
    if (!pool.length) return null;
    return pool[Math.min(pool.length - 1, Math.floor((rand || Math.random)() * pool.length))];
  }

  global.MVHomeCore = {
    prepare: prepare, search: search, nextSteps: nextSteps,
    pickLucky: pickLucky, luckyKey: luckyKey, bareId: bareId,
  };
})(typeof window !== 'undefined' ? window : globalThis);
