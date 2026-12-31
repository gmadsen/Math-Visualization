// ABOUTME: Shared Collections switcher across the 11 collection pages and one-shot return handoff into topic pages (#841).
// ABOUTME: Navigation links stay in normal Tab order with Escape/outside-click dismiss; direct topic visits stay clean.
(function (global) {
  'use strict';

  var HANDOFF_KEY = 'mvnb.collectionHandoff';
  var RETURN_KEY = 'mvnb.collectionReturn';

  var GROUPS = [
    {
      label: 'Explore',
      items: [
        { page: 'gallery.html', title: 'Figures' },
        { page: 'tags.html', title: 'Themes' },
        { page: 'counterexamples.html', title: 'Counterexamples' },
        { page: 'open-problems.html', title: 'Open problems' },
      ],
    },
    {
      label: 'Follow a story',
      items: [
        { page: 'tours.html', title: 'Tours' },
        { page: 'history.html', title: 'History' },
        { page: 'whos-who.html', title: "Who's who" },
      ],
    },
    {
      label: 'Practice',
      items: [
        { page: 'review.html', title: 'Review' },
      ],
    },
    {
      label: 'Look up',
      items: [
        { page: 'search.html', title: 'Search' },
        { page: 'updates.html', title: 'Updates' },
        { page: 'latex-cheatsheet.html', title: 'LaTeX cheatsheet' },
      ],
    },
  ];

  var BY_PAGE = {};
  GROUPS.forEach(function (g) {
    g.items.forEach(function (item) { BY_PAGE[item.page] = item; });
  });

  function currentPage() {
    var path = (typeof location !== 'undefined' && location.pathname) || '';
    // A story is stories/<slug>.html: a topic may have the same slug.
    return path.match(/(?:\/stories\/)?[^/]*$/)[0].replace(/^\//, '') || 'index.html';
  }

  function targetFile(href) {
    if (!href || /^https?:|^mailto:|^javascript:/i.test(href)) return null;
    var clean = href.split('#')[0].split('?')[0].replace(/^\.\//, '');
    if (!/^(?:stories\/)?[a-z0-9-]+\.html$/i.test(clean)) return null;
    return clean;
  }

  function readStorage(key) {
    try {
      var raw = sessionStorage.getItem(key);
      if (!raw) return null;
      sessionStorage.removeItem(key);
      return JSON.parse(raw);
    } catch (e) {
      return null;
    }
  }

  function writeStorage(key, value) {
    try {
      sessionStorage.setItem(key, JSON.stringify(value));
    } catch (e) {
      /* ignore private-mode quota failures */
    }
  }

  function describeContext(page) {
    var info = BY_PAGE[page];
    if (!info) return null;
    var href = './' + page + (location.search || '') + (location.hash || '');
    var label = 'Back to ' + info.title;
    if (page === 'gallery.html') {
      var h = document.getElementById('gl-title');
      var fieldName = h && h.textContent ? h.textContent.trim() : '';
      if (location.hash && location.hash !== '#all' && fieldName && fieldName !== 'One from each field') {
        label = 'Back to ' + fieldName + ' figures';
      }
    } else if (page === 'tags.html') {
      var activeTheme = document.querySelector('.tag-detail.shown #td-title');
      var themeName = activeTheme && activeTheme.textContent ? activeTheme.textContent.trim() : '';
      if (themeName && themeName.length < 48) {
        label = 'Back to the ' + themeName + ' theme';
      }
    } else if (page === 'search.html') {
      var qInput = document.getElementById('q');
      var query = qInput && typeof qInput.value === 'string' ? qInput.value.trim() : '';
      var params = new URLSearchParams(location.search || '');
      if (query) params.set('q', query);
      else params.delete('q');
      var qs = params.toString();
      href = './' + page + (qs ? '?' + qs : '') + (location.hash || '');
    }
    return { from: page, label: label, returnHref: href };
  }

  function buildCollectionsMenu(page) {
    var main = document.querySelector('main');
    var info = BY_PAGE[page];
    if (!main || !info || document.querySelector('.mv-collections-nav')) return null;

    var nav = document.createElement('nav');
    nav.className = 'mv-collections-nav';
    nav.setAttribute('aria-label', 'Collections');

    var trigger = document.createElement('button');
    trigger.type = 'button';
    trigger.className = 'mv-col-trigger';
    trigger.setAttribute('aria-expanded', 'false');
    trigger.setAttribute('aria-controls', 'mv-col-panel');
    trigger.innerHTML =
      '<span class="mv-col-kicker">Collections</span>'
      + '<span class="mv-col-current"></span>'
      + '<span class="mv-col-caret" aria-hidden="true">▾</span>';
    trigger.querySelector('.mv-col-current').textContent = info.title;

    var panel = document.createElement('div');
    panel.id = 'mv-col-panel';
    panel.className = 'mv-col-panel';
    panel.hidden = true;

    GROUPS.forEach(function (group) {
      var section = document.createElement('div');
      section.className = 'mv-col-group';
      var heading = document.createElement('p');
      heading.className = 'mv-col-group-label';
      heading.textContent = group.label;
      var ul = document.createElement('ul');
      group.items.forEach(function (item) {
        var li = document.createElement('li');
        var a = document.createElement('a');
        a.href = './' + item.page;
        a.textContent = item.title;
        if (item.page === page) {
          a.setAttribute('aria-current', 'page');
        }
        li.appendChild(a);
        ul.appendChild(li);
      });
      section.appendChild(heading);
      section.appendChild(ul);
      panel.appendChild(section);
    });

    nav.appendChild(trigger);
    nav.appendChild(panel);
    main.insertBefore(nav, main.firstChild);

    function setOpen(open, restoreFocus) {
      panel.hidden = !open;
      trigger.setAttribute('aria-expanded', open ? 'true' : 'false');
      nav.classList.toggle('is-open', open);
      if (!open && restoreFocus) trigger.focus({ preventScroll: true });
    }

    trigger.addEventListener('click', function () {
      setOpen(panel.hidden, false);
    });

    document.addEventListener('click', function (e) {
      if (!panel.hidden && !nav.contains(e.target)) setOpen(false, false);
    });

    document.addEventListener('keydown', function (e) {
      if (e.key === 'Escape' && !panel.hidden) {
        e.preventDefault();
        // The page's own Escape (closing a theme or a tour) listens on the document too.
        e.stopImmediatePropagation();
        setOpen(false, true);
      }
    }, true);

    nav.addEventListener('focusout', function (e) {
      if (!panel.hidden && e.relatedTarget && !nav.contains(e.relatedTarget)) {
        setOpen(false, false);
      }
    });

    return nav;
  }

  // A collection may link to one page from several rows (the Millennium story): which of them was followed.
  function sameLinks(main, href) {
    return Array.prototype.filter.call(main.querySelectorAll('a[href]'), function (a) { return a.getAttribute('href') === href; });
  }

  function wireCollectionHandoff(page) {
    if (page === 'tours.html') return; // Tours owns mvnb.tourHandoff
    var main = document.querySelector('main');
    if (!main) return;
    main.addEventListener('click', function (e) {
      // A new tab or window: this tab stays, and must not greet a later visit with a way back.
      if (e.ctrlKey || e.metaKey || e.shiftKey || e.altKey) return;
      var a = e.target && e.target.closest ? e.target.closest('a[href]') : null;
      if (!a || a.closest('.mv-collections-nav')) return;
      var href = a.getAttribute('href');
      var dest = targetFile(href);
      if (!dest || dest === page || BY_PAGE[dest] || dest === 'index.html' || dest === 'topics.html' || dest === 'pathway.html' || dest === 'mindmap.html' || dest === 'progress.html') return;
      var ctx = describeContext(page);
      if (!ctx) return;
      writeStorage(HANDOFF_KEY, {
        from: ctx.from,
        label: ctx.label,
        returnHref: ctx.returnHref,
        destPage: dest,
        itemHref: href,
        itemIndex: sameLinks(main, href).indexOf(a),
        scrollY: typeof window.scrollY === 'number' ? Math.round(window.scrollY) : 0,
      });
    });
  }

  function restoreReturnFocus(page) {
    var ret = readStorage(RETURN_KEY);
    if (!ret || ret.page !== page) return;
    var main = document.querySelector('main');
    if (!main) return;
    var done = false;
    var observer = null;
    var timer = null;

    function cleanup() {
      done = true;
      if (observer) { observer.disconnect(); observer = null; }
      if (timer) { clearTimeout(timer); timer = null; }
      window.removeEventListener('pointerdown', cleanup, true);
      window.removeEventListener('keydown', cleanup, true);
      window.removeEventListener('wheel', cleanup, true);
    }

    function tryRestore() {
      if (done) return true;
      var target = null;
      if (ret.itemHref) {
        target = sameLinks(main, ret.itemHref)[ret.itemIndex || 0];
        if (!target) return false;
      }
      var place = function () {
        if (typeof ret.scrollY === 'number' && ret.scrollY > 0 && typeof window.scrollTo === 'function') {
          window.scrollTo(0, ret.scrollY);
        }
      };
      place();
      if (target) target.focus({ preventScroll: true });
      // Again on the next frame, after the page's own jump to what its address names (an open theme).
      if (typeof requestAnimationFrame === 'function') requestAnimationFrame(place);
      cleanup();
      return true;
    }

    if (tryRestore()) return;

    window.addEventListener('pointerdown', cleanup, true);
    window.addEventListener('keydown', cleanup, true);
    window.addEventListener('wheel', cleanup, true);

    if (typeof MutationObserver === 'function') {
      observer = new MutationObserver(function () { tryRestore(); });
      observer.observe(main, { childList: true, subtree: true });
    }
    timer = setTimeout(function () {
      if (!done && typeof ret.scrollY === 'number' && ret.scrollY > 0 && typeof window.scrollTo === 'function') {
        window.scrollTo(0, ret.scrollY);
      }
      cleanup();
    }, 8000);
  }

  function renderLessonReturn(page) {
    var handoff = readStorage(HANDOFF_KEY);
    if (!handoff || handoff.destPage !== page) return null;
    if (document.querySelector('.mv-return-bar')) return null;
    var main = document.querySelector('main');
    if (!main) return null;

    var bar = document.createElement('nav');
    bar.className = 'mv-return-bar';
    bar.setAttribute('aria-label', 'Return to collection');

    var link = document.createElement('a');
    link.className = 'mv-return-link';
    // Written on a page at the site's root ('./tags.html'); a story is one directory below it.
    link.href = (page.indexOf('/') < 0 ? '' : '.') + handoff.returnHref;
    var arrow = document.createElement('span');
    arrow.setAttribute('aria-hidden', 'true');
    arrow.textContent = '←';
    link.appendChild(arrow);
    link.appendChild(document.createTextNode(' ' + handoff.label));
    link.addEventListener('click', function () {
      writeStorage(RETURN_KEY, {
        page: handoff.from,
        itemHref: handoff.itemHref || null,
        itemIndex: handoff.itemIndex || 0,
        scrollY: handoff.scrollY || 0,
      });
    });

    var dismiss = document.createElement('button');
    dismiss.type = 'button';
    dismiss.className = 'mv-return-dismiss';
    dismiss.setAttribute('aria-label', 'Dismiss return link');
    dismiss.textContent = '✕';
    dismiss.addEventListener('click', function () { bar.remove(); });

    bar.appendChild(link);
    bar.appendChild(dismiss);
    main.insertBefore(bar, main.firstChild);
    return bar;
  }

  function init() {
    var page = currentPage();
    if (BY_PAGE[page]) {
      buildCollectionsMenu(page);
      wireCollectionHandoff(page);
      restoreReturnFocus(page);
    } else {
      renderLessonReturn(page);
    }
  }

  global.MVCollectionsNav = {
    GROUPS: GROUPS,
    HANDOFF_KEY: HANDOFF_KEY,
    RETURN_KEY: RETURN_KEY,
    init: init,
    buildCollectionsMenu: buildCollectionsMenu,
    renderLessonReturn: renderLessonReturn,
  };

  if (typeof document !== 'undefined') {
    if (document.readyState === 'loading') document.addEventListener('DOMContentLoaded', init, { once: true });
    else init();
  }
})(typeof window !== 'undefined' ? window : globalThis);
