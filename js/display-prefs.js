// ABOUTME: The reader's display preferences (hide widgets, quizzes, links to other topics, the contents rail;
// ABOUTME: reading width; colour scheme) kept in one stored record, applied to <html> before paint, and their controls.
//
// Storage key: "mvnb.display" = JSON { widgetsHidden, quizzesHidden, lineageHidden, railHidden: boolean,
// readingWidth: "normal"|"narrow"|"wide", view: "read"|"beside"|"quiz", scheme: "default"|"paper"|"graphite"|
// "distinct" }. Every flag defaults false (absent key or malformed → false), view to "read", scheme to "default".
// scheme → <html data-scheme="…"> (absent for default): css/colour-schemes.css restates the palette for it, in
// the dark and light themes (the high-contrast theme ignores it). It applies on every page, theme-only ones too.
// view → <html data-view="beside"|"quiz"> (absent for read), the topic page's
// reading view (js/reading-view.js, css/topic.css): the quiz beside the text,
// or quizzes only. "beside" needs a window at least BESIDE_MIN_PX wide; on a
// narrower one the page stays in Read and the menu says why, but the choice
// is kept for a wider window. Both views show the quizzes whatever
// quizzesHidden says (css/topic.css), so that box only applies to Read.
// railHidden → <html data-hide-rail>: css/topic.css puts the contents rail away
// on a wide screen and centres the page (js/sidetoc.js's Contents button sets it).
// When widgetsHidden → <html data-hide-widgets>; a tiny CSS rule
//   html[data-hide-widgets] .widget { display: none !important; }
// hides every .widget block. Same for quizzesHidden / data-hide-quizzes.
//
// Public API (on window.MVDisplay):
//   MVDisplay.toggleWidgets()  → flip widgetsHidden, persist, dispatch event
//   MVDisplay.toggleQuizzes()  → flip quizzesHidden, persist, dispatch event
//   MVDisplay.toggleRail()     → flip railHidden, persist, dispatch event
//   MVDisplay.setView(v)       → "read" | "beside" | "quiz"; persist, dispatch event
//   MVDisplay.setScheme(s)     → "default" | "paper" | "graphite" | "distinct"; persist, dispatch event
//   MVDisplay.cycleView()      → the next view this window can show (the "v" hotkey)
//   MVDisplay.showAll()        → clear the widget, quiz and link flags (not the rail)
//   MVDisplay.current()        → { widgetsHidden, quizzesHidden, lineageHidden, railHidden, readingWidth, view, scheme } (view: the chosen one)
//
// A single 'mvdisplay:change' CustomEvent fires on document whenever state
// changes so any mounted buttons stay in sync. `storage` events keep multiple
// open tabs in sync too (cross-tab), mirroring theme-toggle.js.
//
// Topic pages carry a <span class="mv-reader-menu"> in the top bar: it gets a
// "Display" button opening a panel of labelled controls (theme, and what the
// page shows). Other pages: icon toggles go into the first .mv-display-slot, or
// next to the theme toggle in the first .mv-theme-slot.
// A page that shares the topic bar but has no reading of its own (pathway.html)
// sets <html data-display="theme">: its menu offers the theme and colours only, and none of
// the stored reading choices is applied to it, since their rules in
// css/topic.css (the quizzes-only view hides everything but sections) would
// act on a page they were not written for.
//
// This script should load synchronously in <head> (or as close to it as
// possible) so the initial data-hide-widgets / data-hide-quizzes attributes
// are applied BEFORE paint, avoiding a flash of full-layout content on pages
// loaded with a "hide" preference.

(function () {
  var STORAGE_KEY = 'mvnb.display';
  // Reading-column width: 'normal' (default 880px main), 'narrow' (focused),
  // 'wide' (more room for widgets). Applied as <html data-reading-width> with
  // the max-width rules in css/notebook.css.
  var WIDTHS = ['normal', 'narrow', 'wide'];

  var VIEWS = ['read', 'beside', 'quiz'];
  // Keep in step with the beside-view media queries in css/topic.css.
  var BESIDE_MIN_PX = 1360;
  var besideQuery = window.matchMedia ? window.matchMedia('(min-width: ' + BESIDE_MIN_PX + 'px)') : null;
  function besideFits() { return !besideQuery || besideQuery.matches; }

  // Keep in step with the html[data-scheme] blocks in css/colour-schemes.css.
  var SCHEMES = ['default', 'paper', 'graphite', 'distinct'];

  var DEFAULTS = { widgetsHidden: false, quizzesHidden: false, lineageHidden: false, railHidden: false, readingWidth: 'normal', view: 'read', scheme: 'default' };
  // The chosen view; html[data-view] holds the one in effect, which differs
  // when "beside" does not fit the window.
  var chosenView = 'read';

  function safeRead() {
    try {
      var raw = window.localStorage.getItem(STORAGE_KEY);
      var parsed = raw == null ? null : JSON.parse(raw);
      if (!parsed || typeof parsed !== 'object') return Object.assign({}, DEFAULTS);
      return {
        widgetsHidden: parsed.widgetsHidden === true,
        quizzesHidden: parsed.quizzesHidden === true,
        lineageHidden: parsed.lineageHidden === true,
        railHidden: parsed.railHidden === true,
        readingWidth: WIDTHS.indexOf(parsed.readingWidth) >= 0 ? parsed.readingWidth : 'normal',
        view: VIEWS.indexOf(parsed.view) >= 0 ? parsed.view : 'read',
        scheme: SCHEMES.indexOf(parsed.scheme) >= 0 ? parsed.scheme : 'default',
      };
    } catch (e) {
      return Object.assign({}, DEFAULTS);
    }
  }

  function safeWrite(state) {
    try {
      window.localStorage.setItem(STORAGE_KEY, JSON.stringify(state));
    } catch (e) { /* private mode */ }
  }

  function themeOnly() { return document.documentElement.getAttribute('data-display') === 'theme'; }

  function apply(state) {
    var html = document.documentElement;
    // The contents rail is the one view a hand-written page shares with the
    // topic pages: its Contents button hides it there too.
    if (state.railHidden) html.setAttribute('data-hide-rail', '');
    else html.removeAttribute('data-hide-rail');
    if (state.scheme && state.scheme !== 'default') html.setAttribute('data-scheme', state.scheme);
    else html.removeAttribute('data-scheme');
    if (themeOnly()) return;
    if (state.widgetsHidden) html.setAttribute('data-hide-widgets', '');
    else html.removeAttribute('data-hide-widgets');
    if (state.quizzesHidden) html.setAttribute('data-hide-quizzes', '');
    else html.removeAttribute('data-hide-quizzes');
    if (state.lineageHidden) html.setAttribute('data-hide-lineage', '');
    else html.removeAttribute('data-hide-lineage');
    if (state.readingWidth && state.readingWidth !== 'normal') html.setAttribute('data-reading-width', state.readingWidth);
    else html.removeAttribute('data-reading-width');
    chosenView = state.view || 'read';
    var shown = chosenView === 'beside' && !besideFits() ? 'read' : chosenView;
    if (shown !== 'read') html.setAttribute('data-view', shown);
    else html.removeAttribute('data-view');
  }

  function current() {
    // Read from the DOM (runtime source of truth), not storage.
    var html = document.documentElement;
    var w = html.getAttribute('data-reading-width');
    var sc = html.getAttribute('data-scheme');
    return {
      widgetsHidden: html.hasAttribute('data-hide-widgets'),
      quizzesHidden: html.hasAttribute('data-hide-quizzes'),
      lineageHidden: html.hasAttribute('data-hide-lineage'),
      railHidden: html.hasAttribute('data-hide-rail'),
      readingWidth: WIDTHS.indexOf(w) >= 0 ? w : 'normal',
      view: chosenView,
      scheme: SCHEMES.indexOf(sc) >= 0 ? sc : 'default',
    };
  }

  function setState(partial, origin) {
    var prev = current();
    // Merge the partial onto the current state so a caller that touches only
    // one field (e.g. cycleReadingWidth) leaves the others — including any
    // existing readingWidth — untouched.
    var next = {
      widgetsHidden: prev.widgetsHidden,
      quizzesHidden: prev.quizzesHidden,
      lineageHidden: prev.lineageHidden,
      railHidden: prev.railHidden,
      readingWidth: prev.readingWidth,
      view: prev.view,
      scheme: prev.scheme,
    };
    if (partial) {
      for (var k in partial) { if (Object.prototype.hasOwnProperty.call(partial, k)) next[k] = partial[k]; }
    }
    apply(next);
    safeWrite(next);
    if (
      prev.widgetsHidden !== next.widgetsHidden ||
      prev.quizzesHidden !== next.quizzesHidden ||
      prev.lineageHidden !== next.lineageHidden ||
      prev.railHidden !== next.railHidden ||
      prev.readingWidth !== next.readingWidth ||
      prev.view !== next.view ||
      prev.scheme !== next.scheme
    ) {
      try {
        document.dispatchEvent(new CustomEvent('mvdisplay:change', {
          detail: {
            widgetsHidden: next.widgetsHidden,
            quizzesHidden: next.quizzesHidden,
            lineageHidden: next.lineageHidden,
            railHidden: next.railHidden,
            readingWidth: next.readingWidth,
            view: next.view,
            scheme: next.scheme,
            origin: origin || 'api',
          },
        }));
      } catch (e) { /* defensive */ }
    }
    return next;
  }

  function cycleReadingWidth() {
    var w = current().readingWidth;
    var nextW = WIDTHS[(WIDTHS.indexOf(w) + 1) % WIDTHS.length];
    setState({ readingWidth: nextW }, 'cycleReadingWidth');
    return nextW;
  }

  function toggleWidgets() {
    var s = current();
    return setState({ widgetsHidden: !s.widgetsHidden, quizzesHidden: s.quizzesHidden, lineageHidden: s.lineageHidden }, 'toggleWidgets');
  }

  function toggleQuizzes() {
    var s = current();
    return setState({ widgetsHidden: s.widgetsHidden, quizzesHidden: !s.quizzesHidden, lineageHidden: s.lineageHidden }, 'toggleQuizzes');
  }

  function toggleLineage() {
    var s = current();
    return setState({ widgetsHidden: s.widgetsHidden, quizzesHidden: s.quizzesHidden, lineageHidden: !s.lineageHidden }, 'toggleLineage');
  }

  function toggleRail() {
    return setState({ railHidden: !current().railHidden }, 'toggleRail');
  }

  function setView(v) {
    if (VIEWS.indexOf(v) < 0) return current();
    return setState({ view: v }, 'setView');
  }

  function setScheme(sc) {
    if (SCHEMES.indexOf(sc) < 0) return current();
    return setState({ scheme: sc }, 'setScheme');
  }

  // The next view the window can show: read → beside (if it fits) → quiz → read.
  function cycleView() {
    var order = besideFits() ? VIEWS : ['read', 'quiz'];
    var at = order.indexOf(document.documentElement.getAttribute('data-view') || 'read');
    return setView(order[(at + 1) % order.length]);
  }

  // A window crossing the beside view's minimum width switches what is shown.
  function onBesideFitChange() {
    if (chosenView !== 'beside') return;
    apply(current());
    try {
      document.dispatchEvent(new CustomEvent('mvdisplay:change', { detail: Object.assign(current(), { origin: 'resize' }) }));
    } catch (e) { /* defensive */ }
  }
  if (besideQuery) {
    if (besideQuery.addEventListener) besideQuery.addEventListener('change', onBesideFitChange);
    else if (besideQuery.addListener) besideQuery.addListener(onBesideFitChange);
  }

  function showAll() {
    return setState({ widgetsHidden: false, quizzesHidden: false, lineageHidden: false }, 'showAll');
  }

  function titleForWidgets(state) {
    return (state.widgetsHidden ? 'widgets hidden' : 'widgets shown') +
      ' — click to toggle · esc: show all';
  }

  function titleForQuizzes(state) {
    return (state.quizzesHidden ? 'quizzes hidden' : 'quizzes shown') +
      ' — click to toggle · esc: show all';
  }

  function titleForLineage(state) {
    return (state.lineageHidden ? 'prereq lineage hidden' : 'prereq lineage shown') +
      ' — click to toggle · esc: show all';
  }

  // Inline SVG icons. Previously these were the 🔧/❓/🌳 emoji as
  // textContent, but the deciduous-tree emoji 🌳 (U+1F333) isn't in the
  // basic monochrome emoji set shipped on every system — Linux without
  // a color emoji font and several headless / server-side Chromes
  // rendered it as a tofu-box "missing-glyph" rectangle. The wrench and
  // question-mark are in older Unicode fallback fonts, so they happen
  // to render, but consistency demands all three be SVG. Using
  // currentColor for stroke means the icon respects light/dark theme
  // and the .mv-display-toggle--off opacity:0.35 rule.
  var ICON_BASE_ATTRS =
    'viewBox="0 0 24 24" width="18" height="18" fill="none" ' +
    'stroke="currentColor" stroke-width="1.8" stroke-linecap="round" ' +
    'stroke-linejoin="round" aria-hidden="true"';
  // Wrench: same metaphor as the 🔧 emoji.
  var WIDGETS_SVG =
    '<svg ' + ICON_BASE_ATTRS + '>' +
    '<path d="M16 4 a4 4 0 0 0-4 6 L4 18 a2 2 0 0 0 2.83 2.83 L15 13 a4 4 0 0 0 6-4 l-3 1.5 -2-2 z"/>' +
    '</svg>';
  // Question bubble: round speech-bubble with a centered "?".
  var QUIZZES_SVG =
    '<svg ' + ICON_BASE_ATTRS + '>' +
    '<circle cx="12" cy="12" r="9.5"/>' +
    '<path d="M9 9.5 a3 3 0 0 1 6 0 c0 1.7 -3 2.5 -3 4.5"/>' +
    '<line x1="12" y1="17" x2="12" y2="17.2"/>' +
    '</svg>';
  // Mini-DAG: 3 nodes (two parents, one child) representing prereq
  // lineage. More legible than a tree silhouette and matches the page
  // concept (the column-strip is "Prereqs / This / Consumers").
  var LINEAGE_SVG =
    '<svg ' + ICON_BASE_ATTRS + '>' +
    '<circle cx="6" cy="6" r="2.5" fill="currentColor"/>' +
    '<circle cx="18" cy="6" r="2.5" fill="currentColor"/>' +
    '<circle cx="12" cy="18" r="2.5" fill="currentColor"/>' +
    '<line x1="7.5" y1="8" x2="11" y2="15.5"/>' +
    '<line x1="16.5" y1="8" x2="13" y2="15.5"/>' +
    '</svg>';

  function createWidgetToggle(opts) {
    opts = opts || {};
    var btn = document.createElement('button');
    btn.type = 'button';
    btn.className = 'mv-display-toggle mv-display-toggle--widgets';
    if (opts.className) btn.className += ' ' + opts.className;
    btn.setAttribute('aria-label', 'Toggle widgets visibility');
    btn.innerHTML = WIDGETS_SVG;
    var s = current();
    btn.title = titleForWidgets(s);
    if (s.widgetsHidden) btn.classList.add('mv-display-toggle--off');
    btn.addEventListener('click', function (ev) {
      ev.preventDefault();
      toggleWidgets();
    });
    document.addEventListener('mvdisplay:change', function () {
      var now = current();
      btn.title = titleForWidgets(now);
      btn.classList.toggle('mv-display-toggle--off', now.widgetsHidden);
    });
    return btn;
  }

  function createQuizToggle(opts) {
    opts = opts || {};
    var btn = document.createElement('button');
    btn.type = 'button';
    btn.className = 'mv-display-toggle mv-display-toggle--quizzes';
    if (opts.className) btn.className += ' ' + opts.className;
    btn.setAttribute('aria-label', 'Toggle quizzes visibility');
    btn.innerHTML = QUIZZES_SVG;
    var s = current();
    btn.title = titleForQuizzes(s);
    if (s.quizzesHidden) btn.classList.add('mv-display-toggle--off');
    btn.addEventListener('click', function (ev) {
      ev.preventDefault();
      toggleQuizzes();
    });
    document.addEventListener('mvdisplay:change', function () {
      var now = current();
      btn.title = titleForQuizzes(now);
      btn.classList.toggle('mv-display-toggle--off', now.quizzesHidden);
    });
    return btn;
  }

  function createLineageToggle(opts) {
    opts = opts || {};
    var btn = document.createElement('button');
    btn.type = 'button';
    btn.className = 'mv-display-toggle mv-display-toggle--lineage';
    if (opts.className) btn.className += ' ' + opts.className;
    btn.setAttribute('aria-label', 'Toggle prereq lineage visibility');
    btn.innerHTML = LINEAGE_SVG;
    var s = current();
    btn.title = titleForLineage(s);
    if (s.lineageHidden) btn.classList.add('mv-display-toggle--off');
    btn.addEventListener('click', function (ev) {
      ev.preventDefault();
      toggleLineage();
    });
    document.addEventListener('mvdisplay:change', function () {
      var now = current();
      btn.title = titleForLineage(now);
      btn.classList.toggle('mv-display-toggle--off', now.lineageHidden);
    });
    return btn;
  }

  // Reading-width control: a horizontal double-arrow that cycles the reading
  // column normal → narrow → wide. Dimmed (`--off`) at the default width.
  var WIDTH_SVG =
    '<svg ' + ICON_BASE_ATTRS + '>' +
    '<line x1="3" y1="12" x2="21" y2="12"/>' +
    '<polyline points="7 8 3 12 7 16"/>' +
    '<polyline points="17 8 21 12 17 16"/>' +
    '</svg>';

  function titleForWidth(state) {
    return 'reading width: ' + state.readingWidth + ' — click to cycle (normal · narrow · wide)';
  }

  function createReadingWidthButton(opts) {
    opts = opts || {};
    var btn = document.createElement('button');
    btn.type = 'button';
    btn.className = 'mv-display-toggle mv-display-toggle--width';
    if (opts.className) btn.className += ' ' + opts.className;
    btn.setAttribute('aria-label', 'Cycle reading width');
    btn.innerHTML = WIDTH_SVG;
    var s = current();
    btn.title = titleForWidth(s);
    btn.classList.toggle('mv-display-toggle--off', s.readingWidth === 'normal');
    btn.addEventListener('click', function (ev) { ev.preventDefault(); cycleReadingWidth(); });
    document.addEventListener('mvdisplay:change', function () {
      var now = current();
      btn.title = titleForWidth(now);
      btn.classList.toggle('mv-display-toggle--off', now.readingWidth === 'normal');
    });
    return btn;
  }

  // Back-compat: the slot mounter still calls createToggleButton to produce
  // all controls. Returns a container with widget + quiz + lineage + width.
  function createToggleButton(opts) {
    opts = opts || {};
    var wrap = document.createElement('span');
    wrap.className = 'mv-display-toggles';
    if (opts.className) wrap.className += ' ' + opts.className;
    wrap.appendChild(createWidgetToggle());
    wrap.appendChild(createQuizToggle());
    wrap.appendChild(createLineageToggle());
    wrap.appendChild(createReadingWidthButton());
    return wrap;
  }

  // --------------------------------------------------------------------------
  // 1. Apply stored preference synchronously (before paint, ideally).
  // --------------------------------------------------------------------------
  var stored = safeRead();
  apply(stored);

  // --------------------------------------------------------------------------
  // 2. Escape key → show all. Only acts when at least one flag is set so we
  //    don't steal Escape from forms/modals unnecessarily.
  // --------------------------------------------------------------------------
  document.addEventListener('keydown', function (ev) {
    if (ev.key !== 'Escape' && ev.keyCode !== 27) return;
    var s = current();
    if (!s.widgetsHidden && !s.quizzesHidden && !s.lineageHidden) return;
    // Don't steal from input fields.
    var t = ev.target;
    if (t && (t.tagName === 'INPUT' || t.tagName === 'TEXTAREA' || t.isContentEditable)) return;
    showAll();
  });

  // --------------------------------------------------------------------------
  // 3. Cross-tab sync via storage events.
  // --------------------------------------------------------------------------
  window.addEventListener('storage', function (ev) {
    if (!ev || ev.key !== STORAGE_KEY) return;
    var next = safeRead();
    apply(next);
    try {
      document.dispatchEvent(new CustomEvent('mvdisplay:change', {
        detail: {
          widgetsHidden: next.widgetsHidden,
          quizzesHidden: next.quizzesHidden,
          lineageHidden: next.lineageHidden,
          railHidden: next.railHidden,
          view: next.view,
          scheme: next.scheme,
          origin: 'storage',
        },
      }));
    } catch (e) { /* ignore */ }
  });

  // --------------------------------------------------------------------------
  // 4. The topic page's "Display" menu: one button in the top bar opening a
  //    panel of labelled controls. Theme goes through window.MVTheme
  //    (js/theme-toggle.js, loaded before this file). Escape or a click
  //    elsewhere closes it; focus returns to the button.
  // --------------------------------------------------------------------------
  var THEMES = [['dark', 'Dark'], ['light', 'Light'], ['contrast', 'High contrast']];
  var VIEW_LABELS = [['read', 'Read'], ['beside', 'Quiz beside the text'], ['quiz', 'Quizzes only']];
  var SCHEME_LABELS = [['default', 'Standard'], ['paper', 'Paper'], ['graphite', 'Graphite'], ['distinct', 'Colour-blind friendly']];
  var SHOWN = [
    ['widgetsHidden', 'Interactive figures', toggleWidgets],
    ['quizzesHidden', 'Quizzes', toggleQuizzes],
    ['lineageHidden', 'Links to other topics', toggleLineage],
  ];
  var menuCount = 0;

  function buildReaderMenu(slot) {
    var n = ++menuCount;
    var btn = document.createElement('button');
    btn.type = 'button';
    btn.className = 'mv-reader-btn';
    btn.textContent = 'Display';
    btn.setAttribute('aria-expanded', 'false');
    btn.setAttribute('aria-controls', 'mv-reader-panel-' + n);
    var panel = document.createElement('div');
    panel.className = 'mv-reader-panel';
    panel.id = 'mv-reader-panel-' + n;
    panel.hidden = true;

    var viewSet = document.createElement('fieldset');
    viewSet.innerHTML = '<legend>View</legend>';
    var viewRadios = VIEW_LABELS.map(function (v) {
      var label = document.createElement('label');
      var input = document.createElement('input');
      input.type = 'radio';
      input.name = 'mv-view-' + n;
      input.value = v[0];
      input.addEventListener('change', function () { if (input.checked) setView(v[0]); });
      label.appendChild(input);
      label.appendChild(document.createTextNode(v[1]));
      viewSet.appendChild(label);
      return input;
    });
    var besideNote = document.createElement('p');
    besideNote.className = 'mv-reader-note';
    besideNote.id = 'mv-beside-note-' + n;
    besideNote.textContent = 'Needs a window at least ' + BESIDE_MIN_PX + ' px wide.';
    viewRadios[1].setAttribute('aria-describedby', besideNote.id);
    viewSet.appendChild(besideNote);

    var theme = document.createElement('fieldset');
    theme.innerHTML = '<legend>Theme</legend>';
    var radios = THEMES.map(function (t) {
      var label = document.createElement('label');
      var input = document.createElement('input');
      input.type = 'radio';
      input.name = 'mv-theme-' + n;
      input.value = t[0];
      input.addEventListener('change', function () { if (input.checked && window.MVTheme) window.MVTheme.set(t[0]); });
      label.appendChild(input);
      label.appendChild(document.createTextNode(t[1]));
      theme.appendChild(label);
      return input;
    });
    var colours = document.createElement('fieldset');
    colours.innerHTML = '<legend>Colours</legend>';
    var schemeRadios = SCHEME_LABELS.map(function (c) {
      var label = document.createElement('label');
      var input = document.createElement('input');
      input.type = 'radio';
      input.name = 'mv-scheme-' + n;
      input.value = c[0];
      input.addEventListener('change', function () { if (input.checked) setScheme(c[0]); });
      label.appendChild(input);
      label.appendChild(document.createTextNode(c[1]));
      colours.appendChild(label);
      return input;
    });
    var coloursNote = document.createElement('p');
    coloursNote.className = 'mv-reader-note';
    coloursNote.textContent = 'High contrast keeps its own colours.';
    colours.appendChild(coloursNote);
    var shows = document.createElement('fieldset');
    shows.innerHTML = '<legend>Show on the page</legend>';
    var quizNote = document.createElement('p');
    quizNote.className = 'mv-reader-note';
    quizNote.id = 'mv-quiz-note-' + n;
    quizNote.textContent = 'Both quiz views always show the quizzes.';
    var boxes = SHOWN.map(function (sh) {
      var label = document.createElement('label');
      var input = document.createElement('input');
      input.type = 'checkbox';
      input.addEventListener('change', function () { if (input.checked === current()[sh[0]]) sh[2](); });
      label.appendChild(input);
      label.appendChild(document.createTextNode(sh[1]));
      shows.appendChild(label);
      return input;
    });
    boxes[1].setAttribute('aria-describedby', quizNote.id);
    shows.appendChild(quizNote);
    if (themeOnly()) {
      panel.appendChild(theme);
      panel.appendChild(colours);
    } else {
      panel.appendChild(viewSet);
      panel.appendChild(theme);
      panel.appendChild(colours);
      panel.appendChild(shows);
    }

    function sync() {
      var mode = window.MVTheme ? window.MVTheme.get() : 'dark';
      radios.forEach(function (r) { r.checked = r.value === mode; });
      var s = current();
      boxes.forEach(function (b, i) { b.checked = !s[SHOWN[i][0]]; });
      viewRadios.forEach(function (r) { r.checked = r.value === s.view; });
      schemeRadios.forEach(function (r) { r.checked = r.value === s.scheme; });
      coloursNote.hidden = mode !== 'contrast';
      var fits = besideFits();
      viewRadios[1].disabled = !fits;
      viewRadios[1].parentNode.classList.toggle('is-unavailable', !fits);
      besideNote.hidden = fits;
      var quizView = s.view === 'quiz' || (s.view === 'beside' && fits);
      boxes[1].disabled = quizView;
      boxes[1].checked = quizView || !s.quizzesHidden;
      boxes[1].parentNode.classList.toggle('is-unavailable', quizView);
      quizNote.hidden = !quizView;
    }
    sync();
    document.addEventListener('mvtheme:change', sync);
    document.addEventListener('mvdisplay:change', sync);

    // In the compact bar's panel the button is not displayed and the controls
    // are always out: Escape there belongs to that panel (js/breadcrumb.js).
    function isOpen() { return !panel.hidden && btn.getClientRects().length > 0; }
    function close(returnFocus) {
      if (!isOpen()) return;
      panel.hidden = true;
      btn.setAttribute('aria-expanded', 'false');
      if (returnFocus) btn.focus({ preventScroll: true });
    }
    btn.addEventListener('click', function () {
      if (isOpen()) { close(false); return; }
      panel.hidden = false;
      btn.setAttribute('aria-expanded', 'true');
    });
    // Escape closes the menu here, before the page-wide Escape ("show all").
    slot.addEventListener('keydown', function (ev) {
      if ((ev.key === 'Escape' || ev.key === 'Esc') && isOpen()) { ev.stopPropagation(); close(true); }
    });
    document.addEventListener('click', function (ev) {
      if (isOpen() && !slot.contains(ev.target)) close(false);
    }, true);
    slot.appendChild(btn);
    slot.appendChild(panel);
  }

  // --------------------------------------------------------------------------
  // 5. Other pages: auto-mount icon toggles into .mv-display-slot (preferred)
  //    or .mv-theme-slot (fallback — appends next to the theme toggle).
  // --------------------------------------------------------------------------
  function mountSlots() {
    var menus = document.querySelectorAll('.mv-reader-menu');
    for (var m = 0; m < menus.length; m++) {
      if (menus[m].getAttribute('data-mv-display-mounted') === '1') continue;
      buildReaderMenu(menus[m]);
      menus[m].setAttribute('data-mv-display-mounted', '1');
    }
    if (menus.length) return;
    var slots = document.querySelectorAll('.mv-display-slot');
    var mounted = 0;
    for (var i = 0; i < slots.length; i++) {
      var slot = slots[i];
      if (slot.getAttribute('data-mv-display-mounted') === '1') continue;
      slot.appendChild(createToggleButton());
      slot.setAttribute('data-mv-display-mounted', '1');
      mounted++;
    }
    if (mounted === 0) {
      // Fallback: append to the first .mv-theme-slot so the button still
      // appears in the top-nav alongside the theme toggle.
      var themeSlot = document.querySelector('.mv-theme-slot');
      if (themeSlot && themeSlot.getAttribute('data-mv-display-mounted') !== '1') {
        themeSlot.appendChild(createToggleButton());
        themeSlot.setAttribute('data-mv-display-mounted', '1');
      }
    }
  }
  if (document.readyState === 'loading') {
    document.addEventListener('DOMContentLoaded', mountSlots);
  } else {
    mountSlots();
  }

  // --------------------------------------------------------------------------
  // 6. Expose API.
  // --------------------------------------------------------------------------
  window.MVDisplay = {
    toggleWidgets: toggleWidgets,
    toggleQuizzes: toggleQuizzes,
    toggleLineage: toggleLineage,
    toggleRail: toggleRail,
    setView: setView,
    setScheme: setScheme,
    cycleView: cycleView,
    showAll: showAll,
    cycleReadingWidth: cycleReadingWidth,
    current: current,
    createToggleButton: createToggleButton, // back-compat; returns all four
    createWidgetToggle: createWidgetToggle,
    createQuizToggle: createQuizToggle,
    createLineageToggle: createLineageToggle,
    createReadingWidthButton: createReadingWidthButton,
  };
})();
