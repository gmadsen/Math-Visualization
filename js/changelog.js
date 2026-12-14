// ABOUTME: Renders the page's <details class="changelog"> footer, just before this script's tag, from the
// ABOUTME: rows changelogs/<page>.js sets on window.MV_CHANGELOG (a build output); no rows, no footer.
(function () {
  var rows = window.MV_CHANGELOG;
  var here = document.currentScript;
  // Before the first build changelogs/<page>.js does not exist: say nothing.
  if (!Array.isArray(rows) || !rows.length || !here) return;

  // Rows past the fifth go behind a nested "Show N earlier commits" <details>.
  var VISIBLE = 5;

  function el(tag, cls, text) {
    var e = document.createElement(tag);
    if (cls) e.className = cls;
    if (text != null) e.textContent = text;
    return e;
  }
  function table(list) {
    var tbody = el('tbody');
    list.forEach(function (r) {
      var tr = el('tr');
      tr.appendChild(el('td', null, r[0]));
      tr.appendChild(el('td', null, r[1]));
      tbody.appendChild(tr);
    });
    var t = el('table');
    t.appendChild(tbody);
    return t;
  }

  var block = el('details', 'changelog');
  block.appendChild(el('summary', null, 'Changes to this page'));
  block.appendChild(table(rows.slice(0, VISIBLE)));
  var rest = rows.slice(VISIBLE);
  if (rest.length) {
    var more = el('details', 'changelog-rest');
    more.appendChild(el('summary', null, 'Show ' + rest.length + ' earlier ' + (rest.length === 1 ? 'commit' : 'commits')));
    more.appendChild(table(rest));
    block.appendChild(more);
  }
  here.parentNode.insertBefore(block, here);
})();
