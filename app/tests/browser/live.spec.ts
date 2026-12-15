// ABOUTME: Browser tests of the live feature against the real front, service and a temporary SQLite file: recording,
// ABOUTME: "Your record" across reloads and restarts, the static fallback and sync, export/delete/reset, a lab page recording nothing.
import { readFileSync } from 'node:fs';
import { resolve } from 'node:path';
import { expect, test, type Page } from '@playwright/test';
import { startFront, startService, tempDir, watch, type Proc } from './harness';

const FRONT = 48770;
const SERVICE = 48771;
const BASE = `http://127.0.0.1:${FRONT}`;
const QUEUE_KEY = 'mvnb.history.queue.v1';

interface Question { type: string; answer: number }
const bank = JSON.parse(readFileSync(resolve(import.meta.dirname, '../../../quizzes/category-theory.json'), 'utf8'));
const questions: Question[] = bank.quizzes['categories-morphisms'].questions;

let front: Proc;
let service: Proc | null = null;
let db: ReturnType<typeof tempDir>;

test.describe.configure({ mode: 'serial' });
test.beforeAll(async () => {
  db = tempDir();
  service = await startService(SERVICE, db.path);
  front = await startFront(FRONT, SERVICE);
});
test.afterAll(async () => {
  await service?.stop();
  await front.stop();
  db.remove();
});

async function restartService(): Promise<void> {
  await service?.stop();
  service = await startService(SERVICE, db.path);
}

/** Answers question n (from 1) of the first concept's v1 quiz, rightly or wrongly. */
async function answer(page: Page, n: number, right: boolean): Promise<void> {
  const q = questions[n - 1];
  const quiz = page.locator('.quiz[data-concept="categories-morphisms"]');
  const qDiv = quiz.locator('div:has(> .row > [data-role="check"])').nth(n - 1);
  if (q.type === 'mcq') {
    await qDiv.locator(`input[type="radio"][value="${right ? q.answer : (q.answer + 1) % 4}"]`).check();
  } else {
    await qDiv.locator('[data-role="numin"]').fill(String(right ? q.answer : q.answer + 7));
  }
  await qDiv.locator('[data-role="check"]').click();
  await expect(qDiv.locator('[data-role="fb"]')).toHaveText(right ? /✓/ : /^(?!✓).+/);
}

async function queued(page: Page): Promise<number> {
  return page.evaluate((k) => JSON.parse(localStorage.getItem(k) || '[]').length, QUEUE_KEY);
}

async function recordRows(page: Page): Promise<string[]> {
  await page.goto(`${BASE}/record.html`);
  await expect(page.locator('.mv-service-mark')).toHaveText('connected');
  await expect(page.locator('#mv-record-status')).toContainText('Connected');
  return page.locator('#mv-record-table tbody tr').allInnerTexts();
}

test('a quiz answer shows in "Your record" and survives a reload and a service restart', async ({ page }) => {
  const problems = watch(page);
  await page.goto(`${BASE}/category-theory.html`);
  await expect(page.locator('.mv-service-mark')).toHaveText('connected');
  await answer(page, 1, true);
  await expect.poll(() => queued(page)).toBe(0);

  const row = 'Answered question 1 of “categories-morphisms” correctly.';
  expect((await recordRows(page)).join('\n')).toContain(row);
  expect((await recordRows(page)).join('\n')).toContain('Categories and morphisms');
  await page.reload();
  await expect(page.locator('#mv-record-table')).toContainText(row);
  await restartService();
  expect((await recordRows(page)).join('\n')).toContain(row);
  expect(problems).toEqual([]);
});

test('mastery and widget outcomes are recorded too', async ({ page }) => {
  const problems = watch(page);
  await page.goto(`${BASE}/category-theory.html`);
  await expect(page.locator('.mv-service-mark')).toHaveText('connected');
  for (const n of [1, 2, 3]) await answer(page, n, true);
  const legacy = page.locator('#w-pb');
  await legacy.locator('.mv-choice').nth(0).click();
  await legacy.locator('.mv-commit-reveal').click();
  await expect.poll(() => queued(page)).toBe(0);

  const rows = (await recordRows(page)).join('\n');
  expect(rows).toContain('Mastered “categories-morphisms”.');
  expect(rows).toContain('Predicted the outcome in widget w-pb incorrectly.');
  // Section 5 (#lim) belongs to the concept whose quiz closes it, in #adj.
  expect(rows).toMatch(/Yoneda, limits.*\n?.*Predicted the outcome in widget w-pb/i);
  expect(problems).toEqual([]);
});

test('the lab page records nothing, though its widgets and quizzes publish outcomes', async ({ page }) => {
  const problems = watch(page);
  const events = async () => (await page.request.get(`${BASE}/api/events`).then((r) => r.json())).events.length;
  const before = await events();
  await page.addInitScript(() => {
    const w = window as unknown as { outcomes: number };
    w.outcomes = 0;
    document.addEventListener('mv:outcome', () => { w.outcomes += 1; });
  });
  await page.goto(`${BASE}/lab-island-pullback.html`);
  await page.waitForFunction(() => document.querySelectorAll('.quiz [data-role="check"]').length > 0);
  await answer(page, 1, false);
  const legacy = page.locator('#w-pb');
  await legacy.locator('.mv-choice').nth(0).click();
  await legacy.locator('.mv-commit-reveal').click();
  const island = page.locator('#w-pb-island');
  await island.scrollIntoViewIfNeeded();
  await island.getByRole('button', { name: 'just show me' }).click();
  await expect.poll(() => page.evaluate(() => (window as unknown as { outcomes: number }).outcomes)).toBe(3);

  // Longer than the history client's 3 s poll, had it been running.
  await page.waitForTimeout(4000);
  expect(await queued(page)).toBe(0);
  expect(await events()).toBe(before);
  expect(problems).toEqual([]);
});

test('with the service stopped the page is the static site, and events sync when it returns', async ({ page }) => {
  const problems = watch(page);
  await page.goto(`${BASE}/category-theory.html`);
  await expect(page.locator('.mv-service-mark')).toHaveText('connected');
  const before = (await page.request.get(`${BASE}/api/events`).then((r) => r.json())).events.length;

  await service?.stop();
  service = null;
  // The mark changes in place, without a reload.
  await expect(page.locator('.mv-service-mark')).toHaveText('static', { timeout: 10_000 });
  await expect(page.locator('.mv-service-mark')).toHaveAttribute('data-state', 'static');

  // The page behaves as the static site: quizzes grade, widgets work.
  await answer(page, 2, false);
  const legacy = page.locator('#w-cat');
  for (const n of [0, 2, 1, 3, 0, 3]) await legacy.locator('.cat-ob').nth(n).click();
  await expect(legacy.locator('.mv-targets')).toHaveAttribute('data-state', 'met');
  expect(await queued(page)).toBe(2);

  service = await startService(SERVICE, db.path);
  await expect(page.locator('.mv-service-mark')).toHaveText('connected', { timeout: 10_000 });
  await expect.poll(() => queued(page)).toBe(0);
  const after = (await page.request.get(`${BASE}/api/events`).then((r) => r.json())).events;
  expect(after.length).toBe(before + 2);
  const summaries = after.map((e: { summary: string }) => e.summary);
  expect(summaries).toContain('Answered question 2 of “categories-morphisms” incorrectly.');
  expect(summaries).toContain('Met goal 1 in widget w-cat.');
  expect(problems).toEqual([]);
});

test('"Your record": export, delete one, reset all', async ({ page }) => {
  const problems = watch(page);
  const rows = await recordRows(page);
  expect(rows.length).toBeGreaterThan(2);

  const [download] = await Promise.all([page.waitForEvent('download'), page.locator('#mv-record-export').click()]);
  expect(download.suggestedFilename()).toMatch(/^notebook-record-.*\.json$/);
  const exported = JSON.parse(readFileSync(await download.path(), 'utf8'));
  expect(exported.events.length).toBe(rows.length);

  const first = page.locator('#mv-record-table tbody tr').first();
  const firstId = await first.getAttribute('data-id');
  await first.getByRole('button', { name: /^Delete/ }).click();
  await expect(page.locator('#mv-record-table tbody tr')).toHaveCount(rows.length - 1);
  await expect(page.locator(`#mv-record-table tr[data-id="${firstId}"]`)).toHaveCount(0);

  page.once('dialog', (d) => d.accept());
  await page.locator('#mv-record-reset').click();
  await expect(page.locator('#mv-record-empty')).toBeVisible();
  await expect(page.locator('#mv-record-mastery')).toHaveText('No concept is marked mastered in this browser.');
  expect((await page.request.get(`${BASE}/api/events`).then((r) => r.json())).events).toEqual([]);
  expect(problems).toEqual([]);
});
