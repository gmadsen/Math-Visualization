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
    return path.split('/').pop() || 'index.html';
  }

  function targetFile(href) {
    if (!href || /^https?:|^mailto:|^javascript:/i.test(href)) return null;
    var clean = href.split('#')[0].split('?')[0].replace(/^\.\//, '');
    if (!/^[a-z0-9-]+\.html$/i.test(clean)) return null;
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
      var activeTheme = document.querySelector('.tag-chip[aria-pressed="true"], .tag-pill.active, .theme-tile[aria-current="true"], h2.detail-title, #detail-title');
      var themeName = activeTheme && activeTheme.textContent ? activeTheme.textContent.trim() : '';
      if (themeName && themeName.length < 48) {
        label = 'Back to ' + themeName + ' theme';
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
        e.stopPropagation();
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

  function wireCollectionHandoff(page) {
    if (page === 'tours.html') return; // Tours owns mvnb.tourHandoff
    var main = document.querySelector('main');
    if (!main) return;
    main.addEventListener('click', function (e) {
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
        var links = main.querySelectorAll('a[href]');
        for (var i = 0; i < links.length; i++) {
          if (links[i].getAttribute('href') === ret.itemHref) {
            target = links[i];
            break;
          }
        }
        if (!target) return false;
      }
      if (typeof ret.scrollY === 'number' && ret.scrollY > 0 && typeof window.scrollTo === 'function') {
        window.scrollTo(0, ret.scrollY);
      }
      if (target) target.focus({ preventScroll: true });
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
    link.href = handoff.returnHref;
    var arrow = document.createElement('span');
    arrow.setAttribute('aria-hidden', 'true');
    arrow.textContent = '←';
    link.appendChild(arrow);
    link.appendChild(document.createTextNode(' ' + handoff.label));
    link.addEventListener('click', function () {
      writeStorage(RETURN_KEY, {
        page: handoff.from,
        itemHref: handoff.itemHref || null,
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
