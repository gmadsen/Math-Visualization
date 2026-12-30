// ABOUTME: Pure helpers behind pathway.html (no DOM): the route to a goal in study order, grouped by topic, the
// ABOUTME: next concept to study, which topics open on screen, the goal a visit opens on, and the route as Markdown.
//
// Kept apart from the page so the logic is unit-tested (scripts/test-pathway-core.mjs).
// A concept graph here is a Map id -> { topic, prereqs }, whose insertion order
// within a topic is the topic page's own order (concepts/<topic>.json).
(function (global) {
  'use strict';

  // The goal and everything it needs, transitively. Prereqs that name no
  // known concept are skipped, as the rest of the site does.
  function closure(goal, graph) {
    var keep = new Set();
    var stack = [goal];
    while (stack.length) {
      var id = stack.pop();
      if (keep.has(id) || !graph.has(id)) continue;
      keep.add(id);
      graph.get(id).prereqs.forEach(function (p) { stack.push(p); });
    }
    return keep;
  }

  // Strongly connected components of the topic graph (Tarjan). Concepts can
  // send topic A to B and B back to A; such topics are ranked together.
  function components(nodes, out) {
    var index = new Map(), low = new Map(), onStack = new Set(), stack = [], comps = [], n = 0;
    function visit(v) {
      index.set(v, n); low.set(v, n); n++;
      stack.push(v); onStack.add(v);
      (out.get(v) || []).forEach(function (w) {
        if (!index.has(w)) { visit(w); low.set(v, Math.min(low.get(v), low.get(w))); }
        else if (onStack.has(w)) low.set(v, Math.min(low.get(v), index.get(w)));
      });
      if (low.get(v) === index.get(v)) {
        var comp = [], w;
        do { w = stack.pop(); onStack.delete(w); comp.push(w); } while (w !== v);
        comps.push(comp);
      }
    }
    nodes.forEach(function (v) { if (!index.has(v)) visit(v); });
    return comps;
  }

  // Repeatedly take the smallest available item (by cmp) whose inputs are all
  // taken. `preds(x)` lists x's inputs among `items`.
  function orderedKahn(items, preds, cmp) {
    var waiting = new Map(), succ = new Map();
    items.forEach(function (x) { succ.set(x, []); });
    items.forEach(function (x) {
      var ps = preds(x);
      waiting.set(x, ps.length);
      ps.forEach(function (p) { succ.get(p).push(x); });
    });
    var ready = items.filter(function (x) { return waiting.get(x) === 0; });
    var out = [];
    while (ready.length) {
      ready.sort(cmp);
      var x = ready.shift();
      out.push(x);
      succ.get(x).forEach(function (s) {
        waiting.set(s, waiting.get(s) - 1);
        if (waiting.get(s) === 0) ready.push(s);
      });
    }
    return out;
  }

  // The route to `goal`: every concept it needs in an order that respects
  // every prerequisite, with each topic's concepts kept together and in page
  // order wherever the prerequisites allow. Topics are ranked by the topic
  // graph (a topic comes after the topics it draws on), ties by `topicCmp`.
  // The goal is the route's last concept and stands apart from the groups.
  // Returns { goal, order: [id], groups: [{ topic, ids }] }; a topic appears
  // in two groups only when its concepts and another topic's interleave.
  function route(goal, graph, topicCmp) {
    var keep = closure(goal, graph);
    var ids = [];
    graph.forEach(function (c, id) { if (keep.has(id)) ids.push(id); });
    var pageIndex = new Map();
    var seenInTopic = new Map();
    ids.forEach(function (id) {
      var t = graph.get(id).topic;
      var k = seenInTopic.get(t) || 0;
      pageIndex.set(id, k);
      seenInTopic.set(t, k + 1);
    });
    var inRoute = function (id) {
      return graph.get(id).prereqs.filter(function (p) { return keep.has(p); });
    };

    var topics = [];
    var out = new Map();
    ids.forEach(function (id) {
      var t = graph.get(id).topic;
      if (!out.has(t)) { out.set(t, new Set()); topics.push(t); }
    });
    ids.forEach(function (id) {
      var t = graph.get(id).topic;
      inRoute(id).forEach(function (p) {
        var pt = graph.get(p).topic;
        if (pt !== t) out.get(pt).add(t);
      });
    });
    var outLists = new Map();
    out.forEach(function (s, t) { outLists.set(t, Array.from(s)); });
    var comps = components(topics, outLists);
    var compOf = new Map();
    comps.forEach(function (c, i) { c.forEach(function (t) { compOf.set(t, i); }); });
    var compPreds = comps.map(function () { return new Set(); });
    out.forEach(function (targets, t) {
      targets.forEach(function (u) {
        if (compOf.get(t) !== compOf.get(u)) compPreds[compOf.get(u)].add(compOf.get(t));
      });
    });
    var compFirst = comps.map(function (c) { return c.slice().sort(topicCmp)[0]; });
    var compOrder = orderedKahn(comps.map(function (c, i) { return i; }),
      function (i) { return Array.from(compPreds[i]); },
      function (a, b) { return topicCmp(compFirst[a], compFirst[b]); });
    var topicRank = new Map();
    var r = 0;
    compOrder.forEach(function (i) {
      comps[i].slice().sort(topicCmp).forEach(function (t) { topicRank.set(t, r++); });
    });

    var order = orderedKahn(ids, inRoute, function (a, b) {
      var ta = topicRank.get(graph.get(a).topic), tb = topicRank.get(graph.get(b).topic);
      return ta - tb || pageIndex.get(a) - pageIndex.get(b);
    });
    // The goal is the closure's only sink, so it is already last; moving it
    // there anyway keeps the shape right if the graph has a stray cycle.
    order = order.filter(function (id) { return id !== goal; }).concat(keep.has(goal) ? [goal] : []);

    var groups = [];
    order.forEach(function (id) {
      if (id === goal) return;
      var t = graph.get(id).topic;
      var last = groups[groups.length - 1];
      if (last && last.topic === t) last.ids.push(id);
      else groups.push({ topic: t, ids: [id] });
    });
    return { goal: goal, order: order, groups: groups };
  }

  // Why `id` is on the route: the later concepts that use it directly, in route
  // order, each with its sentence ('' where none is written yet).
  // reason(user, id) -> the sentence. The goal comes last.
  function uses(id, order, graph, reason) {
    return order.filter(function (u) { return u !== id && graph.get(u).prereqs.indexOf(id) >= 0; })
      .map(function (u) { return { id: u, why: reason(u, id) || '' }; });
  }

  // The first concept in route order the reader can study now.
  function nextStep(order, stateOf) {
    for (var i = 0; i < order.length; i++) if (stateOf(order[i]) === 'ready') return order[i];
    return null;
  }

  function counts(ids, stateOf) {
    var c = { total: ids.length, mastered: 0, ready: 0, locked: 0 };
    ids.forEach(function (id) { c[stateOf(id)]++; });
    return c;
  }

  // Which topic groups open when a route is drawn, so the whole route, goal
  // included, fits in `capacity` rows: a row per group heading, one for the
  // goal, and one per concept of an open group. Everything if it fits; else
  // the group holding the next step (index `nextGroup`, -1 for none) and the
  // groups after it, in order, until the next one would not fit.
  function chooseOpen(groups, capacity, nextGroup) {
    var used = groups.length + 1;
    var all = groups.reduce(function (n, g) { return n + g.ids.length; }, 0);
    if (used + all <= capacity) return new Set(groups.map(function (g, i) { return i; }));
    var open = new Set();
    for (var i = Math.max(nextGroup, 0); nextGroup >= 0 && i < groups.length; i++) {
      if (used + groups[i].ids.length > capacity) break;
      used += groups[i].ids.length;
      open.add(i);
    }
    return open;
  }

  // The goal a visit opens on: the address (?goal= a concept or a capstone id,
  // or ?capstone=), then the reader's last goal, then the default.
  function resolveGoal(params, stored, isConcept, capstoneGoal, fallback) {
    var g = params.get('goal'), c = params.get('capstone');
    if (g && isConcept(g)) return g;
    if (g && capstoneGoal.has(g)) return capstoneGoal.get(g);
    if (c && capstoneGoal.has(c)) return capstoneGoal.get(c);
    if (stored && isConcept(stored)) return stored;
    return fallback;
  }

  // The route as a Markdown reading list. info(id) -> { title, href };
  // topicTitle(topic) -> its title.
  function planMarkdown(goalTitle, r, info, topicTitle) {
    var lines = ['# Route to ' + goalTitle, '', r.order.length + ' concepts, prerequisites first.', ''];
    function item(id) { var c = info(id); return '- [' + c.title + '](' + c.href + ')'; }
    r.groups.forEach(function (g) {
      lines.push('## ' + topicTitle(g.topic), '');
      g.ids.forEach(function (id) { lines.push(item(id)); });
      lines.push('');
    });
    lines.push('## Goal', '', item(r.goal), '');
    return lines.join('\n');
  }

  // Everything the reader has mastered, as Markdown to keep or share.
  // fields: [{ title, topics: [{ title, concepts: [{ title, blurb, mastered }] }] }]
  // in the order to print them.
  function masteredMarkdown(fields, isoDate) {
    var body = [], n = 0;
    fields.forEach(function (f) {
      var topics = f.topics.map(function (t) {
        var done = t.concepts.filter(function (c) { return c.mastered; });
        n += done.length;
        if (!done.length) return null;
        return ['### ' + t.title, ''].concat(done.map(function (c) {
          return '- **' + c.title + '**' + (c.blurb ? ': ' + c.blurb.trim() : '');
        }), ['']);
      }).filter(Boolean);
      if (topics.length) body.push('## ' + f.title, '');
      topics.forEach(function (t) { body.push.apply(body, t); });
    });
    var head = ['# Concepts I have mastered', '', n + (n === 1 ? ' concept' : ' concepts') + ', as of ' + isoDate + '.', ''];
    return head.concat(body).join('\n');
  }

  global.MVPathwayCore = {
    closure: closure, route: route, uses: uses, nextStep: nextStep, counts: counts,
    chooseOpen: chooseOpen, resolveGoal: resolveGoal, planMarkdown: planMarkdown,
    masteredMarkdown: masteredMarkdown,
  };
})(typeof window !== 'undefined' ? window : globalThis);
