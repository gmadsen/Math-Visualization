// ABOUTME: Pure helpers behind topics.html (no DOM): grouping a field's topics by level, the filter's
// ABOUTME: matching across fields, progress counts and their words, and the field to open first.
//
// Kept apart from the page so the logic is unit-tested (scripts/test-topics-core.mjs).
// Text folding is MVMindmapCore.fold (js/mindmap-core.js), passed in as `fold`,
// so this filter and the home page's search treat accents and TeX alike.
(function (global) {
  'use strict';

  // concepts/index.json → levels, in reading order: the order a field's
  // groups are shown in.
  var LEVELS = ['prereq', 'standard', 'advanced', 'capstone'];

  // items: [{ level, … }] in page order → [{ level, items }] in LEVELS order,
  // empty groups left out. An unknown or missing level counts as standard,
  // which is what a card without a level badge means.
  function groupByLevel(items) {
    var by = {};
    LEVELS.forEach(function (l) { by[l] = []; });
    items.forEach(function (it) {
      by[LEVELS.indexOf(it.level) >= 0 ? it.level : 'standard'].push(it);
    });
    return LEVELS.filter(function (l) { return by[l].length; })
      .map(function (l) { return { level: l, items: by[l] }; });
  }

  // fields: [{ id, topics: [{ text, … }] }] where `text` is already folded.
  // Every word of the query must occur in a topic's text. Returns
  // { total, fields: [{ id, topics }] } with only the fields that match, in
  // page order; an empty query matches nothing (the page shows its field).
  function filterTopics(fields, query, fold) {
    var q = fold(query);
    var out = { total: 0, fields: [] };
    if (!q) return out;
    var words = q.split(' ');
    fields.forEach(function (f) {
      var hits = f.topics.filter(function (t) {
        for (var i = 0; i < words.length; i++) if (t.text.indexOf(words[i]) < 0) return false;
        return true;
      });
      if (hits.length) {
        out.fields.push({ id: f.id, topics: hits });
        out.total += hits.length;
      }
    });
    return out;
  }

  // The folded text a topic is filtered on: title, description and keywords.
  function topicText(title, desc, tags, fold) {
    return fold([title, desc, tags].join(' '));
  }

  // conceptIds of one topic + a mastered(id) test → its v1 progress.
  function topicProgress(conceptIds, mastered) {
    var n = 0;
    conceptIds.forEach(function (id) { if (mastered(id)) n++; });
    var total = conceptIds.length;
    return { mastered: n, total: total, started: n > 0, complete: total > 0 && n === total };
  }

  // Progress of every topic in a field → the field's totals.
  function fieldProgress(progresses) {
    var r = { topics: progresses.length, started: 0, complete: 0, mastered: 0, total: 0 };
    progresses.forEach(function (p) {
      if (p.started) r.started++;
      if (p.complete) r.complete++;
      r.mastered += p.mastered;
      r.total += p.total;
    });
    return r;
  }

  // The words a started card shows; null for a topic not started.
  function topicProgressText(p) {
    if (!p.started) return null;
    if (p.complete) return 'Complete: all ' + p.total + ' concepts';
    return p.mastered + ' of ' + p.total + ' concepts';
  }

  function plural(n, one, many) { return n + ' ' + (n === 1 ? one : many); }

  // The rail link's accessible name: "Analysis, 24 topics, 3 started, 1 complete".
  function fieldLabel(name, fp) {
    var s = name + ', ' + plural(fp.topics, 'topic', 'topics');
    if (fp.started) s += ', ' + fp.started + ' started';
    if (fp.complete) s += ', ' + fp.complete + ' complete';
    return s;
  }

  // MVProgress.entries() → the topic the reader most recently mastered a
  // concept in, or null. topicOf(conceptId) → topic slug or undefined.
  // Records without a timestamp (old schema) lose to any timed one.
  function latestTopic(entries, topicOf) {
    var best = null, bestAt = -1;
    entries.forEach(function (e) {
      var rec = e[1], topic = topicOf(e[0]);
      if (!rec || !rec.v1 || !topic) return;
      var at = rec.at || 0;
      if (at > bestAt) { best = topic; bestAt = at; }
    });
    return best;
  }

  // location.hash → a known field id, or null.
  function fieldFromHash(hash, ids) {
    var id = decodeURIComponent(String(hash || '').replace(/^#/, ''));
    return ids.indexOf(id) >= 0 ? id : null;
  }

  global.MVTopicsCore = {
    LEVELS: LEVELS, groupByLevel: groupByLevel, filterTopics: filterTopics, topicText: topicText,
    topicProgress: topicProgress, fieldProgress: fieldProgress, topicProgressText: topicProgressText,
    fieldLabel: fieldLabel, latestTopic: latestTopic, fieldFromHash: fieldFromHash,
  };
})(typeof window !== 'undefined' ? window : globalThis);
