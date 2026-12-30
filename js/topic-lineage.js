// ABOUTME: The page opening's "Builds on" and "Leads to" lines: the other topics whose concepts this page's
// ABOUTME: concepts need, and those that need them, read from the page's part of the concept graph (concepts/pages/<topic>.js).
//
// Renders into the <div id="mv-lineage-mount"> that scripts/lib/topic-shell.mjs
// puts under the lede. Each line names topics, not concepts: a link goes to
// the first concept section involved, and its tooltip lists all of them. Up to
// MAX_SHOWN topics per line, most-connected first; the rest are behind an
// "and N more" button that lists them in place.
//
// Reads window.__MVConcepts. If it isn't loaded, the page isn't a
// registered topic, or there is nothing on either side, the mount stays
// hidden. html[data-hide-lineage] (js/display-prefs.js, "Links to other
// topics") hides it with the margin references.
(function () {
  'use strict';

  if (typeof document === 'undefined') return;

  var MAX_SHOWN = 6;

  function currentSlug() {
    var path = (typeof location !== 'undefined' && location.pathname) || '';
    var parts = path.split('/');
    var last = parts[parts.length - 1] || '';
    last = last.replace(/^\.\//, '');
    var m = last.match(/^(.+)\.html$/);
    return m ? m[1] : null;
  }

  // Walk window.__MVConcepts.topics and build two lookup maps:
  //   conceptById[id] = { id, title, topic, anchor, prereqs: [...] }
  //   consumersById[id] = [ <id of concept that prereqs id> ... ]
  function buildIndex(mvc) {
    var byId = {};
    var consumers = {};
    if (!mvc || !mvc.topics) return { byId: byId, consumers: consumers };
    var topics = mvc.topics;
    for (var topicSlug in topics) {
      if (!Object.prototype.hasOwnProperty.call(topics, topicSlug)) continue;
      var entry = topics[topicSlug];
      if (!entry || !entry.concepts) continue;
      for (var i = 0; i < entry.concepts.length; i++) {
        var c = entry.concepts[i];
        if (!c || !c.id) continue;
        byId[c.id] = {
          id: c.id,
          title: c.title || c.id,
          topic: topicSlug,
          anchor: c.anchor || '',
          prereqs: Array.isArray(c.prereqs) ? c.prereqs.slice() : []
        };
      }
    }
    for (var id in byId) {
      var prereqs = byId[id].prereqs;
      for (var j = 0; j < prereqs.length; j++) {
        var pre = prereqs[j];
        if (!byId[pre]) continue;
        (consumers[pre] = consumers[pre] || []).push(id);
      }
    }
    return { byId: byId, consumers: consumers };
  }

  function ownConceptIds(mvc, slug) {
    var out = [];
    if (!mvc || !mvc.topics || !mvc.topics[slug]) return out;
    var concepts = mvc.topics[slug].concepts || [];
    for (var i = 0; i < concepts.length; i++) {
      if (concepts[i] && concepts[i].id) out.push(concepts[i].id);
    }
    return out;
  }

  // Lineage: direct prereqs from *other* topics, and direct consumers
  // from *other* topics. Dedup by concept id, preserve first-seen order.
  // Other topics on each side of this page's concepts, grouped by topic:
  //   [{ topic, title, href, concepts: [title…] }], most edges first.
  function computeLineage(index, mvc, slug, ownIds) {
    var before = {}, after = {};
    function add(group, c) {
      if (!c || c.topic === slug) return;
      var g = group[c.topic];
      if (!g) {
        var t = mvc.topics[c.topic];
        g = group[c.topic] = { topic: c.topic, title: (t && t.title) || c.topic,
          href: './' + c.topic + '.html' + (c.anchor ? '#' + c.anchor : ''), concepts: [], order: Object.keys(group).length };
      }
      if (g.concepts.indexOf(c.title) < 0) g.concepts.push(c.title);
    }
    for (var k = 0; k < ownIds.length; k++) {
      var c = index.byId[ownIds[k]];
      if (!c) continue;
      for (var p = 0; p < c.prereqs.length; p++) add(before, index.byId[c.prereqs[p]]);
      var cs = index.consumers[ownIds[k]] || [];
      for (var q = 0; q < cs.length; q++) add(after, index.byId[cs[q]]);
    }
    function sorted(group) {
      return Object.keys(group).map(function (k) { return group[k]; })
        .sort(function (a, b) { return (b.concepts.length - a.concepts.length) || (a.order - b.order); });
    }
    return { before: sorted(before), after: sorted(after) };
  }

  function topicLink(g) {
    var a = document.createElement('a');
    a.href = g.href;
    a.textContent = g.title;
    a.title = g.concepts.join('; ');
    return a;
  }

  // "A, B, C and D" with links; past MAX_SHOWN, an "and N more" button
  // redraws the line with every topic (focus moves to the first new link).
  function fillList(value, groups) {
    var shown = groups.length <= MAX_SHOWN ? groups : groups.slice(0, MAX_SHOWN);
    for (var i = 0; i < shown.length; i++) {
      if (i > 0) value.appendChild(document.createTextNode(i === groups.length - 1 ? ' and ' : ', '));
      value.appendChild(topicLink(shown[i]));
    }
    if (shown.length === groups.length) return;
    value.appendChild(document.createTextNode(' and '));
    var more = document.createElement('button');
    more.type = 'button';
    more.className = 'ctx-more';
    more.textContent = (groups.length - shown.length) + ' more';
    more.addEventListener('click', function () {
      while (value.firstChild) value.removeChild(value.firstChild);
      for (var j = 0; j < groups.length; j++) {
        if (j > 0) value.appendChild(document.createTextNode(j === groups.length - 1 ? ' and ' : ', '));
        value.appendChild(topicLink(groups[j]));
      }
      value.querySelectorAll('a')[MAX_SHOWN].focus();
    });
    value.appendChild(more);
  }

  function row(label, groups) {
    var p = document.createElement('p');
    p.className = 'ctx-row';
    var l = document.createElement('span');
    l.className = 'ctx-label';
    l.textContent = label;
    var v = document.createElement('span');
    v.className = 'ctx-value';
    fillList(v, groups);
    p.appendChild(l);
    p.appendChild(v);
    return p;
  }

  function render() {
    var mount = document.getElementById('mv-lineage-mount');
    if (!mount) return;
    var mvc = window.__MVConcepts;
    var slug = currentSlug();
    if (!mvc || !mvc.topics || !slug || !mvc.topics[slug]) {
      mount.hidden = true;
      return;
    }
    var index = buildIndex(mvc);
    var lineage = computeLineage(index, mvc, slug, ownConceptIds(mvc, slug));
    if (!lineage.before.length && !lineage.after.length) {
      mount.hidden = true;
      return;
    }
    while (mount.firstChild) mount.removeChild(mount.firstChild);
    if (lineage.before.length) mount.appendChild(row('Builds on', lineage.before));
    if (lineage.after.length) mount.appendChild(row('Leads to', lineage.after));
    mount.hidden = false;
  }

  if (document.readyState === 'loading') {
    document.addEventListener('DOMContentLoaded', render);
  } else {
    render();
  }
})();
