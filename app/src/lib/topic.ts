// ABOUTME: Builds a topic page from the content collections through the existing site's own renderer: the template's
// ABOUTME: head and body (scripts/lib/topic-shell.mjs via render-doc.mjs), its maths typeset, split where islands go.
import { getEntry } from 'astro:content';
import { join, resolve } from 'node:path';
import { pathToFileURL } from 'node:url';
import { typesetHtml } from './katex-ssr';

/** The repository root: the build reads content/ and scripts/lib/ from it. */
export const repoRoot = resolve(process.env.MV_REPO_ROOT || join(process.cwd(), '..'));

// Imported at run time from their real location, not bundled by Vite: these
// modules locate the repo through their own import.meta.url.
export async function importRepo<T>(rel: string): Promise<T> {
  return import(/* @vite-ignore */ pathToFileURL(join(repoRoot, rel)).href) as Promise<T>;
}

type BodyPart = { kind: 'shell' | 'field'; content: string } | { kind: 'sections' };
interface BlockRange { sectionIdx: number; blockIdx: number; render: string }
interface RenderDocModule {
  renderDocPage(doc: unknown, opts?: { barExtra?: string }): Promise<{
    head: string; section: string; body: BodyPart[]; blocks: BlockRange[];
  }>;
}
interface ShellModule {
  topicMacros(doc: unknown): Record<string, string>;
  renderSiteBar(opts: { here?: string; extra?: string }): string;
}

/**
 * The small mark every page carries (design principle A6): "static" until the history client finds the service,
 * then "connected"; the client (src/client/history.ts) flips it in place. It goes in the top bar's panel, last:
 * src/styles/app.css pins it to a corner on a wide screen and leaves it in the "more" panel on a narrow one.
 */
export const serviceMark = (basePath = './') => `<a class="mv-service-mark" href="${basePath}record.html" data-state="static" aria-live="polite"`
  + ' title="Static site: nothing is sent anywhere. Your record page explains more.">static</a>';

/** The site's top bar as the template writes it, for a page of the app's own named `here`. */
export async function siteBar(here: string): Promise<string> {
  const { renderSiteBar } = await importRepo<ShellModule>('scripts/lib/topic-shell.mjs');
  return renderSiteBar({ here, extra: serviceMark() });
}

/** Where an island goes: right after the widget block with this id. */
export const ISLAND_MARK = (widgetId: string) => `<!--mv-island:${widgetId}-->`;

// A widget shown beside its island rebuild is labelled, so the two compare.
const LEGACY_LABEL = (widgetId: string) =>
  `<p class="mv-compare-label" id="${widgetId}-legacy-label"><strong>Legacy:</strong> this widget as it is today, `
  + `its script from the content JSON run unchanged on the page-global helpers.</p>`;

export interface TopicPage {
  /** The contents of <head>, as the template writes them. */
  head: string;
  /** The <body>'s data-section. */
  section: string;
  /** The contents of <body>, typeset, split at each island mark: html[0], island 0, html[1], … */
  bodyHtml: string[];
  islandOrder: string[];
  macros: Record<string, string>;
  /** Section id → the concept whose quiz closes it (for recording widget outcomes). */
  sectionConcept: Record<string, string>;
  widgetParams: Record<string, Record<string, unknown>>;
}

export async function loadTopic(slug: string, islandsAfter: string[] = [], barExtra = ''): Promise<TopicPage> {
  const entry = await getEntry('topics', slug);
  const conceptsEntry = await getEntry('concepts', slug);
  if (!entry || !conceptsEntry) throw new Error(`topic ${slug}: no content or concepts entry`);
  const doc = entry.data;

  const { renderDocPage } = await importRepo<RenderDocModule>('scripts/lib/render-doc.mjs');
  const { topicMacros } = await importRepo<ShellModule>('scripts/lib/topic-shell.mjs');
  // The template loads KaTeX from ./vendor/katex/; this site serves it there (scripts/sync-legacy-assets.mjs).
  const page = await renderDocPage(doc, { barExtra });
  const macros = topicMacros(doc);

  const widgetParams: Record<string, Record<string, unknown>> = {};
  for (const s of doc.sections) {
    for (const b of s.blocks) if (b.type === 'widget') widgetParams[String(b.params.widgetId)] = b.params;
  }

  const sections = page.blocks.map((r) => {
    const block = doc.sections[r.sectionIdx].blocks[r.blockIdx];
    const id = block.type === 'widget' ? String(block.params.widgetId) : null;
    return id && islandsAfter.includes(id) ? LEGACY_LABEL(id) + r.render + ISLAND_MARK(id) : r.render;
  }).join('');
  const body = page.body.map((p) => (p.kind === 'sections' ? sections : p.content)).join('');

  // One typesetting pass over the whole body, so the parser sees the tree the
  // browser builds and every formula the runtime pass would find, the bar's
  // section links included; scripts are left alone and the island marks are
  // comments, which survive it.
  const bodyHtml: string[] = [];
  const islandOrder: string[] = [];
  let rest = typesetHtml(body, macros);
  for (const id of islandsAfter) {
    const at = rest.indexOf(ISLAND_MARK(id));
    if (at < 0) throw new Error(`topic ${slug}: no widget ${id} to put an island after`);
    bodyHtml.push(rest.slice(0, at));
    islandOrder.push(id);
    rest = rest.slice(at + ISLAND_MARK(id).length);
  }
  bodyHtml.push(rest);

  const anchors = new Map(conceptsEntry.data.concepts.map((c) => [c.anchor, c.id]));
  const sectionConcept: Record<string, string> = {};
  let pending: string[] = [];
  for (const s of doc.sections) {
    pending.push(s.id);
    const owner = anchors.get(s.id);
    if (owner) { for (const p of pending) sectionConcept[p] = owner; pending = []; }
  }

  return { head: page.head, section: page.section, bodyHtml, islandOrder, macros, sectionConcept, widgetParams };
}
