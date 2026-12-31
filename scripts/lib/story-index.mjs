// ABOUTME: The stories in reading order, read from stories/*.json and the order of the tours in tours.html: what the
// ABOUTME: story template links as previous and next, and what build-story-index.mjs lists on tours.html.
//
// Nothing names the stories but their own files: a story takes the place of its
// tour (`tourId`), and stories of one tour follow each other by slug.

import { existsSync, readFileSync } from 'node:fs';
import { join } from 'node:path';
import { parseTours } from '../build-tours-data.mjs';
import { storiesDir, storySlugs } from './site-files.mjs';

/** The stories of the tree at `root`, in order: `[{ slug, heading, tourId }]`. */
export function storyIndex(root) {
  const tours = join(root, 'tours.html');
  const order = existsSync(tours) ? parseTours(readFileSync(tours, 'utf8')).map((t) => t.id) : [];
  // A story whose tour is missing (validate-stories.mjs reports it) comes last.
  const place = (story) => { const i = order.indexOf(story.tourId); return i < 0 ? order.length : i; };
  return storySlugs(root)
    .flatMap((slug) => {
      try {
        const { heading, tourId } = JSON.parse(readFileSync(join(storiesDir(root), `${slug}.json`), 'utf8'));
        return heading ? [{ slug, heading, tourId }] : [];
      } catch {
        return []; // not JSON: validate-stories.mjs and build-pages.mjs name the file
      }
    })
    .sort((a, b) => place(a) - place(b) || (a.slug < b.slug ? -1 : 1));
}

/** The stories before and after `slug` in an index, each null at its end: the template's `neighbours`. */
export function storyNeighbours(index, slug) {
  const i = index.findIndex((s) => s.slug === slug);
  return { prev: index[i - 1] ?? null, next: (i < 0 ? null : index[i + 1]) ?? null };
}
