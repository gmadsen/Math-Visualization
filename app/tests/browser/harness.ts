// ABOUTME: Starts and stops the real front and service for browser tests, each as a child process stopped by
// ABOUTME: its own pid; also collects console and page errors and stray requests, and checks text reads in all three themes.
import { spawn, type ChildProcess } from 'node:child_process';
import { mkdtempSync, rmSync } from 'node:fs';
import { tmpdir } from 'node:os';
import { join, resolve } from 'node:path';
import { expect, type Page } from '@playwright/test';
import { readabilityReport } from '../../../scripts/lib/contrast-check.mjs';

const appDir = resolve(import.meta.dirname, '..', '..');
const serviceDir = resolve(appDir, '..', 'service');

export interface Proc { child: ChildProcess; stop(): Promise<void> }

async function waitFor(url: string, child: ChildProcess, what: string): Promise<void> {
  const deadline = Date.now() + 20_000;
  for (;;) {
    if (child.exitCode !== null) throw new Error(`${what} exited with ${child.exitCode}`);
    try {
      const r = await fetch(url);
      if (r.ok) return;
    } catch { /* not listening yet */ }
    if (Date.now() > deadline) throw new Error(`${what} did not answer ${url}`);
    await new Promise((r) => setTimeout(r, 100));
  }
}

function stopper(child: ChildProcess): () => Promise<void> {
  return () => new Promise((done) => {
    if (child.exitCode !== null || child.signalCode !== null) return done();
    child.once('exit', () => done());
    child.kill('SIGTERM');
  });
}

/** The service on `port` with its database in `dbDir`; needs `uv sync` once in service/. */
export async function startService(port: number, dbDir: string): Promise<Proc> {
  // The venv's python directly, not `uv run`: the pid we stop is the server.
  const child = spawn(join(serviceDir, '.venv', 'bin', 'python'), ['-m', 'mv_service'], {
    env: { ...process.env, MV_SERVICE_PORT: String(port), MV_SERVICE_DB: join(dbDir, 'history.sqlite3') },
    stdio: 'ignore',
  });
  await waitFor(`http://127.0.0.1:${port}/api/health`, child, 'service');
  return { child, stop: stopper(child) };
}

/** The front on `port` serving app/dist, with the service expected on `servicePort`. */
export async function startFront(port: number, servicePort: number): Promise<Proc> {
  const child = spawn(process.execPath, [join(appDir, 'server', 'front.mjs')], {
    env: { ...process.env, MV_FRONT_PORT: String(port), MV_SERVICE_URL: `http://127.0.0.1:${servicePort}` },
    stdio: 'ignore',
  });
  await waitFor(`http://127.0.0.1:${port}/record.html`, child, 'front');
  return { child, stop: stopper(child) };
}

export function tempDir(): { path: string; remove(): void } {
  const path = mkdtempSync(join(tmpdir(), 'mv-history-'));
  return { path, remove: () => rmSync(path, { recursive: true, force: true }) };
}

/** Everything a page should never produce: console errors, page errors, failed or third-party requests. */
export function watch(page: Page): string[] {
  const problems: string[] = [];
  page.on('console', (m) => { if (m.type() === 'error') problems.push(`console: ${m.text()}`); });
  page.on('pageerror', (e) => problems.push(`pageerror: ${e.message}`));
  page.on('requestfailed', (r) => problems.push(`failed: ${r.url()} ${r.failure()?.errorText}`));
  page.on('request', (r) => {
    const u = new URL(r.url());
    if (!['127.0.0.1', 'localhost'].includes(u.hostname) && !['data:', 'blob:', 'file:'].includes(u.protocol)) {
      problems.push(`third-party request: ${r.url()}`);
    }
  });
  return problems;
}

/** Switches the page to the dark, light and high-contrast themes in turn, and expects every text readable in each. */
export async function expectReadableInThemes(page: Page): Promise<void> {
  for (const theme of ['dark', 'light', 'contrast'] as const) {
    await page.evaluate((m) => {
      const w = window as unknown as { MVTheme: { set(m: string): void } };
      if (!document.getElementById('no-transitions')) {
        const st = document.createElement('style');
        st.id = 'no-transitions';
        st.textContent = '*,*::before,*::after{transition:none!important}';
        document.head.appendChild(st);
      }
      w.MVTheme.set(m);
    }, theme);
    expect(await page.evaluate(() => document.documentElement.getAttribute('data-theme') || 'dark')).toBe(theme);
    const { hits, unjudged } = await readabilityReport(page);
    expect(hits.map((h: { sel: string; text: string; ratio: number }) => `${theme}: ${h.sel} "${h.text}" ${h.ratio}:1`)).toEqual([]);
    expect(unjudged.map((u: { sel: string; text: string; why: string }) => `${theme}: ${u.sel} "${u.text}": ${u.why}`)).toEqual([]);
  }
}
