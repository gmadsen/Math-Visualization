#!/usr/bin/env node
// ABOUTME: Writes the links to the stories on tours.html from stories/*.json: the list of all stories below the tour
// ABOUTME: cards, and under each tour the line to the story that tells it at length. Audits by default; --fix writes.
//
// A story is one JSON file (scripts/lib/story-index.mjs reads them, in the
// tours' order), so a story added or renamed reaches tours.html through this
// step, never by hand. The list is a fenced region; a tour's line is the
// `<p class="tour-essay">` after its `<p class="tour-goal">`, and a tour that
// no story names has none.
//
// MV_REPO_ROOT works on another tree (scripts/test-story-shell.mjs's fixture).
//
// Usage: node scripts/build-story-index.mjs [--fix]

import { readFileSync, writeFileSync } from 'node:fs';
import { dirname, join, resolve } from 'node:path';
import { fileURLToPath } from 'node:url';
import { storyIndex } from './lib/story-index.mjs';
import { escapeText } from './lib/topic-shell.mjs';

const BEGIN = '<!-- story-index-auto-begin -->';
const END = '<!-- story-index-auto-end -->';

const link = (s) => `<a href="./stories/${s.slug}.html">${escapeText(s.heading)}</a>`;

/** tours.html with its story links made from `index` (storyIndex()'s). Throws where the page has no place for them. */
export function withStoryLinks(html, index) {
  const list = [
    BEGIN,
    '<section class="story-list" id="stories" aria-labelledby="stories-title">',
    '<h2 id="stories-title">Stories</h2>',
    '<p>A story tells the subject of a tour at length, as one essay to read from start to end.</p>',
    '<ul>',
    ...index.map((s) => `<li>${link(s)}</li>`),
    '</ul>',
    '</section>',
    END,
  ].join('\n');
  const from = html.indexOf(BEGIN), to = html.indexOf(END);
  if (from < 0 || to < from) throw new Error(`tours.html has no ${BEGIN} … ${END} region`);
  return (html.slice(0, from) + list + html.slice(to + END.length))
    .replace(/<p class="tour-essay">.*<\/p>\n/g, '')
    .replace(/(<section class="tour" id="([^"]+)"[^>]*>\n<h2>.*<\/h2>\n)(<p class="tour-goal">.*<\/p>\n)?/g, (all, open, id) => {
      const stories = index.filter((s) => s.tourId === id);
      return stories.length ? `${all}<p class="tour-essay">The same story told at length, on one page: ${stories.map(link).join(', ')}.</p>\n` : all;
    });
}

if (process.argv[1] && resolve(process.argv[1]) === fileURLToPath(import.meta.url)) {
  const root = resolve(process.env.MV_REPO_ROOT || join(dirname(fileURLToPath(import.meta.url)), '..'));
  const path = join(root, 'tours.html');
  const before = readFileSync(path, 'utf8');
  const index = storyIndex(root);
  const after = withStoryLinks(before, index);
  // Every story is linked twice: in the list and under its tour.
  const missing = index.filter((s) => after.split(`href="./stories/${s.slug}.html"`).length !== 3);
  if (missing.length) {
    console.error(`build-story-index: no place under a tour of tours.html for ${missing.map((s) => `${s.slug} (tourId "${s.tourId}")`).join(', ')}`);
    process.exit(1);
  }
  if (after === before) console.log(`build-story-index: ok (${index.length} stories)`);
  else if (process.argv.includes('--fix')) {
    writeFileSync(path, after);
    console.log(`build-story-index: wrote tours.html (${index.length} stories)`);
  } else {
    console.error('build-story-index: tours.html does not list the stories as stories/*.json has them — run `node scripts/build-story-index.mjs --fix`');
    process.exit(1);
  }
}
