// ABOUTME: Which areas of the Mathematics Subject Classification the topics cover (concepts/subjects.json): checks the
// ABOUTME: codes and counts topics per class and per area. Used by validate-concepts.mjs and stats-subjects.mjs.
// @ts-check

/** @typedef {{ title: string, areas?: Record<string, string> }} SubjectClass */
/** @typedef {{ notSubjects: string[], classes: Record<string, SubjectClass>, topics: Record<string, string[]> }} Subjects */
/** @typedef {{ code: string, title: string, topics: string[], areas: { code: string, title: string, topics: string[] }[] }} ClassCoverage */

/** Whether a code names an area ("14F"), or a class that is not split ("76"). @param {Subjects} doc @param {string} code */
const known = (doc, code) => {
  const c = doc.classes[code.slice(0, 2)];
  return !!c && !doc.notSubjects.includes(code.slice(0, 2)) && (c.areas ? code.length === 3 && Object.hasOwn(c.areas, code[2]) : code.length === 2);
};

/** What is wrong with the file, given the registered topics. @param {Subjects} doc @param {string[]} topicIds @returns {string[]} */
export function subjectErrors(doc, topicIds) {
  if (!doc || !doc.classes || !doc.topics || !Array.isArray(doc.notSubjects)) return ['expected "notSubjects", "classes" and "topics"'];
  const out = /** @type {string[]} */ ([]);
  for (const t of topicIds) if (!Object.hasOwn(doc.topics, t)) out.push(`topic "${t}" has no subject codes`);
  for (const [t, codes] of Object.entries(doc.topics)) {
    if (!topicIds.includes(t)) out.push(`"${t}" is not a registered topic`);
    if (!Array.isArray(codes) || !codes.length) { out.push(`topic "${t}" needs a list of at least one code`); continue; }
    if (new Set(codes).size < codes.length) out.push(`topic "${t}" has a code twice`);
    for (const c of codes) if (typeof c !== 'string' || !known(doc, c)) out.push(`topic "${t}" has the unknown code ${JSON.stringify(c)}`);
  }
  return out;
}

/** Every class that is a subject, with its topics and its areas. @param {Subjects} doc @returns {ClassCoverage[]} */
export function coverage(doc) {
  const having = (/** @type {string} */ start) => Object.keys(doc.topics).filter((t) => doc.topics[t].some((c) => c.startsWith(start)));
  return Object.entries(doc.classes).sort(([a], [b]) => a.localeCompare(b)).filter(([code]) => !doc.notSubjects.includes(code)).map(([code, { title, areas }]) => ({
    code, title, topics: having(code),
    areas: Object.entries(areas || {}).map(([k, name]) => ({ code: code + k, title: name, topics: having(code + k) })),
  }));
}
