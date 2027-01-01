#!/usr/bin/env node
// ABOUTME: Unit and corpus tests for widgets/representations.json and scripts/lib/representation-manifest.mjs (#637 item 7):
// ABOUTME: verifies live ID/count derivation (registered vs. used slugs) and rejection of broken manifest entries.

import assert from 'node:assert/strict';
import { mkdtempSync, mkdirSync, rmSync, writeFileSync } from 'node:fs';
import { tmpdir } from 'node:os';
import { dirname, join, resolve } from 'node:path';
import { fileURLToPath } from 'node:url';
import { test } from 'node:test';
import {
  deriveWidgetInventory,
  formatRepresentationMarkdown,
  validateRepresentationManifest,
} from './lib/representation-manifest.mjs';

const repoRoot = resolve(dirname(fileURLToPath(import.meta.url)), '..');

test('real widgets/representations.json passes validation and derives live corpus counts accurately', () => {
  const report = validateRepresentationManifest(repoRoot);
  assert.deepEqual(report.errors, [], report.errors.join('\n'));
  assert.ok(report.entries.length >= 10, `expected >= 10 manifest entries, saw ${report.entries.length}`);
  for (const e of report.entries) {
    assert.ok(e.derivedSlug, `${e.topic}/${e.widgetId}: missing derivedSlug`);
    assert.ok(e.derivedConceptTitle, `${e.topic}/${e.concept}: missing derivedConceptTitle`);
  }

  const inv = report.inventory;
  assert.equal(inv.usedSlugCount, inv.singleUseSlugCount + inv.multiUseSlugCount);
  assert.equal(inv.registeredCount, inv.usedSlugCount - inv.unregisteredUsedSlugs.length + inv.registeredUnusedCount);
  assert.ok(inv.totalInstances > 1000);
  assert.deepEqual(inv.unregisteredUsedSlugs, []);

  const md = formatRepresentationMarkdown(report);
  assert.match(md, /# Representation Manifest & Live Widget Inventory/);
  assert.match(md, /`linear-algebra` \| `w-map` \| `linear-plane`/);
});

test('deriveWidgetInventory cleanly separates registered-unused modules from used slugs', () => {
  const dir = mkdtempSync(join(tmpdir(), 'mv-rep-inv-'));
  try {
    const write = (rel, content) => {
      const full = join(dir, rel);
      mkdirSync(dirname(full), { recursive: true });
      writeFileSync(full, content, 'utf8');
    };
    write('widgets/used-once/schema.json', '{}');
    write('widgets/used-twice/schema.json', '{}');
    write('widgets/registered-unused/schema.json', '{}');
    write('content/alpha.json', JSON.stringify({
      sections: [{
        id: 's1',
        blocks: [
          { type: 'widget', slug: 'used-once', params: { widgetId: 'w-1', bodyScript: 'console.log(1)' } },
          { type: 'widget', slug: 'used-twice', params: { widgetId: 'w-2' } },
          { type: 'widget', slug: 'used-twice', params: { widgetId: 'w-3' } },
        ],
      }],
    }));
    const inv = deriveWidgetInventory(dir);
    assert.equal(inv.registeredCount, 3);
    assert.equal(inv.usedSlugCount, 2);
    assert.equal(inv.registeredUnusedCount, 1);
    assert.deepEqual(inv.registeredUnusedSlugs, ['registered-unused']);
    assert.equal(inv.singleUseSlugCount, 1);
    assert.equal(inv.multiUseSlugCount, 1);
    assert.equal(inv.totalInstances, 3);
    assert.equal(inv.truthyBodyScriptOrMarkup, 1);
  } finally {
    rmSync(dir, { recursive: true, force: true });
  }
});

test('validateRepresentationManifest rejects unknown widgetId, unknown concept, bad representationKind, duplicate entries, and missing checks', () => {
  const dir = mkdtempSync(join(tmpdir(), 'mv-rep-bad-'));
  try {
    const write = (rel, content) => {
      const full = join(dir, rel);
      mkdirSync(dirname(full), { recursive: true });
      writeFileSync(full, content, 'utf8');
    };
    write('widgets/demo/schema.json', '{}');
    write('content/alpha.json', JSON.stringify({
      sections: [{ id: 's1', blocks: [{ type: 'widget', slug: 'demo', params: { widgetId: 'w-ok' } }] }],
    }));
    write('concepts/alpha.json', JSON.stringify({
      topic: 'alpha',
      concepts: [{ id: 'c-ok', title: 'OK', anchor: 's1', prereqs: [] }],
    }));
    write('scripts/test-ok.mjs', '// ok\n');
    write('widgets/representations.json', JSON.stringify({
      version: 1,
      entries: [
        {
          topic: 'alpha',
          widgetId: 'w-ok',
          concept: 'c-ok',
          learningGoal: 'Goal',
          representationKind: 'plot-frame',
          expectedDecision: 'Decision',
          invariant: 'Invariant',
          independentCheck: 'scripts/test-ok.mjs',
        },
        {
          topic: 'alpha',
          widgetId: 'w-ok',
          concept: 'c-missing',
          learningGoal: 'Goal',
          representationKind: 'not-a-kind',
          expectedDecision: 'Decision',
          invariant: 'Invariant',
          independentCheck: 'scripts/does-not-exist.mjs',
        },
        {
          topic: 'alpha',
          widgetId: 'w-missing',
          concept: 'c-ok',
          learningGoal: 'Goal',
          representationKind: 'cell-board',
          expectedDecision: 'Decision',
          invariant: 'Invariant',
          independentCheck: '../outside.mjs',
        },
      ],
    }));

    const res = validateRepresentationManifest(dir);
    const joined = res.errors.join('\n');
    assert.match(joined, /duplicate entry for alpha#w-ok/);
    assert.match(joined, /unknown representationKind "not-a-kind"/);
    assert.match(joined, /concept "c-missing" not found/);
    assert.match(joined, /independentCheck "scripts\/does-not-exist\.mjs" does not exist/);
    assert.match(joined, /widgetId "w-missing" not found/);
    assert.match(joined, /must be a relative path under scripts\//);
  } finally {
    rmSync(dir, { recursive: true, force: true });
  }
});
