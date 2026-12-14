// ABOUTME: Builds everything a topic page needs at build time from the content collections, reusing the existing
// ABOUTME: site's renderer (scripts/lib) for the legacy widget blocks, the auto-TOC, the macros and the script list.
import { getEntry } from 'astro:content';
import { join, resolve } from 'node:path';
import { pathToFileURL } from 'node:url';
import { typesetHtml } from './katex-ssr';

/** The repository root: the build reads content/ and scripts/lib/ from it. */
export const repoRoot = resolve(process.env.MV_REPO_ROOT || join(process.cwd(), '..'));

// Imported at run time from their real location, not bundled by Vite: these
// modules locate the repo through their own import.meta.url.
async function importRepo<T>(rel: string): Promise<T> {
  return import(/* @vite-ignore */ pathToFileURL(join(repoRoot, rel)).href) as Promise<T>;
}

interface Runtime { file: string; global: string; re: RegExp; css: string | null }
interface ShellContext {
  sectionOf: Map<string, string>;
  toursOf: Map<string, Array<{ id: string; title: string }>>;
  widgetRuntimes: Runtime[];
}
interface ShellModule {
  loadShellContext(root: string): ShellContext;
  renderToc(doc: unknown): string;
  topicMacros(doc: unknown): Record<string, string>;
  MARKUP_FIELDS: string[];
}
interface BlockRange { kind: 'block'; sectionIdx: number; blockIdx: number; render: string }
interface RenderDocModule {
  renderDocWithRanges(doc: unknown): Promise<{ ranges: Array<BlockRange | { kind: 'shell' | 'field' }> }>;
}

/** Where an island goes: right after the widget block with this id. */
export const ISLAND_MARK = (widgetId: string) => `<!--mv-island:${widgetId}-->`;

// A widget shown beside its island rebuild is labelled, so the two compare.
const LEGACY_LABEL = (widgetId: string) =>
  `<p class="mv-compare-label" id="${widgetId}-legacy-label"><strong>Legacy:</strong> this widget as it is today, `
  + `its script from the content JSON run unchanged on the page-global helpers.</p>`;

export interface TopicPage {
  slug: string;
  title: string;
  dataSection: string;
  heroHtml: string;
  /** The typeset sections, split at each island mark: html[0], island 0, html[1], … */
  sectionsHtml: string[];
  islandOrder: string[];
  tocHtml: string;
  nav: Array<[string, string]>;
  macros: Record<string, string>;
  runtimes: Array<{ file: string; css: string | null }>;
  needs3d: boolean;
  tours: Array<{ id: string; title: string }> | null;
  /** Section id → the concept whose quiz closes it (for recording widget outcomes). */
  sectionConcept: Record<string, string>;
  conceptTitles: Record<string, string>;
  widgetParams: Record<string, Record<string, unknown>>;
}

export async function loadTopic(slug: string, islandsAfter: string[] = []): Promise<TopicPage> {
  const entry = await getEntry('topics', slug);
  const conceptsEntry = await getEntry('concepts', slug);
  if (!entry || !conceptsEntry) throw new Error(`topic ${slug}: no content or concepts entry`);
  const doc = entry.data;

  const shell = await importRepo<ShellModule>('scripts/lib/topic-shell.mjs');
  const { renderDocWithRanges } = await importRepo<RenderDocModule>('scripts/lib/render-doc.mjs');
  const { TOPIC_NAV } = await importRepo<{ TOPIC_NAV: Array<[string, string]> }>('scripts/lib/site-nav.mjs');
  const ctx = shell.loadShellContext(repoRoot);

  const widgetParams: Record<string, Record<string, unknown>> = {};
  for (const s of doc.sections) {
    for (const b of s.blocks) if (b.type === 'widget') widgetParams[String(b.params.widgetId)] = b.params;
  }

  const { ranges } = await renderDocWithRanges(doc);
  const blocks = ranges.filter((r): r is BlockRange => r.kind === 'block');
  const rendered = blocks.map((r) => {
    const block = doc.sections[r.sectionIdx].blocks[r.blockIdx];
    const id = block.type === 'widget' ? String(block.params.widgetId) : null;
    return id && islandsAfter.includes(id) ? LEGACY_LABEL(id) + r.render + ISLAND_MARK(id) : r.render;
  }).join('');

  // Which runtimes and helpers the page loads is decided the way the template
  // decides it: by scanning everything in <body> a script could live in.
  const bodyText = [doc.helpers, rendered, ...shell.MARKUP_FIELDS.map((f) => (doc as Record<string, unknown>)[f])].join('\n');
  const macros = shell.topicMacros(doc);

  // One typesetting pass over all sections, so the parser sees whole
  // <section> elements; the island marks are comments and survive it.
  const typeset = typesetHtml(rendered, macros);
  const sectionsHtml: string[] = [];
  const islandOrder: string[] = [];
  let rest = typeset;
  for (const id of islandsAfter) {
    const at = rest.indexOf(ISLAND_MARK(id));
    if (at < 0) throw new Error(`topic ${slug}: no widget ${id} to put an island after`);
    sectionsHtml.push(rest.slice(0, at));
    islandOrder.push(id);
    rest = rest.slice(at + ISLAND_MARK(id).length);
  }
  sectionsHtml.push(rest);

  const dataSection = ctx.sectionOf.get(slug);
  if (!dataSection) throw new Error(`topic ${slug}: not listed in concepts/sections.json`);

  const anchors = new Map(conceptsEntry.data.concepts.map((c) => [c.anchor, c.id]));
  const sectionConcept: Record<string, string> = {};
  let pending: string[] = [];
  for (const s of doc.sections) {
    pending.push(s.id);
    const owner = anchors.get(s.id);
    if (owner) { for (const p of pending) sectionConcept[p] = owner; pending = []; }
  }

  return {
    slug,
    title: doc.title,
    dataSection,
    heroHtml: typesetHtml(doc.hero, macros),
    sectionsHtml,
    islandOrder,
    tocHtml: shell.renderToc(doc),
    nav: TOPIC_NAV,
    macros,
    runtimes: ctx.widgetRuntimes.filter((r) => r.re.test(bodyText)).map(({ file, css }) => ({ file, css })),
    needs3d: /\bmake3DDraggable\b/.test(bodyText),
    tours: ctx.toursOf.get(`${slug}.html`) || null,
    sectionConcept,
    conceptTitles: Object.fromEntries(conceptsEntry.data.concepts.map((c) => [c.id, c.title])),
    widgetParams,
  };
}
