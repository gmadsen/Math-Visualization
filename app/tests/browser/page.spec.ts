// ABOUTME: Browser tests of the built category-theory page in its static form (no service): the template's shell and nothing
// ABOUTME: else, clean in three themes with readable text, all 14 legacy widgets start, two of them driven.
import { expect, test, type Page } from '@playwright/test';
import { expectReadableInThemes, startFront, watch, type Proc } from './harness';

const FRONT = 48760;
const NO_SERVICE = 48761; // nothing listens here: the front reports the service unreachable
const URL = `http://127.0.0.1:${FRONT}/category-theory.html`;

const LEGACY_WIDGETS = ['w-cat', 'w-fun', 'w-nat', 'w-yo', 'w-pb', 'w-adj', 'w-proof', 'w-product',
  'w-yo2', 'w-pushout', 'w-unit', 'w-mon-kleisli', 'w-kan', 'w-enr'];

let front: Proc;
test.beforeAll(async () => { front = await startFront(FRONT, NO_SERVICE); });
test.afterAll(async () => { await front.stop(); });

async function open(page: Page): Promise<string[]> {
  const problems = watch(page);
  await page.goto(URL);
  await page.waitForFunction(() => document.querySelectorAll('.quiz [data-role="check"]').length > 0);
  return problems;
}

test('renders with no errors and readable text in the dark, light and high-contrast themes', async ({ page }) => {
  const problems = await open(page);
  await expect(page.locator('.mv-service-mark')).toHaveText('static');
  await expectReadableInThemes(page);
  expect(problems).toEqual([]);
});

test('carries the topic pages\' own shell: bar, contents rail, page opening and page end', async ({ page }) => {
  const problems = await open(page);
  await expect(page.locator('nav.toc .sidetoc-drawer-toggle')).toHaveText('Contents');
  await expect(page.locator('nav.toc form.bar-search input[type="search"]')).toHaveCount(1);
  await expect(page.locator('nav.toc .mv-reader-menu')).not.toBeEmpty();
  await expect(page.locator('#sidetoc-aside a[href="#cat"]')).toHaveCount(1);
  await expect(page.locator('main > p.page-field a')).toHaveText('Algebra & homological');
  await expect(page.locator('main > .page-context #mv-lineage-mount')).toHaveCount(1);
  await expect(page.locator('main > .page-context .tours-featured')).toHaveCount(1);
  await expect(page.locator('footer.page-end details.changelog')).toHaveCount(1);
  expect(await page.evaluate(() => document.body.dataset.section)).toBe('algebra-and-homological');
  expect(problems).toEqual([]);
});

test('maths is typeset in the HTML itself, before any script runs',async ({ browser }) => {
  const ctx = await browser.newContext({ javaScriptEnabled: false });
  const page = await ctx.newPage();
  await page.goto(URL);
  expect(await page.locator('main .katex').count()).toBeGreaterThan(500);
  expect(await page.locator('main').innerText()).not.toMatch(/\$[^$\s][^$]*\$/);
  await expect(page.locator('main')).toBeVisible();
  await ctx.close();
});

test('all 14 legacy widgets initialise from their scripts', async ({ page }) => {
  const problems = await open(page);
  const raw = await (await page.request.get(URL)).text();
  const counts = await page.evaluate(({ ids, html }) => {
    const built = new DOMParser().parseFromString(html, 'text/html');
    return ids.map((id) => ({
      id,
      before: built.getElementById(id)?.querySelectorAll('*').length ?? -1,
      after: document.getElementById(id)?.querySelectorAll('*').length ?? -1,
    }));
  }, { ids: LEGACY_WIDGETS, html: raw });
  for (const c of counts) {
    expect(c.before, `${c.id} is in the built page`).toBeGreaterThanOrEqual(0);
    expect(c.after, `${c.id} drew something`).toBeGreaterThan(c.before);
  }
  expect(problems).toEqual([]);
});

test('legacy w-cat: building the composites meets the first goal', async ({ page }) => {
  const problems = await open(page);
  const w = page.locator('#w-cat');
  for (const n of [0, 2, 1, 3, 0, 3]) await w.locator('.cat-ob').nth(n).click();
  await expect(w.locator('.mv-targets')).toHaveAttribute('data-state', 'met');
  expect(problems).toEqual([]);
});

test('legacy w-pb: a prediction lights the pullback only after the reveal', async ({ page }) => {
  const problems = await open(page);
  const w = page.locator('#w-pb');
  await w.locator('.mv-choice').nth(1).click();
  await expect(w.locator('#pb-svg .pb-in')).toHaveCount(0);
  await w.locator('.mv-commit-reveal').click();
  await expect(w.locator('#pb-svg .pb-in')).toHaveCount(4);
  await expect(w.locator('.mv-commit')).toHaveClass(/is-right/);
  expect(problems).toEqual([]);
});

test('is the template\'s page: no island, no comparison label', async ({ page }) => {
  const problems = await open(page);
  await expect(page.locator('astro-island')).toHaveCount(0);
  await expect(page.locator('#w-pb-island')).toHaveCount(0);
  await expect(page.locator('.mv-compare-label')).toHaveCount(0);
  await expect(page.locator('main')).not.toContainText('Legacy:');
  expect(await page.evaluate(() => 'Astro' in window)).toBe(false);
  expect(problems).toEqual([]);
});
