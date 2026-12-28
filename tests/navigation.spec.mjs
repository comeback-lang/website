import { test, expect } from '@playwright/test';
import { readFile } from 'node:fs/promises';

test('the homepage links to the compiler and keeps both buttons together without scripts', async ({ browser }) => {
  const page = await browser.newPage({ javaScriptEnabled: false });
  await page.goto('/');
  await page.evaluate(() => document.fonts.ready);
  const hero = page.locator('.hero');
  const run = hero.getByRole('link', { name: 'Try it' });
  const star = hero.getByRole('link', { name: 'Star on GitHub', exact: true });
  const compare = hero.getByRole('link', { name: 'Compare with Go' });
  await expect(run).toHaveAttribute('href', '#try-it');
  await expect(star).toHaveAttribute('href', 'https://github.com/comeback-lang/comeback');
  await expect(compare).toHaveAttribute('href', '#differences');
  await run.press('Tab');
  await expect(star).toBeFocused();
  const icon = star.locator('svg').first();
  await expect(icon).toHaveCSS('fill', await icon.evaluate(el => getComputedStyle(el).color));
  await star.press('Tab');
  await expect(compare).toBeFocused();
  await expect(icon).toHaveCSS('fill', 'none');
  for (const width of [320, 390, 768, 1280]) {
    await page.setViewportSize({ width, height: 800 });
    const [first, second, third] = await Promise.all([run, star, compare].map(link => link.boundingBox()));
    expect(second.y).toBe(first.y);
    expect(second.x + second.width).toBeLessThanOrEqual(width);
    if (width === 1280) expect(third.y).toBe(first.y);
    else expect(third.y).toBeGreaterThan(first.y);
  }
  await page.close();
});

test('the desktop menu opens from the keyboard, dismisses and returns focus', async ({ page }) => {
  await page.goto('/');
  const menu = page.getByRole('navigation', { name: 'Main' });
  const language = menu.locator('.language-menu summary');
  const community = menu.locator('.community-menu summary');
  const visible = menu.locator('details[open]');
  await language.press('Enter');
  await page.keyboard.press('Tab');
  await expect(menu.getByRole('link', { name: 'Try it' })).toBeFocused();
  await page.keyboard.press('Escape');
  await expect(visible).toHaveCount(0);
  await expect(language).toBeFocused();
  await language.press('Space');
  await community.click();
  await expect(visible).toHaveCount(1);
  await expect(menu.getByRole('link', { name: 'Wallpapers' })).toBeVisible();
  await page.locator('h1').click();
  await expect(visible).toHaveCount(0);
  await community.click();
  await page.keyboard.press('Shift+Tab');
  await expect(visible).toHaveCount(0);
  await language.click();
  await menu.getByRole('link', { name: 'Status' }).click();
  await expect(visible).toHaveCount(0);
  await expect(page.locator('#status')).toBeInViewport();
});

test('the compact menu offers all the same destinations, even on a short screen', async ({ page }) => {
  await page.setViewportSize({ width: 320, height: 420 });
  await page.goto('/spec/');
  const menu = page.getByRole('navigation', { name: 'Main' });
  await menu.locator('summary:visible').click();
  const links = menu.getByRole('link');
  const destinations = (items) => items.evaluateAll((all) => all.map((link) => link.href).sort());
  const footer = await destinations(page.locator('footer nav a'));
  expect(await destinations(links)).toEqual(footer);
  expect(await destinations(menu.locator('.wide-nav a'))).toEqual(footer);
  await expect(links.filter({ hasText: 'Merch' })).toHaveAttribute('href', 'https://cblang.store');
  const playground = links.filter({ hasText: 'Playground' });
  await expect(playground).toHaveAttribute('href', 'https://cblang.run');
  expect(await playground.evaluate((a) => a.offsetHeight)).toBe(await links.first().evaluate((a) => a.offsetHeight));
  await links.filter({ hasText: 'Wallpapers' }).click();
  await expect(page).toHaveURL('/wallpapers/');
  await menu.locator('summary:visible').click();
  await expect(menu.locator('[aria-current]:visible')).toHaveAccessibleName('Wallpapers');
  await page.setViewportSize({ width: 1024, height: 768 });
  await expect(menu.locator('details[open]')).toHaveCount(0);
  await menu.locator('.community-menu summary').click();
  await expect(menu.locator('[aria-current]:visible')).toHaveAccessibleName('Wallpapers');
});

test('the gallery loads just six previews without scripts', async ({ browser }) => {
  const page = await browser.newPage({ javaScriptEnabled: false });
  const images = [];
  page.on('request', request => {
    if (request.resourceType() === 'image' && request.url().includes('/wallpapers/')) images.push(request.url());
  });
  await page.goto('/wallpapers/');
  expect(new Set(images).size).toBe(6);
  for (const url of images) expect(url).toContain('/wallpapers/previews/');
  await expect(page.getByRole('article')).toHaveCount(6);
  await page.close();
});

// Keep each set below the browser's limit on rapid downloads from the same page.
for (const design of ['Current', 'Ripple', 'Still']) {
  test(`${design} downloads in both themes at every advertised resolution without scripts`, async ({ browser }) => {
    const page = await browser.newPage({ javaScriptEnabled: false });
    await page.goto('/wallpapers/');
    for (const theme of ['Dracula', 'Catppuccin Mocha']) {
      const card = page.getByRole('article').filter({ has: page.getByRole('heading', { name: design + ' ' + theme }) });
      await expect(card.locator('img')).toHaveJSProperty('naturalWidth', 960);
      await expect(card.locator('a[download]')).toHaveCount(3);
      for (const [size, width, height] of [['1080p', 1920, 1080], ['1440p', 2560, 1440], ['4K', 3840, 2160]]) {
        const link = card.getByRole('link', { name: `Download ${design} in ${theme}, ${size} PNG` });
        if (size === '4K') {
          await expect(card.locator('a:has(img)')).toHaveAttribute('href', await link.getAttribute('href'));
        }
        const [download] = await Promise.all([page.waitForEvent('download'), link.click()]);
        const file = await readFile(await download.path());
        const name = (theme + '-' + design).toLowerCase().replace(' ', '-');
        expect(download.suggestedFilename()).toBe(`comby-${name}-${width}x${height}.png`);
        expect(file.subarray(0, 8).toString('hex')).toBe('89504e470d0a1a0a');
        expect([file.readUInt32BE(16), file.readUInt32BE(20)]).toEqual([width, height]);
      }
    }
    await page.close();
  });
}
