// ABOUTME: The single template for everything on a topic page outside the section bodies:
// ABOUTME: <head>, top nav + auto-TOC, hero frame, tour aside, quiz bootstrap, changelog.
//
// A topic page is `content/<topic>.json` (the per-topic data) poured into
// this template. Anything that is the same on every page lives here or in a
// shared file it links (css/topic.css, js/page-helpers.js, …); anything that
// is a pure function of another source of truth is computed here at render
// time instead of being stored per topic:
//
//   - data-section   concepts/sections.json (kebab-cased section title)
//   - data-level     index.html card badge (`<span class="level …">`), the
//                    only place a topic's level is recorded
//   - tour stops     tours.html (the "Featured in tours" aside and the
//                    tour-banner loader)
//   - auto-TOC       the page's own section headings
//   - script needs   the rendered section HTML (3D helpers, widget runtimes)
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
//   changelog    [[date, message], …] newest first, written by
//                scripts/inject-changelog-footer.mjs from `git log`
//
// Adding a page-level feature (a <meta>, a script every page loads, a body
// attribute) means editing this file and running `node scripts/rebuild.mjs`;
// no content/*.json changes.

import { readFileSync, readdirSync } from 'node:fs';
import { join } from 'node:path';
import { parseTours } from '../build-tours-data.mjs';

// Macros every topic page defines. A topic's `katexMacros` adds to these
// (and wins on a name clash). scripts/validate-katex.mjs resolves page prose
// against the same merged set.
export const KATEX_MACROS = {
  '\\Spec': '\\operatorname{Spec}',
  '\\Gal': '\\operatorname{Gal}',
  '\\Hom': '\\operatorname{Hom}',
  '\\tr': '\\operatorname{tr}',
  '\\ad': '\\operatorname{ad}',
  '\\ind': '\\operatorname{ind}',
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
    sectionOf: readSections(repoRoot),
    levelOf: readLevels(repoRoot),
    toursOf: readTourStops(repoRoot),
    widgetRuntimes: readWidgetRuntimes(repoRoot),
  };
  contexts.set(repoRoot, ctx);
  return ctx;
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

function readSections(repoRoot) {
  const { sections } = JSON.parse(readFileSync(join(repoRoot, 'concepts', 'sections.json'), 'utf8'));
  const out = new Map();
  for (const s of sections) {
    for (const t of s.topics) out.set(t, kebabSection(s.title));
  }
  return out;
}

// Level badges live only on the index.html cards: `<a class="card" href=
// "./<slug>.html">…<div class="tt">Title <span class="level advanced">`.
// No badge means intermediate.
function readLevels(repoRoot) {
  const html = readFileSync(join(repoRoot, 'index.html'), 'utf8');
  const cardRe = /<a\s+class=["'][^"']*\bcard\b[^"']*["']\s+href=["']\.\/([^"']+)\.html["'][\s\S]*?<div\s+class=["']tt["'][^>]*>([\s\S]*?)<\/div>/g;
  const out = new Map();
  let m;
  while ((m = cardRe.exec(html))) {
    const badge = m[2].match(/<span\s+class=["']level\s+(prereq|advanced|capstone)["']/i);
    if (!out.has(m[1])) out.set(m[1], badge ? badge[1].toLowerCase() : 'intermediate');
  }
  return out;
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
function readWidgetRuntimes(repoRoot) {
  const out = [];
  for (const f of readdirSync(join(repoRoot, 'js')).sort()) {
    if (!/^widget-.*\.js$/.test(f)) continue;
    const m = readFileSync(join(repoRoot, 'js', f), 'utf8').match(/\b(?:global|window)\.(MV[A-Za-z]+)\s*=[^=]/);
    if (m) out.push({ file: f, global: m[1], re: new RegExp(`\\b${m[1]}\\b`) });
  }
  return out;
}

// ---------------------------------------------------------------------------
// Escaping.
// ---------------------------------------------------------------------------

function escapeText(s) {
  return s.replace(/&/g, '&amp;').replace(/</g, '&lt;').replace(/>/g, '&gt;');
}

function escapeAttr(s) {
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

function decodeEntities(s) {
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

function katexLoader(doc) {
  const macros = Object.entries(topicMacros(doc))
    .map(([name, value]) => `        ${jsString(name)}:${jsString(value)}`)
    .join(',\n');
  return `<script>
(function(){
  function renderAll(){
    if(typeof renderMathInElement!=='function'){ return setTimeout(renderAll,50); }
    renderMathInElement(document.body,{
      delimiters:[
        {left:'$$',right:'$$',display:true},
        {left:'$',right:'$',display:false},
        {left:'\\\\(',right:'\\\\)',display:false},
        {left:'\\\\[',right:'\\\\]',display:true}
      ],
      throwOnError:false,
      strict:(c)=>c==='unicodeTextInMathMode'?'ignore':'warn',
      macros:{
${macros}
      }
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
function renderHead(doc, ctx, bodyText, isTourStop) {
  const runtimes = ctx.widgetRuntimes.filter((r) => r.re.test(bodyText));
  const lines = [
    '<!doctype html>',
    '<html lang="en">',
    '<head>',
    '<meta charset="utf-8" />',
    '<meta name="viewport" content="width=device-width,initial-scale=1" />',
    `<title>${escapeText(doc.title)}</title>`,
    '<link rel="stylesheet" href="https://cdn.jsdelivr.net/npm/katex@0.16.11/dist/katex.min.css">',
    '<script defer src="https://cdn.jsdelivr.net/npm/katex@0.16.11/dist/katex.min.js"></script>',
    '<script defer src="https://cdn.jsdelivr.net/npm/katex@0.16.11/dist/contrib/auto-render.min.js"></script>',
    katexLoader(doc),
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
    '<script src="./concepts/bundle.js" defer></script>',
    '<script src="./js/topic-hotkeys.js" defer></script>',
    '<script src="./js/topic-lineage.js" defer></script>',
    '<script src="./js/progress.js"></script>',
    '<script src="./js/quiz.js"></script>',
    // Loaded everywhere rather than detected: widget scripts also build
    // <option>s with `$…$` labels at runtime, which a static scan can't see.
    // It only touches selects whose options contain math.
    '<script src="./js/katex-select.js"></script>',
    ...runtimes.map((r) => `<script src="./js/${r.file}"></script>`),
    `<script src="./quizzes/${doc.topic}.js"></script>`,
    '<script src="./js/sidetoc.js"></script>',
    // No-op unless the reader arrived through a tour; only stop pages need it.
    ...(isTourStop ? ['<script defer src="./js/tour-banner.js"></script>'] : []),
    '<script src="./js/display-prefs.js"></script>',
    '</head>',
  ];
  return lines.join('\n') + '\n';
}

const NAV_LINKS = [
  ['pathway', 'Pathway'], ['tours', 'Tours'], ['history', 'History'],
  ['tags', 'Themes'], ['mindmap', 'Mindmap'], ['search', 'Search'],
];

// <body> through the opening <main>. The helper script(s) must stay
// synchronous and come before every widget script: widget scripts call
// $ / SVG / drawArrow while the page is still parsing.
function renderBodyOpen(doc, ctx, bodyText) {
  const section = ctx.sectionOf.get(doc.topic);
  if (!section) throw new Error(`${doc.topic}: not listed in concepts/sections.json`);
  const level = ctx.levelOf.get(doc.topic);
  if (!level) throw new Error(`${doc.topic}: no <a class="card" href="./${doc.topic}.html"> in index.html`);
  const navLinks = NAV_LINKS.map(([page, label]) => `<a class="nav-link" href="./${page}.html">${label}</a>`).join('');
  return [
    `<body data-section="${section}" data-level="${level}">`,
    '<script src="./js/page-helpers.js"></script>',
    ...(/\bmake3DDraggable\b/.test(bodyText) ? ['<script src="./js/page-helpers-3d.js"></script>'] : []),
    ...(doc.helpers ? [`<script>\n${doc.helpers}\n</script>`] : []),
    '',
    '<nav class="toc"><a href="./index.html" style="color:var(--violet);font-weight:500">← Notebook</a>' +
      `<div class="breadcrumb"></div><span class="nav-links">${navLinks}</span><span class="mv-theme-slot"></span>`,
    renderToc(doc),
    '</nav>',
    '<div id="mv-lineage-mount" class="lineage-strip" hidden></div>',
    '',
    '<aside class="sidetoc" aria-label="Table of contents"></aside>',
    '',
    '<main>',
    '',
    '',
  ].join('\n');
}

function renderToursAside(tours) {
  const links = tours.map((t) => `<a href="./tours.html#${t.id}">${t.title}</a>`).join(' · ');
  const n = tours.length;
  return `<aside class="tours-featured"><span class="ttl">Featured in ${n} guided tour${n === 1 ? '' : 's'}:</span> ${links}</aside>`;
}

const VISIBLE_CHANGELOG_ROWS = 5;

function renderChangelog(rows) {
  if (!rows || rows.length === 0) return '';
  const tr = (indent) => ([date, message]) =>
    `${indent}<tr><td>${escapeAttr(date)}</td><td>${escapeAttr(message)}</td></tr>`;
  const visible = rows.slice(0, VISIBLE_CHANGELOG_ROWS);
  const rest = rows.slice(VISIBLE_CHANGELOG_ROWS);
  const lines = [
    '<details class="changelog">',
    '  <summary>changelog</summary>',
    '  <table>',
    '    <tbody>',
    ...visible.map(tr('      ')),
    '    </tbody>',
    '  </table>',
  ];
  if (rest.length) {
    lines.push(
      '  <details class="changelog-rest">',
      `    <summary>Show ${rest.length} earlier ${rest.length === 1 ? 'commit' : 'commits'}</summary>`,
      '    <table>',
      '      <tbody>',
      ...rest.map(tr('        ')),
      '      </tbody>',
      '    </table>',
      '  </details>',
    );
  }
  lines.push('</details>');
  return lines.join('\n') + '\n';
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
 * The page as an ordered list of parts. `sectionsHtml` is the already
 * rendered section bodies (the shell needs it to decide which scripts the
 * page loads). Each part is one of:
 *   { kind: 'shell', content }        template output, not editable per topic
 *   { kind: 'field', field, content } a per-topic string field of the doc
 *   { kind: 'sections' }              where the section bodies go
 */
export function shellParts(doc, sectionsHtml, ctx) {
  const tours = ctx.toursOf.get(`${doc.topic}.html`) || null;
  const bodyText = [doc.helpers, doc.intro, sectionsHtml, doc.afterMain].join('\n');
  const parts = [
    { kind: 'shell', content: renderHead(doc, ctx, bodyText, !!tours) + renderBodyOpen(doc, ctx, bodyText) },
    { kind: 'field', field: 'hero', content: doc.hero },
    { kind: 'shell', content: '\n\n' },
  ];
  if (doc.intro) {
    parts.push({ kind: 'field', field: 'intro', content: doc.intro }, { kind: 'shell', content: '\n\n' });
  }
  if (tours) parts.push({ kind: 'shell', content: renderToursAside(tours) + '\n\n' });
  parts.push({ kind: 'sections' }, { kind: 'shell', content: '</main>\n\n' });
  if (doc.afterMain) {
    parts.push({ kind: 'field', field: 'afterMain', content: doc.afterMain }, { kind: 'shell', content: '\n\n' });
  }
  parts.push({
    kind: 'shell',
    content: renderQuizInit(doc.topic) + renderChangelog(doc.changelog) + '\n</body>\n</html>\n',
  });
  return parts;
}

// The per-topic string fields that hold reader-visible markup, in page
// order. Audits that walk a topic's HTML-bearing strings visit these plus
// every section block.
export const MARKUP_FIELDS = ['hero', 'intro', 'afterMain'];
