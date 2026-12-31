#!/usr/bin/env node
// ABOUTME: Checks every stories/<slug>.json against stories/schema.json and the rest of the site: file names, section
// ABOUTME: ids, accent, tour, related topics, links within the page. Exits 1 naming each problem.
//
// The schema covers one file's shape; what it can't see is here: the slug is
// the file's name, no two pages share an address, no id occurs twice on the
// rendered page, `tourId` is a tour in tours-data.js (made from tours.html)
// and the rendered story links to it, a widget block's widget exists,
// `relatedTopics` are topics, and the schema's accents are the template's.
//
// MV_REPO_ROOT checks another tree (scripts/test-story-shell.mjs's fixture).
//
// Usage: node scripts/validate-stories.mjs

import { existsSync, readFileSync } from 'node:fs';
import { dirname, join, resolve } from 'node:path';
import { fileURLToPath } from 'node:url';
import { parse } from 'node-html-parser';
import { makeAjv } from './lib/ajv.mjs';
import { handWrittenPages, storiesDir, storySlugs, topicPages, topicSlugs } from './lib/site-files.mjs';
import { renderStory, STORY_ACCENTS, STORY_BASE_PATH } from './lib/story-shell.mjs';

const ownRoot = resolve(dirname(fileURLToPath(import.meta.url)), '..');
const schema = JSON.parse(readFileSync(join(storiesDir(ownRoot), 'schema.json'), 'utf8'));

/** Every problem in one story, as strings. `site` is siteContext()'s. */
export function storyProblems(slug, doc, site) {
  if (!site.shape(doc)) {
    return site.shape.errors.map((e) => `${e.instancePath || '/'} ${e.message}` +
      (e.params.allowedValues ? ` (${e.params.allowedValues.join(', ')})` : '') +
      (e.params.additionalProperty ? ` ("${e.params.additionalProperty}")` : ''));
  }
  const problems = [];
  if (doc.slug !== slug) problems.push(`slug is "${doc.slug}", but the file is ${slug}.json`);
  if (doc.legacyFile) {
    if (site.pages.has(doc.legacyFile)) problems.push(`legacyFile ${doc.legacyFile} is already another page`);
    site.pages.add(doc.legacyFile);
  }
  for (const topic of doc.relatedTopics) {
    if (!site.topics.has(topic)) problems.push(`relatedTopics: "${topic}" is no topic (content/${topic}.json)`);
  }
  const sectionIds = doc.sections.map((s) => s.id);
  for (const id of new Set(sectionIds.filter((id, i) => sectionIds.indexOf(id) !== i))) problems.push(`duplicate section id "${id}"`);
  let page;
  try {
    page = parse(renderStory(doc));
  } catch (err) {
    return [...problems, `does not render: ${err.message.split('\n')[0]}`];
  }
  if (!site.tours.has(doc.tourId)) problems.push(`tourId "${doc.tourId}" is no tour in tours-data.js`);
  else if (!page.querySelector(`main a[href="${STORY_BASE_PATH}tours.html#${doc.tourId}"]`)) problems.push(`the page does not link to its tour, tours.html#${doc.tourId}`);
  const ids = page.querySelectorAll('[id]').map((el) => el.getAttribute('id'));
  for (const id of new Set(ids.filter((id, i) => ids.indexOf(id) !== i && !sectionIds.includes(id)))) problems.push(`duplicate id "${id}" on the page`);
  for (const a of page.querySelectorAll('a[href^="#"]')) {
    const id = a.getAttribute('href').slice(1);
    if (id && !ids.includes(id)) problems.push(`link to #${id}, which is not on the page`);
  }
  return problems;
}

/** What a story is checked against, read from the tree at `root`. */
export function siteContext(root) {
  const tours = join(root, 'tours-data.js');
  const page = {};
  if (existsSync(tours)) new Function('window', readFileSync(tours, 'utf8'))(page);
  return {
    shape: makeAjv().compile(schema),
    pages: new Set([...handWrittenPages(root), ...topicPages(root)]),
    topics: new Set(topicSlugs(root)),
    tours: new Set((page.MV_TOURS ?? []).map((t) => t.id)),
  };
}

if (process.argv[1] && resolve(process.argv[1]) === fileURLToPath(import.meta.url)) {
  const root = resolve(process.env.MV_REPO_ROOT || ownRoot);
  const slugs = storySlugs(root);
  const site = siteContext(root);
  const errors = [];
  const accents = schema.properties.accent.enum;
  if (JSON.stringify(accents) !== JSON.stringify(STORY_ACCENTS)) errors.push(`schema.json: accents ${accents} are not story-shell.mjs's ${STORY_ACCENTS}`);
  for (const slug of slugs) {
    let doc;
    try {
      doc = JSON.parse(readFileSync(join(storiesDir(root), `${slug}.json`), 'utf8'));
    } catch (err) {
      errors.push(`${slug}.json: ${err.message}`);
      continue;
    }
    errors.push(...storyProblems(slug, doc, site).map((p) => `${slug}.json: ${p}`));
  }
  // A checkout with no stories means the directory moved, not that all is well.
  if (!slugs.length) errors.push('no stories found');
  if (errors.length) {
    console.error(`validate-stories: ${errors.length} problem(s)`);
    for (const e of errors) console.error(`  [x] stories/${e}`);
    process.exit(1);
  }
  console.log(`validate-stories: ${slugs.length} stories OK`);
}
