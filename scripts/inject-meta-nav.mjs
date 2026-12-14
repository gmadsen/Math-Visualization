#!/usr/bin/env node
// ABOUTME: Keeps the site's top bar on every hand-written page (home, all topics, pathway, tours, the stories, …)
// ABOUTME: identical to the topic pages' own: renderSiteBar from the topic template, checked or rewritten in place.
//
// A topic page gets its bar from the template (scripts/lib/topic-shell.mjs);
// a hand-written page carries a copy in its HTML, so this step keeps that copy
// in step. Every page in BAR_PAGES must have a <nav class="toc"
// aria-label="Notebook">; it is replaced by renderSiteBar with:
//   - here     the page's name (the phone bar shows it where a topic page
//              shows the topic)
//   - current  the page itself, so its own link in the bar is marked
//   - contents a Contents button, when the page has a contents rail
//              (<aside class="sidetoc">), as a topic page has
//   - toc      the page's own section anchors already in the bar, kept: the
//              rail (js/sidetoc.js) is built from them, the bar never shows them
// A page carrying the bar must also load what the bar needs: the shared
// stylesheets and the scripts that make the bar work, and declare
// <html data-display="theme"> (its Display menu offers the theme only: the
// topic pages' reading views would act on a page they were not written for).
//
// sections/*.html are written by scripts/build-section-indexes.mjs, which
// renders the same bar itself.
//
//   - Audit mode (no flag): exits 1 on any page whose bar differs, any missing
//     requirement, or a hand-written page that is not listed here.
//   - --fix: rewrites the bars (requirements are reported, never added).

import { readFileSync, writeFileSync, existsSync, readdirSync } from 'node:fs';
import { join, dirname } from 'node:path';
import { fileURLToPath } from 'node:url';
import { renderSiteBar } from './lib/topic-shell.mjs';
import { topicPages } from './lib/site-files.mjs';

const repoRoot = join(dirname(fileURLToPath(import.meta.url)), '..');
const FIX = process.argv.includes('--fix');

// page -> the name the bar gives it. index.html has none: the bar's home link
// is the page itself.
const BAR_PAGES = new Map([
  ['index.html', null],
  ['topics.html', 'All topics'],
  ['pathway.html', 'Pathway'],
  ['mindmap.html', 'Mindmap'],
  ['progress.html', 'Your progress'],
  ['review.html', 'Review'],
  ['search.html', 'Search'],
  ['tags.html', 'Themes'],
  ['tours.html', 'Tours'],
  ['history.html', 'History'],
  ['whos-who.html', "Who's who"],
  ['open-problems.html', 'Open problems'],
  ['counterexamples.html', 'Counterexamples'],
  ['updates.html', 'Updates'],
  ['widgets.html', 'Widget catalogue'],
  ['latex-cheatsheet.html', 'LaTeX cheatsheet'],
  ['capstone-bsd-story.html', 'Story'],
  ['capstone-cohomology-story.html', 'Story'],
  ['capstone-flt-story.html', 'Story'],
  ['capstone-hodge-arc-story.html', 'Story'],
  ['capstone-langlands-arc-story.html', 'Story'],
  ['capstone-local-global-story.html', 'Story'],
  ['capstone-millennium-prizes-story.html', 'Story'],
  ['capstone-satotate-story.html', 'Story'],
  ['capstone-sets-to-topoi-story.html', 'Story'],
  ['capstone-solvability-story.html', 'Story'],
  ['capstone-sound-to-wavelets-story.html', 'Story'],
]);

// What a page with the bar must load, in its <head>: [pattern, what to add].
const REQUIRED = [
  [/<html\b[^>]*\bdata-display="theme"/, '<html data-display="theme">'],
  [/<link rel="stylesheet" href="\.\/css\/topic\.css">/, 'css/topic.css'],
  [/<link rel="stylesheet" href="\.\/css\/page\.css">/, 'css/page.css'],
  [/<link rel="stylesheet" href="\.\/css\/theme-light\.css">/, 'css/theme-light.css (palette themes, notebook.css)'],
  [/<script src="\.\/js\/theme-toggle\.js"><\/script>/, 'js/theme-toggle.js'],
  [/<script src="\.\/js\/display-prefs\.js"><\/script>/, 'js/display-prefs.js (the Display menu)'],
  [/<script src="\.\/js\/breadcrumb\.js"><\/script>/, 'js/breadcrumb.js (the phone bar, --toc-h)'],
];

const BAR_RE = /<nav class="toc" aria-label="Notebook">[\s\S]*?<\/nav>/;
const ANCHOR_LINE_RE = /^ {2}<a href="#[^"]+">.*<\/a>$/gm;

// The byte-exact desired state for a page, or null if it has no bar.
function desired(html, page) {
  const bar = html.match(BAR_RE);
  if (!bar) return null;
  const anchors = bar[0].match(ANCHOR_LINE_RE);
  const want = renderSiteBar({
    contents: /<aside class="sidetoc"/.test(html),
    here: BAR_PAGES.get(page),
    current: page,
    toc: anchors ? anchors.join('\n') : null,
  });
  return html.slice(0, bar.index) + want + html.slice(bar.index + bar[0].length);
}

const issues = [];
let changed = 0;

const topics = new Set(topicPages(repoRoot));
for (const f of readdirSync(repoRoot)) {
  if (f.endsWith('.html') && !topics.has(f) && !BAR_PAGES.has(f)) {
    issues.push(`${f}: a hand-written page not in BAR_PAGES (scripts/inject-meta-nav.mjs); add it with the name its bar shows`);
  }
}

for (const page of BAR_PAGES.keys()) {
  const file = join(repoRoot, page);
  if (!existsSync(file)) { issues.push(`${page}: file missing`); continue; }
  const html = readFileSync(file, 'utf8');
  const head = html.slice(0, html.indexOf('</head>'));
  for (const [re, what] of REQUIRED) {
    if (!re.test(re.source.startsWith('<html') ? html : head)) issues.push(`${page}: the bar needs ${what}`);
  }
  const want = desired(html, page);
  if (want === null) {
    issues.push(`${page}: no <nav class="toc" aria-label="Notebook"> for the site's top bar`);
    continue;
  }
  if (FIX) {
    if (want !== html) { writeFileSync(file, want); changed++; }
  } else if (want !== html) {
    issues.push(`${page}: top bar differs from the topic pages' (run --fix)`);
  }
}

if (FIX) {
  console.log(`inject-meta-nav: ${changed}/${BAR_PAGES.size} page(s) updated`);
  if (issues.length) { for (const i of issues) console.error(`  [!] ${i}`); process.exit(1); }
} else if (issues.length) {
  console.error(`inject-meta-nav: ${issues.length} issue(s)`);
  for (const i of issues) console.error(`  [!] ${i}`);
  console.error('  Fix: node scripts/inject-meta-nav.mjs --fix (bars); the rest by hand');
  process.exit(1);
} else {
  console.log(`inject-meta-nav: ok (${BAR_PAGES.size} hand-written pages carry the topic pages' top bar)`);
}
