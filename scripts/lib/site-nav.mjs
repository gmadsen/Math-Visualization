// ABOUTME: The site's cross-page nav row: the "explore" meta pages in display order, and the
// ABOUTME: shorter bar the home, all-topics and topic pages share. Used by inject-meta-nav.mjs (meta pages) and topic-shell.mjs.

// [page, label]. Every meta page in this list carries the full row (see
// scripts/inject-meta-nav.mjs), except pathway.html, which carries the topic
// pages' bar (SITE_BAR below) and is still linked from the row. Utility pages (latex-cheatsheet, progress,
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

// The ways in that the home page, the all-topics page and every topic page's
// top bar share. index.html and topics.html write the same list by hand in
// their .site-bar; topic pages and pathway.html get it from renderSiteBar in
// scripts/lib/topic-shell.mjs.
export const SITE_BAR = [
  ['topics.html', 'All topics'],
  ['pathway.html', 'Pathway'],
  ['mindmap.html', 'Mindmap'],
  ['progress.html', 'Your progress'],
];
