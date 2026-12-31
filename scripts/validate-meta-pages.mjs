#!/usr/bin/env node
// Validator: meta pages must stay in sync with concepts/sections.json.
//
// Motivation (PR #512): adding section 13 left the card index's hardcoded
// fallback map, the jump-to bar, and pathway/progress section maps silently
// stale — the "added a section, some page didn't notice" class. Each surface
// failed soft (uncolored header, missing jump link, 'Other' bucket), so
// nothing gated it. This script makes every known per-section surface a CI
// failure when it drifts.
//
// Checks, per section in concepts/sections.json:
//   1. sections/<slug>.html exists — and sections/ contains no orphan pages
//      whose basename matches no section (pre-rename leftovers). NOTE the
//      file naming convention is slugify(TITLE), not section id — they only
//      coincide for most sections ("Algebra & homological" has id 'algebra'
//      but lives at sections/algebra-and-homological.html). Mirrors
//      build-section-indexes.mjs.
//   2. index.html (the home page) fields index has a ./topics.html#<id> link.
//   3. topics.html field links (.section-jump) have a #<id> link with the
//      section's exact title and accent class s-<letter> (js/topics-page.js
//      builds the rail from them: id for the hash, title to find the field's
//      heading, letter for its colour).
//   5. topics.html has a matching `.sec` header (titles HTML-encode & as &amp;).
//   6. css/notebook.css carries a per-section accent rule
//      `body[data-section="<slugify(title)>"] { --section-accent: var(--<color>) }`
//      whose color matches the section's letter — the topic-page <h2> tint map.
// Plus a stale-title scan: meta pages must not use the pre-rename section
// titles ('Foundations', 'Algebra') as JS map keys or string fallbacks, and
// a level-badge check: every topics.html topic card's badge matches the
// topic's level in concepts/index.json `levels`; and a check that every entry
// of concepts/lucky-widgets.json (the home page's "something to play with"
// button) names a registered topic whose page has a widget with that id; and a
// check that no hand-written page but the widget catalogue, which is for
// authors, shows a note to maintainers (design principle P7).
//
// Bespoke raw-byte reader by design (like inject-index-stats): the surfaces
// validated here are meta-page internals the content model doesn't expose.
//
// Exit 0 clean, 1 on drift, 2 on schema/shape surprises.

import { readFileSync, readdirSync, existsSync } from 'node:fs';
import { join, dirname } from 'node:path';
import { fileURLToPath } from 'node:url';
import { parse } from 'node-html-parser';
import { allPages, readTopicPage } from './lib/site-files.mjs';

const repoRoot = join(dirname(fileURLToPath(import.meta.url)), '..');
const issues = [];

// ----- canonical sections -----
let sections;
try {
  const raw = JSON.parse(readFileSync(join(repoRoot, 'concepts/sections.json'), 'utf8'));
  sections = raw.sections;
  if (!Array.isArray(sections) || sections.length === 0) throw new Error('empty sections array');
  for (const s of sections) {
    if (!s.id || !s.title || !s.color) throw new Error(`section missing id/title/color: ${JSON.stringify(s).slice(0, 80)}`);
  }
} catch (e) {
  console.error(`validate-meta-pages: SCHEMA DRIFT — cannot read concepts/sections.json (${e.message})`);
  process.exit(2);
}

const indexHtml = readFileSync(join(repoRoot, 'index.html'), 'utf8');
const topicsHtml = readFileSync(join(repoRoot, 'topics.html'), 'utf8');
const enc = (t) => t.replace(/&/g, '&amp;');

// The sections/ redirects are named slugify(title), NOT <id>.html — keep this
// in lockstep with build-section-indexes.mjs § slugify (the generator).
function slugify(title) {
  return title
    .toLowerCase()
    .replace(/&amp;/g, 'and')
    .replace(/&/g, 'and')
    .replace(/[^a-z0-9]+/g, '-')
    .replace(/^-+|-+$/g, '');
}

// ----- 1. sections/<slug>.html present; no orphans -----
const sectionsDir = join(repoRoot, 'sections');
let onDisk;
try {
  onDisk = readdirSync(sectionsDir).filter(f => f.endsWith('.html'));
} catch (e) {
  console.error(`validate-meta-pages: SCHEMA DRIFT — cannot read sections/ directory (${e.message}); run node scripts/build-section-indexes.mjs`);
  process.exit(2);
}
const wantFiles = new Set(sections.map(s => `${slugify(s.title)}.html`));
for (const s of sections) {
  if (!existsSync(join(sectionsDir, `${slugify(s.title)}.html`))) {
    issues.push(`sections/${slugify(s.title)}.html missing (section "${s.title}")`);
  }
}
for (const f of onDisk) {
  if (!wantFiles.has(f)) {
    issues.push(`sections/${f} is an orphan — no section in sections.json slugifies to "${f.replace(/\.html$/, '')}" (pre-rename leftover?)`);
  }
}

// ----- 2. home-page fields index -----
const footerMatch = indexHtml.match(/<!-- section-links-auto-begin -->([\s\S]*?)<!-- section-links-auto-end -->/);
if (!footerMatch) {
  issues.push('index.html: section-links-auto fences not found');
} else {
  for (const s of sections) {
    if (!footerMatch[1].includes(`"./topics.html#${s.id}"`)) {
      issues.push(`index.html fields index: no link to ./topics.html#${s.id} ("${s.title}")`);
    }
  }
}

// ----- 3. field links -----
const jumpMatch = topicsHtml.match(/<nav class="section-jump"[\s\S]*?<\/nav>/);
if (!jumpMatch) {
  issues.push('topics.html: <nav class="section-jump"> not found');
} else {
  for (const s of sections) {
    const m = jumpMatch[0].match(new RegExp(`<a class="sj-link s-([a-z])" href="#${s.id}">([\\s\\S]*?)</a>`));
    if (!m) {
      issues.push(`topics.html field links: no link to #${s.id} ("${s.title}")`);
      continue;
    }
    const text = m[2].replace(/<[^>]+>/g, '').trim();
    if (text !== enc(s.title)) issues.push(`topics.html field link #${s.id}: text "${text}", sections.json title "${enc(s.title)}"`);
    if (m[1] !== s.color) issues.push(`topics.html field link #${s.id}: class s-${m[1]}, sections.json color '${s.color}'`);
  }
}

// ----- 5. .sec header per section -----
for (const s of sections) {
  if (!topicsHtml.includes(`>${enc(s.title)}</div>`)) {
    issues.push(`topics.html: no <div class="sec"> header for "${s.title}"`);
  }
}

// ----- 6. stale pre-rename titles used as code keys/fallbacks -----
// 'Foundations' → 'Logic & Foundations' and 'Algebra' → 'Algebra & homological'
// were renamed long ago; any meta page still keying logic off the old titles
// is reading dead names (progress.html carried one for 7 weeks).
const META_PAGES = [
  'index.html', 'topics.html', 'pathway.html', 'mindmap.html', 'tours.html', 'history.html',
  'search.html', 'tags.html', 'progress.html', 'review.html', 'updates.html',
  'gallery.html', 'widgets.html', 'latex-cheatsheet.html', 'whos-who.html', 'open-problems.html',
  'counterexamples.html',
];
const STALE = [
  /'(Foundations|Algebra)'\s*:/,        // object key
  /\|\|\s*'(Foundations|Algebra)'/,     // string fallback
];
for (const page of META_PAGES) {
  const p = join(repoRoot, page);
  if (!existsSync(p)) continue;
  const html = readFileSync(p, 'utf8');
  for (const re of STALE) {
    const m = html.match(re);
    if (m) {
      const line = html.slice(0, m.index).split('\n').length;
      issues.push(`${page}:${line}: stale pre-rename section title ${m[0].trim()} — use the canonical title from sections.json`);
    }
  }
}

// ----- 7. per-section accent map in css/notebook.css -----
// css/notebook.css maps each topic page's <body data-section="<slugify(title)>">
// to a --section-accent palette color (the per-section tint on <h2> dividers).
// That 13-row map hand-mirrors sections.json's title+color, so guard it here:
// a rename or recolor that isn't reflected in the CSS would silently drop a
// section's tint to the neutral default. slugify(title) matches the attribute
// value scripts/lib/topic-shell.mjs renders.
const COLOR_NAME = { b: 'blue', y: 'yellow', p: 'pink', v: 'violet', g: 'green', c: 'cyan', o: 'orange' };
const notebookCssPath = join(repoRoot, 'css/notebook.css');
if (!existsSync(notebookCssPath)) {
  issues.push('css/notebook.css missing — cannot verify per-section accent map');
} else {
  const notebookCss = readFileSync(notebookCssPath, 'utf8');
  for (const s of sections) {
    const slug = slugify(s.title);
    const name = COLOR_NAME[s.color];
    if (!name) {
      issues.push(`css/notebook.css accent map: section "${s.title}" has unknown color letter '${s.color}'`);
      continue;
    }
    // Match the rule's body for this exact selector, allowing the alignment
    // whitespace the file uses between selector and brace.
    const re = new RegExp(
      `body\\[data-section="${slug}"\\]\\s*\\{([^}]*)\\}`
    );
    const m = notebookCss.match(re);
    if (!m) {
      issues.push(`css/notebook.css accent map: no rule for body[data-section="${slug}"] ("${s.title}")`);
    } else if (!m[1].includes(`--section-accent: var(--${name})`)) {
      issues.push(`css/notebook.css accent map: body[data-section="${slug}"] should set --section-accent: var(--${name}) (sections.json color '${s.color}')`);
    }
  }
}

// ----- 8. index-card level badges vs concepts/index.json `levels` -----
// `levels` is the source of truth for a topic's level (pathway.html and
// mindmap.html colour and filter by it). The index card shows it as a badge
// — `<span class="level <level>"><level></span>` in the card title — for
// prereq / advanced / capstone, and no badge for standard. Section landing
// pages copy the cards, so they follow.
{
  const levels = JSON.parse(readFileSync(join(repoRoot, 'concepts/index.json'), 'utf8')).levels || {};
  const cardRe = /<a\s+class="card\s+[a-z]"[^>]*href="\.\/([A-Za-z0-9-]+)\.html[^"]*"[^>]*>([\s\S]*?)<\/a>/g;
  for (const m of topicsHtml.matchAll(cardRe)) {
    const [, topic, inner] = m;
    if (!(topic in levels)) continue; // capstone stories etc. are not topics
    const badges = [...inner.matchAll(/<span class="level ([a-z]+)">([a-z]+)<\/span>/g)];
    const want = levels[topic] === 'standard' ? null : levels[topic];
    const got = badges.length ? badges.map((b) => b[1]).join('+') : null;
    const line = topicsHtml.slice(0, m.index).split('\n').length;
    if (badges.length > 1 || got !== want || (badges[0] && badges[0][1] !== badges[0][2])) {
      issues.push(`topics.html:${line}: ${topic} card shows ${got ? `level badge "${got}"` : 'no level badge'} but concepts/index.json levels says "${levels[topic]}" — ` +
        (want ? `the card title needs <span class="level ${want}">${want}</span>` : 'standard topics carry no badge'));
    }
  }
}

// ----- 9. lucky widgets: every entry names a real widget -----
// The home page's "Show me something to play with" button sends the reader to
// <topic>.html#<widget>, picked from this curated list. A renamed widget id or
// a retired topic would land the reader on the top of a page with nothing
// highlighted, so each entry must name a registered topic whose rendered page
// has a .widget element with that id.
let luckyCount = 0;
{
  const luckyPath = join(repoRoot, 'concepts/lucky-widgets.json');
  let lucky;
  try {
    lucky = JSON.parse(readFileSync(luckyPath, 'utf8')).widgets;
    if (!Array.isArray(lucky) || lucky.length === 0) throw new Error('no "widgets" array');
  } catch (e) {
    console.error(`validate-meta-pages: SCHEMA DRIFT — cannot read concepts/lucky-widgets.json (${e.message})`);
    process.exit(2);
  }
  const registered = new Set(JSON.parse(readFileSync(join(repoRoot, 'concepts/index.json'), 'utf8')).topics || []);
  const seen = new Set();
  for (const entry of lucky) {
    const { topic, widget } = entry || {};
    const key = `${topic}#${widget}`;
    luckyCount++;
    if (typeof topic !== 'string' || typeof widget !== 'string') {
      issues.push(`concepts/lucky-widgets.json: entry ${JSON.stringify(entry)} needs string "topic" and "widget"`);
      continue;
    }
    if (seen.has(key)) issues.push(`concepts/lucky-widgets.json: ${key} is listed twice`);
    seen.add(key);
    if (!registered.has(topic)) {
      issues.push(`concepts/lucky-widgets.json: ${key} — "${topic}" is not a registered topic in concepts/index.json`);
      continue;
    }
    let html;
    try {
      html = readTopicPage(repoRoot, topic);
    } catch (e) {
      issues.push(`concepts/lucky-widgets.json: ${key} — ${e.message}`);
      continue;
    }
    const tag = html.match(new RegExp(`<[a-z]+\\b[^>]*\\sid="${widget.replace(/[.*+?^${}()|[\]\\]/g, '\\$&')}"[^>]*>`));
    if (!tag || !/\sclass="(?:[^"]*\s)?widget(?:\s[^"]*)?"/.test(tag[0])) {
      issues.push(`concepts/lucky-widgets.json: ${key} — ${topic}.html has no .widget element with id="${widget}"`);
    }
  }
}

// ----- 10. no notes to maintainers in the text a reader sees -----
// Source file names, build commands and editing instructions belong in a code
// comment or in console.error. Messages a script writes are not seen here.
const MAINTAINER_NOTE = /[\w*-]+\.(?:m?js|json)\b|\bnode scripts\/|\bpython3? -m\b|\bedit (?:it |them )?there\b|\brebuild (?:the (?:bundle|repo)|with)\b|\bTODO\b|\bFIXME\b|\bfor (?:people maintaining|maintainers|authors)\b/i;
for (const { name: page, path } of allPages(repoRoot).filter((p) => !p.topic)) {
  if (page === 'widgets.html') continue;
  const body = parse(readFileSync(path, 'utf8'), { comment: false }).querySelector('body');
  for (const el of body.querySelectorAll('script, style')) el.remove();
  const text = body.structuredText;
  const m = text.match(MAINTAINER_NOTE);
  if (m) issues.push(`${page}: reader sees a note to maintainers: "…${text.slice(Math.max(0, m.index - 60), m.index + 60).replace(/\s+/g, ' ')}…" (move it to a code comment)`);
}

// ----- report -----
if (issues.length) {
  console.error(`validate-meta-pages: ${issues.length} issue(s)`);
  for (const i of issues) console.error(`  [!] ${i}`);
  process.exit(1);
}
console.log(`validate-meta-pages: ok (${sections.length} sections × 4 index surfaces + per-section accent map in css/notebook.css + ${META_PAGES.length} pages scanned for stale titles + index-card level badges + ${luckyCount} lucky widgets)`);
