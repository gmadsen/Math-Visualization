#!/usr/bin/env node
// ABOUTME: Unit and git-fixture tests for scripts/lib/pr-review-summary.mjs and scripts/pr-review-summary.mjs (#637):
// ABOUTME: verifies authored vs regenerated-only diff detection, anchor/widget/quiz extraction, affected checks,
// ABOUTME: manual review paths, topic-coupling metrics, and end-to-end CLI execution.

import assert from 'node:assert/strict';
import { execFileSync } from 'node:child_process';
import { mkdtempSync, mkdirSync, rmSync, writeFileSync } from 'node:fs';
import { tmpdir } from 'node:os';
import { dirname, join, resolve } from 'node:path';
import { test } from 'node:test';
import { fileURLToPath } from 'node:url';
import {
  affectedChecks,
  analyzeTopicCoupling,
  classifyChangedFiles,
  diffConceptFile,
  diffQuizBank,
  diffStoryDoc,
  diffTopicDoc,
  formatMarkdown,
  manualReviewPaths,
  stripGeneratedMarkup,
} from './lib/pr-review-summary.mjs';

const repoRoot = resolve(dirname(fileURLToPath(import.meta.url)), '..');
const cliPath = join(repoRoot, 'scripts', 'pr-review-summary.mjs');

test('stripGeneratedMarkup removes fenced asides and unwraps auto-inline-links while keeping authored prose', () => {
  const before = '<p>A group acts on a set.</p>';
  const after = [
    '<p>A <a href="./groups.html#def" data-auto-inline-link="1" data-concept-id="grp">group</a> acts on a set.</p>',
    '<!-- callback-auto-begin -->\n<aside class="callback"><p>See also</p></aside>\n<!-- callback-auto-end -->',
    '<!-- backlinks-auto-begin -->\n<aside class="related"><p>Used in</p></aside>\n<!-- backlinks-auto-end -->',
  ].join('\n');
  assert.equal(stripGeneratedMarkup(before), stripGeneratedMarkup(after));
});

test('diffTopicDoc distinguishes regenerated-only churn from authored edits, extracting anchors, widgets, and quizzes', () => {
  const baseDoc = {
    topic: 'sample',
    title: 'Sample topic',
    sections: [
      {
        id: 'sec-1',
        blocks: [
          { type: 'raw', html: '<h2>First section</h2><p>Original text.</p>' },
          { type: 'widget', slug: 'static-figure', params: { widgetId: 'w-one', figure: 'linear-plane' } },
          { type: 'quiz', concept: 'c-one' },
        ],
      },
    ],
  };

  // Pure backlink + auto-inline-link regeneration should classify as authored: false
  const regenDoc = structuredClone(baseDoc);
  regenDoc.sections[0].blocks[0].html =
    '<h2>First section</h2><p>Original <a href="./foo.html" data-auto-inline-link="1">text</a>.</p>'
    + '\n<!-- backlinks-auto-begin --><aside class="related">Used in X</aside><!-- backlinks-auto-end -->';
  const regenDiff = diffTopicDoc('sample', baseDoc, regenDoc);
  assert.equal(regenDiff.authored, false);
  assert.equal(regenDiff.sections[0].authored, false);
  assert.equal(regenDiff.changedWidgets.length, 0);

  // Authored edit modifying widget and adding a second section
  const authoredDoc = structuredClone(baseDoc);
  authoredDoc.sections[0].blocks[1].params.mode = 'map';
  authoredDoc.sections.push({
    id: 'sec-2',
    blocks: [
      { type: 'raw', html: '<h2>Second section</h2><p>New proof.</p>' },
      { type: 'widget', slug: 'button-stepper', params: { widgetId: 'w-two' } },
      { type: 'quiz', concept: 'c-two' },
    ],
  });
  const authoredDiff = diffTopicDoc('sample', baseDoc, authoredDoc);
  assert.equal(authoredDiff.authored, true);
  assert.deepEqual(
    authoredDiff.sections.map((s) => [s.id, s.status, s.authored]),
    [['sec-1', 'modified', true], ['sec-2', 'added', true]],
  );
  assert.deepEqual(
    authoredDiff.changedWidgets.map((w) => [w.widgetId, w.figure, w.status]),
    [['w-one', 'linear-plane', 'modified'], ['w-two', null, 'added']],
  );
  assert.deepEqual(authoredDiff.changedQuizzes, [{ concept: 'c-two', sectionId: 'sec-2', status: 'added' }]);
});

test('diffStoryDoc, diffQuizBank, and diffConceptFile track added/modified items accurately', () => {
  const sBefore = { slug: 'bsd', title: 'BSD', sections: [{ id: 's1', heading: 'Intro', blocks: [{ type: 'raw', html: '<p>Hi</p>' }] }] };
  const sAfter = {
    slug: 'bsd',
    title: 'BSD',
    sections: [{
      id: 's1',
      heading: 'Intro',
      blocks: [
        { type: 'raw', html: '<p>Hi updated</p>' },
        { type: 'widget', slug: 'static-figure', params: { widgetId: 'w-bsd', figure: 'dml-coins' } },
      ],
    }],
  };
  const sd = diffStoryDoc('bsd', sBefore, sAfter);
  assert.equal(sd.authored, true);
  assert.equal(sd.changedWidgets.length, 1);
  assert.equal(sd.changedWidgets[0].figure, 'dml-coins');

  const qd = diffQuizBank(
    'sample',
    { topic: 'sample', quizzes: { c1: { v1: [] } } },
    { topic: 'sample', quizzes: { c1: { v1: [{ q: 'x' }] }, c2: { v1: [] } } },
  );
  assert.deepEqual(qd.changes, [{ id: 'c1', status: 'modified' }, { id: 'c2', status: 'added' }]);

  const cd = diffConceptFile('sample', { concepts: [{ id: 'c1', anchor: 'a1' }] }, { concepts: [{ id: 'c1', anchor: 'a1' }, { id: 'c2', anchor: 'a2' }] });
  assert.deepEqual(cd.changes, [{ id: 'c2', status: 'added', anchor: 'a2' }]);
});

test('classifyChangedFiles, affectedChecks, manualReviewPaths, and formatMarkdown produce scoped commands and checklists', () => {
  const buckets = classifyChangedFiles([
    'content/fourier.json',
    'content/backlink-only.json',
    'js/figures/fourier-harmonics.mjs',
    'widgets/static-figure/index.mjs',
    'css/topic.css',
  ]);
  assert.deepEqual(buckets.topics, ['content/backlink-only.json', 'content/fourier.json']);
  assert.deepEqual(buckets.figures, ['js/figures/fourier-harmonics.mjs']);
  assert.deepEqual(buckets.widgets, ['widgets/static-figure/index.mjs']);
  assert.deepEqual(buckets.sharedShell, ['css/topic.css']);

  const summary = {
    totalFiles: 5,
    buckets,
    topicDiffs: [
      {
        slug: 'fourier',
        kind: 'topic',
        status: 'modified',
        authored: true,
        title: 'Fourier',
        sections: [{ id: 'harmonics', title: 'Harmonics', status: 'modified', authored: true }],
        changedWidgets: [{ widgetId: 'w-ha-series', slug: 'static-figure', figure: 'fourier-harmonics', sectionId: 'harmonics', status: 'modified' }],
        changedQuizzes: [],
      },
      {
        slug: 'backlink-only',
        kind: 'topic',
        status: 'modified',
        authored: false,
        title: 'Backlink only',
        sections: [{ id: 's1', title: 'S1', status: 'modified', authored: false }],
        changedWidgets: [],
        changedQuizzes: [],
      },
    ],
    storyDiffs: [],
    quizDiffs: [],
    conceptDiffs: [],
  };

  const figureTestsByModule = new Map([['js/figures/fourier-harmonics.mjs', ['test-fourier-harmonics.mjs']]]);
  const checks = affectedChecks(summary, { figureTestsByModule });
  assert.ok(checks.fast.includes('node scripts/test-topic-jsdom.mjs --only fourier'), 'excludes regenerated-only topic');
  assert.ok(checks.fast.includes('node scripts/test-fourier-harmonics.mjs'), 'maps figure module to its unit test');
  assert.ok(checks.notes.some((n) => n.includes('visual-snapshot.mjs')), 'flags visual snapshot for shared CSS');

  const paths = manualReviewPaths(summary, { previewBase: 'http://127.0.0.1:8000' });
  assert.equal(paths.length, 1);
  assert.equal(paths[0].previewUrl, 'http://127.0.0.1:8000/fourier.html#harmonics');

  const md = formatMarkdown(summary, { rangeLabel: 'main...HEAD', previewBase: 'http://127.0.0.1:8000', figureTestsByModule });
  assert.match(md, /### Authored topic changes/);
  assert.match(md, /### Regenerated-only topic files \(1\)/);
  assert.match(md, /`backlink-only`/);
  assert.match(md, /### Manual review paths/);
  assert.match(md, /http:\/\/127\.0\.0\.1:8000\/fourier\.html#harmonics/);
});

test('analyzeTopicCoupling measures isolated vs externally-coupled topic commits', () => {
  const report = analyzeTopicCoupling([
    { hash: 'aaaaaaaa', subject: 'pure topic edit', files: ['content/a.json', 'quizzes/a.json', 'concepts/a.json'] },
    { hash: 'bbbbbbbb', subject: 'topic + figure + plan', files: ['content/b.json', 'js/figures/b.mjs', 'PLAN.md'] },
    { hash: 'cccccccc', subject: 'non-topic commit', files: ['scripts/rebuild.mjs'] },
  ]);
  assert.equal(report.topicCommits, 2);
  assert.equal(report.isolatedCommits, 1);
  assert.equal(report.coupledCommits, 1);
  assert.equal(report.coupledPct, 50);
  assert.equal(report.topExternalAreas[0].area, 'js/figures/');
});

test('CLI summarizes a git fixture repo accurately in both JSON and Markdown modes', () => {
  const root = mkdtempSync(join(tmpdir(), 'mvnb-pr-summary-'));
  try {
    const runGit = (args) => execFileSync('git', args, { cwd: root, encoding: 'utf8', stdio: ['ignore', 'pipe', 'pipe'] });
    runGit(['init']);
    runGit(['config', 'user.email', 'test@example.test']);
    runGit(['config', 'user.name', 'Test']);

    mkdirSync(join(root, 'content'), { recursive: true });
    mkdirSync(join(root, 'quizzes'), { recursive: true });
    const topicA = {
      topic: 'alpha',
      title: 'Alpha',
      sections: [{ id: 's1', blocks: [{ type: 'raw', html: '<h2>One</h2><p>Alpha body.</p>' }] }],
    };
    const topicB = {
      topic: 'beta',
      title: 'Beta',
      sections: [{ id: 's1', blocks: [{ type: 'raw', html: '<h2>One</h2><p>Beta body.</p>' }] }],
    };
    writeFileSync(join(root, 'content', 'alpha.json'), JSON.stringify(topicA, null, 2));
    writeFileSync(join(root, 'content', 'beta.json'), JSON.stringify(topicB, null, 2));
    writeFileSync(join(root, 'quizzes', 'alpha.json'), JSON.stringify({ concepts: { c1: { v1: [] } } }, null, 2));
    runGit(['add', '-A']);
    runGit(['commit', '-m', 'init']);

    // Commit 2: authored edit on alpha (adds widget) + regenerated-only backlink on beta
    topicA.sections[0].blocks.push({ type: 'widget', slug: 'static-figure', params: { widgetId: 'w-alpha', figure: 'alpha-fig' } });
    topicB.sections[0].blocks[0].html += '\n<!-- backlinks-auto-begin --><aside class="related">Alpha</aside><!-- backlinks-auto-end -->';
    writeFileSync(join(root, 'content', 'alpha.json'), JSON.stringify(topicA, null, 2));
    writeFileSync(join(root, 'content', 'beta.json'), JSON.stringify(topicB, null, 2));
    writeFileSync(join(root, 'quizzes', 'alpha.json'), JSON.stringify({ concepts: { c1: { v1: [{ q: 'New?' }] } } }, null, 2));
    runGit(['add', '-A']);
    runGit(['commit', '-m', 'update alpha']);

    const jsonOut = execFileSync(process.execPath, [cliPath, '--base', 'HEAD~1', '--head', 'HEAD', '--json'], {
      env: { ...process.env, MV_REPO_ROOT: root },
      encoding: 'utf8',
    });
    const parsed = JSON.parse(jsonOut);
    assert.equal(parsed.totalFiles, 3);
    assert.equal(parsed.topicDiffs.find((t) => t.slug === 'alpha').authored, true);
    assert.equal(parsed.topicDiffs.find((t) => t.slug === 'beta').authored, false);
    assert.equal(parsed.reviewPaths.length, 1);
    assert.equal(parsed.reviewPaths[0].widgetId, 'w-alpha');
    assert.ok(parsed.checks.fast.includes('node scripts/test-topic-jsdom.mjs --only alpha'));

    const mdOut = execFileSync(process.execPath, [cliPath, '--base', 'HEAD~1', '--head', 'HEAD'], {
      env: { ...process.env, MV_REPO_ROOT: root },
      encoding: 'utf8',
    });
    assert.match(mdOut, /## PR review summary/);
    assert.match(mdOut, /w-alpha/);
    assert.match(mdOut, /Regenerated-only topic files \(1\)/);

    // Commit 3: standalone fenced raw block inserted by upsertFencedBlock (regenerated-only!)
    topicB.sections[0].blocks.push({
      type: 'raw',
      html: '<!-- backlinks-auto-begin -->\n<aside class="related">Used in Alpha</aside>\n<!-- backlinks-auto-end -->',
    });
    writeFileSync(join(root, 'content', 'beta.json'), JSON.stringify(topicB, null, 2));
    runGit(['add', '-A']);
    runGit(['commit', '-m', 'add standalone backlinks raw block']);

    const standaloneRes = JSON.parse(execFileSync(process.execPath, [cliPath, '--base', 'HEAD~1', '--head', 'HEAD', '--json'], {
      env: { ...process.env, MV_REPO_ROOT: root },
      encoding: 'utf8',
    }));
    assert.equal(standaloneRes.topicDiffs.find((t) => t.slug === 'beta').authored, false,
      'standalone generated-only raw block must not be classified as authored');
    assert.equal(standaloneRes.topicDiffs.find((t) => t.slug === 'beta').sections[0].authored, false);

    // Commit 4: figure-only change (no content/*.json edited) resolves back to hosting topic & widget review path
    mkdirSync(join(root, 'js', 'figures'), { recursive: true });
    mkdirSync(join(root, 'widgets', 'alpha-fig'), { recursive: true });
    writeFileSync(join(root, 'js', 'figures', 'alpha-fig-scene.mjs'), 'export const x = 1;\n');
    writeFileSync(join(root, 'js', 'figures', 'alpha-fig.mjs'), "import { x } from './alpha-fig-scene.mjs';\nexport { x };\n");
    writeFileSync(join(root, 'widgets', 'alpha-fig', 'index.mjs'), "import '../../js/figures/alpha-fig-scene.mjs';\nexport const renderMarkup = () => '<div data-figure=\"alpha-fig\"></div>';\n");
    runGit(['add', '-A']);
    runGit(['commit', '-m', 'add figure module']);

    writeFileSync(join(root, 'js', 'figures', 'alpha-fig-scene.mjs'), 'export const x = 2;\n');
    runGit(['add', '-A']);
    runGit(['commit', '-m', 'tweak figure scene only']);

    const figOnlyRes = JSON.parse(execFileSync(process.execPath, [cliPath, '--base', 'HEAD~1', '--head', 'HEAD', '--json'], {
      env: { ...process.env, MV_REPO_ROOT: root },
      encoding: 'utf8',
    }));
    assert.equal(figOnlyRes.topicDiffs.length, 0);
    assert.equal(figOnlyRes.affectedInstances.length, 1);
    assert.equal(figOnlyRes.affectedInstances[0].slug, 'alpha');
    assert.equal(figOnlyRes.affectedInstances[0].widgetId, 'w-alpha');
    assert.ok(figOnlyRes.checks.fast.includes('node scripts/test-browser-smoke.mjs --only alpha'),
      'figure-only change must emit page-level smoke test for hosting topic');
    assert.equal(figOnlyRes.reviewPaths.length, 1);
    assert.equal(figOnlyRes.reviewPaths[0].previewUrl, './alpha.html#s1');

    // Uncommitted edit removing the widget must NOT affect the committed-range summary for HEAD~1..HEAD.
    const strippedAlpha = structuredClone(topicA);
    strippedAlpha.sections[0].blocks = [strippedAlpha.sections[0].blocks[0]];
    writeFileSync(join(root, 'content', 'alpha.json'), JSON.stringify(strippedAlpha, null, 2));
    const pinnedRes = JSON.parse(execFileSync(process.execPath, [cliPath, '--base', 'HEAD~1', '--head', 'HEAD', '--json'], {
      env: { ...process.env, MV_REPO_ROOT: root },
      encoding: 'utf8',
    }));
    assert.equal(pinnedRes.affectedInstances.length, 1, 'committed-range affectedInstances must read from --head revision, not dirty working tree');
    // Restore alpha.json for Commit 5
    writeFileSync(join(root, 'content', 'alpha.json'), JSON.stringify(topicA, null, 2));

    // Commit 5: quiz-only edit emits page-level verification commands for the hosting topic.
    writeFileSync(join(root, 'quizzes', 'alpha.json'), JSON.stringify({ topic: 'alpha', quizzes: { c1: { v1: [{ q: 'Updated?' }] } } }, null, 2));
    runGit(['add', '-A']);
    runGit(['commit', '-m', 'update alpha quiz only']);
    const quizOnlyRes = JSON.parse(execFileSync(process.execPath, [cliPath, '--base', 'HEAD~1', '--head', 'HEAD', '--json'], {
      env: { ...process.env, MV_REPO_ROOT: root },
      encoding: 'utf8',
    }));
    assert.equal(quizOnlyRes.topicDiffs.length, 0);
    assert.ok(quizOnlyRes.checks.fast.includes('node scripts/test-topic-jsdom.mjs --only alpha'),
      'quiz-only change must emit test-topic-jsdom for hosting topic');
    assert.ok(quizOnlyRes.checks.fast.includes('node scripts/test-browser-smoke.mjs --only alpha'),
      'quiz-only change must emit test-browser-smoke for hosting topic');
    assert.ok(quizOnlyRes.checks.fast.includes('node scripts/validate-quiz-references.mjs'),
      'quiz-only change must include validate-quiz-references.mjs');

    // Commit 6: widgets/_shared helper change resolves to consuming renderer & flags visual snapshot.
    mkdirSync(join(root, 'widgets', '_shared'), { recursive: true });
    mkdirSync(join(root, 'widgets', 'static-figure'), { recursive: true });
    writeFileSync(join(root, 'widgets', '_shared', 'static-figure.mjs'), 'export const v = 1;\n');
    writeFileSync(join(root, 'widgets', 'static-figure', 'index.mjs'), "import { v } from '../_shared/static-figure.mjs';\nexport const renderMarkup = () => String(v);\n");
    runGit(['add', '-A']);
    runGit(['commit', '-m', 'add shared widget helper']);

    writeFileSync(join(root, 'widgets', '_shared', 'static-figure.mjs'), 'export const v = 2;\n');
    runGit(['add', '-A']);
    runGit(['commit', '-m', 'tweak shared widget helper only']);
    const sharedRes = JSON.parse(execFileSync(process.execPath, [cliPath, '--base', 'HEAD~1', '--head', 'HEAD', '--json'], {
      env: { ...process.env, MV_REPO_ROOT: root },
      encoding: 'utf8',
    }));
    assert.equal(sharedRes.affectedInstances.length, 1, 'widgets/_shared change must resolve to consuming widget instance');
    assert.equal(sharedRes.affectedInstances[0].slug, 'alpha');
    assert.ok(sharedRes.checks.fast.includes('node scripts/test-browser-smoke.mjs --only alpha'));
    assert.ok(sharedRes.checks.notes.some((n) => n.includes('visual-snapshot.mjs')),
      'widgets/_shared change must recommend corpus visual snapshots');

    // Commit 7: deleted topic is reported in topicDiffs but excluded from runnable --only commands.
    rmSync(join(root, 'content', 'beta.json'));
    runGit(['add', '-A']);
    runGit(['commit', '-m', 'remove beta topic']);
    const removedRes = JSON.parse(execFileSync(process.execPath, [cliPath, '--base', 'HEAD~1', '--head', 'HEAD', '--json'], {
      env: { ...process.env, MV_REPO_ROOT: root },
      encoding: 'utf8',
    }));
    assert.equal(removedRes.topicDiffs.find((t) => t.slug === 'beta').status, 'removed');
    assert.ok(!removedRes.checks.fast.some((cmd) => cmd.includes('beta')),
      'deleted topic must not be passed to --only browser/jsdom commands');
  } finally {
    rmSync(root, { recursive: true, force: true });
  }
});
