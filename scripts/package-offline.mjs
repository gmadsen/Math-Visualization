#!/usr/bin/env node
// ABOUTME: Packages the built site (exactly what build-site.mjs deploys) plus a serve.sh helper
// ABOUTME: into math-viz-notebook.zip at the repo root, for readers who open pages offline.
// ---------------------------------------------------------------------------
//
// Usage:
//   node scripts/package-offline.mjs                 build the site, then package it
//   node scripts/package-offline.mjs --site <dir>    package a site build-site.mjs already built
//
// Output:
//   <repo-root>/math-viz-notebook.zip
//
// Contents:
//   - The site as `node scripts/build-site.mjs` assembles and validates it
//     (scripts/lib/site-files.mjs is the one definition of the served files),
//     so build tooling like scripts/ and its node_modules never ships.
//   - A small `serve.sh` helper that wraps `python3 -m http.server 8000`,
//     answering on the reader's machine only, with a Windows fallback note.
//
// Requirements:
//   - Without --site, what build-site.mjs needs: Node 22 or later,
//     `npm ci --prefix scripts` and `npm ci` in app/.
//   - The `zip` command-line utility must be available on PATH. This is
//     standard on macOS and most Linux distributions (including GitHub
//     Actions ubuntu-latest and macos-latest runners). On Windows, install
//     Info-ZIP or run under WSL / Git Bash with zip installed.
//
// Exit codes:
//   0  success
//   1  failure (missing `zip`, I/O error, etc.)
// ---------------------------------------------------------------------------

import { execFileSync } from 'node:child_process';
import { mkdtempSync, rmSync, writeFileSync, statSync, chmodSync, existsSync, unlinkSync } from 'node:fs';
import { tmpdir } from 'node:os';
import { join, resolve, dirname } from 'node:path';
import { fileURLToPath } from 'node:url';

const __filename = fileURLToPath(import.meta.url);
const __dirname = dirname(__filename);
const REPO_ROOT = resolve(__dirname, '..');
const ZIP_NAME = 'math-viz-notebook.zip';
const ZIP_PATH = join(REPO_ROOT, ZIP_NAME);

const SERVE_SH_CONTENTS = `#!/usr/bin/env bash
# serve.sh — tiny local static server for the math-viz notebook bundle.
#
# Usage (macOS / Linux):
#   ./serve.sh
# then open http://localhost:8000/ in your browser. The server answers on
# this machine only (127.0.0.1), not to the rest of the network.
#
# Windows:
#   PowerShell / cmd users can run the same command directly:
#     python -m http.server 8000 --bind 127.0.0.1
#   (use "python" instead of "python3" on most Windows installs)
#   or use WSL / Git Bash to run this script as-is.

set -euo pipefail
PORT="\${1:-8000}"
cd "$(dirname "$0")"

if command -v python3 >/dev/null 2>&1; then
  exec python3 -m http.server "$PORT" --bind 127.0.0.1
elif command -v python >/dev/null 2>&1; then
  exec python -m http.server "$PORT" --bind 127.0.0.1
else
  echo "error: python3 (or python) not found on PATH" >&2
  echo "install Python 3 from https://www.python.org/downloads/ and retry" >&2
  exit 1
fi
`;

function fail(msg, err) {
  console.error(`[package-offline] ERROR: ${msg}`);
  if (err) console.error(err.stack || err.message || String(err));
  process.exit(1);
}

function ensureZipAvailable() {
  try {
    execFileSync('zip', ['-v'], { stdio: 'ignore' });
  } catch (err) {
    fail(
      "`zip` command not found on PATH. Install Info-ZIP (macOS: preinstalled; " +
      "Debian/Ubuntu: `sudo apt-get install zip`; Windows: use WSL or Git Bash).",
      err,
    );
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

// `--site <dir>`: the built site to package, or null to build one.
function siteArg() {
  const i = process.argv.indexOf('--site');
  if (i === -1) return null;
  const dir = process.argv[i + 1];
  if (!dir || !existsSync(join(dir, 'index.html'))) fail(`--site needs a built site directory (got ${dir})`);
  return resolve(dir);
}

function main() {
  ensureZipAvailable();
  const builtSite = siteArg();

  if (existsSync(ZIP_PATH)) {
    try {
      unlinkSync(ZIP_PATH);
    } catch (err) {
      fail(`failed to remove stale ${ZIP_NAME}`, err);
    }
  }

  // build-site wants a fresh directory outside the repo; the zip is made from
  // inside the site so archive paths are site-relative.
  const stageDir = mkdtempSync(join(tmpdir(), 'math-viz-pkg-'));
  const siteDir = builtSite ?? join(stageDir, 'site');
  try {
    if (!builtSite) {
      try {
        execFileSync(process.execPath, [join(__dirname, 'build-site.mjs'), siteDir],
          { cwd: REPO_ROOT, stdio: ['ignore', 'ignore', 'inherit'] });
      } catch (err) {
        fail('`node scripts/build-site.mjs` failed', err);
      }
    }

    // serve.sh is added from outside the site: a site passed with --site is
    // also what gets deployed, and the helper is not part of it.
    const serveShPath = join(stageDir, 'serve.sh');
    writeFileSync(serveShPath, SERVE_SH_CONTENTS, { encoding: 'utf8' });
    try {
      chmodSync(serveShPath, 0o755);
    } catch {
      // non-fatal on filesystems that don't support chmod
    }

    try {
      execFileSync('zip', ['-r', '-q', ZIP_PATH, '.'],
        { cwd: siteDir, stdio: ['ignore', 'ignore', 'inherit'] });
      execFileSync('zip', ['-q', '-j', ZIP_PATH, serveShPath], { stdio: ['ignore', 'ignore', 'inherit'] });
    } catch (err) {
      fail('`zip` failed while archiving the built site', err);
    }
  } finally {
    try {
      rmSync(stageDir, { recursive: true, force: true });
    } catch {
      // best-effort cleanup
    }
  }

  let size;
  try {
    size = statSync(ZIP_PATH).size;
  } catch (err) {
    fail(`zip was not created at ${ZIP_PATH}`, err);
  }

  console.log(`[package-offline] wrote ${ZIP_PATH} (${formatBytes(size)})`);
  process.exit(0);
}

try {
  main();
} catch (err) {
  fail('unexpected failure', err);
}
