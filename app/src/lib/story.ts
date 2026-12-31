// ABOUTME: Builds a story page from the stories collection through the existing site's own template
// ABOUTME: (scripts/lib/story-shell.mjs), with its maths typeset, as topic.ts does for a topic.
import { getEntry } from 'astro:content';
import { typesetHtml } from './katex-ssr';
import { importRepo, repoRoot, serviceMark } from './topic';

interface StoryShell {
  STORY_BASE_PATH: string;
  renderStoryPage(doc: unknown, opts?: { barExtra?: string; neighbours?: unknown }): { head: string; body: string };
}
interface StoryIndex {
  storyIndex(root: string): unknown[];
  storyNeighbours(index: unknown[], slug: string): unknown;
}
interface TopicShell { topicMacros(doc: unknown): Record<string, string> }

export interface StoryPage {
  /** The contents of <head> and of <body> (typeset), as the template writes them. */
  head: string;
  body: string;
  accent: string;
  /** From the page to the site root. */
  basePath: string;
}

export async function loadStory(slug: string): Promise<StoryPage> {
  const entry = await getEntry('stories', slug);
  if (!entry) throw new Error(`story ${slug}: no stories entry`);
  const { STORY_BASE_PATH, renderStoryPage } = await importRepo<StoryShell>('scripts/lib/story-shell.mjs');
  const { topicMacros } = await importRepo<TopicShell>('scripts/lib/topic-shell.mjs');
  const { storyIndex, storyNeighbours } = await importRepo<StoryIndex>('scripts/lib/story-index.mjs');
  const { head, body } = renderStoryPage(entry.data, {
    barExtra: serviceMark(STORY_BASE_PATH), neighbours: storyNeighbours(storyIndex(repoRoot), slug),
  });
  return { head, body: typesetHtml(body, topicMacros(entry.data)), accent: entry.data.accent, basePath: STORY_BASE_PATH };
}
