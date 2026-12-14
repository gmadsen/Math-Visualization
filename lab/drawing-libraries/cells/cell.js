// ABOUTME: Shared glue for one comparison cell: takes the theme from the lab page (or ?theme=), resolves the
// ABOUTME: notebook's colour tokens to concrete colours for libraries that cannot read CSS variables, and reports redraws.
//
// The lab page sets data-theme on each cell's <html> and fires 'mvtheme:change'
// on its document, exactly as js/theme-toggle.js does on a topic page, so a
// cell that styles with var(--token) needs nothing from here. Canvas and WebGL
// libraries need real colours: Lab.color('--ink') resolves a token through a
// probe element, and Lab.onTheme(fn) calls fn again after every switch.
(function () {
  'use strict';
  const q = new URLSearchParams(location.search).get('theme');
  if (q === 'light' || q === 'contrast') document.documentElement.dataset.theme = q;

  let probe = null;
  function color(token) {
    if (!probe) {
      probe = document.createElement('span');
      probe.style.display = 'none';
      document.documentElement.appendChild(probe);
    }
    probe.style.color = `var(${token})`;
    return getComputedStyle(probe).color;
  }

  const listeners = [];
  function onTheme(fn) { listeners.push(fn); }
  function fire() { for (const fn of listeners) fn(); }
  document.addEventListener('mvtheme:change', fire);

  window.Lab = { color, onTheme };
})();
