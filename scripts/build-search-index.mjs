#!/usr/bin/env node
// Build the client-side search index across every topic page in the notebook.
//
// Walks:
//   • each registered topic (from concepts/index.json) — extracts <title> and every
//     <section id="..."> heading from its HTML, rendered from content/<topic>.json
//     rather than read from <topic>.html: in fix mode the fixers later in the
//     chain may edit the JSON, so the on-disk page can be stale until the
//     second render.
//   • concepts/<topic>.json — one record per concept (title + blurb + anchor +
//     prereqs, from which search.html works out what is ready to learn)
//   • quizzes/<topic>.json — one record per question (v1, hard, expert tiers)
//
// Skips SPECIAL pages (index, pathway, progress, review, latex-cheatsheet, search,
// sections/*): those aren't topic pages and don't belong in the search corpus.
//
// Writes two files at the repo root, consumed by search.html:
//   • search-index.json — topic, section and concept records, loaded with the page
//   • search-questions.json — { concept id: [[question, explanation + hint], …] },
//     several times larger, loaded once the reader types. A question's topic and
//     address are its concept's, so they are not repeated here.
//
// Usage:  node scripts/build-search-index.mjs
// Output: search-index.json, search-questions.json (overwritten)

import { readFileSync, writeFileSync, statSync } from 'node:fs';
import { dirname, join, resolve } from 'node:path';
import { fileURLToPath } from 'node:url';
import { renderDoc } from './lib/render-doc.mjs';

const __filename = fileURLToPath(import.meta.url);
const repoRoot = resolve(dirname(__filename), '..');
const conceptsDir = join(repoRoot, 'concepts');
const quizzesDir = join(repoRoot, 'quizzes');

// ── helpers ───────────────────────────────────────────────────────────────

// Strip HTML tags & decode a handful of common entities. Good enough for
// heading text and quiz prompts — KaTeX sources come through as raw strings
// (e.g. "$\\mathbb{Z}/7$"), which is desirable for substring search.
function stripHtml(s) {
  if (typeof s !== 'string') return '';
  return s
    .replace(/<[^>]+>/g, ' ')
    .replace(/&nbsp;/g, ' ')
    .replace(/&amp;/g, '&')
    .replace(/&lt;/g, '<')
    .replace(/&gt;/g, '>')
    .replace(/&quot;/g, '"')
    .replace(/&#(\d+);/g, (_, d) => String.fromCharCode(parseInt(d, 10)))
    .replace(/&#x([0-9a-f]+);/gi, (_, h) => String.fromCharCode(parseInt(h, 16)))
    .replace(/\s+/g, ' ')
    .trim();
}

// Extract <title>…</title> content from an HTML string.
function extractTitle(html) {
  const m = html.match(/<title>([\s\S]*?)<\/title>/i);
  return m ? stripHtml(m[1]) : '';
}

// Extract every <section id="…"> and its first heading (h1|h2|h3) text.
// Returns array of { id, heading }.
function extractSections(html) {
  const out = [];
  // Greedy-enough: look for opening tag, capture id, then find the next h1..h3 text.
  const re = /<section\s+[^>]*\bid\s*=\s*["']([^"']+)["'][^>]*>([\s\S]*?)<\/section>/gi;
  let m;
  while ((m = re.exec(html))) {
    const id = m[1];
    const body = m[2];
    const hm = body.match(/<h[1-3][^>]*>([\s\S]*?)<\/h[1-3]>/i);
    const heading = hm ? stripHtml(hm[1]) : '';
    if (heading) out.push({ id, heading });
  }
  return out;
}

// A quiz question as [what a result shows, the rest of its searchable text].
function questionText(q) {
  return [stripHtml(q.q), [q.explain, q.hint].map(stripHtml).filter(Boolean).join(' ')];
}

// ── walk ──────────────────────────────────────────────────────────────────

const indexRaw = readFileSync(join(conceptsDir, 'index.json'), 'utf8');
const topicList = JSON.parse(indexRaw).topics;

const records = [];
const questions = {};
let topicCount = 0, sectionCount = 0, conceptCount = 0, questionCount = 0;

for (const topic of topicList) {
  const html = await renderDoc(JSON.parse(readFileSync(join(repoRoot, 'content', `${topic}.json`), 'utf8')));

  const pageUrl = `${topic}.html`;
  const pageTitleRaw = extractTitle(html);
  // Most titles are "Foo — interactive intro" / "Foo — something"; strip suffix.
  const pageTitle = pageTitleRaw.split(/\s+[—–-]\s+/)[0] || pageTitleRaw || topic;

  // Load concepts map first so section extraction can cross-reference anchors.
  const conceptsPath = join(conceptsDir, `${topic}.json`);
  let conceptsData = null;
  try {
    conceptsData = JSON.parse(readFileSync(conceptsPath, 'utf8'));
  } catch (e) {
    console.warn(`build-search-index: no concepts/${topic}.json — continuing with HTML only`);
  }

  const conceptByAnchor = new Map();
  if (conceptsData && Array.isArray(conceptsData.concepts)) {
    for (const c of conceptsData.concepts) {
      if (c.anchor) conceptByAnchor.set(c.anchor, c);
    }
  }

  // Topic record.
  records.push({
    type: 'topic',
    topic,
    title: pageTitle,
    url: pageUrl
  });
  topicCount++;

  // Section records — one per <section id="…"> heading, but skip ones that are
  // already covered by a concept record (same anchor) to avoid near-duplicate
  // hits in the results list.
  const sections = extractSections(html);
  for (const s of sections) {
    if (conceptByAnchor.has(s.id)) continue;
    records.push({
      type: 'section',
      topic,
      title: s.heading,
      url: `${pageUrl}#${s.id}`
    });
    sectionCount++;
  }

  // Concept records — from concepts/<topic>.json.
  if (conceptsData && Array.isArray(conceptsData.concepts)) {
    for (const c of conceptsData.concepts) {
      records.push({
        type: 'concept',
        topic,
        id: c.id,
        title: c.title || '',
        blurb: stripHtml(c.blurb || ''),
        prereqs: c.prereqs || [],
        url: `${pageUrl}${c.anchor ? '#' + c.anchor : ''}`
      });
      conceptCount++;
    }
  }

  // Question records — from quizzes/<topic>.json, across all three tiers.
  const quizPath = join(quizzesDir, `${topic}.json`);
  let quizData = null;
  try {
    quizData = JSON.parse(readFileSync(quizPath, 'utf8'));
  } catch (e) {
    quizData = null;
  }
  if (quizData && quizData.quizzes) {
    const owned = new Set((conceptsData?.concepts ?? []).map((c) => c.id));
    for (const [conceptId, bank] of Object.entries(quizData.quizzes)) {
      if (!owned.has(conceptId)) {
        throw new Error(`build-search-index: quizzes/${topic}.json has a bank for "${conceptId}", which concepts/${topic}.json does not define`);
      }
      const texts = [bank.questions, bank.hard, bank.expert]
        .flatMap((tier) => tier ?? [])
        .map(questionText)
        .filter(([q, rest]) => q || rest);
      if (texts.length) questions[conceptId] = texts;
      questionCount += texts.length;
    }
  }
}

const write = (name, data) => {
  const path = join(repoRoot, name);
  writeFileSync(path, JSON.stringify(data));
  return `${name} (${Math.round(statSync(path).size / 1024)} KB)`;
};
console.log(
  `wrote ${write('search-index.json', records)} — ` +
  `${topicCount} topic, ${sectionCount} section, ${conceptCount} concept records; ` +
  `${write('search-questions.json', questions)} — ${questionCount} questions`
);
