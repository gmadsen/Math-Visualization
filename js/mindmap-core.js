// ABOUTME: Pure helpers behind mindmap.html (no DOM): ranked concept search, fitting and zooming the camera,
// ABOUTME: which label tier a zoom level shows, where labels fit on screen, prerequisite closure and the portrait rotation.
//
// Kept apart from the page so the parts with real logic are unit-tested
// (scripts/test-mindmap-core.mjs) instead of only exercised through a browser.
// Coordinates: the force layout lives in a fixed 2600×1560 "data" space; the
// page draws it in "display" space (the same, or rotated a quarter turn on a
// portrait screen); the camera {x, y, k} maps display space to stage pixels:
// screen = display * k + (x, y).
(function (global) {
  'use strict';

  // Zoom thresholds, in stage pixels per display unit. They are absolute,
  // not relative to the fitted view, because what decides whether labels fit
  // is how many concepts share a screenful.
  var TOPIC_K = 0.85;   // below: section names; from here: topic names
  var CONCEPT_K = 1.6;  // from here: concept titles
  var K_MIN = 0.08;
  var K_MAX = 12;

  // `kFit` is the zoom that shows the whole map. Topic names take over from
  // section names once the reader zooms in at all (1.5× the fit) — on a phone
  // that is well below TOPIC_K — while concept titles wait for an absolute
  // density, because that is what decides whether they fit.
  function labelTier(k, kFit) {
    if (k >= CONCEPT_K) return 'concepts';
    if (k >= Math.min(TOPIC_K, (kFit || Infinity) * 1.5)) return 'topics';
    return 'sections';
  }

  // [kMin, kMax] for a camera move meant to show `tier`: a section click lands
  // on topic names, a topic click on concept titles, on any screen size. The
  // margins keep a landing clear of a threshold, where a pixel of rounding
  // would flip the tier.
  function tierBand(tier, kFit) {
    var topicStart = Math.min(TOPIC_K, (kFit || Infinity) * 1.5);
    if (tier === 'concepts') return [CONCEPT_K * 1.08, CONCEPT_K * 2];
    if (tier === 'topics') return [topicStart * 1.04, CONCEPT_K * 0.92];
    return [K_MIN, topicStart * 0.96];
  }

  // ---- label placement (stage pixels; boxes are {x0, y0, x1, y1}) ----
  // `hard` boxes are the page's own controls (never covered); `soft` boxes are
  // labels already placed (covered only as a last resort for a must-show
  // label). Every returned box is wholly inside `bounds`: a name cut by the
  // stage edge reads as a different word.
  function hits(r, list, mx, my) {
    for (var i = 0; i < list.length; i++) {
      var p = list[i];
      if (r.x0 < p.x1 + mx && r.x1 + mx > p.x0 && r.y0 < p.y1 + my && r.y1 + my > p.y0) return true;
    }
    return false;
  }
  function isInside(r, b) {
    return r.x0 >= b.x0 && r.y0 >= b.y0 && r.x1 <= b.x1 && r.y1 <= b.y1;
  }
  function firstFree(cands, bounds, lists) {
    for (var i = 0; i < cands.length; i++) {
      var c = cands[i];
      if (!isInside(c, bounds)) continue;
      var ok = true;
      for (var j = 0; j < lists.length && ok; j++) if (hits(c, lists[j], 6, 2)) ok = false;
      if (ok) return c;
    }
    return null;
  }
  // Slide a box the least distance that puts it inside `b` (if it can fit).
  function clampInto(r, b) {
    var dx = r.x0 < b.x0 ? b.x0 - r.x0 : r.x1 > b.x1 ? b.x1 - r.x1 : 0;
    var dy = r.y0 < b.y0 ? b.y0 - r.y0 : r.y1 > b.y1 ? b.y1 - r.y1 : 0;
    return { x0: r.x0 + dx, y0: r.y0 + dy, x1: r.x1 + dx, y1: r.y1 + dy };
  }

  // A dot's label, o = {sx, sy, gap, w, h}: right of the dot, else left. With
  // `force` (the focused concept and its direct links, which must always be
  // named when there is room) it may also go above or below the dot, slide
  // along, or move rows away. Null when the dot is off the stage or no whole,
  // unobstructed placement exists.
  function placeLabel(o, bounds, hard, soft, force) {
    if (o.sx < bounds.x0 || o.sx > bounds.x1 || o.sy < bounds.y0 || o.sy > bounds.y1) return null;
    var h2 = o.h / 2;
    var right = { x0: o.sx + o.gap, y0: o.sy - h2, x1: o.sx + o.gap + o.w, y1: o.sy + h2 };
    var left = { x0: o.sx - o.gap - o.w, y0: o.sy - h2, x1: o.sx - o.gap, y1: o.sy + h2 };
    var hit = firstFree([right, left], bounds, [hard, soft]);
    if (hit || !force) return hit;
    var w2 = o.w / 2;
    var above = { x0: o.sx - w2, y0: o.sy - o.gap - o.h, x1: o.sx + w2, y1: o.sy - o.gap };
    var below = { x0: o.sx - w2, y0: o.sy + o.gap, x1: o.sx + w2, y1: o.sy + o.gap + o.h };
    var cands = [above, below];
    [right, left, above, below].forEach(function (c) { cands.push(clampInto(c, bounds)); });
    // Then rows further up or down, nearest first, as far as the stage goes:
    // a name a few rows from its dot (its link line still leads there) beats
    // two names printed over each other.
    var rows = Math.ceil((bounds.y1 - bounds.y0) / (o.h + 2));
    for (var row = 1; row <= rows; row++) {
      [row, -row].forEach(function (rw) {
        var dy = rw * (o.h + 2);
        [right, left, above].forEach(function (c) {
          var base = c === above ? o.sy - h2 : c.y0;
          cands.push(clampInto({ x0: c.x0, y0: base + dy, x1: c.x1, y1: base + dy + o.h }, bounds));
        });
      });
    }
    // No overlap fallback: two names printed over each other name neither.
    return firstFree(cands, bounds, [hard, soft]);
  }

  // A name centred on (cx, cy), o = {cx, cy, w, h}: slid inside the stage and,
  // to clear controls and other names, nudged up to five rows up or down and
  // up to its width sideways, nearest spot first. On a narrow phone the
  // section names crowd the middle of the map; this keeps all of them.
  var NUDGES = (function () {
    var list = [];
    for (var r = -5; r <= 5; r++) for (var c = -2; c <= 2; c++) list.push([c, r]);
    return list.sort(function (a, b) { return (a[0] * a[0] * 2 + a[1] * a[1]) - (b[0] * b[0] * 2 + b[1] * b[1]); });
  })();
  function placeBox(o, bounds, hard, soft) {
    var cands = NUDGES.map(function (n) {
      var cx = o.cx + n[0] * o.w / 2, cy = o.cy + n[1] * (o.h + 4);
      return clampInto({ x0: cx - o.w / 2, y0: cy - o.h / 2, x1: cx + o.w / 2, y1: cy + o.h / 2 }, bounds);
    });
    return firstFree(cands, bounds, [hard, soft]);
  }

  // A disc's name, o = {cx, cy, r, w, h}: under the disc, over it, or beside
  // it, touching nothing in `hard` or `soft`. Null when none is free: a name
  // further off, or over a neighbouring disc, would seem to name something else.
  function placeByDisc(o, bounds, hard, soft) {
    var w2 = o.w / 2, h2 = o.h / 2, off = o.r + h2 + 2, side = o.r + w2 + 4;
    var cands = [[0, off], [0, -off], [side, 0], [-side, 0],
      [w2 * 0.7, off], [-w2 * 0.7, off], [w2 * 0.7, -off], [-w2 * 0.7, -off]].map(function (c) {
      return { x0: o.cx + c[0] - w2, y0: o.cy + c[1] - h2, x1: o.cx + c[0] + w2, y1: o.cy + c[1] + h2 };
    });
    return firstFree(cands, bounds, [hard, soft]);
  }

  // Dots keep a constant on-screen size while zooming in, but shrink when the
  // whole map is squeezed onto a phone so 1,400 dots don't merge into a blob.
  function nodeScale(k) {
    return Math.max(0.45, Math.min(1, k / 0.45));
  }

  function clampK(k) {
    return Math.max(K_MIN, Math.min(K_MAX, k));
  }

  // Camera that shows `box` (display coords) centred in `rect` (stage px)
  // with `pad` px to spare on every side, zoom clamped to [kMin, kMax].
  function fitView(box, rect, pad, kMin, kMax) {
    var w = Math.max(1, box.x1 - box.x0);
    var h = Math.max(1, box.y1 - box.y0);
    var k = Math.min((rect.w - 2 * pad) / w, (rect.h - 2 * pad) / h);
    if (kMin != null) k = Math.max(kMin, k);
    if (kMax != null) k = Math.min(kMax, k);
    k = clampK(k);
    return {
      x: rect.x + rect.w / 2 - (box.x0 + w / 2) * k,
      y: rect.y + rect.h / 2 - (box.y0 + h / 2) * k,
      k: k,
    };
  }

  // Zoom by `factor` keeping the display point under stage pixel (px, py)
  // where it is.
  function zoomAbout(view, px, py, factor) {
    var k = clampK(view.k * factor);
    var dx = (px - view.x) / view.k;
    var dy = (py - view.y) / view.k;
    return { x: px - dx * k, y: py - dy * k, k: k };
  }

  function boxOf(points) {
    var b = { x0: Infinity, y0: Infinity, x1: -Infinity, y1: -Infinity };
    for (var i = 0; i < points.length; i++) {
      var p = points[i];
      if (p.x < b.x0) b.x0 = p.x;
      if (p.x > b.x1) b.x1 = p.x;
      if (p.y < b.y0) b.y0 = p.y;
      if (p.y > b.y1) b.y1 = p.y;
    }
    return b;
  }

  // Portrait screens show the landscape layout turned a quarter clockwise, so
  // the map fills a phone held upright instead of a thin strip across it.
  function toDisplay(x, y, portrait, dataH) {
    return portrait ? { x: dataH - y, y: x } : { x: x, y: y };
  }
  function displayDeltaToData(dx, dy, portrait) {
    return portrait ? { x: dy, y: -dx } : { x: dx, y: dy };
  }

  // Every concept `start` rests on: the transitive closure over prerequisite
  // edges (inAdj[i] lists i's prerequisites). Excludes `start`.
  function prerequisiteClosure(inAdj, start) {
    var seen = new Set([start]);
    var queue = [start];
    for (var q = 0; q < queue.length; q++) {
      var list = inAdj[queue[q]];
      for (var j = 0; j < list.length; j++) {
        if (!seen.has(list[j])) { seen.add(list[j]); queue.push(list[j]); }
      }
    }
    seen.delete(start);
    return seen;
  }

  // Lower-case, accents folded, TeX delimiters and commands dropped, so
  // "kahler" finds "Kähler", "sierpinski" "Sierpiński" and "infty categories" finds "$\infty$-categories".
  // Letters that do not come apart into a base letter and an accent.
  var LETTERS = { 'ł': 'l', 'Ł': 'L', 'ø': 'o', 'Ø': 'O', 'đ': 'd', 'Đ': 'D', 'ı': 'i', 'ß': 'ss', 'æ': 'ae', 'Æ': 'AE', 'œ': 'oe', 'Œ': 'OE' };
  function fold(s) {
    return String(s || '')
      .replace(/[łŁøØđĐıßæÆœŒ]/g, function (c) { return LETTERS[c]; })
      .normalize('NFD').replace(/[̀-ͯ]/g, '')
      .replace(/\$/g, ' ').replace(/\\([a-zA-Z]+)/g, '$1').replace(/[{}^_\\]/g, ' ')
      .toLowerCase().replace(/[^a-z0-9Ͱ-Ͽ]+/g, ' ').trim();
  }

  // Ranked search over items {title, topicTitle, id}. Every query word must
  // appear in the title, topic or id. Rank: exact title, title prefix, a title
  // word starting with the query, query inside the title, all words in the
  // title, matched only through topic or id; ties go to the shorter title.
  // A leading "The"/"A"/"An" is ignored for ranking.
  // Returns { total, results: [index, …] } with at most `limit` results.
  function searchConcepts(items, query, limit) {
    var q = fold(query);
    if (!q) return { total: 0, results: [] };
    var words = q.split(' ');
    var scored = [];
    for (var i = 0; i < items.length; i++) {
      var it = items[i];
      var title = it._ft != null ? it._ft : fold(it.title);
      var hay = title + ' ' + fold(it.topicTitle) + ' ' + fold(String(it.id).replace(/-/g, ' '));
      var all = true;
      for (var w = 0; w < words.length; w++) if (hay.indexOf(words[w]) < 0) { all = false; break; }
      if (!all) continue;
      // Rank on the title without a leading article: "The Yoneda lemma" is a
      // prefix hit for "yoneda".
      title = title.replace(/^(the|a|an) /, '');
      var score;
      if (title === q) score = 0;
      else if (title.indexOf(q) === 0) score = 1;
      else if ((' ' + title).indexOf(' ' + q) >= 0) score = 2;
      else if (title.indexOf(q) >= 0) score = 3;
      else {
        var inTitle = true;
        for (var v = 0; v < words.length; v++) if (title.indexOf(words[v]) < 0) { inTitle = false; break; }
        score = inTitle ? 4 : 5;
      }
      scored.push({ i: i, score: score, len: title.length, title: title });
    }
    scored.sort(function (a, b) {
      return a.score - b.score || a.len - b.len || (a.title < b.title ? -1 : a.title > b.title ? 1 : a.i - b.i);
    });
    return { total: scored.length, results: scored.slice(0, limit || 8).map(function (s) { return s.i; }) };
  }

  // Plain-text rendering of the TeX inside $…$ in a title, for SVG labels
  // (which cannot run KaTeX): Greek and common symbols to Unicode, \mathbb
  // letters to double-struck, font and text wrappers dropped, simple sub- and
  // superscripts to Unicode where a glyph exists. Text outside $…$ is left
  // alone, so a literal underscore in plain prose survives.
  var SYM = {
    alpha: 'α', beta: 'β', gamma: 'γ', delta: 'δ', epsilon: 'ε', varepsilon: 'ε', zeta: 'ζ', eta: 'η',
    theta: 'θ', iota: 'ι', kappa: 'κ', lambda: 'λ', mu: 'μ', nu: 'ν', xi: 'ξ', pi: 'π', rho: 'ρ',
    sigma: 'σ', tau: 'τ', phi: 'φ', varphi: 'φ', chi: 'χ', psi: 'ψ', omega: 'ω', Gamma: 'Γ',
    Delta: 'Δ', Theta: 'Θ', Lambda: 'Λ', Xi: 'Ξ', Pi: 'Π', Sigma: 'Σ', Phi: 'Φ', Psi: 'Ψ', Omega: 'Ω',
    infty: '∞', to: '→', rightarrow: '→', mapsto: '↦', times: '×', cdot: '·', bullet: '•', otimes: '⊗',
    oplus: '⊕', leq: '≤', le: '≤', geq: '≥', ge: '≥', neq: '≠', cong: '≅', simeq: '≃', in: '∈',
    subset: '⊂', ell: 'ℓ', partial: '∂', nabla: '∇', hbar: 'ℏ', ldots: '…', dots: '…', natural: '♮',
    backslash: '\\', sqrt: '√', int: '∫', sum: 'Σ', prod: 'Π',
    left: '', right: '', big: '', Big: '', displaystyle: '', limits: '', quad: ' ', qquad: ' ',
  };
  var BB = { Q: 'ℚ', Z: 'ℤ', R: 'ℝ', C: 'ℂ', N: 'ℕ', P: 'ℙ', H: 'ℍ', F: '𝔽', A: '𝔸', O: '𝕆' };
  var SUP = { '0': '⁰', '1': '¹', '2': '²', '3': '³', '4': '⁴', '5': '⁵', '6': '⁶', '7': '⁷', '8': '⁸', '9': '⁹',
    '+': '⁺', '-': '⁻', 'n': 'ⁿ', 'i': 'ⁱ', 'o': 'ᵒ', 'p': 'ᵖ', '*': '*', '•': '•', '×': '×' };
  var SUB = { '0': '₀', '1': '₁', '2': '₂', '3': '₃', '4': '₄', '5': '₅', '6': '₆', '7': '₇', '8': '₈', '9': '₉',
    '+': '₊', '-': '₋', 'a': 'ₐ', 'e': 'ₑ', 'h': 'ₕ', 'i': 'ᵢ', 'j': 'ⱼ', 'k': 'ₖ', 'l': 'ₗ', 'm': 'ₘ',
    'n': 'ₙ', 'o': 'ₒ', 'p': 'ₚ', 'r': 'ᵣ', 's': 'ₛ', 't': 'ₜ', 'u': 'ᵤ', 'v': 'ᵥ', 'x': 'ₓ', '*': '*' };
  function script(map, mark, body) {
    var out = '';
    for (var i = 0; i < body.length; i++) {
      if (!(body[i] in map)) return mark + (body.length > 1 ? '(' + body + ')' : body);
      out += map[body[i]];
    }
    return out;
  }
  function mathToText(m) {
    return m
      .replace(/\\mathbb\{(\w)\}/g, function (_, c) { return BB[c] || c; })
      .replace(/\\(?:mathcal|mathrm|mathfrak|mathbf|mathsf|mathscr|mathit|operatorname|text|textrm|textbf|textit|widetilde|tilde|overline|bar|hat)\s*\{([^{}]*)\}/g, '$1')
      .replace(/\\([A-Za-z]+)/g, function (_, w) { return w in SYM ? SYM[w] : w; })
      .replace(/\\[,;:! ]/g, ' ')
      .replace(/([_^])\{([^{}]*)\}/g, function (_, mk, b) { return script(mk === '^' ? SUP : SUB, mk, b); })
      .replace(/([_^])(\S)/g, function (_, mk, b) { return script(mk === '^' ? SUP : SUB, mk, b); })
      .replace(/[{}]/g, '')
      .replace(/\s+/g, ' ');
  }
  function texToText(s) {
    return String(s || '').replace(/\$([^$]+)\$/g, function (_, m) { return mathToText(m).trim(); });
  }

  // Box around the middle (1 - 2q) of the points on each axis: a section's
  // few far-flung concepts don't stop the camera from zooming in on it.
  function trimmedBox(points, q) {
    if (!points.length) return boxOf(points);
    var xs = points.map(function (p) { return p.x; }).sort(function (a, b) { return a - b; });
    var ys = points.map(function (p) { return p.y; }).sort(function (a, b) { return a - b; });
    var lo = Math.floor(q * (xs.length - 1)), hi = Math.ceil((1 - q) * (xs.length - 1));
    return { x0: xs[lo], x1: xs[hi], y0: ys[lo], y1: ys[hi] };
  }

  // Discs that stand for a group of concepts, items {x, y, r}: pushed apart
  // until no two are closer than `gap`, each pair moving equally, so a group
  // stays as near the middle of its own concepts as its neighbours allow.
  // Returns new centres, in the order given; the items are left alone.
  function spreadDiscs(items, gap) {
    var out = items.map(function (d) { return { x: d.x, y: d.y }; });
    for (var pass = 0; pass < 200; pass++) {
      var moved = false;
      for (var i = 0; i < items.length; i++) {
        for (var j = i + 1; j < items.length; j++) {
          var need = items[i].r + items[j].r + gap;
          var dx = out[j].x - out[i].x, dy = out[j].y - out[i].y;
          var d = Math.sqrt(dx * dx + dy * dy);
          if (d >= need - 0.01) continue;
          // Two discs on one point part along a direction of their own.
          var ux = d > 1e-6 ? dx / d : Math.cos(i + 2 * j);
          var uy = d > 1e-6 ? dy / d : Math.sin(i + 2 * j);
          var push = (need - d) / 2;
          out[i].x -= ux * push; out[i].y -= uy * push;
          out[j].x += ux * push; out[j].y += uy * push;
          moved = true;
        }
      }
      if (!moved) break;
    }
    return out;
  }

  // The links between groups: `groupOf[i]` is concept i's group. One entry
  // {a, b, n} (a < b) per pair of groups joined by at least `least` links,
  // whichever way they point; links inside a group are left out.
  function groupLinks(edges, groupOf, least) {
    var n = new Map();
    edges.forEach(function (e) {
      var a = groupOf[e.from], b = groupOf[e.to];
      if (a === b) return;
      var key = Math.min(a, b) + ',' + Math.max(a, b);
      n.set(key, (n.get(key) || 0) + 1);
    });
    var out = [];
    n.forEach(function (count, key) {
      if (count < (least || 1)) return;
      var ab = key.split(',');
      out.push({ a: +ab[0], b: +ab[1], n: count });
    });
    return out;
  }

  var api = {
    TOPIC_K: TOPIC_K, CONCEPT_K: CONCEPT_K, K_MIN: K_MIN, K_MAX: K_MAX,
    labelTier: labelTier, tierBand: tierBand, placeLabel: placeLabel, placeBox: placeBox, placeByDisc: placeByDisc, nodeScale: nodeScale, clampK: clampK,
    fitView: fitView, zoomAbout: zoomAbout, boxOf: boxOf,
    toDisplay: toDisplay, displayDeltaToData: displayDeltaToData,
    prerequisiteClosure: prerequisiteClosure, fold: fold, searchConcepts: searchConcepts,
    texToText: texToText, trimmedBox: trimmedBox, spreadDiscs: spreadDiscs, groupLinks: groupLinks,
  };
  global.MVMindmapCore = api;
})(typeof window !== 'undefined' ? window : globalThis);
