// ABOUTME: The site's cross-page nav row: the "explore" meta pages in display order, and the
// ABOUTME: subset topic pages show. Used by inject-meta-nav.mjs (meta pages) and topic-shell.mjs.

// [page, label]. Every meta page in this list carries the full row (see
// scripts/inject-meta-nav.mjs). Utility pages (latex-cheatsheet, progress,
// review) are deliberately absent: they're personal-state/reference pages
// reached from the home page (index.html), and adding them would push the bar past
// 10 links.
export const SITE_NAV = [
  ['pathway.html', 'Pathway'],
  ['tours.html', 'Tours'],
  ['history.html', 'History'],
  ['whos-who.html', "Who's who"],
  ['open-problems.html', 'Open problems'],
  ['counterexamples.html', 'Counterexamples'],
  ['tags.html', 'Themes'],
  ['mindmap.html', 'Mindmap'],
  ['search.html', 'Search'],
];

// Topic pages' top nav also holds the breadcrumb, theme slot and the auto-TOC,
// so it shows only the surfaces that lead into topics.
const TOPIC_NAV_OMITS = new Set(['whos-who.html', 'open-problems.html', 'counterexamples.html']);
export const TOPIC_NAV = SITE_NAV.filter(([page]) => !TOPIC_NAV_OMITS.has(page));
