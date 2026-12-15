// ABOUTME: Content collections read straight from the repo's content/, concepts/ and quizzes/ JSON (never copied),
// ABOUTME: with zod schemas for the parts this site reads; widget params stay opaque here (the registry validates them).
import { readdirSync } from 'node:fs';
import { defineCollection } from 'astro:content';
import { glob } from 'astro/loaders';
import { z } from 'astro/zod';

// A topic is a content/<topic>.json; concepts/ and quizzes/ hold a file per
// topic under the same name, and concepts/ also registry files that are not
// topics (index.json, sections.json, …), so every collection reads exactly
// the topics' file names.
const SLUGS = readdirSync('../content').filter((f) => f.endsWith('.json'));
// The repo's slugs are file names verbatim (L-functions); the loader's
// default id would lowercase them.
const generateId = ({ entry }: { entry: string }) => entry.replace(/\.json$/, '');

// Mirrors schemas/topic-content.schema.json, which validate-schema.mjs
// already enforces; two schemas for one shape is the price of Astro's typed
// collections (see app/README.md).
const block = z.discriminatedUnion('type', [
  z.object({ type: z.literal('raw'), html: z.string() }).strict(),
  z.object({ type: z.literal('quiz'), html: z.string(), concept: z.string().min(1).optional() }).strict(),
  z.object({
    type: z.literal('widget'), slug: z.string().regex(/^[a-z0-9-]+$/),
    params: z.record(z.string(), z.unknown()), id: z.string().min(1).optional(),
  }).strict(),
  z.object({
    type: z.literal('widget-script'), ref: z.string().min(1).optional(),
    forWidget: z.string().min(1).optional(), html: z.string().optional(),
  }).strict(),
]);

const topics = defineCollection({
  loader: glob({ base: '../content', pattern: SLUGS, generateId }),
  schema: z.object({
    topic: z.string(),
    title: z.string(),
    hero: z.string(),
    intro: z.string().optional(),
    afterMain: z.string().optional(),
    css: z.string().optional(),
    helpers: z.string().optional(),
    katexMacros: z.record(z.string(), z.string()).optional(),
    sections: z.array(z.object({ id: z.string(), blocks: z.array(block) }).strict()),
  }).strict(),
});

const concepts = defineCollection({
  loader: glob({ base: '../concepts', pattern: SLUGS, generateId }),
  schema: z.looseObject({
    topic: z.string(),
    title: z.string(),
    concepts: z.array(z.looseObject({
      id: z.string(),
      title: z.string(),
      anchor: z.string(),
      prereqs: z.array(z.string()),
      blurb: z.string(),
    })),
  }),
});

// Quiz banks are handed to the legacy quiz runtime whole, so only the
// envelope is checked here; schemas/ and validate-schema.mjs own the rest.
const quizzes = defineCollection({
  loader: glob({ base: '../quizzes', pattern: SLUGS, generateId }),
  schema: z.object({ topic: z.string(), quizzes: z.record(z.string(), z.unknown()) }).strict(),
});

export const collections = { topics, concepts, quizzes };
