#!/usr/bin/env node
// ABOUTME: Unit test for maths-check.mjs against throwaway git repositories: a page's status read from commit trailers
// ABOUTME: and branches, and that of two clones claiming one page only the first succeeds.

import test from 'node:test';
import assert from 'node:assert/strict';
import { execFileSync } from 'node:child_process';
import { mkdtempSync, mkdirSync, rmSync, writeFileSync } from 'node:fs';
import { tmpdir } from 'node:os';
import { join } from 'node:path';
import { claim, status } from './maths-check.mjs';

// Git hooks (and a rebase) export GIT_DIR and friends, which would point these commands at the real repository.
for (const k of Object.keys(process.env)) if (k.startsWith('GIT_')) delete process.env[k];

const git = (cwd, ...args) => execFileSync('git', ['-c', 'core.hooksPath=/dev/null', ...args], { cwd, encoding: 'utf8', stdio: ['ignore', 'pipe', 'pipe'] }).trim();

// A bare remote and two clones of it, as two sessions on one notebook have.
function setup(t) {
  const dir = mkdtempSync(join(tmpdir(), 'maths-check-'));
  t.after(() => rmSync(dir, { recursive: true, force: true }));
  git(dir, 'init', '-q', '--bare', '-b', 'main', 'remote.git');
  const clone = (name) => {
    git(dir, 'clone', '-q', join(dir, 'remote.git'), name);
    const c = join(dir, name);
    git(c, 'config', 'user.name', 'Tester');
    git(c, 'config', 'user.email', 'tester@example.com');
    return c;
  };
  const a = clone('a');
  git(a, 'checkout', '-q', '-B', 'main');
  for (const d of ['content', 'quizzes', 'concepts']) mkdirSync(join(a, d));
  for (const s of ['algebra', 'topology', 'logic']) edit(a, `content/${s}.json`, '{}');
  commit(a, 'Three pages');
  return { a, b: clone('b') };
}
function edit(repo, file, text) { writeFileSync(join(repo, file), text); }
function commit(repo, message) {
  git(repo, 'add', '-A');
  git(repo, 'commit', '-q', '--allow-empty', '-m', message);
  git(repo, 'push', '-q', 'origin', 'HEAD:main');
}
const CHECKED = (s) => `Check ${s}\n\nBody.\n\nMaths-checked: ${s}\nCo-Authored-By: Someone <someone@example.com>`;
const stateOf = (repo, slug) => status(repo).pages.find((p) => p.slug === slug);

test('a page is unchecked until a commit on main says otherwise', (t) => {
  const { a } = setup(t);
  assert.deepEqual(status(a).pages.map((p) => [p.slug, p.state]), [['algebra', 'unchecked'], ['logic', 'unchecked'], ['topology', 'unchecked']]);
  edit(a, 'content/algebra.json', '{"v":1}');
  commit(a, CHECKED('algebra'));
  assert.equal(stateOf(a, 'algebra').state, 'checked');
  assert.match(stateOf(a, 'algebra').date, /^\d{4}-\d\d-\d\d$/);
  assert.equal(stateOf(a, 'logic').state, 'unchecked');
});

test('an edit to the page, its quiz or its concepts after the check shows as changed; checking again clears it', (t) => {
  const { a } = setup(t);
  commit(a, CHECKED('algebra'));
  edit(a, 'content/logic.json', '{"v":1}');
  commit(a, 'Another page');
  assert.equal(stateOf(a, 'algebra').state, 'checked');
  edit(a, 'quizzes/algebra.json', '{"v":2}');
  commit(a, 'Reword a quiz');
  assert.equal(stateOf(a, 'algebra').state, 'changed');
  assert.deepEqual(stateOf(a, 'algebra').since.map((c) => c.subject), ['Reword a quiz']);
  commit(a, CHECKED('algebra'));
  assert.equal(stateOf(a, 'algebra').state, 'checked');
});

test('a later commit that changes only generated links and asides leaves a page checked', (t) => {
  const { a } = setup(t);
  const page = (sentence, blurb, used) => JSON.stringify({ html: `<p>${sentence} <a href="./logic.html#x" data-auto-inline-link="1" data-blurb="${blurb}">logic</a></p><!-- backlinks-auto-begin --><p>${used}</p><!-- backlinks-auto-end -->` }, null, 2);
  edit(a, 'content/algebra.json', page('True.', 'when $a > b$', 'one'));
  commit(a, CHECKED('algebra'));
  edit(a, 'content/algebra.json', page('True.', 'reworded', 'two'));
  commit(a, 'A blurb elsewhere');
  assert.equal(stateOf(a, 'algebra').state, 'checked');
  edit(a, 'content/algebra.json', JSON.stringify({ html: '<p>True. logic</p>' }, null, 2));
  commit(a, 'The link is gone');
  assert.equal(stateOf(a, 'algebra').state, 'checked');
  edit(a, 'content/algebra.json', page('False.', 'reworded', 'two'));
  commit(a, 'A new sentence');
  assert.deepEqual(stateOf(a, 'algebra').since.map((c) => c.subject), ['A new sentence']);
});

test('a story that moved to stories/ leaves the pages that link to it checked', (t) => {
  const { a } = setup(t);
  edit(a, 'content/algebra.json', '{"html":"<a href=\\"./capstone-bsd-story.html#s\\">story</a>"}');
  commit(a, CHECKED('algebra'));
  edit(a, 'content/algebra.json', '{"html":"<a href=\\"./stories/bsd.html#s\\">story</a>"}');
  commit(a, 'Move the stories');
  assert.equal(stateOf(a, 'algebra').state, 'checked');
});

test('a trailer naming no page is reported', (t) => {
  const { a } = setup(t);
  commit(a, CHECKED('algebre'));
  assert.deepEqual(status(a).unknown, ['algebre']);
});

test('of two sessions claiming a page only the first gets it, and both see it in progress', (t) => {
  const { a, b } = setup(t);
  assert.equal(claim(a, 'algebra').ok, true);
  assert.equal(claim(b, 'algebra').ok, false);
  assert.equal(claim(a, 'algebra').ok, false, 'nor can the first claim it twice');
  assert.equal(claim(b, 'logic').ok, true);
  for (const r of [a, b]) {
    assert.equal(stateOf(r, 'algebra').state, 'in progress');
    assert.equal(stateOf(r, 'topology').state, 'unchecked');
  }
});

test('a claim is taken from the current main, even when this clone is behind', (t) => {
  const { a, b } = setup(t);
  commit(a, 'Newer main');
  const { commit: c } = claim(b, 'algebra');
  assert.equal(git(b, 'rev-parse', `${c}^`), git(a, 'rev-parse', 'HEAD'));
});

test('a page that does not exist cannot be claimed', (t) => {
  const { a } = setup(t);
  assert.throws(() => claim(a, 'algebre'), /no page/);
});

test('a remote that cannot be reached is an error, not a page someone else has', (t) => {
  const { a } = setup(t);
  git(a, 'remote', 'set-url', '--push', 'origin', join(a, 'nowhere.git'));
  assert.throws(() => claim(a, 'algebra'), /nowhere/);
});
