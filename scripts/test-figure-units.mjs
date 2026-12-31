#!/usr/bin/env node
// ABOUTME: Discovers and runs every per-figure unit test in scripts/test-*.mjs not listed explicitly in rebuild.mjs,
// ABOUTME: so new figure test files run in CI automatically without editing rebuild.mjs or scripts/README.md.

import { spawn } from 'node:child_process';
import { readdirSync, readFileSync } from 'node:fs';
import { availableParallelism } from 'node:os';
import { dirname, join } from 'node:path';
import { fileURLToPath } from 'node:url';

const scriptsDir = dirname(fileURLToPath(import.meta.url));

// Tests that need real browsers or external archive tools (run by site.yml, not rebuild.mjs).
const EXCLUDED = new Set([
  'test-browser-smoke.mjs',
  'test-contrast-check.mjs',
  'test-figure-frames.mjs',
  'test-figure-units.mjs',
  'test-offline-bundle.mjs',
]);

/** Scripts already explicitly listed in rebuild.mjs STEPS (so they are never run twice). */
function explicitRebuildScripts() {
  const src = readFileSync(join(scriptsDir, 'rebuild.mjs'), 'utf8');
  const start = src.indexOf('const STEPS = [');
  let depth = 0;
  let end = -1;
  for (let i = start; i < src.length; i++) {
    if (src[i] === '[') depth++;
    else if (src[i] === ']') {
      depth--;
      if (depth === 0) { end = i; break; }
    }
  }
  const body = src.slice(start, end + 1);
  const listed = new Set();
  for (const m of body.matchAll(/script:\s*['"]([^'"]+)['"]/g)) listed.add(m[1]);
  return listed;
}

function runScript(script) {
  return new Promise((resolve) => {
    const child = spawn(process.execPath, [join(scriptsDir, script)], { stdio: ['ignore', 'pipe', 'pipe'] });
    let out = '';
    child.stdout.on('data', (d) => { out += d; });
    child.stderr.on('data', (d) => { out += d; });
    child.on('close', (code) => resolve({ script, code: code ?? 1, out }));
  });
}

const listed = explicitRebuildScripts();
const discovered = readdirSync(scriptsDir)
  .filter((f) => /^test-.*\.mjs$/.test(f) && !EXCLUDED.has(f) && !listed.has(f))
  .sort();

if (discovered.length === 0) {
  console.error('test-figure-units: FAIL — discovered 0 test suites');
  process.exit(1);
}

const workers = Math.max(1, Math.min(4, availableParallelism()));
const queue = [...discovered];
const failures = [];

async function worker() {
  while (queue.length > 0) {
    const script = queue.shift();
    const res = await runScript(script);
    if (res.code !== 0) {
      failures.push(res);
    }
  }
}

await Promise.all(Array.from({ length: Math.min(workers, discovered.length) }, worker));

if (failures.length > 0) {
  for (const f of failures) {
    console.error(`\n--- FAIL: ${f.script} (exit ${f.code}) ---\n${f.out}`);
  }
  console.error(`test-figure-units: FAIL — ${failures.length} of ${discovered.length} suite(s) failed`);
  process.exit(1);
}

console.log(`test-figure-units: ok — ${discovered.length} discovered test suite(s) passed (${workers} workers)`);
