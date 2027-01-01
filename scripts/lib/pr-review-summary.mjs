// ABOUTME: Pure analysis and formatting core for scripts/pr-review-summary.mjs (#637):
// ABOUTME: separates authored edits from regenerated backlink/callback/inline-link churn, extracts changed anchors, widgets,
// ABOUTME: quizzes, stories, affected verification commands, manual review paths, and out-of-topic coupling statistics.

const GENERATED_FENCE_RE = /<!--\s*(?:callback|backlinks|section-links|stories-index)-auto-begin\s*-->[\s\S]*?<!--\s*(?:callback|backlinks|section-links|stories-index)-auto-end\s*-->/g;
const AUTO_INLINE_LINK_RE = /<a\b[^>]*\bdata-auto-inline-link=(?:"1"|'1'|1)[^>]*>([\s\S]*?)<\/a>/gi;

/**
 * Strip build-generated cross-links and fenced asides so authored edits can be
 * distinguished from routine fixer/injector churn.
 */
export function stripGeneratedMarkup(text) {
  if (typeof text !== 'string') return '';
  return text
    .replace(GENERATED_FENCE_RE, '')
    .replace(AUTO_INLINE_LINK_RE, '$1')
    .replace(/\r\n/g, '\n')
    .replace(/\n{3,}/g, '\n\n')
    .trim();
}

function isGeneratedOnlyRawBlock(node) {
  if (!node || typeof node !== 'object' || Array.isArray(node)) return false;
  if (node.type !== 'raw' || typeof node.html !== 'string') return false;
  GENERATED_FENCE_RE.lastIndex = 0;
  return GENERATED_FENCE_RE.test(node.html) && stripGeneratedMarkup(node.html) === '';
}

function normalizeJsonStrings(value) {
  if (typeof value === 'string') return stripGeneratedMarkup(value);
  if (Array.isArray(value)) {
    return value
      .filter((item) => !isGeneratedOnlyRawBlock(item))
      .map(normalizeJsonStrings);
  }
  if (value && typeof value === 'object') {
    const out = {};
    for (const k of Object.keys(value).sort()) {
      out[k] = normalizeJsonStrings(value[k]);
    }
    return out;
  }
  return value;
}

function stableJson(value) {
  return JSON.stringify(normalizeJsonStrings(value));
}

function stripTags(html) {
  return String(html || '')
    .replace(/<[^>]+>/g, ' ')
    .replace(/\s+/g, ' ')
    .trim();
}

function extractSectionHeading(section) {
  if (typeof section?.heading === 'string') return stripTags(section.heading);
  for (const b of section?.blocks || []) {
    if (b?.type === 'raw' && typeof b.html === 'string') {
      const m = b.html.match(/<h[23]\b[^>]*>([\s\S]*?)<\/h[23]>/i);
      if (m) return stripTags(m[1]);
    }
  }
  return section?.id || '';
}

function extractFigureSlug(block) {
  if (!block || block.type !== 'widget') return null;
  const p = block.params || {};
  if (typeof p.figure === 'string' && p.figure) return p.figure;
  const serialized = JSON.stringify(p);
  const m = serialized.match(/data-figure=\\?"([a-z0-9-]+)\\?"/);
  return m ? m[1] : null;
}

function widgetsInSection(section) {
  const out = new Map();
  for (const b of section?.blocks || []) {
    if (b?.type !== 'widget') continue;
    const widgetId = b.params?.widgetId || b.id || `${b.slug || 'widget'}@${section.id}`;
    out.set(String(widgetId), {
      widgetId: String(widgetId),
      slug: b.slug || null,
      figure: extractFigureSlug(b),
      sectionId: section.id,
      signature: JSON.stringify(b),
    });
  }
  return out;
}

function quizzesInSection(section) {
  const out = new Map();
  for (const b of section?.blocks || []) {
    if (b?.type === 'quiz' && b.concept) {
      out.set(String(b.concept), { concept: String(b.concept), sectionId: section.id, signature: JSON.stringify(b) });
    }
  }
  return out;
}

/**
 * Diff two content/<slug>.json documents (either side may be null for added/removed topics).
 */
export function diffTopicDoc(slug, beforeDoc, afterDoc) {
  const status = !beforeDoc ? 'added' : !afterDoc ? 'removed' : 'modified';
  const authored = status !== 'modified' || stableJson(beforeDoc) !== stableJson(afterDoc);

  const beforeSecs = new Map((beforeDoc?.sections || []).map((s) => [s.id, s]));
  const afterSecs = new Map((afterDoc?.sections || []).map((s) => [s.id, s]));

  const sections = [];
  const changedWidgets = [];
  const changedQuizzes = [];

  const orderedIds = [...new Set([...beforeSecs.keys(), ...afterSecs.keys()])];
  for (const id of orderedIds) {
    const bSec = beforeSecs.get(id) || null;
    const aSec = afterSecs.get(id) || null;
    if (!bSec && aSec) {
      sections.push({ id, title: extractSectionHeading(aSec), status: 'added', authored: true });
    } else if (bSec && !aSec) {
      sections.push({ id, title: extractSectionHeading(bSec), status: 'removed', authored: true });
    } else if (bSec && aSec && JSON.stringify(bSec) !== JSON.stringify(aSec)) {
      const secAuthored = stableJson(bSec) !== stableJson(aSec);
      sections.push({ id, title: extractSectionHeading(aSec), status: 'modified', authored: secAuthored });
    }

    const bW = widgetsInSection(bSec);
    const aW = widgetsInSection(aSec);
    for (const wid of new Set([...bW.keys(), ...aW.keys()])) {
      const bw = bW.get(wid);
      const aw = aW.get(wid);
      if (!bw && aw) changedWidgets.push({ ...aw, status: 'added' });
      else if (bw && !aw) changedWidgets.push({ ...bw, status: 'removed' });
      else if (bw && aw && bw.signature !== aw.signature) changedWidgets.push({ ...aw, status: 'modified' });
    }

    const bQ = quizzesInSection(bSec);
    const aQ = quizzesInSection(aSec);
    for (const cid of new Set([...bQ.keys(), ...aQ.keys()])) {
      const bq = bQ.get(cid);
      const aq = aQ.get(cid);
      if (!bq && aq) changedQuizzes.push({ concept: cid, sectionId: id, status: 'added' });
      else if (bq && !aq) changedQuizzes.push({ concept: cid, sectionId: id, status: 'removed' });
      else if (bq && aq && bq.signature !== aq.signature) changedQuizzes.push({ concept: cid, sectionId: id, status: 'modified' });
    }
  }

  return {
    slug,
    kind: 'topic',
    status,
    authored,
    title: afterDoc?.title || beforeDoc?.title || slug,
    sections,
    changedWidgets: changedWidgets.map(({ signature: _s, ...w }) => w),
    changedQuizzes,
  };
}

/**
 * Diff two stories/<slug>.json documents (either side may be null).
 */
export function diffStoryDoc(slug, beforeDoc, afterDoc) {
  const status = !beforeDoc ? 'added' : !afterDoc ? 'removed' : 'modified';
  const authored = status !== 'modified' || stableJson(beforeDoc) !== stableJson(afterDoc);

  const beforeSecs = new Map((beforeDoc?.sections || []).map((s) => [s.id, s]));
  const afterSecs = new Map((afterDoc?.sections || []).map((s) => [s.id, s]));
  const sections = [];
  const changedWidgets = [];

  for (const id of new Set([...beforeSecs.keys(), ...afterSecs.keys()])) {
    const bSec = beforeSecs.get(id) || null;
    const aSec = afterSecs.get(id) || null;
    if (!bSec && aSec) {
      sections.push({ id, title: extractSectionHeading(aSec), status: 'added', authored: true });
    } else if (bSec && !aSec) {
      sections.push({ id, title: extractSectionHeading(bSec), status: 'removed', authored: true });
    } else if (bSec && aSec && JSON.stringify(bSec) !== JSON.stringify(aSec)) {
      sections.push({
        id,
        title: extractSectionHeading(aSec),
        status: 'modified',
        authored: stableJson(bSec) !== stableJson(aSec),
      });
    }

    const bW = widgetsInSection(bSec);
    const aW = widgetsInSection(aSec);
    for (const wid of new Set([...bW.keys(), ...aW.keys()])) {
      const bw = bW.get(wid);
      const aw = aW.get(wid);
      if (!bw && aw) changedWidgets.push({ ...aw, status: 'added' });
      else if (bw && !aw) changedWidgets.push({ ...bw, status: 'removed' });
      else if (bw && aw && bw.signature !== aw.signature) changedWidgets.push({ ...aw, status: 'modified' });
    }
  }

  return {
    slug,
    kind: 'story',
    status,
    authored,
    title: afterDoc?.title || beforeDoc?.title || slug,
    sections,
    changedWidgets: changedWidgets.map(({ signature: _s, ...w }) => w),
  };
}

/**
 * Diff two quizzes/<slug>.json banks (supporting `{ topic, quizzes: { [id]: ... } }`
 * as well as `{ concepts: { [id]: ... } }` or a flat map).
 */
export function diffQuizBank(slug, beforeBank, afterBank) {
  const entriesOf = (bank) => {
    if (!bank || typeof bank !== 'object') return [];
    const inner = bank.quizzes || bank.concepts || bank;
    return Object.entries(inner).filter(([k]) => k !== 'topic');
  };
  const bMap = new Map(entriesOf(beforeBank));
  const aMap = new Map(entriesOf(afterBank));
  const changes = [];
  for (const id of new Set([...bMap.keys(), ...aMap.keys()])) {
    const b = bMap.get(id);
    const a = aMap.get(id);
    if (!b && a) changes.push({ id, status: 'added' });
    else if (b && !a) changes.push({ id, status: 'removed' });
    else if (JSON.stringify(b) !== JSON.stringify(a)) changes.push({ id, status: 'modified' });
  }
  return { slug, changes };
}

/**
 * Diff two concepts/<slug>.json files.
 */
export function diffConceptFile(slug, beforeFile, afterFile) {
  const bList = new Map((beforeFile?.concepts || []).map((c) => [c.id, c]));
  const aList = new Map((afterFile?.concepts || []).map((c) => [c.id, c]));
  const changes = [];
  for (const id of new Set([...bList.keys(), ...aList.keys()])) {
    const b = bList.get(id);
    const a = aList.get(id);
    if (!b && a) changes.push({ id, status: 'added', anchor: a.anchor || null });
    else if (b && !a) changes.push({ id, status: 'removed', anchor: b.anchor || null });
    else if (JSON.stringify(b) !== JSON.stringify(a)) changes.push({ id, status: 'modified', anchor: a.anchor || null });
  }
  return { slug, changes };
}

const CONCEPT_META_FILES = new Set([
  'concepts/index.json',
  'concepts/sections.json',
  'concepts/capstones.json',
  'concepts/lucky-widgets.json',
]);

/**
 * Partition changed repo-relative paths into architectural categories.
 */
export function classifyChangedFiles(paths) {
  const buckets = {
    topics: [],
    stories: [],
    quizzes: [],
    concepts: [],
    figures: [],
    widgets: [],
    sharedShell: [],
    metaPages: [],
    scriptsAndTests: [],
    docs: [],
    other: [],
  };

  for (const raw of [...new Set(paths)].sort()) {
    const p = raw.replace(/\\/g, '/');
    if (/^content\/[^/]+\.json$/.test(p)) {
      buckets.topics.push(p);
    } else if (/^stories\/[^/]+\.json$/.test(p) && p !== 'stories/schema.json') {
      buckets.stories.push(p);
    } else if (/^quizzes\/[^/]+\.json$/.test(p)) {
      buckets.quizzes.push(p);
    } else if (/^concepts\/[^/]+\.json$/.test(p) && !CONCEPT_META_FILES.has(p)) {
      buckets.concepts.push(p);
    } else if (/^js\/figures\/[^/]+\.mjs$/.test(p)) {
      buckets.figures.push(p);
    } else if (/^widgets\/[^/]+\//.test(p)) {
      buckets.widgets.push(p);
    } else if (
      /^css\/[^/]+\.css$/.test(p)
      || /^js\/[^/]+\.js$/.test(p)
      || p === 'scripts/lib/topic-shell.mjs'
      || p === 'scripts/lib/story-shell.mjs'
      || p === 'scripts/lib/render-doc.mjs'
      || p.startsWith('app/src/')
    ) {
      buckets.sharedShell.push(p);
    } else if (/^[^/]+\.html$/.test(p) || /^sections\/[^/]+\.html$/.test(p)) {
      buckets.metaPages.push(p);
    } else if (p.startsWith('scripts/') || p === 'stories/schema.json' || p.startsWith('schemas/')) {
      buckets.scriptsAndTests.push(p);
    } else if (p.endsWith('.md') || p.startsWith('docs/')) {
      buckets.docs.push(p);
    } else {
      buckets.other.push(p);
    }
  }
  return buckets;
}

/**
 * Derive targeted local verification commands from a structured summary.
 * `figureTestsByModule` optionally maps `js/figures/<name>.mjs` -> matching `scripts/test-*.mjs` filenames.
 */
export function affectedChecks(summary, { figureTestsByModule = new Map() } = {}) {
  const fast = [];
  const notes = [];
  const removedTopics = new Set(summary.topicDiffs.filter((t) => t.status === 'removed').map((t) => t.slug));
  const removedStories = new Set(summary.storyDiffs.filter((s) => s.status === 'removed').map((s) => s.slug));
  const authoredTopics = new Set(
    summary.topicDiffs.filter((t) => t.authored && t.status !== 'removed').map((t) => t.slug),
  );
  const authoredStories = new Set(
    summary.storyDiffs.filter((s) => s.authored && s.status !== 'removed').map((s) => s.slug),
  );

  // Include pages affected via quiz banks, concept files, changed figure modules, or widget renderers.
  const indirectTopics = new Set([
    ...(summary.quizDiffs || []).filter((q) => !removedTopics.has(q.slug)).map((q) => q.slug),
    ...(summary.conceptDiffs || []).filter((c) => !removedTopics.has(c.slug)).map((c) => c.slug),
  ]);
  const indirectStories = new Set();
  for (const inst of summary.affectedInstances || []) {
    if (inst.kind === 'topic' && !removedTopics.has(inst.slug)) indirectTopics.add(inst.slug);
    else if (inst.kind === 'story' && !removedStories.has(inst.slug)) indirectStories.add(inst.slug);
  }
  const allTargetTopics = [...new Set([...authoredTopics, ...indirectTopics])].sort();
  const allTargetStories = [...new Set([...authoredStories, ...indirectStories])].sort();

  const MAX_SCOPED_PAGES = 15;
  if (allTargetTopics.length > 0 && allTargetTopics.length <= MAX_SCOPED_PAGES) {
    const list = allTargetTopics.join(',');
    fast.push(`node scripts/test-topic-jsdom.mjs --only ${list}`);
    fast.push(`node scripts/test-browser-smoke.mjs --only ${list}`);
    fast.push(`node scripts/test-browser-smoke.mjs --browser chromium --only ${list}`);
  } else if (allTargetTopics.length > MAX_SCOPED_PAGES) {
    notes.push(`Changed figure/widget modules affect ${allTargetTopics.length} topic pages: run a full browser smoke / visual snapshot check (\`scripts/visual-snapshot.mjs\`).`);
  }

  if ((summary.quizDiffs || []).length) {
    fast.push('node scripts/validate-quiz-references.mjs');
  }

  if (allTargetStories.length || summary.buckets.stories.length) {
    fast.push('node scripts/validate-stories.mjs && node scripts/test-story-shell.mjs');
    if (allTargetStories.length > 0 && allTargetStories.length <= MAX_SCOPED_PAGES) {
      const pages = allTargetStories.map((s) => `stories/${s}.html`).join(',');
      fast.push(`node scripts/test-browser-smoke.mjs --only ${pages}`);
    }
  }

  if (summary.buckets.widgets.length) {
    fast.push('node scripts/validate-widget-params.mjs && node scripts/test-widget-renderers.mjs && node scripts/test-widget-hydration.mjs');
  }

  if (summary.buckets.figures.length) {
    const matchedTests = new Set();
    for (const fig of summary.buckets.figures) {
      for (const t of figureTestsByModule.get(fig) || []) matchedTests.add(t);
    }
    if (matchedTests.size) {
      for (const t of [...matchedTests].sort()) fast.push(`node scripts/${t}`);
    } else {
      fast.push('node scripts/test-figure-units.mjs');
    }
  }

  if (summary.buckets.sharedShell.some((p) => p.startsWith('js/widget-') || p.startsWith('js/figures/'))) {
    fast.push('node scripts/sweep-widget-formulas.mjs');
  }

  if (summary.buckets.sharedShell.some((p) => p.startsWith('app/src/'))) {
    fast.push('(cd app && npx astro check && npm test)');
  }

  if (
    summary.buckets.sharedShell.some((p) => p.startsWith('css/') || p.endsWith('-shell.mjs') || p.startsWith('js/'))
    || summary.buckets.widgets.some((p) => p.startsWith('widgets/_shared/'))
  ) {
    notes.push('Shared CSS, shell template, widget helper, or runtime changed: capture before/after corpus visual snapshots (`scripts/visual-snapshot.mjs`).');
  }

  const safetyNet = 'node scripts/rebuild.mjs --no-fix';
  return { fast: [...new Set(fast)], notes, safetyNet };
}

/**
 * Build per-figure manual review paths (#637 item #4), covering both widgets
 * modified in content/story JSON and widgets hosted by changed figure/renderer files.
 */
export function manualReviewPaths(summary, { previewBase = '' } = {}) {
  const base = previewBase ? previewBase.replace(/\/+$/, '') : '';
  const items = [];
  const seen = new Set();

  const emit = (pageRel, ownerTitle, widget) => {
    if (widget.status === 'removed') return;
    const key = `${pageRel}#${widget.sectionId}::${widget.widgetId}`;
    if (seen.has(key)) return;
    seen.add(key);
    const pathWithAnchor = `${pageRel}#${widget.sectionId}`;
    const previewUrl = base ? `${base}/${pathWithAnchor}` : `./${pathWithAnchor}`;
    items.push({
      ownerTitle,
      pageRel,
      sectionId: widget.sectionId,
      widgetId: widget.widgetId,
      slug: widget.slug,
      figure: widget.figure,
      status: widget.status,
      ...(widget.via ? { via: widget.via } : {}),
      previewUrl,
      steps: [
        'Initial state: readable labels, no premature answer reveal, zero overflow.',
        'Wrong move & recovery: submit/drag an incorrect state, verify feedback and clean recovery.',
        'Boundary & reset: test extreme control values, then Reset back to opening state.',
        'Keyboard & themes: operate controls via Tab/Arrows/Enter in dark, light, and high-contrast at 1280 px and 375 px.',
      ],
    });
  };

  for (const t of summary.topicDiffs) {
    if (!t.authored) continue;
    for (const w of t.changedWidgets) emit(`${t.slug}.html`, t.title, w);
  }
  for (const s of summary.storyDiffs) {
    if (!s.authored) continue;
    for (const w of s.changedWidgets) emit(`stories/${s.slug}.html`, s.title, w);
  }
  const MAX_INDIRECT_REVIEWS = 15;
  const indirect = summary.affectedInstances || [];
  if (indirect.length <= MAX_INDIRECT_REVIEWS) {
    for (const inst of indirect) {
      const pageRel = inst.kind === 'story' ? `stories/${inst.slug}.html` : `${inst.slug}.html`;
      emit(pageRel, inst.title || inst.slug, {
        widgetId: inst.widgetId,
        slug: inst.widgetSlug || null,
        figure: inst.figure || null,
        sectionId: inst.sectionId,
        status: 'affected',
        via: inst.via,
      });
    }
  }

  return items;
}

/**
 * Measure what fraction of topic commits required hand edits outside the
 * topic's own content/concepts/quizzes files (#637 item #15).
 *
 * `commits`: Array<{ hash, subject, files: string[] }>
 */
export function analyzeTopicCoupling(commits) {
  let topicCommits = 0;
  let coupledCommits = 0;
  const externalAreaCounts = new Map();
  const samples = [];

  for (const c of commits) {
    const topicSlugsInCommit = new Set();
    for (const f of c.files) {
      const m = f.match(/^content\/([^/]+)\.json$/);
      if (m) topicSlugsInCommit.add(m[1]);
    }
    if (topicSlugsInCommit.size === 0) continue;
    topicCommits++;

    const owned = new Set();
    for (const slug of topicSlugsInCommit) {
      owned.add(`content/${slug}.json`);
      owned.add(`concepts/${slug}.json`);
      owned.add(`quizzes/${slug}.json`);
    }

    const external = c.files.filter((f) => !owned.has(f));
    if (external.length > 0) {
      coupledCommits++;
      const areas = new Set();
      for (const f of external) {
        const area = f.includes('/') ? f.split('/').slice(0, f.startsWith('js/figures/') ? 2 : 1).join('/') + '/' : f;
        areas.add(area);
      }
      for (const area of areas) {
        externalAreaCounts.set(area, (externalAreaCounts.get(area) || 0) + 1);
      }
      if (samples.length < 10) {
        samples.push({ hash: c.hash.slice(0, 8), subject: c.subject, topics: [...topicSlugsInCommit].sort(), externalCount: external.length });
      }
    }
  }

  const topExternalAreas = [...externalAreaCounts.entries()]
    .sort((a, b) => b[1] - a[1] || a[0].localeCompare(b[0]))
    .map(([area, count]) => ({ area, count, pct: topicCommits ? Math.round((count / topicCommits) * 1000) / 10 : 0 }));

  return {
    topicCommits,
    coupledCommits,
    isolatedCommits: topicCommits - coupledCommits,
    coupledPct: topicCommits ? Math.round((coupledCommits / topicCommits) * 1000) / 10 : 0,
    topExternalAreas,
    samples,
  };
}

/**
 * Render a concise, reviewer-ready Markdown report.
 */
export function formatMarkdown(summary, { rangeLabel = '', previewBase = '', figureTestsByModule = new Map() } = {}) {
  const lines = [];
  lines.push(`## PR review summary${rangeLabel ? ` (\`${rangeLabel}\`)` : ''}`);
  lines.push('');

  const authoredTopics = summary.topicDiffs.filter((t) => t.authored);
  const regenTopics = summary.topicDiffs.filter((t) => !t.authored);
  const authoredStories = summary.storyDiffs.filter((s) => s.authored);
  const regenStories = summary.storyDiffs.filter((s) => !s.authored);

  lines.push(
    `- **Changed files:** ${summary.totalFiles} ` +
    `(${authoredTopics.length} authored topic(s), ${regenTopics.length} regenerated-only topic(s), ` +
    `${authoredStories.length} authored story(ies), ${summary.buckets.figures.length} figure module(s), ` +
    `${summary.buckets.widgets.length} widget file(s), ${summary.buckets.sharedShell.length} shared shell/CSS/JS file(s))`,
  );
  lines.push('');

  if (authoredTopics.length) {
    lines.push('### Authored topic changes');
    for (const t of authoredTopics) {
      const anchors = t.sections
        .filter((s) => s.authored)
        .map((s) => `\`#${s.id}\` (${s.status})`);
      const widgets = t.changedWidgets.map((w) => `\`${w.widgetId}\`${w.figure ? ` [${w.figure}]` : w.slug ? ` [${w.slug}]` : ''} (${w.status})`);
      lines.push(`- **${t.slug}** (${t.status}) — ${t.title}`);
      if (anchors.length) lines.push(`  - Anchors: ${anchors.join(', ')}`);
      if (widgets.length) lines.push(`  - Widgets: ${widgets.join(', ')}`);
      if (t.changedQuizzes.length) {
        lines.push(`  - Quiz slots: ${t.changedQuizzes.map((q) => `\`${q.concept}\` (${q.status})`).join(', ')}`);
      }
    }
    lines.push('');
  }

  if (regenTopics.length) {
    lines.push(`### Regenerated-only topic files (${regenTopics.length})`);
    lines.push(`Backlink/callback/auto-inline-link churn only (zero authored diff): ${regenTopics.map((t) => `\`${t.slug}\``).join(', ')}`);
    lines.push('');
  }

  if (authoredStories.length) {
    lines.push('### Authored story changes');
    for (const s of authoredStories) {
      const anchors = s.sections.filter((sec) => sec.authored).map((sec) => `\`#${sec.id}\` (${sec.status})`);
      const widgets = s.changedWidgets.map((w) => `\`${w.widgetId}\`${w.figure ? ` [${w.figure}]` : ''} (${w.status})`);
      lines.push(`- **stories/${s.slug}.html** (${s.status}) — ${s.title}`);
      if (anchors.length) lines.push(`  - Anchors: ${anchors.join(', ')}`);
      if (widgets.length) lines.push(`  - Widgets: ${widgets.join(', ')}`);
    }
    lines.push('');
  }

  if (regenStories.length) {
    lines.push(`### Regenerated-only story files (${regenStories.length})`);
    lines.push(regenStories.map((s) => `\`stories/${s.slug}.json\``).join(', '));
    lines.push('');
  }

  if (summary.quizDiffs.length || summary.conceptDiffs.length) {
    lines.push('### Concepts & quiz banks');
    for (const c of summary.conceptDiffs) {
      lines.push(`- \`concepts/${c.slug}.json\`: ${c.changes.map((x) => `\`${x.id}\` (${x.status})`).join(', ')}`);
    }
    for (const q of summary.quizDiffs) {
      lines.push(`- \`quizzes/${q.slug}.json\`: ${q.changes.map((x) => `\`${x.id}\` (${x.status})`).join(', ')}`);
    }
    lines.push('');
  }

  if (summary.buckets.figures.length || summary.buckets.widgets.length || summary.buckets.sharedShell.length) {
    lines.push('### Shared components & figures');
    if (summary.buckets.figures.length) lines.push(`- Figure modules: ${summary.buckets.figures.map((f) => `\`${f}\``).join(', ')}`);
    if (summary.buckets.widgets.length) {
      const bySlug = new Map();
      for (const f of summary.buckets.widgets) {
        const slug = f.split('/')[1] || f;
        bySlug.set(slug, (bySlug.get(slug) || 0) + 1);
      }
      const rendered = [...bySlug.entries()]
        .map(([slug, n]) => `\`widgets/${slug}/\` (${n} ${n === 1 ? 'file' : 'files'})`)
        .join(', ');
      lines.push(`- Widget registry (${bySlug.size} slug(s), ${summary.buckets.widgets.length} file(s)): ${rendered}`);
    }
    if (summary.buckets.sharedShell.length) lines.push(`- Shared shell / CSS / JS / app: ${summary.buckets.sharedShell.map((f) => `\`${f}\``).join(', ')}`);
    const indirect = summary.affectedInstances || [];
    if (indirect.length) {
      const pages = [...new Set(indirect.map((i) => (i.kind === 'story' ? `stories/${i.slug}.html` : `${i.slug}.html`)))].sort();
      lines.push(`- Affected pages via changed figures/widgets (${pages.length}): ${pages.slice(0, 15).map((p) => `\`${p}\``).join(', ')}${pages.length > 15 ? ` (+${pages.length - 15} more)` : ''}`);
    }
    lines.push('');
  }

  const reviewItems = manualReviewPaths(summary, { previewBase });
  if (reviewItems.length) {
    lines.push('### Manual review paths');
    for (const item of reviewItems) {
      const via = item.via ? ` via \`${item.via}\`` : '';
      lines.push(`- **\`${item.widgetId}\`** (${item.status}${via}) — preview \`${item.previewUrl}\``);
      for (const step of item.steps) lines.push(`  - [ ] ${step}`);
    }
    lines.push('');
  }

  const checks = affectedChecks(summary, { figureTestsByModule });
  lines.push('### Suggested verification');
  if (checks.fast.length) {
    lines.push('Fast affected-page checks:');
    lines.push('```bash');
    for (const cmd of checks.fast) lines.push(cmd);
    lines.push('```');
  }
  for (const note of checks.notes) lines.push(`- ${note}`);
  lines.push(`- Full CI safety net: \`${checks.safetyNet}\``);

  return lines.join('\n') + '\n';
}
