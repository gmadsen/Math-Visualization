// ABOUTME: The site links in the top bar every page carries: the ways in shared by the topic pages
// ABOUTME: and the hand-written pages. Rendered by renderSiteBar in topic-shell.mjs.

// [page, label]. The other hand-written pages (tours, history, who's who,
// open problems, counterexamples, themes, review, search, updates, the widget
// catalogue, the LaTeX cheatsheet) are reached from the home page's
// Collections list, one click from the bar's notebook name; the bar's search
// field leads to search.html. A fifth link here would crowd the bar on a
// laptop and push the phone's "more" panel past one screen.
export const SITE_BAR = [
  ['topics.html', 'All topics'],
  ['pathway.html', 'Pathway'],
  ['mindmap.html', 'Mindmap'],
  ['progress.html', 'Your progress'],
];
