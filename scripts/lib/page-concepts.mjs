// ABOUTME: The part of the concept graph one topic or story page needs: build-concepts-bundle.mjs writes each as
// ABOUTME: concepts/pages/<topic>.js or concepts/pages/story-<slug>.js.
//
// A topic page reads the graph in three places: the "Builds on" / "Leads to"
// lines (js/topic-lineage.js), "Just unlocked" after a quiz (js/quiz.js) and
// the popover on an inline concept link (js/glossary-popover.js). None looks
// past a concept's direct links. A story page reads it in two places: the
// progress row over its relatedTopics (js/story-readiness.js) and the popover
// on its inline concept links (js/glossary-popover.js). Neither needs the whole
// graph, which grows with the notebook. What each page loads has the shape of
// the whole graph (window.__MVConcepts) with everything else left out, so those
// scripts read either.

const LINK_RE = /data-concept-id=\\?["']([^"'\\]+)/g;

/**
 * The graph with the concepts' blurbs taken out, and the blurbs by concept id.
 * @param {Record<string, {concepts: object[]}>} topics
 */
export function graphWithoutBlurbs(topics) {
  const blurbs = {};
  const graph = {};
  for (const [t, topic] of Object.entries(topics)) {
    graph[t] = { ...topic, concepts: topic.concepts.map(({ blurb, ...rest }) => {
      if (blurb) blurbs[rest.id] = blurb;
      return rest;
    }) };
  }
  return { graph, blurbs };
}

/** Ids of the concepts a topic's or story's content (its JSON text) links to in its prose. */
export function linkedConceptIds(contentText) {
  return new Set([...contentText.matchAll(LINK_RE)].map((m) => m[1]));
}

function sliceTopics(topics, order, keepTopic, keepConcept) {
  const out = { index: { topics: [] }, topics: {} };
  for (const t of order) {
    const topic = topics[t];
    if (!topic) continue;
    const concepts = topic.concepts
      .filter((c) => keepConcept(t, c))
      .map(({ id, title, anchor, prereqs }) => ({ id, title, anchor, prereqs }));
    if (!concepts.length && !keepTopic(t)) continue;
    out.index.topics.push(t);
    out.topics[t] = { topic: topic.topic, title: topic.title, page: topic.page, concepts };
  }
  return out;
}

/**
 * @param {Record<string, {topic: string, title: string, page?: string, concepts: object[]}>} topics
 * @param {string[]} order  every topic's slug, in the graph's order (kept, so
 *   lists built by walking the topics come out in the same order)
 * @param {string} slug
 * @param {Set<string>} linked  linkedConceptIds() of the topic's content
 */
export function pageConcepts(topics, order, slug, linked = new Set()) {
  const own = new Set(topics[slug].concepts.map((c) => c.id));
  const needed = new Set([...own, ...linked, ...topics[slug].concepts.flatMap((c) => c.prereqs || [])]);
  return sliceTopics(
    topics,
    order,
    (t) => t === slug,
    (_t, c) => needed.has(c.id) || (c.prereqs || []).some((p) => own.has(p)),
  );
}

/**
 * The part of the concept graph one story page needs: every concept of its
 * `relatedTopics` (for js/story-readiness.js) plus every concept its prose
 * links to (for js/glossary-popover.js, with full prereqs intact so
 * MVProgress.stateOf computes locked/ready identically).
 *
 * @param {Record<string, {topic: string, title: string, page?: string, concepts: object[]}>} topics
 * @param {string[]} order  every topic's slug, in the graph's order
 * @param {Iterable<string>} relatedTopics  the story's relatedTopics slugs
 * @param {Set<string>} linked  linkedConceptIds() of the story's JSON
 */
export function storyPageConcepts(topics, order, relatedTopics = [], linked = new Set()) {
  const related = new Set(relatedTopics);
  return sliceTopics(
    topics,
    order,
    (t) => related.has(t),
    (t, c) => related.has(t) || linked.has(c.id),
  );
}

function normalizeFragmentTarget(raw, basePage) {
  const s = String(raw || '').trim();
  if (!s) return '';
  if (s.startsWith('#')) return `${basePage}${s}`;
  return s.replace(/^\.\//, '');
}

/**
 * Expand legacy-page fragment aliases onto their canonical redirected pages so
 * a redirect preserving `#old-hash` resolves under the canonical page filename.
 * Throws if two entries collapse onto the same canonical `<page>#<hash>` with
 * conflicting destinations (rather than silently discarding one).
 */
export function expandFragmentMigrations(rawFragments = {}, rawPages = {}) {
  const pages = {};
  for (const [k, v] of Object.entries(rawPages || {})) {
    pages[String(k).replace(/^\.\//, '')] = String(v || '').replace(/^\.\//, '');
  }
  const resolvePage = (start) => {
    let cur = String(start || '').replace(/^\.\//, '');
    const seen = new Set([cur]);
    while (Object.prototype.hasOwnProperty.call(pages, cur)) {
      const next = pages[cur];
      if (!next || seen.has(next)) break;
      seen.add(next);
      cur = next;
    }
    return cur;
  };

  const expanded = {};
  const canonicalTarget = new Map();
  for (const [fromKey, toVal] of Object.entries(rawFragments || {})) {
    const hashIdx = fromKey.indexOf('#');
    if (hashIdx === -1) continue;
    const srcPage = fromKey.slice(0, hashIdx).replace(/^\.\//, '');
    const hash = fromKey.slice(hashIdx + 1);
    const canonicalPage = resolvePage(srcPage);
    const canonicalKey = `${canonicalPage}#${hash}`;
    const normDest = normalizeFragmentTarget(toVal, canonicalPage);

    const prev = canonicalTarget.get(canonicalKey);
    if (prev && prev.normDest !== normDest) {
      throw new Error(
        `conflicting fragment migration for "${canonicalKey}": "${fromKey}" -> "${toVal}" conflicts with "${prev.fromKey}" -> "${prev.rawTo}"`,
      );
    }
    canonicalTarget.set(canonicalKey, { fromKey, rawTo: toVal, normDest });
    expanded[fromKey] = toVal;
    expanded[canonicalKey] = toVal;
  }
  return expanded;
}

/**
 * The subset of `concepts/migrations.json` (`{ pages, fragments, concepts }`)
 * that one page needs at runtime: concept aliases resolving to a concept in
 * `slice`, plus fragment aliases targeting `pageName` (or a legacy page that
 * redirects to `pageName`). Returns `null` when both maps are empty so pages
 * carry zero extra bytes until a migration is registered.
 */
export function pageMigrations(slice, pageName, migrations) {
  if (!migrations || typeof migrations !== 'object') return null;
  const resolveChain = (map, start) => {
    let cur = start;
    const seen = new Set([cur]);
    while (Object.prototype.hasOwnProperty.call(map, cur)) {
      const next = map[cur];
      if (typeof next !== 'string' || !next || next === cur || seen.has(next)) return null;
      seen.add(next);
      cur = next;
    }
    return cur === start ? null : cur;
  };

  const knownIds = new Set();
  for (const t of Object.values((slice && slice.topics) || {})) {
    for (const c of (t && t.concepts) || []) {
      if (!c) continue;
      if (c.id) knownIds.add(c.id);
      for (const p of c.prereqs || []) if (p) knownIds.add(p);
    }
  }

  const concepts = {};
  const rawConcepts = migrations.concepts || {};
  for (const oldId of Object.keys(rawConcepts)) {
    const finalId = resolveChain(rawConcepts, oldId);
    if (finalId && knownIds.has(finalId)) concepts[oldId] = finalId;
  }

  const cleanPage = String(pageName || '').replace(/^\.\//, '');
  const legacyPagesForMe = new Set([cleanPage]);
  const rawPages = migrations.pages || {};
  for (const legacyPage of Object.keys(rawPages)) {
    const cleanLegacy = legacyPage.replace(/^\.\//, '');
    const resolved = resolveChain(rawPages, legacyPage);
    if (resolved && resolved.replace(/^\.\//, '') === cleanPage) legacyPagesForMe.add(cleanLegacy);
  }

  const relevantFragments = {};
  const rawFragments = migrations.fragments || {};
  for (const [fromKey, toVal] of Object.entries(rawFragments)) {
    const hashIdx = fromKey.indexOf('#');
    if (hashIdx === -1) continue;
    const srcPage = fromKey.slice(0, hashIdx).replace(/^\.\//, '');
    if (legacyPagesForMe.has(srcPage)) relevantFragments[fromKey] = toVal;
  }
  const fragments = expandFragmentMigrations(relevantFragments, rawPages);

  const hasConcepts = Object.keys(concepts).length > 0;
  const hasFragments = Object.keys(fragments).length > 0;
  if (!hasConcepts && !hasFragments) return null;
  const out = {};
  if (hasConcepts) out.concepts = concepts;
  if (hasFragments) out.fragments = fragments;
  return out;
}
