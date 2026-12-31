// ABOUTME: Browser tests of the built page served as plain files, the way the public site is: no front, no service,
// ABOUTME: status.json saying "absent". The history client asks once, then neither polls nor starts a queue.
import { resolve } from 'node:path';
import { expect, test } from '@playwright/test';
import { startStaticServer } from '../../../scripts/lib/static-server.mjs';
import { watch } from './harness';

const QUEUE_KEY = 'mvnb.history.queue.v1';
const POLL_MS = 3000; // the client's own interval (src/client/history.ts)

let server: { origin: string; close(): Promise<void> };
test.beforeAll(async () => { server = await startStaticServer(resolve(import.meta.dirname, '../../dist')); });
test.afterAll(async () => { await server.close(); });

test('a site with no service: one status request, no polling, nothing queued', async ({ page }) => {
  const problems = watch(page);
  let statusRequests = 0;
  page.on('request', (r) => { if (new URL(r.url()).pathname === '/status.json') statusRequests += 1; });
  await page.goto(`${server.origin}/category-theory.html`);
  await page.waitForFunction(() => document.querySelectorAll('.quiz [data-role="check"]').length > 0);
  await expect(page.locator('.mv-service-mark')).toHaveText('static');

  // Something the client would record: a goal met in a legacy widget.
  const legacy = page.locator('#w-cat');
  for (const n of [0, 2, 1, 3, 0, 3]) await legacy.locator('.cat-ob').nth(n).click();
  await expect(legacy.locator('.mv-targets')).toHaveAttribute('data-state', 'met');

  await page.waitForTimeout(2 * POLL_MS + 500);
  expect(statusRequests).toBe(1);
  expect(await page.evaluate((k) => localStorage.getItem(k), QUEUE_KEY)).toBeNull();
  expect(problems).toEqual([]);
});

test('a site with no service leaves a queue it finds alone', async ({ page }) => {
  // The same address may have been the web app earlier; its unsent events are the reader's.
  const waiting = [{ id: 'e1', kind: 'goal', topic: 'category-theory', concept: 'categories-morphisms', item: 'w-cat#1', outcome: 'met', occurred_at: '2026-01-01T00:00:00Z' }];
  await page.addInitScript(([k, v]) => localStorage.setItem(k, v), [QUEUE_KEY, JSON.stringify(waiting)]);
  await page.goto(`${server.origin}/category-theory.html`);
  await expect(page.locator('.mv-service-mark')).toHaveText('static');
  await page.waitForTimeout(1000);
  expect(await page.evaluate((k) => JSON.parse(localStorage.getItem(k) || '[]'), QUEUE_KEY)).toEqual(waiting);
});

test('a story, one directory down, finds the site and its status from there', async ({ page }) => {
  const problems = watch(page);
  const asked: string[] = [];
  page.on('request', (r) => { const { pathname } = new URL(r.url()); if (pathname.endsWith('/status.json')) asked.push(pathname); });
  await page.goto(`${server.origin}/stories/bsd.html`);
  await page.waitForTimeout(1000);
  expect(asked).toEqual(['/status.json']);
  await expect(page.locator('.mv-service-mark')).toHaveText('static');
  expect(await page.locator('.mv-service-mark').evaluate((a) => (a as HTMLAnchorElement).href)).toBe(`${server.origin}/record.html`);
  expect(problems).toEqual([]);
});

test('"Your record" on a site with no service says so, and promises nothing', async ({ page }) => {
  const problems = watch(page);
  await page.goto(`${server.origin}/record.html`);
  await page.waitForTimeout(1000);
  await expect(page.locator('#mv-record-status')).toHaveText('This is the static site: there is no service, and nothing has been sent anywhere.');
  await expect(page.locator('#mv-record-queue')).toHaveText('Nothing is waiting to be sent.');
  await expect(page.locator('#mv-record-table')).toBeHidden();
  expect(problems).toEqual([]);
});
