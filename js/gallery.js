// ABOUTME: gallery.html: a rail of the fields beside one field's figures, each a picture that opens the live figure in
// ABOUTME: its topic. The opening view has one figure from each field; the field in view is the address's hash.
//
// Data: gallery/start.js (loaded by the page) holds the fields and the opening
// view; gallery/<field>.js is added when its field is first opened. Shapes in
// scripts/lib/gallery.mjs. The pictures are the notebook's own figures as SVG
// markup, made by the build, so they are inserted as markup.
(function () {
  'use strict';
  var root = document.getElementById('gallery');
  var data = window.__MV_GALLERY;
  if (!root) return;

  function el(tag, cls, text) {
    var e = document.createElement(tag);
    if (cls) e.className = cls;
    if (text != null) e.textContent = text;
    return e;
  }
  function linked(before, text, href, after) {
    var p = el('p');
    p.appendChild(document.createTextNode(before));
    var a = el('a', null, text);
    a.href = href;
    p.appendChild(a);
    p.appendChild(document.createTextNode(after));
    return p;
  }
  function unavailable() {
    return linked('The pictures could not be loaded. Every figure is also in its topic: ', 'all topics', './topics.html', '.');
  }
  if (!data || !data.fields) { root.appendChild(unavailable()); return; }

  var byId = {};
  data.fields.forEach(function (f) { byId[f[0]] = { id: f[0], title: f[1], color: f[2], count: f[3] }; });

  // ---- the panes ----
  var panes = el('div', 'gl-panes');
  var rail = el('nav', 'gl-rail');
  rail.setAttribute('aria-label', 'Fields');
  var list = el('ul');
  var links = {};
  function railLink(id, title, color, count) {
    var a = el('a', color ? 's-' + color : null);
    a.href = '#' + id;
    var dot = el('span', 'gl-dot');
    dot.setAttribute('aria-hidden', 'true');
    a.appendChild(dot);
    a.appendChild(el('span', null, title));
    if (count) {
      var n = el('span', 'gl-count', String(count));
      n.setAttribute('aria-label', count + ' figures');
      a.appendChild(n);
    }
    var li = el('li');
    li.appendChild(a);
    list.appendChild(li);
    links[id] = a;
  }
  railLink('all', 'One from each field');
  data.fields.forEach(function (f) { railLink(f[0], f[1], f[2], f[3]); });
  rail.appendChild(list);
  var pane = el('section', 'gl-pane');
  pane.setAttribute('aria-labelledby', 'gl-title');
  var heading = el('h2');
  heading.id = 'gl-title';
  heading.tabIndex = -1;
  var body = el('div');
  pane.appendChild(heading);
  pane.appendChild(body);
  panes.appendChild(rail);
  panes.appendChild(pane);
  root.appendChild(panes);

  function card(figure, color) {
    var a = el('a', 'gl-fig s-' + color);
    a.href = './' + figure[0] + '.html#' + figure[1];
    var pic = el('div', 'gl-pic');
    pic.innerHTML = figure[5];
    a.appendChild(pic);
    a.appendChild(el('span', 'gl-name', figure[2]));
    a.appendChild(el('span', 'gl-note', figure[3]));
    a.appendChild(el('span', 'gl-topic', figure[4]));
    var li = el('li');
    li.appendChild(a);
    return li;
  }
  function grid(figures, colorOf) {
    var ul = el('ul', 'gl-grid');
    figures.forEach(function (f, i) { ul.appendChild(card(f, colorOf(i))); });
    return ul;
  }

  // Many figures leave room round the drawing for what the reader may do to
  // it. At this size that room only makes the drawing small, so a picture
  // shows the part of its frame that has something drawn in it.
  function crop(svg) {
    var frame = svg.viewBox.baseVal;
    var box;
    try { box = svg.getBBox(); } catch (e) { return; }
    var pad = 0.03 * Math.max(frame.width, frame.height);
    var x0 = Math.max(frame.x, box.x - pad), y0 = Math.max(frame.y, box.y - pad);
    var x1 = Math.min(frame.x + frame.width, box.x + box.width + pad);
    var y1 = Math.min(frame.y + frame.height, box.y + box.height + pad);
    if (x1 - x0 > 0 && y1 - y0 > 0) svg.setAttribute('viewBox', [x0, y0, x1 - x0, y1 - y0].join(' '));
  }
  function cropAll() { Array.prototype.forEach.call(body.querySelectorAll('.gl-pic svg'), crop); }

  // ---- one field's figures, loaded when first asked for ----
  var waiting = {};
  function load(id) {
    if (data.byField[id]) return Promise.resolve(data.byField[id]);
    if (!waiting[id]) {
      waiting[id] = new Promise(function (resolve, reject) {
        var s = document.createElement('script');
        s.src = './gallery/' + id + '.js';
        s.onload = function () { if (data.byField[id]) resolve(data.byField[id]); else reject(new Error('empty')); };
        // Forget a failed load, so choosing the field again tries again.
        s.onerror = function () { delete waiting[id]; s.remove(); reject(new Error('not loaded')); };
        document.head.appendChild(s);
      });
    }
    return waiting[id];
  }

  var shown = null;
  function show(id) {
    shown = id;
    var field = byId[id];
    Object.keys(links).forEach(function (k) {
      if (k === id) links[k].setAttribute('aria-current', 'true');
      else links[k].removeAttribute('aria-current');
    });
    // On a phone the rail is a strip that scrolls sideways.
    if (list.scrollWidth > list.clientWidth) list.scrollLeft = links[id].offsetLeft - list.offsetLeft - 16;
    heading.textContent = field ? field.title : 'One from each field';
    body.textContent = '';
    if (!field) {
      body.appendChild(el('p', 'gl-lead', 'Choose a field for more of its figures.'));
      body.appendChild(grid(data.start, function (i) { return data.fields[i][2]; }));
      cropAll();
      return;
    }
    var status = el('p', 'gl-lead', 'Loading…');
    body.appendChild(status);
    load(id).then(function (figures) {
      if (shown !== id) return;
      body.textContent = '';
      body.appendChild(grid(figures, function () { return field.color; }));
      cropAll();
      var end = linked('More figures are in the topics themselves: ', 'every topic in ' + field.title, './topics.html#' + id, '.');
      end.className = 'gl-end';
      body.appendChild(end);
    }, function () {
      if (shown !== id) return;
      body.textContent = '';
      body.appendChild(unavailable());
    });
  }

  function idFromHash() {
    var id = location.hash.slice(1);
    return byId[id] ? id : 'all';
  }
  // A new field starts at its top, with the heading as the place a keyboard
  // or screen reader continues from.
  function toTop() {
    heading.focus({ preventScroll: true });
    var bar = parseFloat(getComputedStyle(document.documentElement).getPropertyValue('--toc-h')) || 54;
    var y = panes.getBoundingClientRect().top;
    if (y < bar) window.scrollBy(0, y - bar);
  }
  var viaRail = false;
  list.addEventListener('click', function (e) { if (e.target.closest('a')) viaRail = true; });
  window.addEventListener('hashchange', function () {
    if (idFromHash() !== shown) show(idFromHash());
    // Back and Forward keep the place the browser returns to.
    if (viaRail) toTop();
    viaRail = false;
  });
  show(idFromHash());
})();
