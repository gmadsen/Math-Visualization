#!/usr/bin/env node
// ABOUTME: Validates every stories/<slug>.json against stories/schema.json (JSON Schema 2020-12) and
// ABOUTME: cross-checks slug/filename parity, unique legacyFile, unique section IDs, accent tokens, tourId, and relatedTopics.
//
// Usage: node scripts/validate-stories.mjs

import { existsSync, readFileSync } from 'node:fs';
import { dirname, join, resolve } from 'node:path';
import { fileURLToPath } from 'node:url';
import Ajv2020 from 'ajv/dist/2020.js';
import { parseTours } from './build-tours-data.mjs';
import { STORY_ACCENTS } from './lib/story-shell.mjs';
import { storiesDir, storySlugs, topicSlugs } from './lib/site-files.mjs';

const __filename = fileURLToPath(import.meta.url);
const defaultRepoRoot = resolve(dirname(__filename), '..');

/**
 * Validate all stories under `repoRoot/stories/*.json`.
 * Returns an array of error strings (empty when valid).
 */
export function validateStories(repoRoot = defaultRepoRoot) {
  const dir = storiesDir(repoRoot);
  const schemaPath = join(dir, 'schema.json');
  const errors = [];

  if (!existsSync(schemaPath)) {
    return [`stories/schema.json is missing`];
  }

  let schema;
  try {
    schema = JSON.parse(readFileSync(schemaPath, 'utf8'));
  } catch (err) {
    return [`stories/schema.json: invalid JSON (${err.message})`];
  }

  const ajv = new Ajv2020({ allErrors: true, strict: false });
  const validate = ajv.compile(schema);

  const slugs = storySlugs(repoRoot);
  if (!slugs.length) {
    return [`stories/: no story JSON files found`];
  }

  const knownTopics = new Set(topicSlugs(repoRoot));
  const knownTours = new Set();
  const toursPath = join(repoRoot, 'tours.html');
  if (existsSync(toursPath)) {
    for (const t of parseTours(readFileSync(toursPath, 'utf8'))) {
      if (t.id) knownTours.add(t.id);
    }
  }
  const accents = new Set(STORY_ACCENTS);
  const seenLegacy = new Map();

  for (const slug of slugs) {
    const file = `stories/${slug}.json`;
    let doc;
    try {
      doc = JSON.parse(readFileSync(join(dir, `${slug}.json`), 'utf8'));
    } catch (err) {
      errors.push(`${file}: invalid JSON (${err.message})`);
      continue;
    }

    if (!validate(doc)) {
      for (const e of validate.errors || []) {
        errors.push(`${file}${e.instancePath || ''}: ${e.message}`);
      }
      continue;
    }

    if (doc.slug !== slug) {
      errors.push(`${file}: doc.slug "${doc.slug}" does not match filename "${slug}"`);
    }

    if (seenLegacy.has(doc.legacyFile)) {
      errors.push(`${file}: duplicate legacyFile "${doc.legacyFile}" (already claimed by stories/${seenLegacy.get(doc.legacyFile)}.json)`);
    } else {
      seenLegacy.set(doc.legacyFile, slug);
    }

    if (!accents.has(doc.accent)) {
      errors.push(`${file}: accent "${doc.accent}" is not in STORY_ACCENTS (${STORY_ACCENTS.join(', ')})`);
    }

    if (doc.tourId && knownTours.size && !knownTours.has(doc.tourId)) {
      errors.push(`${file}: tourId "${doc.tourId}" does not exist in tours.html`);
    }

    for (const t of doc.companionTopics || []) {
      if (!knownTopics.has(t.slug)) {
        errors.push(`${file}: companionTopics slug "${t.slug}" is not in content/*.json`);
      }
    }

    for (const t of doc.relatedTopics || []) {
      if (!knownTopics.has(t)) {
        errors.push(`${file}: relatedTopics slug "${t}" is not in content/*.json`);
      }
    }

    const seenSec = new Set();
    for (const sec of doc.sections || []) {
      if (seenSec.has(sec.id)) {
        errors.push(`${file}: duplicate section id "${sec.id}"`);
      }
      seenSec.add(sec.id);
      for (const b of sec.blocks || []) {
        if (b.type === 'raw' && /<style\b/i.test(b.html)) {
          errors.push(`${file} (#${sec.id}): inline <style> tag is forbidden; put shared story styles in css/story.css`);
        }
      }
    }
  }

  return errors;
}

if (process.argv[1] === __filename) {
  const errors = validateStories(defaultRepoRoot);
  if (errors.length) {
    for (const e of errors) console.error(`validate-stories: ${e}`);
    console.error(`validate-stories: FAIL — ${errors.length} problem(s)`);
    process.exit(1);
  }
  console.log(`validate-stories: ${storySlugs(defaultRepoRoot).length} story file(s) valid`);
}
