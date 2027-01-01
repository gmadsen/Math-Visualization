// ABOUTME: The single shared template for long-form capstone story pages (stories/<slug>.json):
// ABOUTME: <head>, top bar + auto-TOC, contents rail, hero, context links, sections, closing, changelog.
//
// Parallel to scripts/lib/topic-shell.mjs. A story JSON file holds only prose,
// metadata and figures/widgets; all shared chrome (KaTeX, theme, top bar,
// sidetoc, data-level="capstone", data-c accent, glossary popover, collections
// return link, changelog) lives here.
//
// `basePath` defaults to './' (root-served checkout/preview) and can be set to
// '../' when stories are served from /stories/<slug>.html. `katexRuntime` can
// be set to false when an SSR layer (Astro) typesets math at build time.

import { existsSync, readFileSync } from 'node:fs';
import { dirname, join, resolve } from 'node:path';
import { fileURLToPath, pathToFileURL } from 'node:url';
import { parseTours } from '../build-tours-data.mjs';
import { KATEX_MACROS, renderSiteBar } from './topic-shell.mjs';
import { labelFigures } from './figure-a11y.mjs';

const defaultRepoRoot = resolve(dirname(fileURLToPath(import.meta.url)), '..', '..');

export const STORY_ACCENTS = Object.freeze([
  'yellow',
  'blue',
  'cyan',
  'green',
  'orange',
  'pink',
  'violet',
]);

export function storyMacros(doc) {
  return { ...KATEX_MACROS, ...(doc.katexMacros || {}) };
}

function escapeText(s) {
  return String(s)
    .replace(/&/g, '&amp;')
    .replace(/</g, '&lt;')
    .replace(/>/g, '&gt;');
}

function escapeAttr(s) {
  return escapeText(s)
    .replace(/"/g, '&quot;')
    .replace(/'/g, '&#x27;');
}

function jsString(s) {
  return `'${String(s).replace(/\\/g, '\\\\').replace(/'/g, "\\'")}'`;
}

/**
 * Rewrite root-relative `./...` links/sources inside HTML fragments to use
 * `basePath` (e.g. `../` when served under `/stories/<slug>.html`).
 * No-op when `basePath === './'`.
 */
export function rebaseRelativeUrls(html, basePath = './') {
  if (!html || basePath === './') return html;
  return html.replace(/(\b(?:href|src)\s*=\s*["'])\.\//g, `$1${basePath}`);
}

const tourTitlesCache = new Map();
function readTourTitles(repoRoot) {
  if (tourTitlesCache.has(repoRoot)) return tourTitlesCache.get(repoRoot);
  const map = new Map();
  const toursPath = join(repoRoot, 'tours.html');
  if (existsSync(toursPath)) {
    for (const t of parseTours(readFileSync(toursPath, 'utf8'))) {
      if (t.id && t.title) map.set(t.id, t.title);
    }
  }
  tourTitlesCache.set(repoRoot, map);
  return map;
}

const widgetModuleCache = new Map();
async function loadWidgetModule(repoRoot, slug) {
  const key = `${repoRoot}::${slug}`;
  if (widgetModuleCache.has(key)) return widgetModuleCache.get(key);
  const modPath = resolve(repoRoot, 'widgets', slug, 'index.mjs');
  const mod = await import(pathToFileURL(modPath).href);
  widgetModuleCache.set(key, mod);
  return mod;
}

function figureModules(bodyText) {
  const out = new Set();
  for (const m of bodyText.matchAll(/\bdata-figure="([a-z0-9-]+)"/g)) out.add(m[1]);
  return [...out].sort();
}

function renderStoryToc(doc) {
  const seen = new Set();
  const lines = [];
  for (let i = 0; i < doc.sections.length; i++) {
    const sec = doc.sections[i];
    if (seen.has(sec.id)) {
      throw new Error(`story ${doc.slug}: duplicate section id "${sec.id}"`);
    }
    seen.add(sec.id);
    const label = String(sec.navLabel).trim().replace(/ /g, '&nbsp;');
    lines.push(`  <a href="#${escapeAttr(sec.id)}">${i + 1}&nbsp;${label}</a>`);
  }
  return lines.join('\n');
}

function renderContext(doc, repoRoot, basePath) {
  const rows = [];
  if (doc.companionTopics && doc.companionTopics.length) {
    const heading = doc.companionTopics.length === 1 ? 'Topic page' : 'Topic pages';
    const links = doc.companionTopics
      .map((t) => `<a href="${basePath}${escapeAttr(t.slug)}.html">${escapeText(t.label)}</a>`)
      .join(', ');
    rows.push(`<p class="ctx-row"><span class="ctx-label">${heading}</span><span class="ctx-value">${links}</span></p>`);
  }
  if (doc.tourId) {
    const label = doc.tourLabel || readTourTitles(repoRoot).get(doc.tourId) || doc.tourId;
    rows.push(`<p class="ctx-row"><span class="ctx-label">Guided tour</span><span class="ctx-value"><a href="${basePath}tours.html#${escapeAttr(doc.tourId)}">${escapeText(label)}</a></span></p>`);
  }
  if (!rows.length) return '';
  return `<div class="page-context">\n${rows.join('\n')}\n</div>`;
}

function renderKatexLoader(doc) {
  const macros = Object.entries(storyMacros(doc))
    .map(([name, value]) => `  ${jsString(name)}:${jsString(value)}`)
    .join(',\n');
  return `<script>
window.MVKatexMacros={
${macros}
};
(function(){
  function renderAll(){
    if(typeof renderMathInElement!=='function'){ return setTimeout(renderAll,50); }
    var typeset=window.renderMathInElement;
    window.renderMathInElement=function(el,o){
      return typeset(el,Object.assign({throwOnError:false,macros:window.MVKatexMacros},o));
    };
    renderMathInElement(document.body,{
      delimiters:[
        {left:'$$',right:'$$',display:true},
        {left:'$',right:'$',display:false},
        {left:'\\\\(',right:'\\\\)',display:false},
        {left:'\\\\[',right:'\\\\]',display:true}
      ],
      throwOnError:false,
      strict:(c)=>c==='unicodeTextInMathMode'?'ignore':'warn',
      ignoredClasses:['katex'],
      macros:window.MVKatexMacros
    });
  }
  if(document.readyState==='loading') document.addEventListener('DOMContentLoaded',renderAll);
  else renderAll();
})();
</script>`;
}

async function renderBlock(block, repoRoot) {
  if (block.type === 'raw') return block.html;
  if (block.type === 'widget') {
    const mod = await loadWidgetModule(repoRoot, block.slug);
    const markup = mod.renderMarkup(block.params || {});
    const script = typeof mod.renderScript === 'function' ? mod.renderScript(block.params || {}) : '';
    const labeled = labelFigures(markup, script ? [script] : []);
    return script ? `${labeled}\n<script>\n${script}\n</script>` : labeled;
  }
  throw new Error(`story-shell: unknown block type "${block.type}"`);
}

/**
 * Return `{ head, bodyOpen, mainInner, bodyClose, accent, title }` for a story,
 * so both static builders (scripts/build-stories.mjs) and SSR renderers (Astro)
 * can share the exact same shell without duplicating markup.
 */
export async function renderStoryParts(doc, {
  repoRoot = defaultRepoRoot,
  basePath = './',
  katexRuntime = true,
  barExtra = '',
  afterMainExtra = '',
} = {}) {
  if (!doc || typeof doc !== 'object') throw new Error('story-shell: doc must be an object');
  if (!STORY_ACCENTS.includes(doc.accent)) {
    throw new Error(`story ${doc.slug}: invalid accent "${doc.accent}"`);
  }

  const sectionHtmls = [];
  for (const sec of doc.sections) {
    const renderedBlocks = [];
    for (const block of sec.blocks) {
      renderedBlocks.push(await renderBlock(block, repoRoot));
    }
    const body = renderedBlocks.join('\n\n');
    sectionHtmls.push(`<section id="${escapeAttr(sec.id)}">\n<h2>${sec.heading}</h2>\n\n${body}\n</section>`);
  }

  const heroParts = [
    '<section class="hero">',
    `  <div class="byline">${escapeText(doc.byline)}</div>`,
    `  <h1>${escapeText(doc.heading)}</h1>`,
    `  <p class="sub">${doc.subtitle}</p>`,
    ...(doc.heroExtraHtml ? [`  ${doc.heroExtraHtml}`] : []),
    '</section>',
  ].join('\n');

  const contextHtml = renderContext(doc, repoRoot, basePath);
  const introHtml = doc.introHtml ? rebaseRelativeUrls(doc.introHtml, basePath) : '';
  const sectionsJoined = rebaseRelativeUrls(sectionHtmls.join('\n\n'), basePath);
  const closingHtml = doc.closingHtml ? rebaseRelativeUrls(doc.closingHtml, basePath) : '';
  const heroRebased = rebaseRelativeUrls(heroParts, basePath);

  const mainInner = [
    heroRebased,
    contextHtml,
    introHtml,
    sectionsJoined,
    closingHtml,
  ].filter(Boolean).join('\n\n');

  const figures = figureModules(mainInner);
  const hasWidgets = /\bclass="[^"]*\bwidget\b/.test(mainInner);

  const headLines = [
    '<meta charset="utf-8" />',
    '<meta name="viewport" content="width=device-width,initial-scale=1" />',
    `<title>${escapeText(doc.title)}</title>`,
    `<link rel="stylesheet" href="${basePath}vendor/katex/katex.min.css">`,
    ...(katexRuntime ? [
      `<script defer src="${basePath}vendor/katex/katex.min.js"></script>`,
      `<script defer src="${basePath}vendor/katex/contrib/auto-render.min.js"></script>`,
      renderKatexLoader(doc),
    ] : []),
    `<link rel="preload" href="${basePath}fonts/charis-sil/charis-sil-latin-400-normal.woff2" as="font" type="font/woff2" crossorigin>`,
    `<link rel="stylesheet" href="${basePath}css/topic.css">`,
    `<link rel="stylesheet" href="${basePath}css/page.css">`,
    `<link rel="stylesheet" href="${basePath}css/story.css">`,
    ...(figures.length ? [`<link rel="stylesheet" href="${basePath}css/figure.css">`] : []),
    `<link rel="stylesheet" media="print" href="${basePath}css/print.css">`,
    `<link rel="stylesheet" href="${basePath}css/theme-light.css">`,
    `<script src="${basePath}js/theme-toggle.js"></script>`,
    `<script src="${basePath}js/breadcrumb.js"></script>`,
    `<script src="${basePath}js/display-prefs.js"></script>`,
    `<script src="${basePath}js/sidetoc.js"></script>`,
    `<script src="${basePath}js/progress.js"></script>`,
    `<script src="${basePath}concepts/bundle.js" defer></script>`,
    `<script src="${basePath}js/glossary-popover.js" defer></script>`,
    `<script src="${basePath}js/collections-nav.js" defer></script>`,
    ...(hasWidgets ? [`<script src="${basePath}js/page-helpers.js"></script>`] : []),
    ...figures.map((f) => `<script type="module" src="${basePath}js/figures/${f}.mjs"></script>`),
  ];

  const bar = renderSiteBar({
    contents: true,
    here: 'Story',
    toc: renderStoryToc(doc),
    extra: barExtra,
    base: basePath,
  });

  const bodyOpen = [
    bar,
    `<aside class="sidetoc" id="sidetoc-aside" aria-label="Contents" data-title="${escapeAttr(doc.sidetocTitle)}"></aside>`,
    '',
    '<main>',
  ].join('\n');

  const bodyClose = [
    '</main>',
    ...(afterMainExtra ? [afterMainExtra] : []),
    `<script src="${basePath}changelogs/story-${escapeAttr(doc.slug)}.js"></script>`,
    `<script src="${basePath}js/changelog.js"></script>`,
  ].join('\n');

  return {
    head: headLines.join('\n') + '\n',
    bodyOpen,
    mainInner,
    bodyClose,
    accent: doc.accent,
    title: doc.title,
  };
}

/** Render a complete HTML document string for a story JSON document. */
export async function renderStoryDoc(doc, opts = {}) {
  const { head, bodyOpen, mainInner, bodyClose, accent } = await renderStoryParts(doc, opts);
  return [
    '<!doctype html>',
    '<html lang="en" data-display="theme">',
    '<head>',
    head.trimEnd(),
    '</head>',
    `<body data-level="capstone" data-c="${escapeAttr(accent)}">`,
    bodyOpen,
    '',
    mainInner,
    '',
    bodyClose,
    '</body>',
    '</html>',
    '',
  ].join('\n');
}
