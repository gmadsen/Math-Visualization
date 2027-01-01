// ABOUTME: On a story, how many of its topics the reader has mastered, with links to the others: fills the template's
// ABOUTME: .story-readiness row, and leaves it hidden until the reader has mastered something the story draws on.
//
// Reads the notebook's own progress (js/progress.js, mvnb.progress.v1) and
// writes nothing. A topic is mastered when each of its concepts is, as on
// tours.html; the concepts come from the story's slice (concepts/pages/story-<slug>.js).
(function () {
  function el(tag, cls, content) {
    var e = document.createElement(tag);
    if (cls) e.className = cls;
    if (content) e.textContent = content;
    return e;
  }

  // A row built here is not typeset, and ∞ is the only maths in a topic's title.
  function plain(title) { return title.replace(/\$\\infty\$/g, '∞'); }

  function render() {
    var row = document.querySelector('.story-readiness');
    var bundle = window.__MVConcepts;
    if (!row || !bundle || !bundle.topics || !window.MVProgress) return;
    row.hidden = true;
    row.textContent = '';
    var mastered = window.MVProgress.masteredSet('v1');
    var topics = row.dataset.topics.split(' ').map(function (slug) { return bundle.topics[slug]; })
      .filter(function (t) { return t && t.concepts && t.concepts.length; });
    var has = function (c) { return mastered.has(c.id); };
    if (!topics.some(function (t) { return t.concepts.some(has); })) return;
    var open = topics.filter(function (t) { return !t.concepts.every(has); });

    var value = el('span', 'ctx-value',
      'You have mastered ' + (topics.length - open.length) + ' of ' + topics.length + ' topics in this story.');
    if (open.length) {
      value.appendChild(document.createTextNode(' Still open: '));
      open.forEach(function (t, i) {
        if (i) value.appendChild(document.createTextNode(', '));
        var a = el('a', null, plain(t.title));
        a.href = (document.documentElement.dataset.root || './') + t.page.replace(/^\.\//, '');
        value.appendChild(a);
      });
    }
    row.appendChild(el('span', 'ctx-label', 'Your progress'));
    row.appendChild(value);
    row.hidden = false;
  }

  if (document.readyState === 'loading') document.addEventListener('DOMContentLoaded', render);
  else render();
  // Back from a topic page by the browser's own cache.
  window.addEventListener('pageshow', function (e) { if (e.persisted) render(); });
})();
