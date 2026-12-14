// ABOUTME: The web app's front door, one local address: serves the static build, forwards /api/ and /docs to the
// ABOUTME: service, and answers /status.json live, so the page can tell "connected" from "static" without an error.
//
// It is separate from the service on purpose: stop the service and the
// pages keep being served exactly as the static site (A2). Plain node:http,
// no dependencies. Prototype-grade: no TLS, no auth, binds to loopback.
import { createReadStream, statSync } from 'node:fs';
import { createServer, request as httpRequest } from 'node:http';
import { extname, join, normalize, resolve, sep } from 'node:path';
import { fileURLToPath } from 'node:url';
import { createGzip } from 'node:zlib';

const here = fileURLToPath(new URL('.', import.meta.url));
const HOST = process.env.MV_FRONT_HOST || '127.0.0.1';
const PORT = Number(process.env.MV_FRONT_PORT || 48730);
const SITE = resolve(process.env.MV_SITE_DIR || join(here, '..', 'dist'));
const SERVICE = new URL(process.env.MV_SERVICE_URL || 'http://127.0.0.1:48731');

const TYPES = {
  '.html': 'text/html; charset=utf-8', '.js': 'text/javascript; charset=utf-8', '.mjs': 'text/javascript; charset=utf-8',
  '.css': 'text/css; charset=utf-8', '.json': 'application/json; charset=utf-8', '.svg': 'image/svg+xml',
  '.woff2': 'font/woff2', '.woff': 'font/woff', '.ttf': 'font/ttf', '.png': 'image/png', '.ico': 'image/x-icon',
};
const COMPRESSIBLE = new Set(['.html', '.js', '.mjs', '.css', '.json', '.svg']);

function serviceHealthy() {
  return new Promise((done) => {
    const req = httpRequest(new URL('/api/health', SERVICE), { timeout: 800 }, (res) => {
      res.resume();
      done(res.statusCode === 200);
    });
    req.on('timeout', () => req.destroy());
    req.on('error', () => done(false));
    req.end();
  });
}

function proxy(req, res) {
  const upstream = httpRequest(new URL(req.url, SERVICE), {
    method: req.method,
    headers: { ...req.headers, host: SERVICE.host },
  }, (up) => {
    res.writeHead(up.statusCode || 502, up.headers);
    up.pipe(res);
  });
  upstream.on('error', () => {
    if (res.headersSent) return res.destroy();
    res.writeHead(503, { 'content-type': 'application/json' });
    res.end(JSON.stringify({ detail: 'the service is not running' }));
  });
  req.pipe(upstream);
}

function sendFile(req, res) {
  let path = decodeURIComponent(new URL(req.url, 'http://x').pathname);
  if (path.endsWith('/')) path += 'index.html';
  const file = normalize(join(SITE, path));
  if (file !== SITE && !file.startsWith(SITE + sep)) return notFound(res);
  let st;
  try { st = statSync(file); } catch { return notFound(res); }
  if (!st.isFile()) return notFound(res);
  const ext = extname(file);
  const headers = {
    'content-type': TYPES[ext] || 'application/octet-stream',
    // Everything is revalidated: this serves a working copy, not a release.
    'cache-control': 'no-cache',
    'x-content-type-options': 'nosniff',
  };
  const gzip = COMPRESSIBLE.has(ext) && /\bgzip\b/.test(req.headers['accept-encoding'] || '');
  if (gzip) headers['content-encoding'] = 'gzip';
  else headers['content-length'] = st.size;
  res.writeHead(200, headers);
  if (req.method === 'HEAD') return res.end();
  const stream = createReadStream(file);
  (gzip ? stream.pipe(createGzip()) : stream).pipe(res);
}

function notFound(res) {
  res.writeHead(404, { 'content-type': 'text/plain; charset=utf-8' });
  res.end('not found\n');
}

const server = createServer(async (req, res) => {
  const { pathname } = new URL(req.url, 'http://x');
  if (pathname === '/status.json') {
    const connected = await serviceHealthy();
    res.writeHead(200, { 'content-type': 'application/json', 'cache-control': 'no-store' });
    return res.end(JSON.stringify({ service: connected ? 'connected' : 'unreachable' }));
  }
  if (pathname.startsWith('/api/') || pathname === '/docs' || pathname.startsWith('/docs/') || pathname === '/openapi.json') {
    return proxy(req, res);
  }
  if (req.method !== 'GET' && req.method !== 'HEAD') {
    res.writeHead(405, { allow: 'GET, HEAD' });
    return res.end();
  }
  sendFile(req, res);
});

server.listen(PORT, HOST, () => {
  console.log(`front: http://${HOST}:${PORT}/ serving ${SITE}, service at ${SERVICE.origin}`);
});
for (const sig of ['SIGINT', 'SIGTERM']) {
  process.on(sig, () => { server.close(() => process.exit(0)); server.closeAllConnections(); });
}
