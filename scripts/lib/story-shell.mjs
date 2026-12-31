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

import { joinRanges } from './render-doc.mjs';
import { escapeAttr, escapeText, katexLoader, renderSiteBar } from './topic-shell.mjs';

// Where a story page finds the site root: the site serves stories at the root.
export const STORY_BASE_PATH = './';

// The story fields that hold reader-visible markup, in page order.
export const STORY_MARKUP_FIELDS = ['subtitle', 'contextHtml', 'intro', 'closing'];

/** The accents css/story.css defines; <body data-c> names one. */
export const STORY_ACCENTS = ['yellow', 'blue', 'cyan', 'green', 'orange', 'pink', 'violet'];

function renderHead(doc) {
  return [
    '<meta charset="utf-8" />',
    '<meta name="viewport" content="width=device-width,initial-scale=1" />',
    `<title>${escapeText(doc.title)}</title>`,
    '<link rel="stylesheet" href="./vendor/katex/katex.min.css">',
    '<script defer src="./vendor/katex/katex.min.js"></script>',
    '<script defer src="./vendor/katex/contrib/auto-render.min.js"></script>',
    katexLoader(doc),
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
    // What an inline concept link shows on hover: its title and mastery.
    '<script src="./concepts/bundle.js" defer></script>',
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
  throw new Error(`unknown block type "${block.type}"`);
}

function storyParts(doc) {
  const shell = (content) => ({ kind: 'shell', content });
  const field = (name) => ({ kind: 'field', field: name, content: doc[name] });
  const page = doc.legacyFile.slice(0, -'.html'.length);
  const parts = [
    shell(`<!doctype html>
<html lang="en" data-display="theme">
<head>
${renderHead(doc)}
</head>
<body data-level="capstone" data-c="${doc.accent}">
${renderSiteBar({ contents: true, here: 'Story', toc: renderToc(doc) })}

<aside class="sidetoc" id="sidetoc-aside" aria-label="Contents" data-title="${escapeAttr(doc.heading)}"></aside>

<main>

<section class="hero">
  <div class="byline">${escapeText(doc.byline)}</div>
  <h1>${escapeText(doc.heading)}</h1>
  <p class="sub">`),
    field('subtitle'),
    shell('</p>\n</section>\n\n<div class="page-context">\n'),
    field('contextHtml'),
    shell('</div>\n\n'),
  ];
  if (doc.intro) parts.push(field('intro'), shell('\n'));
  doc.sections.forEach((section, i) => {
    parts.push(shell(`<section id="${section.id}">\n<h2><span class="num">§${i + 1}.</span> ${escapeText(section.heading)}</h2>\n\n`));
    for (const block of section.blocks) parts.push({ kind: 'block', block, render: renderBlock(block) }, shell('\n'));
    parts.push(shell('</section>\n\n'));
  });
  if (doc.closing) parts.push(field('closing'), shell('\n'));
  parts.push(shell(`</main>

<script src="./changelogs/${page}.js"></script>
<script src="./js/changelog.js"></script>

</body>
</html>
`));
  return parts;
}

/**
 * A story's page and the flat list of ranges that make it up, as
 * render-doc.mjs's renderDocWithRanges() returns them for a topic: `shell`,
 * `field` (STORY_MARKUP_FIELDS) and `block` ranges. The offsets map back to
 * the JSON only at the default base path.
 */
export function renderStoryWithRanges(doc, { basePath = STORY_BASE_PATH } = {}) {
  const rebase = (html) => (basePath === './' ? html : html.replace(/(\s(?:href|src|action)=")\.\//g, (_, attr) => attr + basePath));
  return joinRanges(storyParts(doc).map((part) => (part.kind === 'block'
    ? { ...part, render: rebase(part.render) }
    : { ...part, content: rebase(part.content) })));
}

/** A story's whole page. */
export function renderStory(doc, options) {
  return renderStoryWithRanges(doc, options).html;
}
