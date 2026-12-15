// ABOUTME: Browser tests of the built category-theory page in its static form (no service): the template's shell, clean in three themes
// ABOUTME: with readable text, all 14 legacy widgets start, two legacy widgets driven, the island driven wrong then right.
import { expect, test, type Page } from '@playwright/test';
import { readabilityReport } from '../../../scripts/lib/contrast-check.mjs';
import { startFront, watch, type Proc } from './harness';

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
