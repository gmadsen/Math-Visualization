// Shared rendering helpers for content/<topic>.json documents.
//
// render-topic.mjs is a CLI wrapper around the same logic; this module
// exists so non-CLI consumers (audit-inline-links --fix, future
// JSON-aware injectors) can:
//   - render an in-memory `doc` to its HTML bytes, identical to what
//     render-topic.mjs writes to stdout, and
//   - obtain a block-offset map so that a candidate found in the
//     rendered HTML can be located back to its source block in the JSON.
//
// Why the offset map matters: most injectors compute candidates from
// the rendered HTML stream (because that's what the reader sees and
// what authors edit visually), but to be JSON-source-safe they need
// to write back into the source block, not the rendered HTML. The
// offset map closes that gap.

import { dirname, resolve } from 'node:path';
import { fileURLToPath, pathToFileURL } from 'node:url';
import { MARKUP_FIELDS, loadShellContext, shellPage, shellParts } from './topic-shell.mjs';
import { labelFigures } from './figure-a11y.mjs';
import { sectionNestingError } from './html-walk.mjs';

const __filename = fileURLToPath(import.meta.url);
const repoRoot = resolve(dirname(__filename), '..', '..');

const widgetModuleCache = new Map();

async function loadWidgetModule(slug) {
  if (widgetModuleCache.has(slug)) return widgetModuleCache.get(slug);
  const modPath = resolve(repoRoot, 'widgets', slug, 'index.mjs');
  const mod = await import(pathToFileURL(modPath).href);
  widgetModuleCache.set(slug, mod);
  return mod;
}

function buildWidgetById(doc) {
  const map = new Map();
  for (const section of doc.sections) {
    for (const block of section.blocks) {
      if (block.type === 'widget' && block.slug && block.params?.widgetId) {
        const id = block.params.widgetId;
        if (map.has(id)) {
          throw new Error(
            `render-doc: duplicate widgetId "${id}" in topic — ref-based ` +
            `widget-script lookups are ambiguous.`,
          );
        }
        map.set(id, block);
      }
    }
  }
  return map;
}

// Script bodies not owned by a registry widget: <script>s in the page-level
// markup fields, raw blocks and inline widget-script blocks. Some older
// widgets are driven from these.
function looseScripts(doc) {
  const html = MARKUP_FIELDS.map((f) => doc[f]);
  for (const section of doc.sections) {
    for (const block of section.blocks) {
      if (block.type === 'raw' || (block.type === 'widget-script' && !block.ref)) html.push(block.html);
    }
  }
  const out = [];
  for (const h of html) {
    if (typeof h !== 'string') continue;
    for (const m of h.matchAll(/<script\b[^>]*>([\s\S]*?)<\/script\s*>/gi)) out.push(m[1]);
  }
  return out;
}

async function renderBlock(block, widgetById, loose) {
  if (block.type === 'widget') {
    if (block.slug) {
      const mod = await loadWidgetModule(block.slug);
      const markup = mod.renderMarkup(block.params);
      // Figures are named here, for every registry widget at once, rather
      // than in 700 renderers: see scripts/lib/figure-a11y.mjs. The script
      // it reads is the widget's own plus any loose script naming its ids.
      const ids = [...markup.matchAll(/\bid="([^"]+)"/g)].map((m) => m[1]);
      const script = [mod.renderScript(block.params), ...loose.filter((s) => ids.some((id) => s.includes(id)))].join('\n');
      return labelFigures(markup, { script });
    }
    return block.html + (block.script || '');
  }
  if (block.type === 'widget-script') {
    if (block.ref) {
      const w = widgetById.get(block.ref);
      if (!w) throw new Error(`widget-script ref="${block.ref}" not found`);
      const mod = await loadWidgetModule(w.slug);
      return mod.renderScript(w.params);
    }
    return block.html;
  }
  // raw / quiz: html verbatim.
  return block.html;
}

async function renderSections(doc, widgetById) {
  const ranges = [];
  const loose = looseScripts(doc);
  for (let si = 0; si < doc.sections.length; si++) {
    const section = doc.sections[si];
    let sectionHtml = '';
    for (let bi = 0; bi < section.blocks.length; bi++) {
      const block = section.blocks[bi];
      const render = await renderBlock(block, widgetById, loose);
      sectionHtml += render;
      ranges.push({ kind: 'block', sectionIdx: si, blockIdx: bi, block, render });
    }
    const nesting = sectionNestingError(sectionHtml);
    if (nesting) throw new Error(`${doc.topic}: section #${section.id}: ${nesting}`);
  }
  return ranges;
}

/**
 * Render an in-memory content/<topic>.json doc to its full HTML string.
 * Byte-identical to render-topic.mjs's stdout.
 */
export async function renderDoc(doc) {
  return (await renderDocWithRanges(doc)).html;
}

/**
 * Render the doc AND return a flat list of ranges so callers can map a
 * byte offset in the rendered HTML back to its source location.
 *
 * Each range entry is one of:
 *   { kind: 'shell', start, end, content }         template output (topic-shell.mjs)
 *   { kind: 'field', field, start, end, content }  a per-topic string field
 *                                                  (hero / intro / afterMain)
 *   { kind: 'block', sectionIdx, blockIdx, block, start, end, render }
 *
 * Ranges are returned in ascending start order, contiguous, with
 * end[i] === start[i+1] and the final end equal to the rendered HTML
 * length.
 */
export async function renderDocWithRanges(doc) {
  const blockRanges = await renderSections(doc, buildWidgetById(doc));
  const sectionsHtml = blockRanges.map((r) => r.render).join('');
  const ranges = [];
  for (const part of shellParts(doc, sectionsHtml, loadShellContext(repoRoot))) {
    if (part.kind === 'sections') ranges.push(...blockRanges);
    else ranges.push({ ...part });
  }
  return joinRanges(ranges);
}

/** Joins ordered page parts into `html`, setting each part's `start` and `end` offset in it. */
export function joinRanges(ranges) {
  let html = '';
  for (const r of ranges) {
    r.start = html.length;
    html += r.content ?? r.render;
    r.end = html.length;
  }
  return { ranges, html };
}

/**
 * The doc as the page shell's pieces (topic-shell.mjs shellPage(): `head`,
 * `section`, `body` parts) plus `blocks`, the rendered section blocks (the
 * block ranges of renderDocWithRanges(), without offsets) that fill the
 * `sections` part. For a renderer that writes its own <head> and <body>
 * around the template's (the Astro build). `barExtra` is markup of that
 * renderer's own for the end of the top bar's panel.
 */
export async function renderDocPage(doc, { barExtra = '' } = {}) {
  const blocks = await renderSections(doc, buildWidgetById(doc));
  const page = shellPage(doc, blocks.map((r) => r.render).join(''), { ...loadShellContext(repoRoot), barExtra });
  return { ...page, blocks };
}

/**
 * Find the range containing the given global byte offset.
 * Linear scan — ranges are typically O(100) per page so binary search
 * is unnecessary.
 */
export function findRangeAt(ranges, globalIdx) {
  for (const r of ranges) {
    if (globalIdx >= r.start && globalIdx < r.end) return r;
  }
  return null;
}
