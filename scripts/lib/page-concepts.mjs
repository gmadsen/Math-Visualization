// ABOUTME: The part of the concept graph one topic page needs: its own concepts, the ones they need, the ones that
// ABOUTME: need them, and the ones its prose links to; build-concepts-bundle.mjs writes it as concepts/pages/<topic>.js.
//
// A topic page reads the graph in three places: the "Builds on" / "Leads to"
// lines (js/topic-lineage.js), "Just unlocked" after a quiz (js/quiz.js) and
// the popover on an inline concept link (js/glossary-popover.js). None looks
// past a concept's direct links, so the page need not load the whole graph,
// which grows with the notebook. What it loads has the shape of the whole
// graph (window.__MVConcepts) with everything else left out, so those scripts
// read either.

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

/** Ids of the concepts a topic's content (its JSON text) links to in its prose. */
export function linkedConceptIds(contentText) {
  return new Set([...contentText.matchAll(LINK_RE)].map((m) => m[1]));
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
  const out = { index: { topics: [] }, topics: {} };
  for (const t of order) {
    const concepts = topics[t].concepts
      .filter((c) => needed.has(c.id) || (c.prereqs || []).some((p) => own.has(p)))
      .map(({ id, title, anchor, prereqs }) => ({ id, title, anchor, prereqs }));
    if (!concepts.length && t !== slug) continue;
    out.index.topics.push(t);
    out.topics[t] = { topic: topics[t].topic, title: topics[t].title, page: topics[t].page, concepts };
  }
  return out;
}
