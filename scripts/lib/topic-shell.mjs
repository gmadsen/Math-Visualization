// ABOUTME: The single template for everything on a topic page outside the section bodies:
// ABOUTME: <head>, top bar + auto-TOC, contents rail, page opening, quiz bootstrap, page end.
//
// A topic page is `content/<topic>.json` (the per-topic data) poured into
// this template. Anything that is the same on every page lives here or in a
// shared file it links (css/topic.css, js/page-helpers.js, …); anything that
// is a pure function of another source of truth is computed here at render
// time instead of being stored per topic:
//
//   - data-section   concepts/sections.json (kebab-cased section title)
//   - field          concepts/sections.json (the field named above the title)
//   - tour stops     tours.html (the guided-tour line under the lede and the
//                    tour-banner loader)
//   - auto-TOC       the page's own section headings
//   - script needs   the rendered section HTML (3D helpers, widget runtimes)
//   - changelog      `git log`, as the build output changelogs/<topic>.js
//
// Per-topic fields read here (all optional except topic/title/hero/sections):
//
//   title        <title> text (plain text; escaped on output)
//   katexMacros  { "\\Name": "expansion" } added to / overriding KATEX_MACROS
//   css          extra CSS for this page, emitted after css/topic.css
//   helpers      extra top-of-body JS for this page (functions its widget
//                scripts share), emitted after js/page-helpers.js
//   hero         the <section class="hero"> markup
//   intro        markup between the hero and the first numbered section
//   afterMain    markup between </main> and the quiz bootstrap
//
// Adding a page-level feature (a <meta>, a script every page loads, a body
// attribute) means editing this file and running `node scripts/rebuild.mjs`;
// no content/*.json changes.

import { execFileSync, spawnSync } from 'node:child_process';
import { existsSync, readFileSync, readdirSync } from 'node:fs';
import { join } from 'node:path';
import { parseTours } from '../build-tours-data.mjs';
import { SITE_BAR } from './site-nav.mjs';

// Macros every topic page defines. A topic's `katexMacros` adds to these
// (and wins on a name clash); js/quiz.js typesets quizzes with them too.
// scripts/validate-katex-mathml.mjs renders every formula with the same
// merged set.
export const KATEX_MACROS = {
  '\\Spec': '\\operatorname{Spec}',
  '\\Gal': '\\operatorname{Gal}',
  '\\Hom': '\\operatorname{Hom}',
  '\\tr': '\\operatorname{tr}',
  '\\ad': '\\operatorname{ad}',
  '\\ind': '\\operatorname{ind}',
  // KaTeX draws these as the Fraktur ℜ and ℑ; the notebook writes Re and Im.
  '\\Re': '\\operatorname{Re}',
  '\\Im': '\\operatorname{Im}',
};

export function topicMacros(doc) {
  return { ...KATEX_MACROS, ...(doc.katexMacros || {}) };
}

// ---------------------------------------------------------------------------
// Repo-wide sources of truth, read once per process.
// ---------------------------------------------------------------------------

const contexts = new Map();

export function loadShellContext(repoRoot) {
  if (contexts.has(repoRoot)) return contexts.get(repoRoot);
  const ctx = {
    ...readSections(repoRoot),
    toursOf: readTourStops(repoRoot),
    widgetRuntimes: readWidgetRuntimes(repoRoot),
    checkedOf: readMathsChecked(repoRoot),
  };
  contexts.set(repoRoot, ctx);
  return ctx;
}

// Strip build-written asides and auto inline links, matching scripts/maths-check.mjs
// so routine cross-link injections do not invalidate a textbook check.
function stripGeneratedMarkup(text) {
  return text
    // The stories' addresses before stories/<slug>.html: the same link, moved.
    .replace(/\bcapstone-([a-z-]+)-story\.html/g, 'stories/$1.html')
    .replace(/<!-- (callback|backlinks)-auto-begin -->[^]*?<!-- \1-auto-end -->/g, '')
    .replace(/<a(?: [\w-]+=\\"(?:(?!\\")[^])*\\")+>([^<]*)<\/a>/g, (link, inner) =>
      (link.includes(' data-auto-inline-link=') ? inner : link));
}

function gitShowFile(repoRoot, commit, file) {
  const shown = spawnSync('git', ['show', `${commit}:${file}`], {
    cwd: repoRoot, encoding: 'utf8', maxBuffer: 1 << 28,
  });
  return shown.status === 0 ? shown.stdout : '';
}

// topic -> { state: 'checked' | 'changed', date, commit } from `Maths-checked: <slug>`
// git trailers on HEAD, invalidating `checked` whenever authored material in
// content/, quizzes/, or concepts/ differs from the checking commit.
// Purely local (never fetches), returning an empty map outside a git checkout.
export function readMathsChecked(repoRoot) {
  const raw = new Map();
  try {
    const out = execFileSync(
      'git',
      ['log', 'HEAD', '--format=%H%x09%cs%x09%(trailers:key=Maths-checked,valueonly,separator=%x2C)'],
      { cwd: repoRoot, encoding: 'utf8', stdio: ['ignore', 'pipe', 'ignore'], maxBuffer: 1 << 24 },
    );
    for (const line of out.split('\n')) {
      if (!line) continue;
      const [commit, date, named] = line.split('\t');
      for (const s of (named || '').split(',').map((x) => x.trim()).filter(Boolean)) {
        if (!raw.has(s)) raw.set(s, { commit, date });
      }
    }
    const byCommit = new Map();
    for (const [slug, info] of raw) {
      if (!byCommit.has(info.commit)) byCommit.set(info.commit, []);
      byCommit.get(info.commit).push([slug, info]);
    }
    const checked = new Map();
    for (const [commit, entries] of byCommit) {
      const diffOut = execFileSync(
        'git',
        ['diff', '--name-only', commit, '--', 'content/', 'quizzes/', 'concepts/'],
        { cwd: repoRoot, encoding: 'utf8', stdio: ['ignore', 'pipe', 'ignore'], maxBuffer: 1 << 24 },
      );
      const touched = new Set(diffOut.split('\n').filter(Boolean));
      for (const [slug, info] of entries) {
        const files = ['content', 'quizzes', 'concepts'].map((d) => `${d}/${slug}.json`);
        let changed = false;
        for (const f of files) {
          if (!touched.has(f)) continue;
          const prev = stripGeneratedMarkup(gitShowFile(repoRoot, commit, f));
          const abs = join(repoRoot, f);
          const curr = stripGeneratedMarkup(existsSync(abs) ? readFileSync(abs, 'utf8') : '');
          if (prev !== curr) {
            changed = true;
            break;
          }
        }
        checked.set(slug, { state: changed ? 'changed' : 'checked', date: info.date, commit });
      }
    }
    return checked;
  } catch {
    /* non-git export: treat as unchecked */
    return new Map();
  }
}

// "Algebra & homological" -> "algebra-and-homological". css/notebook.css keys
// the per-section accent color on these values.
export function kebabSection(title) {
  return title
    .toLowerCase()
    .replace(/&/g, 'and')
    .replace(/[^a-z0-9]+/g, '-')
    .replace(/^-|-$/g, '');
}

// sectionOf: topic -> kebab section label (body data-section);
// fieldOf: topic -> { id, title } (the field line; id is its topics.html anchor).
function readSections(repoRoot) {
  const { sections } = JSON.parse(readFileSync(join(repoRoot, 'concepts', 'sections.json'), 'utf8'));
  const sectionOf = new Map();
  const fieldOf = new Map();
  for (const s of sections) {
    for (const t of s.topics) {
      sectionOf.set(t, kebabSection(s.title));
      fieldOf.set(t, { id: s.id, title: s.title });
    }
  }
  return { sectionOf, fieldOf };
}

// page file -> [{ id, title }] for every tour that stops on it (once per tour).
function readTourStops(repoRoot) {
  const out = new Map();
  for (const tour of parseTours(readFileSync(join(repoRoot, 'tours.html'), 'utf8'))) {
    for (const page of new Set(tour.stops.map((s) => s.page))) {
      if (!out.has(page)) out.set(page, []);
      out.get(page).push({ id: tour.id, title: tour.title });
    }
  }
  return out;
}

// Widget runtime libraries: every js/widget-*.js that publishes a
// `window.MVSomething` global. A page loads one exactly when its sections
// mention that global (that is how widget scripts call into it).
export function readWidgetRuntimes(repoRoot) {
  const out = [];
  for (const f of readdirSync(join(repoRoot, 'js')).sort()) {
    if (!/^widget-.*\.js$/.test(f)) continue;
    const m = readFileSync(join(repoRoot, 'js', f), 'utf8').match(/\b(?:global|window)\.(MV[A-Za-z]+)\s*=[^=]/);
    // A runtime may ship its own stylesheet as css/<same name>.css; it is
    // linked only on the pages that load the runtime.
    const css = f.replace(/\.js$/, '.css');
    if (m) out.push({ file: f, global: m[1], re: new RegExp(`\\b${m[1]}\\b`), css: existsSync(join(repoRoot, 'css', css)) ? css : null });
  }
  return out;
}

/** The figure modules a page's widgets name in data-figure="…", sorted, once each. */
export function figureModules(bodyText) {
  return [...new Set([...bodyText.matchAll(/\bdata-figure="([a-z0-9-]+)"/g)].map((m) => m[1]))].sort();
}

/** The <head> lines the widgets in `bodyText` need; `runtimes` is readWidgetRuntimes()'s. */
export function widgetHead(bodyText, runtimes) {
  const figures = figureModules(bodyText);
  return [
    ...runtimes.filter((r) => r.re.test(bodyText)).flatMap((r) => [
      ...(r.css ? [`<link rel="stylesheet" href="./css/${r.css}">`] : []),
      `<script src="./js/${r.file}"></script>`,
    ]),
    // Figure modules (js/figures/, widgets/_shared/static-figure.mjs): each
    // finds its widgets by data-figure and replaces their static form. A
    // module script is deferred, and a browser refuses it from file://, where
    // the static form stays.
    ...(figures.length ? ['<link rel="stylesheet" href="./css/figure.css">'] : []),
    ...figures.map((f) => `<script type="module" src="./js/figures/${f}.mjs"></script>`),
  ];
}

// ---------------------------------------------------------------------------
// Escaping.
// ---------------------------------------------------------------------------

export function escapeText(s) {
  return s.replace(/&/g, '&amp;').replace(/</g, '&lt;').replace(/>/g, '&gt;');
}

export function escapeAttr(s) {
  return escapeText(s).replace(/"/g, '&quot;').replace(/'/g, '&#39;');
}

function jsString(s) {
  return `'${s.replace(/\\/g, '\\\\').replace(/'/g, "\\'")}'`;
}

// ---------------------------------------------------------------------------
// Auto-TOC: one top-nav link per section, labelled from its heading.
// ---------------------------------------------------------------------------

const NAMED_ENTITIES = {
  amp: '&', lt: '<', gt: '>', nbsp: ' ', quot: '"', apos: "'",
  ndash: '–', mdash: '—', hellip: '…',
  lsquo: '‘', rsquo: '’', ldquo: '“', rdquo: '”',
  prime: '′', Prime: '″', times: '×', minus: '−',
  middot: '·', bull: '•',
};

export function decodeEntities(s) {
  return s.replace(/&(#x?[0-9a-fA-F]+|[a-zA-Z]+);/g, (full, body) => {
    if (body[0] === '#') {
      const cp = body[1] === 'x' || body[1] === 'X' ? parseInt(body.slice(2), 16) : parseInt(body.slice(1), 10);
      return Number.isFinite(cp) ? String.fromCodePoint(cp) : full;
    }
    return Object.hasOwn(NAMED_ENTITIES, body) ? NAMED_ENTITIES[body] : full;
  });
}

// Private-use sentinels carry <sub>/<sup> through the escaping pass.
const SUB_OPEN = '', SUB_CLOSE = '', SUP_OPEN = '', SUP_CLOSE = '';

// Heading text with the "N. " prefix, inline tags and entities removed, but
// `$…$` kept: auto-render typesets the nav like the rest of the page.
function headingLabel(html, level) {
  const m = html.match(new RegExp(`<h${level}[^>]*>([\\s\\S]+?)</h${level}>`, 'i'));
  if (!m) return null;
  const label = decodeEntities(m[1]
    .replace(/^\s*\d+\.\s*/, '')
    .replace(/<sub[^>]*>/gi, SUB_OPEN).replace(/<\/sub>/gi, SUB_CLOSE)
    .replace(/<sup[^>]*>/gi, SUP_OPEN).replace(/<\/sup>/gi, SUP_CLOSE)
    .replace(/<\/?(?:em|strong|i|b|span|code)[^>]*>/gi, '')
    .replace(/\s+/g, ' ')
    .trim());
  return label || null;
}

// A section is labelled by its first <h2>; an appendix-style section with
// only an <h3> (e.g. "Coda") gets an unnumbered "·" entry.
function sectionLabel(section) {
  for (const level of [2, 3]) {
    for (const block of section.blocks) {
      if (block.type !== 'raw' || !block.html.includes(`<h${level}`)) continue;
      const label = headingLabel(block.html, level);
      if (label) return { label, appendix: level === 3 };
    }
  }
  return null;
}

export function renderToc(doc) {
  const seen = new Set();
  const lines = [];
  let n = 0;
  for (const section of doc.sections) {
    if (seen.has(section.id)) {
      throw new Error(`${doc.topic}: duplicate section id "${section.id}" — the second is unreachable by #anchor`);
    }
    seen.add(section.id);
    const found = sectionLabel(section);
    if (!found) throw new Error(`${doc.topic}: section #${section.id} has no <h2> or <h3> heading`);
    const label = escapeText(found.label)
      .replaceAll(SUB_OPEN, '<sub>').replaceAll(SUB_CLOSE, '</sub>')
      .replaceAll(SUP_OPEN, '<sup>').replaceAll(SUP_CLOSE, '</sup>')
      .replace(/ /g, '&nbsp;');
    const prefix = found.appendix ? '·' : String(++n);
    lines.push(`  <a href="#${section.id}">${prefix}&nbsp;${label}</a>`);
  }
  return lines.join('\n');
}

// ---------------------------------------------------------------------------
// Shell pieces.
// ---------------------------------------------------------------------------

// The page's macros for the scripts that typeset something later:
// js/katex-select.js's option labels, js/glossary-popover.js's descriptions.
const macrosAssignment = (doc) => `window.MVKatexMacros={
${Object.entries(topicMacros(doc)).map(([name, value]) => `  ${jsString(name)}:${jsString(value)}`).join(',\n')}
};`;

/** The macros alone, for a page whose maths is typeset before it is served. */
export const katexMacrosScript = (doc) => `<script>\n${macrosAssignment(doc)}\n</script>`;

export function katexLoader(doc) {
  // The wrapped renderMathInElement gives a widget that typesets a readout with
  // options of its own the page's macros too: a formula with \Spec in it stayed
  // raw TeX in every runtime that did not pass them.
  // ignoredClasses: the pass skips maths already typeset (at build time, or
  // by a widget before the pass ran). Inside it the only text left to find is
  // the TeX annotation, where a `\\text{… $x$ …}` would be typeset again.
  return `<script>
${macrosAssignment(doc)}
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

// Script order is load-bearing:
//   - theme-toggle.js runs synchronously so the theme attribute and the
//     katex-pending class are set before first paint.
//   - progress.js -> quiz.js -> quizzes/<topic>.js: the bank registers into
//     the MVQuiz runtime.
//   - widget runtimes are synchronous so body widget scripts can call them
//     at parse time.
// The contents of <head>, without the tags around them.
function renderHead(doc, ctx, bodyText, isTourStop) {
  const lines = [
    '<meta charset="utf-8" />',
    '<meta name="viewport" content="width=device-width,initial-scale=1" />',
    `<title>${escapeText(doc.title)}</title>`,
    // KaTeX ships with the site (vendor/katex/, a build output of
    // scripts/build-vendor.mjs), so maths typesets offline and by file://.
    '<link rel="stylesheet" href="./vendor/katex/katex.min.css">',
    '<script defer src="./vendor/katex/katex.min.js"></script>',
    '<script defer src="./vendor/katex/contrib/auto-render.min.js"></script>',
    katexLoader(doc),
    // The text face (css/topic.css @font-face); every page sets prose in its
    // regular, so fetch it before the stylesheet asks for it.
    '<link rel="preload" href="./fonts/charis-sil/charis-sil-latin-400-normal.woff2" as="font" type="font/woff2" crossorigin>',
    '<link rel="stylesheet" href="./css/topic.css">',
    // Per-topic rules come after the shared sheet so they win ties, and
    // before theme-light.css (which imports notebook.css) so the theme and
    // notebook-wide polish still override both.
    ...(doc.css ? [`<style>\n${doc.css}\n</style>`] : []),
    '<script src="./js/section-map.js"></script>',
    '<script src="./js/breadcrumb.js"></script>',
    '<script src="./js/glossary-popover.js" defer></script>',
    '<link rel="stylesheet" media="print" href="./css/print.css">',
    '<link rel="stylesheet" href="./css/theme-light.css">',
    '<script src="./js/theme-toggle.js"></script>',
    // This topic's part of the concept graph (scripts/lib/page-concepts.mjs).
    `<script src="./concepts/pages/${doc.topic}.js" defer></script>`,
    '<script src="./js/topic-hotkeys.js" defer></script>',
    '<script src="./js/topic-lineage.js" defer></script>',
    '<script src="./js/progress.js"></script>',
    '<script src="./js/quiz.js"></script>',
    // Loaded everywhere rather than detected: widget scripts also build
    // <option>s with `$…$` labels at runtime, which a static scan can't see.
    // It only touches selects whose options contain math.
    '<script src="./js/katex-select.js"></script>',
    ...widgetHead(bodyText, ctx.widgetRuntimes),
    `<script src="./quizzes/${doc.topic}.js"></script>`,
    '<script src="./js/sidetoc.js"></script>',
    // No-op unless the reader arrived through a tour; only stop pages need it.
    ...(isTourStop ? ['<script defer src="./js/tour-banner.js"></script>'] : []),
    // No-op on direct visits; shows a compact return link when arriving from a collection (#841).
    '<script defer src="./js/collections-nav.js"></script>',
    '<script src="./js/display-prefs.js"></script>',
    // The quiz-beside and quizzes-only views (html[data-view], set before paint
    // by display-prefs.js). It moves quiz elements, so whatever MVQuiz.init
    // draws into them goes with them.
    '<script src="./js/reading-view.js" defer></script>',
    // Narrow screens only: widens figures whose labels would be illegible (W6).
    '<script src="./js/figure-fit.js" defer></script>',
  ];
  return lines.join('\n') + '\n';
}

// The site's top bar, on every topic page and on the hand-written pages that
// carry it (scripts/inject-meta-nav.mjs keeps their copy in step): the
// contents button (topic pages; js/sidetoc.js hides the rail on a desktop and
// opens it as a drawer below 1181px), the notebook's name, where you are
// (js/breadcrumb.js fills it on a topic page; `here` names a page that is not
// a topic), then search, the site's ways in (`current` marks this page's own)
// and the reader's display menu (js/display-prefs.js). Up to 1180px wide the
// bar is one row and #toc-more is a panel behind the "more" button
// (js/breadcrumb.js); wider it is display:contents. A topic page's section
// anchors (`toc`) are never shown: js/sidetoc.js builds the rail from them.
// `extra` is markup a renderer of its own adds at the end of the panel (the
// Astro build's service mark).
export function renderSiteBar({ contents = false, here = null, current = null, toc = null, extra = '' } = {}) {
  const barLinks = SITE_BAR.map(([page, label]) =>
    `<a class="nav-link" href="./${page}"${page === current ? ' aria-current="page"' : ''}>${label}</a>`).join('');
  return [
    '<nav class="toc" aria-label="Notebook">' +
      (contents ? '<button type="button" class="sidetoc-drawer-toggle" data-rail-toggle aria-controls="sidetoc-aside" aria-expanded="true">Contents</button>' : '') +
      '<a class="toc-home" href="./index.html"><span class="toc-home-mark" aria-hidden="true">←</span><span class="toc-home-label">Interactive Mathematics Notebook</span></a>' +
      `<div class="breadcrumb">${here ? `<span class="bc-here">${escapeText(here)}</span>` : ''}</div>` +
      '<div class="toc-more" id="toc-more">' +
      '<form class="bar-search" role="search" action="./search.html"><input type="search" name="q" placeholder="Search the notebook" aria-label="Search the notebook"></form>' +
      `<span class="nav-links">${barLinks}</span><span class="mv-reader-menu"></span>${extra}</div>`,
    ...(toc ? [toc] : []),
    '<button type="button" class="toc-more-btn" aria-expanded="false" aria-controls="toc-more" aria-label="More: search, site pages and display">⋯</button>',
    '</nav>',
  ].join('\n');
}

// The start of <body> through the opening <main>. The helper script(s) must
// stay synchronous and come before every widget script: widget scripts call
// $ / SVG / drawArrow while the page is still parsing.
function renderBodyOpen(doc, ctx, bodyText) {
  const field = ctx.fieldOf.get(doc.topic);
  return [
    '<script src="./js/page-helpers.js"></script>',
    ...(/\bmake3DDraggable\b/.test(bodyText) ? ['<script src="./js/page-helpers-3d.js"></script>'] : []),
    ...(doc.helpers ? [`<script>\n${doc.helpers}\n</script>`] : []),
    '',
    renderSiteBar({ contents: true, toc: renderToc(doc), extra: ctx.barExtra }),
    '',
    '<aside class="sidetoc" id="sidetoc-aside" aria-label="Contents"></aside>',
    '',
    '<main>',
    '',
    `<p class="page-field"><a href="./topics.html#${field.id}">${escapeText(field.title)}</a></p>`,
    '',
  ].join('\n');
}

// Under the lede: what the page builds on and leads to (js/topic-lineage.js
// fills the mount from the concept graph), the guided tours it is part of, and
// its declared maturity status (design principles S4, S6).
export function topicMaturity(slug, bodyText, checkedOf) {
  const entry = checkedOf?.get(slug) || null;
  if (entry?.state === 'checked') {
    return {
      state: 'reviewed',
      label: 'Reviewed',
      detail: `checked against standard texts (${entry.date})`,
    };
  }
  const reworked = /\bMVTeach\b|\bdata-figure="/.test(bodyText);
  if (entry?.state === 'changed') {
    return {
      state: reworked ? 'reworked' : 'draft',
      label: 'Draft (revised)',
      detail: `edited since its ${entry.date} textbook check`,
    };
  }
  if (reworked) {
    return {
      state: 'reworked',
      label: 'Draft (reworked)',
      detail: 'interactive teaching revision, textbook check pending',
    };
  }
  return {
    state: 'draft',
    label: 'Draft',
    detail: 'textbook check and interactive rework pending',
  };
}

function renderPageContext(tours, maturity) {
  const statusRow = maturity
    ? `<div class="ctx-row page-maturity" data-maturity="${maturity.state}"><span class="ctx-label">Status</span><span class="ctx-value"><span class="maturity-pill">${escapeText(maturity.label)}</span> <span class="maturity-detail">${escapeText(maturity.detail)}</span></span></div>\n`
    : '';
  return `<div class="page-context">\n<div id="mv-lineage-mount" class="page-lineage" hidden></div>\n${tours ? renderToursAside(tours) + '\n' : ''}${statusRow}</div>`;
}

function renderToursAside(tours) {
  const links = tours.map((t) => `<a href="./tours.html#${t.id}">${t.title}</a>`).join(', ');
  return `<aside class="tours-featured ctx-row"><span class="ctx-label">${tours.length === 1 ? 'Guided tour' : 'Guided tours'}</span><span class="ctx-value">${links}</span></aside>`;
}

// The changelog footer's rows come from `git log`, so they are a build output
// (changelogs/<topic>.js, scripts/build-changelogs.mjs) that js/changelog.js
// renders in place, not part of the committed page.
function renderChangelogLoader(topic) {
  return `<script src="./changelogs/${topic}.js"></script>\n<script src="./js/changelog.js"></script>\n`;
}

// The page end: the previous and next topic in the field (js/breadcrumb.js
// fills the nav) and the changelog, which js/changelog.js draws in place.
function renderPageEnd(topic) {
  return `<footer class="page-end">\n<nav class="page-steps" aria-label="Previous and next topic"></nav>\n${renderChangelogLoader(topic)}</footer>\n`;
}

function renderQuizInit(topic) {
  return `<script>
(function(){
  function start(){ if(window.MVQuiz) MVQuiz.init(${jsString(topic)}); }
  if (document.readyState === 'loading') document.addEventListener('DOMContentLoaded', start);
  else start();
})();
</script>
`;
}

/**
 * The page in the pieces a renderer puts in its own document: `head` (the
 * contents of <head>), `section` (the <body>'s data-section) and `body`, the
 * contents of <body> as an ordered list of parts, each one of:
 *   { kind: 'shell', content }        template output, not editable per topic
 *   { kind: 'field', field, content } a per-topic string field of the doc
 *   { kind: 'sections' }              where the section bodies go
 * `sectionsHtml` is the already rendered section bodies (the shell needs it to
 * decide which scripts the page loads). scripts/build-pages.mjs writes them as
 * shellParts() joins them; the Astro build (app/src/lib/topic.ts) puts them in
 * its own <head> and <body>, so both render one shell. `ctx.barExtra` is
 * markup to add to the top bar's panel (renderSiteBar's `extra`).
 */
export function shellPage(doc, sectionsHtml, ctx) {
  const section = ctx.sectionOf.get(doc.topic);
  if (!section) throw new Error(`${doc.topic}: not listed in concepts/sections.json`);
  const tours = ctx.toursOf.get(`${doc.topic}.html`) || null;
  // Everything in <body> a script could live in: which runtimes and helper
  // files the page loads is decided by scanning it.
  const bodyText = [doc.helpers, sectionsHtml, ...MARKUP_FIELDS.map((f) => doc[f])].join('\n');
  const maturity = topicMaturity(doc.topic, bodyText, ctx.checkedOf);
  const body = [
    { kind: 'shell', content: renderBodyOpen(doc, ctx, bodyText) },
    { kind: 'field', field: 'hero', content: doc.hero },
    { kind: 'shell', content: '\n\n' + renderPageContext(tours, maturity) + '\n\n' },
  ];
  if (doc.intro) {
    body.push({ kind: 'field', field: 'intro', content: doc.intro }, { kind: 'shell', content: '\n\n' });
  }
  body.push({ kind: 'sections' }, { kind: 'shell', content: '</main>\n\n' });
  if (doc.afterMain) {
    body.push({ kind: 'field', field: 'afterMain', content: doc.afterMain }, { kind: 'shell', content: '\n\n' });
  }
  body.push({ kind: 'shell', content: renderQuizInit(doc.topic) + renderPageEnd(doc.topic) + '\n' });
  return { head: renderHead(doc, ctx, bodyText, !!tours), section, body };
}

/**
 * The whole page as an ordered list of parts (the kinds shellPage() lists):
 * the document around shellPage()'s body parts, folded into the first and
 * last of them, which are always shell parts.
 */
export function shellParts(doc, sectionsHtml, ctx) {
  const { head, section, body } = shellPage(doc, sectionsHtml, ctx);
  const first = body[0], last = body[body.length - 1];
  const open = `<!doctype html>\n<html lang="en">\n<head>\n${head}</head>\n<body data-section="${section}">\n`;
  return [
    { kind: 'shell', content: open + first.content },
    ...body.slice(1, -1),
    { kind: 'shell', content: last.content + '</body>\n</html>\n' },
  ];
}

// The per-topic string fields that hold reader-visible markup, in page
// order. Audits that walk a topic's HTML-bearing strings visit these plus
// every section block.
export const MARKUP_FIELDS = ['hero', 'intro', 'afterMain'];
