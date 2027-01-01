// ABOUTME: Minimal node:http static file server for browser tests (Playwright smoke + visual snapshot), on an ephemeral
// ABOUTME: 127.0.0.1 port: a built site as it is, or a checkout with its rendered topic pages presented at the root.

import { createServer } from 'node:http';
import { createReadStream, existsSync, readdirSync, statSync } from 'node:fs';
import { extname, join, normalize, resolve, sep } from 'node:path';
import { storyLegacyMap, storyPagePath, storyPagesDir, topicPagesDir } from './site-files.mjs';

const MIME = {
  '.html': 'text/html; charset=utf-8',
  '.js': 'text/javascript; charset=utf-8',
  '.mjs': 'text/javascript; charset=utf-8',
  '.css': 'text/css; charset=utf-8',
  '.json': 'application/json; charset=utf-8',
  '.svg': 'image/svg+xml',
  '.png': 'image/png',
  '.jpg': 'image/jpeg',
  '.jpeg': 'image/jpeg',
  '.gif': 'image/gif',
  '.webp': 'image/webp',
  '.ico': 'image/x-icon',
  '.woff': 'font/woff',
  '.woff2': 'font/woff2',
  '.txt': 'text/plain; charset=utf-8',
  '.md': 'text/plain; charset=utf-8',
  '.xml': 'application/xml',
  '.webmanifest': 'application/manifest+json',
};

// A checkout keeps its rendered topic pages in a build directory
// (site-files.mjs topicPagesDir), but they are written to be served at the
// root, as the site serves them: their ./css/, ./js/ and ./vendor/ references
// resolve against it. When `root` has that directory, its pages are served
// and listed as root pages. A built site has no such directory.
function pagesDirOf(root) {
  const dir = topicPagesDir(root);
  return existsSync(dir) ? dir : null;
}

function storyMapOf(root) {
  const dir = storyPagesDir(root);
  if (!existsSync(dir)) return null;
  const map = new Map();
  for (const [legacyFile, slug] of storyLegacyMap(root)) {
    const p = storyPagePath(root, slug);
    if (existsSync(p)) map.set(legacyFile, p);
  }
  return map.size ? map : null;
}

const htmlIn = (dir) => (existsSync(dir) ? readdirSync(dir).filter((f) => f.endsWith('.html')) : []);

/** The HTML pages served from `rootDir`, site-relative and sorted: root-level (topic and story pages included) and sections/. */
export function servedPages(rootDir) {
  const root = resolve(rootDir);
  const pagesDir = pagesDirOf(root);
  const storyMap = storyMapOf(root);
  const rootPages = new Set([
    ...htmlIn(root),
    ...(pagesDir ? htmlIn(pagesDir) : []),
    ...(storyMap ? storyMap.keys() : []),
  ]);
  return [
    ...[...rootPages].sort(),
    ...htmlIn(join(root, 'sections')).sort().map((f) => `sections/${f}`),
    ...htmlIn(join(root, 'stories')).sort().map((f) => `stories/${f}`),
  ];
}

/**
 * Start serving `rootDir`. Resolves to `{ origin, close() }` once listening.
 * A path that escapes rootDir or doesn't name a file is a 404 — the tests
 * treat any same-origin 404 as a failure, so the server must never paper
 * over a missing file (e.g. by falling back to index.html).
 */
export function startStaticServer(rootDir) {
  const root = resolve(rootDir);
  const pagesDir = pagesDirOf(root);
  const storyMap = storyMapOf(root);
  const server = createServer((req, res) => {
    let pathname;
    try {
      pathname = decodeURIComponent(new URL(req.url, 'http://x').pathname);
    } catch {
      res.writeHead(400).end();
      return;
    }
    if (pathname.endsWith('/')) pathname += 'index.html';
    let filePath = normalize(join(root, pathname));
    if (filePath !== root && !filePath.startsWith(root + sep)) {
      res.writeHead(403).end();
      return;
    }
    if (/^\/[^/]+\.html$/.test(pathname)) {
      const name = pathname.slice(1);
      const topicPage = pagesDir ? join(pagesDir, name) : null;
      if (topicPage && existsSync(topicPage)) filePath = topicPage;
      else if (storyMap && storyMap.has(name)) filePath = storyMap.get(name);
    }
    let st;
    try {
      st = statSync(filePath);
    } catch {
      st = null;
    }
    if (!st || !st.isFile()) {
      res.writeHead(404, { 'content-type': 'text/plain' }).end('not found');
      return;
    }
    res.writeHead(200, {
      'content-type': MIME[extname(filePath).toLowerCase()] || 'application/octet-stream',
      'content-length': st.size,
      'cache-control': 'no-store',
    });
    if (req.method === 'HEAD') {
      res.end();
      return;
    }
    createReadStream(filePath).pipe(res);
  });
  return new Promise((resolvePromise, reject) => {
    server.once('error', reject);
    server.listen(0, '127.0.0.1', () => {
      const { port } = server.address();
      resolvePromise({
        origin: `http://127.0.0.1:${port}`,
        close: () => new Promise((r) => {
          server.closeAllConnections?.();
          server.close(() => r());
        }),
      });
    });
  });
}
