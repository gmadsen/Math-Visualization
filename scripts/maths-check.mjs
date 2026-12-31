#!/usr/bin/env node
// ABOUTME: Which topic pages have had their mathematics checked against textbooks, and the claim that stops two
// ABOUTME: sessions checking one page. No status file: both are read from git. Process: .claude/skills/maths-check.
//
//   node scripts/maths-check.mjs                 pages by state, with the counts
//   node scripts/maths-check.mjs claim <slug>    take a page: exits 1 if someone has it
//
// CHECKED: a commit on main carries the trailer `Maths-checked: <slug>` (one
// line per page, in the message's last paragraph with the co-authors). The
// newest counts. CHANGED: a later commit touched the page's content, quiz or
// concepts file, beyond the links and asides the build writes into it; its
// subject says whether that matters. A figure's shared code (js/, widgets/) is
// not followed.
// IN PROGRESS: origin has a branch maths/<slug>. The claim creates it, with a
// commit of its own, only if it does not exist; merging the page's pull
// request deletes it, and so does giving the page up.

import { execFileSync, spawnSync } from 'node:child_process';
import { randomUUID } from 'node:crypto';
import { dirname, join } from 'node:path';
import { fileURLToPath } from 'node:url';

const git = (repo, ...args) => execFileSync('git', args, { cwd: repo, encoding: 'utf8', stdio: ['ignore', 'pipe', 'pipe'] }).trim();
const lines = (s) => s.split('\n').filter(Boolean);
const MAIN = 'refs/remotes/origin/main';

// Pages are those on origin's main, whatever this checkout has out.
function pageSlugs(repo) {
  return lines(git(repo, 'ls-tree', '--name-only', MAIN, 'content/')).filter((f) => f.endsWith('.json')).map((f) => f.slice('content/'.length, -'.json'.length)).sort();
}

// A page's file at a commit without what the build writes into it: the "See
// also" / "Used in" asides, and the automatic links, which quote other pages' blurbs.
// A link to a story counts the same at the address it had before stories/<slug>.html.
function authored(repo, commit, file) {
  const shown = spawnSync('git', ['show', `${commit}:${file}`], { cwd: repo, encoding: 'utf8', maxBuffer: 1 << 28 });
  return (shown.status === 0 ? shown.stdout : '')
    .replace(/\bcapstone-([a-z-]+)-story\.html/g, 'stories/$1.html')
    .replace(/<!-- (callback|backlinks)-auto-begin -->[^]*?<!-- \1-auto-end -->/g, '')
    .replace(/<a(?: [\w-]+=\\"(?:(?!\\")[^])*\\")+>([^<]*)<\/a>/g, (link, text) => (link.includes(' data-auto-inline-link=') ? text : link));
}

/** @returns {{ pages: { slug: string, state: string, date?: string, commit?: string, since?: { commit: string, subject: string }[] }[], unknown: string[] }} */
export function status(repo) {
  git(repo, 'fetch', '-q', 'origin', `+refs/heads/main:${MAIN}`);
  const slugs = pageSlugs(repo);
  const claimed = new Set(lines(git(repo, 'ls-remote', '--heads', 'origin', 'refs/heads/maths/*')).map((l) => l.split('refs/heads/maths/')[1]));
  const checked = new Map();
  for (const l of lines(git(repo, 'log', MAIN, '--format=%H%x09%cs%x09%(trailers:key=Maths-checked,valueonly,separator=%x2C)'))) {
    const [commit, date, named] = l.split('\t');
    for (const s of (named || '').split(',').map((x) => x.trim()).filter(Boolean)) if (!checked.has(s)) checked.set(s, { commit, date });
  }
  const pages = slugs.map((slug) => {
    const c = checked.get(slug);
    if (claimed.has(slug)) return { slug, state: 'in progress', ...c };
    if (!c) return { slug, state: 'unchecked' };
    const files = ['content', 'quizzes', 'concepts'].map((d) => `${d}/${slug}.json`);
    const since = lines(git(repo, 'log', `${c.commit}..${MAIN}`, '--format=%h%x09%s', '--', ...files))
      .map((l) => ({ commit: l.split('\t')[0], subject: l.slice(l.indexOf('\t') + 1) }))
      .filter(({ commit }) => files.some((f) => authored(repo, commit, f) !== authored(repo, `${commit}^`, f)));
    return { slug, state: since.length ? 'changed' : 'checked', ...c, since };
  });
  return { pages, unknown: [...checked.keys()].filter((s) => !slugs.includes(s)) };
}

/** Creates maths/<slug> on origin. ok is false when the branch is there already. */
export function claim(repo, slug) {
  git(repo, 'fetch', '-q', 'origin', `+refs/heads/main:${MAIN}`);
  if (!pageSlugs(repo).includes(slug)) throw new Error(`no page "${slug}": content/${slug}.json is not on main`);
  // A commit of its own: pushing main's would succeed, as "up to date", on a
  // branch another session had just claimed from the same main.
  const commit = git(repo, 'commit-tree', `${MAIN}^{tree}`, '-p', MAIN, '-m', `Claim ${slug} for a maths check\n\n${randomUUID()}`);
  const ref = `refs/heads/maths/${slug}`;
  // The empty lease means "only if the branch does not exist"; origin decides, so two claims cannot both win.
  const push = spawnSync('git', ['push', '-q', `--force-with-lease=${ref}:`, 'origin', `${commit}:${ref}`], { cwd: repo, encoding: 'utf8' });
  if (push.status === 0) return { ok: true, commit };
  if (git(repo, 'ls-remote', '--heads', 'origin', ref)) return { ok: false };
  throw new Error(push.stderr.trim() || 'git push failed');
}

function main([command, slug]) {
  const repo = join(dirname(fileURLToPath(import.meta.url)), '..');
  if (command === 'claim' && slug) {
    const got = claim(repo, slug);
    if (!got.ok) {
      console.error(`maths-check: ${slug} is taken (origin has maths/${slug}). Pick another page.`);
      return 1;
    }
    console.log(`maths-check: ${slug} is yours. Work on its branch:\n  git fetch origin maths/${slug} && git worktree add --no-track -b maths/${slug} .claude/worktrees/maths-${slug} ${got.commit}\nTo give it up: git push origin --delete maths/${slug}`);
    return 0;
  }
  if (command) {
    console.error('usage: node scripts/maths-check.mjs [claim <slug>]');
    return 2;
  }
  const { pages, unknown } = status(repo);
  const of = (state) => pages.filter((p) => p.state === state);
  for (const p of of('in progress')) console.log(`in progress  ${p.slug}`);
  for (const p of of('changed')) console.log(`changed      ${p.slug} (checked ${p.date}); since: ${p.since.map((c) => `${c.commit} ${c.subject}`).join('; ')}`);
  for (const p of of('checked')) console.log(`checked      ${p.slug} (${p.date})`);
  console.log(`unchecked    ${of('unchecked').map((p) => p.slug).join(' ')}`);
  console.log(`\n${pages.length} pages: ${['checked', 'changed', 'in progress', 'unchecked'].map((s) => `${of(s).length} ${s}`).join(', ')}`);
  for (const s of unknown) console.error(`maths-check: a commit says "Maths-checked: ${s}", which is no page`);
  return unknown.length ? 1 : 0;
}

if (process.argv[1] === fileURLToPath(import.meta.url)) process.exit(main(process.argv.slice(2)));
