// ABOUTME: Content collections read straight from the repo's content/ and concepts/ JSON (never copied); topics are
// ABOUTME: checked against schemas/topic-content.schema.json itself, concepts by a zod envelope.
import { readFileSync, readdirSync } from 'node:fs';
import Ajv2020 from 'ajv/dist/2020.js';
import { defineCollection } from 'astro:content';
import { glob } from 'astro/loaders';
import { z } from 'astro/zod';

// A topic is a content/<topic>.json; concepts/ holds a file per topic under
// the same name, and also registry files that are not topics (index.json,
// sections.json, …), so every collection reads exactly the topics' file
// names. Quiz banks are not a collection: the pages load the repo's own
// quizzes/<topic>.js build outputs, copied by scripts/sync-legacy-assets.mjs.
const SLUGS = readdirSync('../content').filter((f) => f.endsWith('.json'));
// The repo's slugs are file names verbatim (L-functions); the loader's
// default id would lowercase them.
const generateId = ({ entry }: { entry: string }) => entry.replace(/\.json$/, '');

// A topic's shape has one description, schemas/topic-content.schema.json (the
// rebuild chain enforces it with validate-schema.mjs); the build checks every
// topic against that same file. TopicDoc types only what this site reads of a
// topic; the renderer (scripts/lib/render-doc.mjs) reads the rest.
export interface TopicDoc {
  topic: string;
  sections: Array<{
    id: string;
    blocks: Array<{ type: 'widget'; slug: string; params: Record<string, unknown> } | { type: 'raw' | 'quiz' | 'widget-script' }>;
  }>;
}
const validateTopic = new Ajv2020({ allErrors: true, strict: true })
  .compile<TopicDoc>(JSON.parse(readFileSync('../schemas/topic-content.schema.json', 'utf8')));

const topics = defineCollection({
  loader: glob({ base: '../content', pattern: SLUGS, generateId }),
  schema: z.custom<TopicDoc>().superRefine((doc, ctx) => {
    if (validateTopic(doc)) return;
    for (const e of validateTopic.errors ?? []) ctx.addIssue({ code: 'custom', message: `${e.instancePath || '/'} ${e.message}` });
  }),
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

export const collections = { topics, concepts };
