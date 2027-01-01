// ABOUTME: Minimal node:http static file server for browser tests (Playwright smoke + visual snapshot), on an ephemeral
// ABOUTME: 127.0.0.1 port: a built site as it is, or a checkout with its rendered topic and story pages presented where the site has them.

import { createServer } from 'node:http';
import { createReadStream, existsSync, readdirSync, statSync } from 'node:fs';
import { extname, join, normalize, resolve, sep } from 'node:path';
import { storyPages, topicPagesDir } from './site-files.mjs';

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
// and listed as root pages, and the rendered stories at stories/<slug>.html,
// where a checkout has only their sources. A built site has neither.
function pagesDirOf(root) {
  const dir = topicPagesDir(root);
  return existsSync(dir) ? dir : null;
}

const renderedStories = (root) => new Map(storyPages(root).filter((p) => existsSync(p.path)).map((p) => [p.name, p.path]));

const htmlIn = (dir) => (existsSync(dir) ? readdirSync(dir).filter((f) => f.endsWith('.html')) : []);

/** The HTML pages served from `rootDir`, site-relative and sorted: root-level (topic pages included), sections/ and stories/. */
export function servedPages(rootDir) {
  const root = resolve(rootDir);
  const pagesDir = pagesDirOf(root);
  const rootPages = new Set([...htmlIn(root), ...(pagesDir ? htmlIn(pagesDir) : [])]);
  const stories = new Set([...htmlIn(join(root, 'stories')).map((f) => `stories/${f}`), ...renderedStories(root).keys()]);
  return [...[...rootPages].sort(), ...htmlIn(join(root, 'sections')).sort().map((f) => `sections/${f}`), ...[...stories].sort()];
}

/**
 * Start serving `rootDir`. Resolves to `{ origin, port, close() }` once listening.
 * A path that escapes rootDir or doesn't name a file is a 404 — the tests
 * treat any same-origin 404 as a failure, so the server must never paper
 * over a missing file (e.g. by falling back to index.html).
 *
 * Optional `opts`:
 *   - `port` (default 0): TCP port to bind
 *   - `host` (default '127.0.0.1'): interface to bind
 *   - `beforeStatic(req, res, url)`: async hook run before static lookup; return true if handled
 */
export function startStaticServer(rootDir, opts = {}) {
  const root = resolve(rootDir);
  const pagesDir = pagesDirOf(root);
  const stories = renderedStories(root);
  const port = opts.port ?? 0;
  const host = opts.host ?? '127.0.0.1';
  const beforeStatic = typeof opts.beforeStatic === 'function' ? opts.beforeStatic : null;
  const server = createServer(async (req, res) => {
    try {
      let url;
      let pathname;
      try {
        url = new URL(req.url, 'http://x');
        pathname = decodeURIComponent(url.pathname);
      } catch {
        res.writeHead(400).end();
        return;
      }
      if (beforeStatic) {
        const handled = await beforeStatic(req, res, url);
        if (handled || res.writableEnded) return;
      }
      if (pathname.endsWith('/')) pathname += 'index.html';
      let filePath = normalize(join(root, pathname));
      if (filePath !== root && !filePath.startsWith(root + sep)) {
        res.writeHead(403).end();
        return;
      }
      const topicPage = pagesDir && /^\/[^/]+\.html$/.test(pathname) ? join(pagesDir, pathname.slice(1)) : null;
      if (topicPage && existsSync(topicPage)) filePath = topicPage;
      else if (stories.has(pathname.slice(1))) filePath = stories.get(pathname.slice(1));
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
    } catch (err) {
      if (!res.headersSent) res.writeHead(500, { 'content-type': 'text/plain' }).end(String(err?.message || err));
      else if (!res.writableEnded) res.end();
    }
  });
  return new Promise((resolvePromise, reject) => {
    server.once('error', reject);
    server.listen(port, host, () => {
      const addr = server.address();
      resolvePromise({
        origin: `http://${host}:${addr.port}`,
        port: addr.port,
        close: () => new Promise((r) => {
          server.closeAllConnections?.();
          server.close(() => r());
        }),
      });
    });
  });
}
