#!/usr/bin/env node
// ABOUTME: Smoke test for scripts/package-offline.mjs: the zip must hold what a reader needs to open
// ABOUTME: pages by double-click and none of the repo tooling (node_modules, .git, scripts/).
// ---------------------------------------------------------------------------
//
// Flow:
//   1. Run `node scripts/package-offline.mjs` (unless --skip-generate); with
//      --site <dir> it packages that built site, as site.yml does with the
//      one it deploys, instead of building its own.
//   2. Locate math-viz-notebook.zip in the repo root and size-check it.
//   3. Extract to a temp dir via `unzip -q`.
//   4. Verify the extracted tree has what double-click reading needs
//      (index.html + home-index.js, topics.html, pathway.html, progress.html, serve.sh, a topic page and
//      every local file it loads — its quizzes/<topic>.js, concepts/bundle.js,
//      shared css/js — a story with every file and page it names, and ≥ 40 root-level *.html files), and that no entry
//      is repo tooling (a node_modules or .git path segment, or scripts/).
//   5. If --serve, start the bundle's own `serve.sh` on port 8765 and check
//      what a reader gets from it: index.html and concepts/bundle.js load,
//      scripts come with a JavaScript content type (a module script is
//      refused without one), and the server answers on this machine only.
//   6. Clean up the temp dir (unless --keep) and the generated zip (unless
//      --skip-generate, which reuses an existing one).
//
// CLI flags:
//   --site <dir>      package this built site (build-site.mjs's output)
//   --skip-generate   reuse an existing zip (faster local iteration)
//   --keep            leave the extracted temp dir around for manual inspection
//   --serve           also run the optional HTTP load check
//   --help / -h       print usage
//
// Graceful degradation:
//   `unzip` missing  → skip extraction + structure checks, print a warning,
//                      exit 0 (don't fail CI just because the test env lacks
//                      the binary).
//   `python3` missing or the server never answering under --serve  → warn
//                      and skip the load check, but don't fail CI. A wrong
//                      content type or a server reachable from the network
//                      is a failure.
//
// Zero node deps (uses only the standard library + the external `unzip` /
// `python3` binaries, which are present on GitHub's ubuntu-latest runner).
// ---------------------------------------------------------------------------

import { spawn, spawnSync, execFileSync } from 'node:child_process';
import {
  existsSync,
  mkdtempSync,
  readFileSync,
  readdirSync,
  rmSync,
  statSync,
} from 'node:fs';
import { connect } from 'node:net';
import { networkInterfaces, tmpdir } from 'node:os';
import { dirname, join, resolve } from 'node:path';
import { fileURLToPath } from 'node:url';
import { setTimeout as delay } from 'node:timers/promises';

const __filename = fileURLToPath(import.meta.url);
const __dirname = dirname(__filename);
const REPO_ROOT = resolve(__dirname, '..');
const ZIP_NAME = 'math-viz-notebook.zip';
const ZIP_PATH = join(REPO_ROOT, ZIP_NAME);

// Sane size bounds: too small → content missing; too large → something snuck in.
const MIN_ZIP_BYTES = 1 * 1024 * 1024;      // 1 MiB
const MAX_ZIP_BYTES = 50 * 1024 * 1024;     // 50 MiB
const MIN_ROOT_HTML_COUNT = 40;             // ≤ this would mean missing topics
const SERVE_PORT = 8765;
const STORY_PAGE = 'stories/bsd.html';

const argv = process.argv.slice(2);
const args = new Set(argv);
if (args.has('--help') || args.has('-h')) {
  console.log(
    [
      'Usage: node scripts/test-offline-bundle.mjs [--site <dir>] [--skip-generate] [--keep] [--serve]',
      '',
      '  --site <dir>      package this built site instead of building one',
      '  --skip-generate   reuse the existing math-viz-notebook.zip at repo root',
      '  --keep            do not delete the extracted temp dir',
      '  --serve           spin up a local HTTP server and fetch a couple of files',
    ].join('\n'),
  );
  process.exit(0);
}
const SKIP_GENERATE = args.has('--skip-generate');
const KEEP = args.has('--keep');
const SERVE = args.has('--serve');
const SITE = args.has('--site') ? argv[argv.indexOf('--site') + 1] : null;

let failed = false;
const problems = [];
const warnings = [];

function fail(msg) {
  failed = true;
  problems.push(msg);
  console.error(`  FAIL  ${msg}`);
}
function ok(msg) {
  console.log(`  OK    ${msg}`);
}
function warn(msg) {
  warnings.push(msg);
  console.log(`  WARN  ${msg}`);
}

function hasBinary(name) {
  try {
    execFileSync(name, ['--version'], { stdio: 'ignore' });
    return true;
  } catch {
    // Some distros print help and exit non-zero with --version; try a -h.
    try {
      execFileSync(name, ['-h'], { stdio: 'ignore' });
      return true;
    } catch {
      return false;
    }
  }
}

function formatBytes(bytes) {
  if (bytes < 1024) return `${bytes} B`;
  const units = ['KiB', 'MiB', 'GiB'];
  let n = bytes / 1024;
  let i = 0;
  while (n >= 1024 && i < units.length - 1) {
    n /= 1024;
    i += 1;
  }
  return `${n.toFixed(2)} ${units[i]}`;
}

// --- 1. Generate ----------------------------------------------------------

if (SKIP_GENERATE) {
  console.log('\n[1/6] generate: skipped (--skip-generate)');
} else {
  // The zip this run generates is a test artifact: don't leave an untracked
  // file in the working tree.
  process.on('exit', () => rmSync(ZIP_PATH, { force: true }));
  console.log('\n[1/6] generate: running scripts/package-offline.mjs');
  const pkg = spawnSync(
    process.execPath,
    [join(REPO_ROOT, 'scripts', 'package-offline.mjs'), ...(SITE ? ['--site', SITE] : [])],
    { cwd: REPO_ROOT, stdio: ['ignore', 'inherit', 'inherit'] },
  );
  if (pkg.status !== 0) {
    fail(`package-offline.mjs exited with code ${pkg.status}`);
    summarizeAndExit();
  } else {
    ok('package-offline.mjs exited 0');
  }
}

// --- 2. Locate zip --------------------------------------------------------

console.log('\n[2/6] locate zip');
if (!existsSync(ZIP_PATH)) {
  fail(`${ZIP_NAME} not found at ${ZIP_PATH}`);
  summarizeAndExit();
}
ok(`found ${ZIP_NAME}`);

// --- 3. Size check --------------------------------------------------------

console.log('\n[3/6] size check');
const zipSize = statSync(ZIP_PATH).size;
if (zipSize < MIN_ZIP_BYTES) {
  fail(
    `zip is suspiciously small (${formatBytes(zipSize)} < ${formatBytes(
      MIN_ZIP_BYTES,
    )}) — content likely missing`,
  );
} else if (zipSize > MAX_ZIP_BYTES) {
  fail(
    `zip is suspiciously large (${formatBytes(zipSize)} > ${formatBytes(
      MAX_ZIP_BYTES,
    )}) — something may have snuck in`,
  );
} else {
  ok(
    `size ${formatBytes(zipSize)} within [${formatBytes(
      MIN_ZIP_BYTES,
    )}, ${formatBytes(MAX_ZIP_BYTES)}]`,
  );
}

// --- 4. Extract -----------------------------------------------------------

console.log('\n[4/6] extract');

if (!hasBinary('unzip')) {
  warn('`unzip` binary not found on PATH — skipping extraction + structure checks');
  warn('manual check: `unzip -l math-viz-notebook.zip | head` to inspect contents');
  summarizeAndExit();
}

const extractDir = mkdtempSync(join(tmpdir(), 'math-viz-test-'));
let extractOk = false;
try {
  execFileSync('unzip', ['-q', '-d', extractDir, ZIP_PATH], {
    stdio: ['ignore', 'inherit', 'inherit'],
  });
  extractOk = true;
  ok(`extracted to ${extractDir}`);
} catch (err) {
  fail(`unzip failed: ${err.message || err}`);
}

// --- 5. Structure check ---------------------------------------------------

if (extractOk) {
  console.log('\n[5/6] structure check');

  // A topic page plus every local script/stylesheet it loads: if any of
  // these is missing, the page opens without quizzes, styling, or widgets.
  const TOPIC_PAGE = 'category-theory.html';
  const mustExist = ['index.html', 'home-index.js', 'topics.html', 'pathway.html', 'progress.html', 'serve.sh', TOPIC_PAGE];
  const topicAbs = join(extractDir, TOPIC_PAGE);
  if (existsSync(topicAbs)) {
    const html = readFileSync(topicAbs, 'utf8');
    for (const m of html.matchAll(/(?:src|href)="\.\/([^"#?]+\.(?:js|css))"/g)) {
      if (!mustExist.includes(m[1])) mustExist.push(m[1]);
    }
  }
  for (const rel of ['concepts/pages/category-theory.js', 'quizzes/category-theory.js', 'js/progress.js', 'js/quiz.js']) {
    if (!mustExist.includes(rel)) fail(`${TOPIC_PAGE} no longer loads ${rel}; update this test`);
  }
  for (const rel of mustExist) {
    const abs = join(extractDir, rel);
    if (!existsSync(abs)) {
      fail(`missing ${rel}`);
      continue;
    }
    const st = statSync(abs);
    if (!st.isFile()) {
      fail(`${rel} exists but is not a regular file`);
      continue;
    }
    if (st.size === 0) {
      fail(`${rel} is empty (size 0) — its builder likely didn't run`);
      continue;
    }
    ok(`${rel} present (${formatBytes(st.size)})`);
  }

  // A story is one directory below the root: every file and page it names has
  // to be found from there.
  const { refs, missing } = storyReferences(extractDir);
  if (missing.length) fail(`${STORY_PAGE}: ${missing.length} reference(s) lead nowhere, e.g. ${missing.slice(0, 3).join(', ')}`);
  else ok(`${STORY_PAGE}: all ${refs.length} local references are in the bundle`);

  // The zip is the served site, not the working tree: build tooling must not
  // ride along (scripts/node_modules alone is thousands of files).
  const entries = execFileSync('unzip', ['-Z1', ZIP_PATH], { encoding: 'utf8', maxBuffer: 1 << 28 })
    .split('\n').filter(Boolean);
  const tooling = entries.filter((e) => e.startsWith('scripts/')
    || e.split('/').some((seg) => seg === 'node_modules' || seg === '.git'));
  if (tooling.length) {
    fail(`${tooling.length} repo-tooling entries in the zip, e.g. ${tooling.slice(0, 3).join(', ')}`);
  } else {
    ok(`${entries.length} entries, none under node_modules/, .git/, or scripts/`);
  }

  // At least MIN_ROOT_HTML_COUNT root-level *.html files (topic pages).
  let rootHtmlCount = 0;
  try {
    rootHtmlCount = readdirSync(extractDir).filter((f) =>
      f.toLowerCase().endsWith('.html'),
    ).length;
  } catch (err) {
    fail(`could not list extracted dir: ${err.message || err}`);
  }
  if (rootHtmlCount < MIN_ROOT_HTML_COUNT) {
    fail(
      `only ${rootHtmlCount} root-level *.html files (expected ≥ ${MIN_ROOT_HTML_COUNT})`,
    );
  } else {
    ok(`${rootHtmlCount} root-level *.html files (≥ ${MIN_ROOT_HTML_COUNT})`);
  }
}

// --- 6. Load check (optional) --------------------------------------------

if (SERVE && extractOk) {
  console.log('\n[6/6] load check (--serve)');
  await runLoadCheck(extractDir);
} else {
  console.log('\n[6/6] load check: skipped (pass --serve to enable)');
}

// --- Cleanup --------------------------------------------------------------

if (extractOk) {
  if (KEEP) {
    console.log(`\nkept extracted dir: ${extractDir}`);
  } else {
    try {
      rmSync(extractDir, { recursive: true, force: true });
      console.log(`\ncleaned up ${extractDir}`);
    } catch (err) {
      warn(`cleanup failed: ${err.message || err}`);
    }
  }
}

summarizeAndExit();

// --- helpers --------------------------------------------------------------

function summarizeAndExit() {
  console.log('');
  if (warnings.length) {
    console.log(`WARNINGS (${warnings.length}):`);
    for (const w of warnings) console.log(`  - ${w}`);
  }
  if (failed) {
    console.log(`\nFAIL: ${problems.length} problem(s).`);
    for (const p of problems) console.log(`  - ${p}`);
    process.exit(1);
  }
  console.log('\nOK: offline bundle smoke test passed.');
  process.exit(0);
}

// What a story page loads and links to: site-relative paths, and those the bundle lacks.
function storyReferences(root) {
  const html = readFileSync(join(root, STORY_PAGE), 'utf8');
  const urls = [...html.matchAll(/<(?:script|link|a)\b[^>]*?\s(?:src|href)="([^"#?]+)/g)].map((m) => m[1]).filter((u) => !/^[a-z]+:/i.test(u));
  const refs = [...new Set(urls.map((u) => join(dirname(STORY_PAGE), u)))];
  return { refs, missing: refs.filter((rel) => !existsSync(join(root, rel))) };
}

// Whether anything accepts a TCP connection at host:port.
function connects(host, port) {
  return new Promise((done) => {
    const socket = connect({ host, port, timeout: 1000 });
    const finish = (yes) => { socket.destroy(); done(yes); };
    socket.once('connect', () => finish(true));
    socket.once('error', () => finish(false));
    socket.once('timeout', () => finish(false));
  });
}

async function runLoadCheck(root) {
  if (!hasBinary('python3')) {
    warn('`python3` not found — skipping load check');
    return;
  }

  // serve.sh ends in `exec python3 …`, so this pid is the server itself.
  const server = spawn('bash', [join(root, 'serve.sh'), String(SERVE_PORT)], {
    stdio: ['ignore', 'ignore', 'pipe'],
  });
  let serverDied = false;
  server.on('exit', () => {
    serverDied = true;
  });

  try {
    // Poll the port for up to ~3 s so we don't race the server startup.
    const base = `http://127.0.0.1:${SERVE_PORT}`;
    let up = false;
    for (let i = 0; i < 15; i += 1) {
      if (serverDied) break;
      try {
        const r = await fetch(`${base}/index.html`, { method: 'HEAD' });
        if (r.ok || r.status === 200) {
          up = true;
          break;
        }
      } catch {
        // not yet ready
      }
      await delay(200);
    }
    if (!up) {
      warn(`local server on :${SERVE_PORT} never responded — skipping load check`);
      return;
    }

    // /index.html — 200 + html content-type
    try {
      const r = await fetch(`${base}/index.html`);
      if (!r.ok) {
        warn(`GET /index.html returned ${r.status}`);
      } else {
        const ct = (r.headers.get('content-type') || '').toLowerCase();
        if (!ct.includes('html')) {
          warn(`/index.html content-type was "${ct}" (expected text/html)`);
        } else {
          ok(`GET /index.html → 200 (${ct})`);
        }
      }
    } catch (err) {
      warn(`GET /index.html failed: ${err.message || err}`);
    }

    // /concepts/bundle.js — 200 + non-empty body
    try {
      const r = await fetch(`${base}/concepts/bundle.js`);
      if (!r.ok) {
        warn(`GET /concepts/bundle.js returned ${r.status}`);
      } else {
        const body = await r.text();
        const ct = (r.headers.get('content-type') || '').toLowerCase();
        if (body.length === 0) {
          warn('/concepts/bundle.js body is empty');
        } else if (!ct.includes('javascript')) {
          fail(`/concepts/bundle.js content-type was "${ct}": a browser refuses a module script without a JavaScript type`);
        } else {
          ok(`GET /concepts/bundle.js → 200 (${body.length} bytes, ${ct})`);
        }
      }
    } catch (err) {
      warn(`GET /concepts/bundle.js failed: ${err.message || err}`);
    }

    const { refs } = storyReferences(root);
    const refused = [];
    for (const rel of [STORY_PAGE, ...refs]) {
      const r = await fetch(`${base}/${rel}`);
      await r.arrayBuffer();
      if (!r.ok) refused.push(`${rel} (${r.status})`);
    }
    if (refused.length) fail(`${STORY_PAGE} from serve.sh: ${refused.join(', ')}`);
    else ok(`GET /${STORY_PAGE} and its ${refs.length} references → 200`);

    // The bundle's server is for the reader's own browser: nothing else on
    // the network should be able to open it.
    const lan = Object.values(networkInterfaces()).flat().filter((a) => a && a.family === 'IPv4' && !a.internal).map((a) => a.address);
    const reachable = [];
    for (const host of lan) if (await connects(host, SERVE_PORT)) reachable.push(host);
    if (reachable.length) fail(`serve.sh answers on ${reachable.join(', ')}: it must listen on this machine only (127.0.0.1)`);
    else if (lan.length) ok(`serve.sh does not answer on ${lan.join(', ')}`);
    else warn('no network address on this machine — skipping the this-machine-only check');
  } finally {
    if (!serverDied) {
      server.kill('SIGTERM');
      // Give it a tick to wind down so the port is freed for subsequent runs.
      await delay(100);
      if (!server.killed) {
        try {
          server.kill('SIGKILL');
        } catch {
          /* already gone */
        }
      }
    }
  }
}
