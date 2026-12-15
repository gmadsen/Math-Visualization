// ABOUTME: Browser tests of the lab page lab-island-pullback.html: category-theory with the w-pb React island after the
// ABOUTME: legacy widget, labelled as a lab page; the island hydrates, is driven, publishes mv:outcome, reads in three themes.
import { resolve } from 'node:path';
import { expect, test, type Page } from '@playwright/test';
import { startStaticServer } from '../../../scripts/lib/static-server.mjs';
import { expectReadableInThemes, watch } from './harness';

let server: { origin: string; close(): Promise<void> };
test.beforeAll(async () => { server = await startStaticServer(resolve(import.meta.dirname, '../../dist')); });
test.afterAll(async () => { await server.close(); });

async function open(page: Page): Promise<string[]> {
  const problems = watch(page);
  await page.goto(`${server.origin}/lab-island-pullback.html`);
  await page.waitForFunction(() => document.querySelectorAll('.quiz [data-role="check"]').length > 0);
  return problems;
}

test('says it is a lab page, not the topic, and links to the topic', async ({ page }) => {
  const problems = await open(page);
  await expect(page).toHaveTitle(/^Lab: /);
  await expect(page.locator('meta[name="robots"]')).toHaveAttribute('content', 'noindex');
  const note = page.locator('#mv-lab-note');
  await expect(note).toBeVisible();
  await expect(note.locator('a[href="./category-theory.html"]')).toHaveCount(1);
  // It records nothing, so it carries neither the history client's config nor the service mark.
  await expect(page.locator('#mv-page')).toHaveCount(0);
  await expect(page.locator('.mv-service-mark')).toHaveCount(0);
  expect(problems).toEqual([]);
});

test('renders with no errors and readable text in the dark, light and high-contrast themes', async ({ page }) => {
  const problems = await open(page);
  await page.locator('#w-pb-island').scrollIntoViewIfNeeded();
  await expect(page.locator('astro-island:has(#w-pb-island)')).not.toHaveAttribute('ssr', /.*/);
  await expectReadableInThemes(page);
  expect(problems).toEqual([]);
});

test('the legacy w-pb and the island follow each other, each labelled', async ({ page }) => {
  const problems = await open(page);
  await expect(page.locator('#w-pb-legacy-label')).toContainText('Legacy:');
  await expect(page.locator('#w-pb-island-label')).toContainText('Rebuilt:');
  const order = await page.evaluate(() => ['w-pb-legacy-label', 'w-pb', 'w-pb-island-label', 'w-pb-island']
    .map((id) => document.getElementById(id))
    .every((el, i, all) => i === 0 || !!(all[i - 1]!.compareDocumentPosition(el!) & Node.DOCUMENT_POSITION_FOLLOWING)));
  expect(order).toBe(true);
  expect(problems).toEqual([]);
});

test('island w-pb: a wrong prediction, then an edit and a right one', async ({ page }) => {
  const problems = await open(page);
  const w = page.locator('#w-pb-island');
  await w.scrollIntoViewIfNeeded();
  // client:visible: the island hydrates once it is on screen.
  await expect(page.locator('astro-island:has(#w-pb-island)')).not.toHaveAttribute('ssr', /.*/);
  await w.getByRole('radio', { name: /^3\b/ }).click();
  await w.getByRole('button', { name: 'check my prediction' }).click();
  await expect(w.getByText('Not what you predicted.')).toBeVisible();
  await expect(w.locator('[data-in-pullback="true"]')).toHaveCount(4);
  await w.getByRole('button', { name: 'ask again' }).click();
  await w.getByRole('button', { name: /^x₃/ }).click();
  await w.getByRole('button', { name: /^z₁/ }).click();
  await w.getByRole('radio', { name: /^3\b/ }).click();
  await w.getByRole('button', { name: 'check my prediction' }).click();
  await expect(w.getByText('Your prediction holds.')).toBeVisible();
  await expect(w.locator('[data-in-pullback="true"]')).toHaveCount(3);
  await expect(w.locator('.mv-commit-out .katex').first()).toBeVisible();
  expect(problems).toEqual([]);
});

test('island w-pb: "just show me" publishes its outcome as a bubbling mv:outcome event', async ({ page }) => {
  await page.addInitScript(() => {
    const w = window as unknown as { outcomes: unknown[] };
    w.outcomes = [];
    document.addEventListener('mv:outcome', (e) => w.outcomes.push((e as CustomEvent).detail));
  });
  const problems = await open(page);
  const w = page.locator('#w-pb-island');
  await w.scrollIntoViewIfNeeded();
  await expect(page.locator('astro-island:has(#w-pb-island)')).not.toHaveAttribute('ssr', /.*/);
  await w.getByRole('button', { name: 'just show me' }).click();
  await expect.poll(() => page.evaluate(() => (window as unknown as { outcomes: unknown[] }).outcomes))
    .toEqual([{ kind: 'prediction', widget: 'w-pb-island', item: 'w-pb-island', outcome: 'shown' }]);
  expect(problems).toEqual([]);
});
