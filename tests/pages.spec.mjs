// The pages of cblang.dev in a browser: how they look at three widths in both themes, that
// they load nothing from another origin and break no rule of their Content Security Policy,
// and that the theme switch works and is remembered.

import { test, expect } from '@playwright/test';

const pages = [
  ['index', '/'],
  ['style', '/style/'],
];
const widths = [360, 768, 1280];
const themes = ['light', 'dark'];

// open loads a page in a theme of the system and waits for its fonts, so that a picture of
// it does not depend on how fast the fonts arrived.
async function open(page, path, theme, width) {
  await page.setViewportSize({ width, height: 800 });
  await page.emulateMedia({ colorScheme: theme, reducedMotion: 'reduce' });
  await page.goto(path);
  await page.evaluate(() => document.fonts.ready);
}

for (const [name, path] of pages) {
  for (const width of widths) {
    for (const theme of themes) {
      test(`${name} looks as approved at ${width} pixels, ${theme}`, async ({ page }) => {
        await open(page, path, theme, width);
        await expect(page).toHaveScreenshot(`${name}-${width}-${theme}.png`, { fullPage: true });
      });
    }
  }

  test(`${name} loads nothing from elsewhere and breaks no rule of its policy`, async ({ page, baseURL }) => {
    const origin = new URL(baseURL).origin;
    const elsewhere = [];
    const errors = [];
    page.on('request', (request) => {
      const url = new URL(request.url());
      if (url.origin !== origin) elsewhere.push(request.url());
    });
    page.on('console', (message) => {
      if (message.type() === 'error') errors.push(message.text());
    });
    page.on('pageerror', (error) => errors.push(error.message));
    const response = await page.goto(path);
    expect(response.headers()['content-security-policy']).toContain("default-src 'self'");
    await page.evaluate(() => document.fonts.ready);
    expect(elsewhere).toEqual([]);
    expect(errors).toEqual([]);
  });
}

test('the switch changes the theme and the next visit keeps it', async ({ page }) => {
  await open(page, '/', 'light', 1280);
  const root = page.locator('html');
  const button = page.locator('#theme-switch');
  await expect(button).toBeVisible();
  await expect(button).toHaveAttribute('aria-pressed', 'false');
  await expect(root).not.toHaveAttribute('data-theme');

  await button.click();
  await expect(root).toHaveAttribute('data-theme', 'dark');
  await expect(button).toHaveAttribute('aria-pressed', 'true');

  await page.reload();
  await expect(root).toHaveAttribute('data-theme', 'dark');
  await expect(button).toHaveAttribute('aria-pressed', 'true');

  await button.click();
  await expect(root).toHaveAttribute('data-theme', 'light');
  await expect(button).toHaveAttribute('aria-pressed', 'false');
});

test('every swatch of the style guide has its color', async ({ page }) => {
  await open(page, '/style/', 'light', 1280);
  const chips = page.locator('.swatch-chip');
  const count = await chips.count();
  expect(count).toBeGreaterThan(30);
  const missing = await chips.evaluateAll((all) =>
    all.filter((chip) => getComputedStyle(chip).backgroundColor === 'rgba(0, 0, 0, 0)').map((chip) => chip.className),
  );
  expect(missing).toEqual([]);
});
