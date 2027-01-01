// ABOUTME: The single template of the long-form stories: stories/<slug>.json in, the whole page out (head, top bar,
// ABOUTME: contents, opening, numbered sections, figures, closing), with offsets that lead back to the JSON.
//
// The stories' counterpart of topic-shell.mjs. Everything the stories share is
// here or in a file this links (css/story.css, …), so a change to every story
// is one edit; stories/schema.json describes the fields, and
// scripts/validate-stories.mjs checks them. scripts/build-pages.mjs writes the
// pages to site-files.mjs's storyPagesDir.
//
// Plain-text fields (title, heading, byline, navLabel) are escaped here and may
// hold `$…$`; subtitle, contextHtml, intro, closing, raw blocks and captions
// are markup. Section numbers, the contents list and the accent come from the
// data, never from the markup.
//
// Two things render a story: build-pages.mjs, whose pages are the validators'
// input and a local preview and typeset their maths in the browser, and the
// site's own build (app/src/pages/stories/[slug].astro), which typesets it
// beforehand and asks for the parts without that script (`runtimeMath: false`).
//
// A `widget` block is a registry widget, as on a topic page (widgets/README.md):
// the story then also loads what its widgets need, and KaTeX in the browser,
// since a figure writes maths while the reader works with it. The renderers are
// loaded with require(), which keeps this template synchronous.

import { createRequire } from 'node:module';
import { dirname, resolve } from 'node:path';
import { fileURLToPath } from 'node:url';
import { labelFigures } from './figure-a11y.mjs';
import { joinRanges } from './render-doc.mjs';
import { escapeAttr, escapeText, katexLoader, katexMacrosScript, readWidgetRuntimes, renderSiteBar, widgetHead } from './topic-shell.mjs';

const require = createRequire(import.meta.url);
const repoRoot = resolve(dirname(fileURLToPath(import.meta.url)), '..', '..');
let runtimes = null;

// Where a story page finds the site root: the site serves stories/<slug>.html.
// The one place that says so: links in the data are written from the root
// (`./galois.html`), and the page's scripts read it from <html data-root>.
export const STORY_BASE_PATH = '../';

/** The name of a story's changelog, changelogs/<name>.js: apart from the topics', since a topic may have the same slug. */
export const storyChangelog = (slug) => `story-${slug}`;

/** The name of a story's concept slice, concepts/pages/<name>.js: apart from the topics', since a topic may have the same slug. */
export const storyConcepts = (slug) => `story-${slug}`;

// The story fields that hold reader-visible markup, in page order.
export const STORY_MARKUP_FIELDS = ['subtitle', 'contextHtml', 'intro', 'closing'];

/** The accents css/story.css defines; <body data-c> names one. */
export const STORY_ACCENTS = ['yellow', 'blue', 'cyan', 'green', 'orange', 'pink', 'violet'];

// `widgets` is the markup of the story's widget blocks, '' without any.
function renderHead(doc, runtimeMath, widgets) {
  return [
    '<meta charset="utf-8" />',
    '<meta name="viewport" content="width=device-width,initial-scale=1" />',
    `<title>${escapeText(doc.title)}</title>`,
    '<link rel="stylesheet" href="./vendor/katex/katex.min.css">',
    ...(runtimeMath || widgets ? [
      '<script defer src="./vendor/katex/katex.min.js"></script>',
      '<script defer src="./vendor/katex/contrib/auto-render.min.js"></script>',
      katexLoader(doc),
    ] : [katexMacrosScript(doc)]),
    '<link rel="preload" href="./fonts/charis-sil/charis-sil-latin-400-normal.woff2" as="font" type="font/woff2" crossorigin>',
    '<link rel="stylesheet" href="./css/topic.css">',
    '<link rel="stylesheet" href="./css/page.css">',
    '<link rel="stylesheet" href="./css/story.css">',
    // After the page's own sheets: it imports notebook.css and the themes.
    '<link rel="stylesheet" href="./css/theme-light.css">',
    // Synchronous, so the theme is set before the first paint.
    '<script src="./js/theme-toggle.js"></script>',
    '<script src="./js/breadcrumb.js"></script>',
    '<script src="./js/display-prefs.js"></script>',
    '<script src="./js/progress.js"></script>',
    '<script src="./js/sidetoc.js"></script>',
    ...(widgets ? [...widgetHead(widgets, (runtimes ??= readWidgetRuntimes(repoRoot))), '<script src="./js/figure-fit.js" defer></script>'] : []),
    // What an inline concept link shows on hover (its title and mastery) and
    // the concepts of the story's relatedTopics for the progress line — sliced
    // per story so a story does not load the whole concept graph.
    `<script src="./concepts/pages/${storyConcepts(doc.slug)}.js" defer></script>`,
    '<script src="./js/story-readiness.js" defer></script>',
    '<script src="./js/glossary-popover.js" defer></script>',
    // No-op on direct visits; the way back when arriving from a collection.
    '<script src="./js/collections-nav.js" defer></script>',
  ].join('\n');
}

const renderToc = (doc) => doc.sections
  .map((s, i) => `  <a href="#${s.id}">${i + 1}&nbsp;${escapeText(s.navLabel).replace(/ /g, '&nbsp;')}</a>`)
  .join('\n');

function renderBlock(block) {
  if (block.type === 'raw') return block.html;
  if (block.type === 'figure') {
    const svg = block.plate ? `<div class="fig-plate">\n${block.svg}\n</div>` : block.svg;
    return `<figure>\n${svg}\n<figcaption>${block.caption}</figcaption>\n</figure>\n`;
  }
  if (block.type === 'widget') {
    const { renderMarkup, renderScript } = require(`../../widgets/${block.slug}/index.mjs`);
    const script = renderScript(block.params);
    return `${labelFigures(renderMarkup(block.params), { script })}\n${script}`;
  }
  throw new Error(`unknown block type "${block.type}"`);
}

function renderSteps({ prev, next }) {
  const step = (story, side, label) => (story
    ? `\n<a class="${side}" rel="${side}" href="./stories/${story.slug}.html"><span class="step-label">${label}</span><span class="step-title">${escapeText(story.heading)}</span></a>`
    : '');
  return `<nav class="page-steps" aria-label="Previous and next story">${step(prev, 'prev', 'Previous story')}${step(next, 'next', 'Next story')}\n</nav>\n`;
}

// What <head> holds, and the contents of <body> in ranges, with links as the data writes them.
// `neighbours` is story-index.mjs's storyNeighbours(): without it the page ends with no way on, which is what a
// reader of one story's own words (its history, its links) wants.
function storyParts(doc, { runtimeMath = true, barExtra = '', neighbours = null }) {
  const blocks = doc.sections.map((s) => s.blocks.map((block) => ({ kind: 'block', block, render: renderBlock(block) })));
  const widgets = blocks.flat().filter((b) => b.block.type === 'widget').map((b) => b.render).join('\n');
  const shell = (content) => ({ kind: 'shell', content });
  const field = (name) => ({ kind: 'field', field: name, content: doc[name] });
  const parts = [
    shell(`${widgets ? '<script src="./js/page-helpers.js"></script>\n' : ''}${renderSiteBar({ contents: true, here: 'Story', toc: renderToc(doc), extra: barExtra })}

<aside class="sidetoc" id="sidetoc-aside" aria-label="Contents" data-title="${escapeAttr(doc.heading)}"></aside>

<main>

<section class="hero">
  <div class="byline">${escapeText(doc.byline)}</div>
  <h1>${escapeText(doc.heading)}</h1>
  <p class="sub">`),
    field('subtitle'),
    shell('</p>\n</section>\n\n<div class="page-context">\n'),
    field('contextHtml'),
    // js/story-readiness.js fills it for a reader with some progress.
    shell(`<p class="ctx-row story-readiness" data-topics="${doc.relatedTopics.join(' ')}" hidden></p>\n</div>\n\n`),
  ];
  if (doc.intro) parts.push(field('intro'), shell('\n'));
  doc.sections.forEach((section, i) => {
    parts.push(shell(`<section id="${section.id}">\n<h2><span class="num">§${i + 1}.</span> ${escapeText(section.heading)}</h2>\n\n`));
    for (const block of blocks[i]) parts.push(block, shell('\n'));
    parts.push(shell('</section>\n\n'));
  });
  if (doc.closing) parts.push(field('closing'), shell('\n'));
  parts.push(shell(`</main>

<footer class="page-end">
${neighbours ? renderSteps(neighbours) : ''}<script src="./changelogs/${storyChangelog(doc.slug)}.js"></script>
<script src="./js/changelog.js"></script>
</footer>
`));
  return { head: renderHead(doc, runtimeMath, widgets), parts };
}

const rebaser = (basePath) => (html) => (basePath === './' ? html : html.replace(/(\s(?:href|src|action)=")\.\//g, (_, attr) => attr + basePath));

/**
 * A story's page and the flat list of ranges that make it up, as
 * render-doc.mjs's renderDocWithRanges() returns them for a topic: `shell`,
 * `field` (STORY_MARKUP_FIELDS) and `block` ranges. The offsets map back to
 * the JSON only at the base path './', which is how its links are written.
 */
export function renderStoryWithRanges(doc, { basePath = STORY_BASE_PATH, ...options } = {}) {
  const rebase = rebaser(basePath);
  const { head, parts } = storyParts(doc, options);
  const shell = (content) => ({ kind: 'shell', content });
  return joinRanges([
    shell(`<!doctype html>
<html lang="en" data-display="theme" data-root="${basePath}">
<head>
${head}
</head>
<body data-level="capstone" data-c="${doc.accent}">
`),
    ...parts,
    shell('\n</body>\n</html>\n'),
  ].map((part) => (part.kind === 'block'
    ? { ...part, render: rebase(part.render) }
    : { ...part, content: rebase(part.content) })));
}

/** A story's whole page. */
export function renderStory(doc, options) {
  return renderStoryWithRanges(doc, options).html;
}

/**
 * The contents of a story page's <head> and <body> at the address the site
 * gives it, without the script that typesets maths in the browser: what the
 * Astro build puts together. `barExtra` goes in the top bar's panel. A story
 * with a widget keeps the script, for the maths the widget writes later.
 */
export function renderStoryPage(doc, { barExtra = '', neighbours = null } = {}) {
  const rebase = rebaser(STORY_BASE_PATH);
  const { head, parts } = storyParts(doc, { runtimeMath: false, barExtra, neighbours });
  return { head: rebase(head), body: rebase(parts.map((p) => p.content ?? p.render).join('')) };
}

/**
 * The page left at a story's address from before stories/ (`legacyFile`), so
 * that a saved link still leads to the story. The script keeps the section a
 * link names, which the refresh alone would drop.
 */
export function renderStoryRedirect(doc) {
  const to = `./stories/${doc.slug}.html`;
  return `<!doctype html>
<html lang="en">
<head>
<meta charset="utf-8">
<meta name="viewport" content="width=device-width,initial-scale=1">
<meta name="color-scheme" content="dark light">
<title>${escapeText(doc.title)}</title>
<link rel="canonical" href="${to}">
<script>location.replace('${to}' + location.search + location.hash);</script>
<meta http-equiv="refresh" content="0; url=${to}">
</head>
<body>
<p>This story has moved: <a href="${to}">${escapeText(doc.heading)}</a>.</p>
</body>
</html>
`;
}
