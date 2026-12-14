// ABOUTME: Visits every string in quizzes/, concepts/ and content/ that KaTeX typesets on a page, with its file,
// ABOUTME: JSON path and owning topic, so the KaTeX gates share one definition of where formulas live.
//
// Kinds passed to the visitor:
//   quiz     — quizzes/<topic>.json, every tier (questions / hard / expert):
//              q, explain, hint, and the per-type arrays (choices, items,
//              steps, left, right). Hard and expert tiers are only rendered
//              after mastery, so no load-time browser check ever sees them.
//   concept  — concepts/<topic>.json blurbs (first-writer-wins by id, as in
//              the content model).
//   capstone — concepts/capstones.json blurbs; no single owning page.
//   content  — content/<topic>.json page markup: hero, intro, afterMain,
//              every raw block's html, and every string in a widget block's
//              params except those holding JavaScript (CODE_PARAM_KEYS).
//              <script>/<style> bodies are blanked to spaces (offsets kept),
//              because JS `$('#id')` and `${expr}` read as `$…$` delimiters
//              and KaTeX only ever renders the prose around them.
//
// Content strings are HTML as written in the JSON; entities are not decoded
// here, because the structural checks report against the source text.

import { loadTopicContent } from './json-block-writer.mjs';

// Widget param keys holding raw JavaScript (not KaTeX). An explicit set,
// because substring matching on the key name is wrong both ways
// (`description` contains "script"; the *Literal HTML params contain
// "literal" and carry real math).
export const CODE_PARAM_KEYS = new Set([
  'bodyScript', 'scriptBodyLiteral', 'templateLiteral', 'initialCode',
]);

const QUIZ_ARRAY_FIELDS = {
  choices: ['mcq', 'multi-select', 'proof-completion'],
  items: ['ordering'],
  steps: ['proof-completion', 'spot-the-error'],
  left: ['matching'],
  right: ['matching'],
};

function blankCode(s) {
  return s.replace(/<script\b[^>]*>[\s\S]*?<\/script>/gi, (m) => ' '.repeat(m.length))
    .replace(/<style\b[^>]*>[\s\S]*?<\/style>/gi, (m) => ' '.repeat(m.length));
}

/**
 * Call visit({ kind, topic, file, path, text }) for every typeset string.
 * `model` is loadContentModel()'s result; `topic` is null for capstones.
 */
export function forEachMathString(model, repoRoot, visit) {
  const emit = (kind, topic, file, path, text) => {
    if (typeof text === 'string' && text !== '') visit({ kind, topic, file, path, text });
  };

  for (const [topic, bank] of model.quizBanks) {
    const file = `quizzes/${topic}.json`;
    for (const [conceptId, quiz] of Object.entries((bank && bank.quizzes) || {})) {
      if (!quiz || typeof quiz !== 'object') continue;
      for (const tier of ['questions', 'hard', 'expert']) {
        if (!Array.isArray(quiz[tier])) continue;
        quiz[tier].forEach((q, i) => {
          if (!q || typeof q !== 'object') return;
          const base = `quizzes.${conceptId}.${tier}[${i}]`;
          for (const f of ['q', 'explain', 'hint']) emit('quiz', topic, file, `${base}.${f}`, q[f]);
          for (const [f, types] of Object.entries(QUIZ_ARRAY_FIELDS)) {
            if (!types.includes(q.type) || !Array.isArray(q[f])) continue;
            q[f].forEach((s, j) => emit('quiz', topic, file, `${base}.${f}[${j}]`, s));
          }
        });
      }
    }
  }

  for (const c of model.concepts.values()) {
    emit('concept', c.topic, `concepts/${c.topic}.json`, `concepts[${c.id}].blurb`, c.blurb);
  }
  model.capstones.forEach((c, i) => {
    if (!c || typeof c !== 'object') return;
    emit('capstone', null, 'concepts/capstones.json', `capstones[${c.id || `#${i}`}].blurb`, c.blurb);
  });

  for (const topic of model.topicIds) {
    let doc;
    try { doc = loadTopicContent(topic, repoRoot); } catch { continue; }
    if (!doc) continue;
    const file = `content/${topic}.json`;
    const markup = (path, s) => { if (typeof s === 'string') emit('content', topic, file, path, blankCode(s)); };
    for (const k of ['hero', 'intro', 'afterMain']) markup(k, doc[k]);
    const walkParams = (val, path) => {
      if (typeof val === 'string') markup(path, val);
      else if (Array.isArray(val)) val.forEach((v, i) => walkParams(v, `${path}[${i}]`));
      else if (val && typeof val === 'object') {
        for (const [k, v] of Object.entries(val)) if (!CODE_PARAM_KEYS.has(k)) walkParams(v, `${path}.${k}`);
      }
    };
    const walk = (node, path) => {
      if (Array.isArray(node)) node.forEach((v, i) => walk(v, `${path}[${i}]`));
      else if (node && typeof node === 'object') {
        if (node.type === 'raw' && typeof node.html === 'string') markup(`${path}.html`, node.html);
        else if (node.type === 'widget' && node.params && typeof node.params === 'object') walkParams(node.params, `${path}.params`);
        for (const [k, v] of Object.entries(node)) if (v && typeof v === 'object') walk(v, path ? `${path}.${k}` : k);
      }
    };
    walk(doc.sections, 'sections');
  }
}
