// ABOUTME: Exercise the standalone lab using the notebook's Playwright installation.
const { test } = require('node:test');
const assert = require('node:assert/strict');
const { pathToFileURL } = require('node:url');
const { join } = require('node:path');
const { createRequire } = require('node:module');
const { chromium, firefox } = createRequire(join(__dirname, '../../scripts/package.json'))('playwright');

for (const engine of [firefox, chromium]) {
  test(engine.name() + ' prediction, recovery, dragging and narrow layout', async t => {
    const browser = await engine.launch();
    t.after(() => browser.close());
    const page = await browser.newPage({ viewport: { width: 1100, height: 910 } });
    const errors = [];
    page.on('pageerror', error => errors.push(error.message));
    await page.goto(pathToFileURL(join(__dirname,'index.html')).href);
    async function setPoint(index, real, imaginary) {
      await page.selectOption('#which', String(index));
      await page.fill('#re', String(real));
      await page.fill('#im', String(imaginary));
      await page.press('#apply','Enter');
    }
    await page.click('#inverse');
    await page.click('#check');
    assert.match(await page.innerText('#result'), /Try again.*0\.5/);
    await setPoint(7, .5, 0);
    await page.click('#check');
    assert.match(await page.innerText('#result'), /Within tolerance/);
    await setPoint(0, 1, 0);
    assert(await page.isDisabled('#check'));
    await setPoint(0, 0, 0);
    assert(await page.isEnabled('#check'));
    await page.click('#reset');
    const b = await page.locator('#image').boundingBox();
    // B prime starts at (0.5, 1) in a 6.5 by 6.5 chart.
    await page.mouse.move(b.x+b.width*(.5+.5/6.5), b.y+b.height*(.5-1/6.5));
    await page.mouse.down();
    await page.mouse.move(b.x+b.width*.65, b.y+b.height*.25, { steps: 5 });
    await page.mouse.up();
    assert.equal(await page.inputValue('#which'), '5');
    await page.setViewportSize({width:390, height:844});
    assert(await page.evaluate(() => document.documentElement.scrollWidth <= 390));
    assert.deepEqual(errors, []);
  });
}
