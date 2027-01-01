// The pages of cblang.dev in a browser: how they look at three widths in both themes, that
// they load nothing from another origin and break no rule of their Content Security Policy,
// that every character is drawn with a font of the site, and that the theme switch works and
// is remembered.

import { test, expect } from '@playwright/test';

const pages = [
  ['index', '/'],
  ['style', '/style/'],
  ['comebackify', '/comebackify/'],
  ['wallpapers', '/wallpapers/'],
  ['spec', '/spec/'],
  ['learn', '/learn/'],
  ['lesson', '/learn/errors/or-return/'],
  ['words', '/learn/ownership/sink/'],
];
const widths = [360, 768, 1280];
const themes = ['light', 'dark'];

test('the main menu opens Learn, Spec and Comebackify and identifies the current section without scripts', async ({ browser }) => {
  const page = await browser.newPage({ javaScriptEnabled: false });
  const menu = page.getByRole('navigation', { name: 'Main' });
  const current = menu.locator('[aria-current]:visible');
  await page.goto('/');
  await expect(current).toHaveCount(0);
  for (const [label, path, child] of [
    ['Learn', '/learn/', '/learn/basics/welcome-back/'],
    ['Spec', '/spec/', '/spec/ownership/'],
  ]) {
    await menu.getByRole('link', { name: label, exact: true }).click();
    await expect(page).toHaveURL(path);
    await expect(current).toHaveAccessibleName(label);
    await expect(current).toHaveAttribute('aria-current', 'page');
    await page.goto(child);
    await expect(current).toHaveAccessibleName(label);
    await expect(current).toHaveAttribute('aria-current', 'location');
  }
  const community = menu.locator('.community-menu summary');
  await community.click();
  await menu.getByRole('link', { name: 'Comebackify' }).click();
  await expect(page).toHaveURL('/comebackify/');
  await community.click();
  await expect(current).toHaveAccessibleName('Comebackify');
  await expect(current).toHaveAttribute('aria-current', 'page');
  const project = page.getByRole('navigation', { name: 'Project' });
  await project.getByRole('link', { name: 'Compare with Go' }).click();
  await expect(page.locator('#differences')).toBeInViewport();
  await project.getByRole('link', { name: 'About comeback' }).click();
  await expect(page.locator('#foreword')).toBeInViewport();
  await page.close();
});

test('the header fits on one line at either side of the menu breakpoint', async ({ page }) => {
  await page.goto('/learn/');
  await page.evaluate(() => document.fonts.ready);
  const items = page.locator('.site-header :is(a, summary, button):visible');
  for (const width of [320, 360, 368, 390, 400, 540, 620, 768, 863, 864, 900, 1280]) {
    await page.setViewportSize({ width, height: 800 });
    const labels = width < 864 ? ['Menu'] : ['Language', 'Learn', 'Spec', 'Community', 'Playground'];
    await expect(items).toHaveText(['', ...labels, '']);
    const bounds = await items.evaluateAll((nodes) => nodes.map((node) => node.getBoundingClientRect().toJSON()));
    for (const [i, item] of bounds.entries()) {
      if (i) expect(item.left).toBeGreaterThan(bounds[i - 1].right);
      expect(Math.abs(item.y + item.height / 2 - bounds[0].y - bounds[0].height / 2)).toBeLessThan(1);
      expect(item.left).toBeGreaterThanOrEqual(0);
      expect(item.right).toBeLessThanOrEqual(width);
    }
  }
});

// open loads a page in a theme of the system and waits for its fonts, so that a picture of
// it does not depend on how fast the fonts arrived.
async function open(page, path, theme, width) {
  await page.setViewportSize({ width, height: 800 });
  await page.emulateMedia({ colorScheme: theme, reducedMotion: 'reduce' });
  await page.goto(path);
  await page.evaluate(() => document.fonts.ready);
}

// The revision of the compiler that the approved pictures show. A page names the one that its
// examples were made with, and another one there is no change of how the page looks.
const pictured = 'bba6459';

async function showPictured(page) {
  await page.locator('a[href*="/comeback/commit/"]').evaluateAll((links, pictured) => {
    for (const link of links) link.textContent = link.textContent.replace(/\b[0-9a-f]{7}\b/, pictured);
  }, pictured);
}

for (const [name, path] of pages) {
  for (const width of widths) {
    for (const theme of themes) {
      test(`${name} looks as approved at ${width} pixels, ${theme}`, async ({ page }) => {
        await open(page, path, theme, width);
        await showPictured(page);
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

  // A character missing from the site's fonts is drawn with a font of the reader's system,
  // which differs from reader to reader. Chromium tells which fonts drew each element's text.
  test(`${name} draws every character with a font of the site`, async ({ page }) => {
    await page.goto(path);
    await page.evaluate(() => document.fonts.ready);
    const cdp = await page.context().newCDPSession(page);
    await cdp.send('DOM.enable');
    await cdp.send('CSS.enable');
    const { root } = await cdp.send('DOM.getDocument', { depth: -1 });
    const fallbacks = [];
    const visit = async (node) => {
      if (node.nodeType === 1) {
        const { fonts } = await cdp.send('CSS.getPlatformFontsForNode', { nodeId: node.nodeId });
        for (const font of fonts) {
          if (font.isCustomFont) continue;
          const { outerHTML } = await cdp.send('DOM.getOuterHTML', { nodeId: node.nodeId });
          fallbacks.push(`${font.familyName} draws ${font.glyphCount} in ${outerHTML.slice(0, 120)}`);
        }
      }
      for (const child of node.children ?? []) await visit(child);
    };
    await visit(root);
    expect(fallbacks).toEqual([]);
  });
}

test('the wordmark cursor blinks unless the reader prefers reduced motion', async ({ page }) => {
  await page.emulateMedia({ reducedMotion: 'no-preference' });
  await page.goto('/');
  const cursor = page.locator('.site-home .wordmark-cursor');
  // Sample the actual animation without waiting on a wall clock.
  const opacity = await cursor.evaluate((block) => {
    const [blink] = block.getAnimations();
    blink.pause();
    return [0, 549, 550, 1099, 1100].map((time) => {
      blink.currentTime = time;
      return getComputedStyle(block).opacity;
    });
  });
  expect(opacity).toEqual(['1', '1', '0', '0', '1']);

  await page.emulateMedia({ reducedMotion: 'reduce' });
  await expect(cursor).toHaveCSS('animation-name', 'none');
  await expect(cursor).toHaveCSS('opacity', '1');
});

test('the switch changes the theme and the next visit keeps it', async ({ page }) => {
  await open(page, '/', 'light', 1280);
  const root = page.locator('html');
  const button = page.locator('#theme-switch');
  const home = page.getByRole('link', { name: 'comeback home' });
  const checkLogo = async (body, accent) => {
    await expect(home.locator('.upstream-body')).toHaveCSS('fill', body);
    await expect(home.locator('.wordmark-word')).toHaveCSS('fill', body);
    await expect(home.locator('.upstream-tail')).toHaveCSS('fill', accent);
    await expect(home.locator('.wordmark-cursor')).toHaveCSS('fill', accent);
  };
  await expect(button).toBeVisible();
  await expect(button).toHaveAttribute('aria-pressed', 'false');
  await expect(root).not.toHaveAttribute('data-theme');
  await checkLogo('rgb(17, 19, 24)', 'rgb(21, 128, 61)');

  await button.click();
  await expect(root).toHaveAttribute('data-theme', 'dark');
  await expect(button).toHaveAttribute('aria-pressed', 'true');
  await checkLogo('rgb(244, 244, 240)', 'rgb(74, 222, 128)');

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

test('the page, code and compiler messages fit even with the full text expanded', async ({ page }) => {
  await open(page, '/', 'dark', 1280);
  await page.locator('main details').evaluateAll((all) => all.forEach((el) => { el.open = true; }));

  async function checkWidths() {
    for (const width of [320, 360, 390, 768, 912, 1024, 1280]) {
      await page.setViewportSize({ width, height: 800 });
      const overflows = await page.evaluate(() => {
        const nodes = [document.documentElement, ...document.querySelectorAll('pre, .cb-code, .cb-line')];
        return nodes.filter((node) => node.scrollWidth > node.clientWidth)
          .map((node) => node.textContent.trim().slice(0, 50));
      });
      expect(overflows, `overflow at ${width}px`).toEqual([]);

      // A wrapped source line would leave the caret under the wrong column.
      const wrapped = await page.locator('.sample-diagnostic details[open] pre:visible').evaluateAll((blocks) =>
        blocks.flatMap((block) => [...block.querySelectorAll('.cb-hang > .tok-punct')].filter((gutter) => {
          if (!/^\d+ \|$/.test(gutter.textContent.trim())) return false;
          return gutter.nextElementSibling.getBoundingClientRect().height > parseFloat(getComputedStyle(block).lineHeight) + 1;
        }).map((gutter) => gutter.textContent)),
      );
      expect(wrapped, `wrapped diagnostic source at ${width}px`).toEqual([]);

      // What wraps of a line with a gutter stays to the right of the gutter.
      const under = await page.locator('pre:visible').evaluateAll((blocks) =>
        blocks.flatMap((block) => [...block.querySelectorAll('.cb-hang')].filter((line) => {
          const edge = line.firstElementChild.getBoundingClientRect().right;
          const range = document.createRange();
          range.selectNodeContents(line.lastElementChild);
          return [...range.getClientRects()].some((box) => box.width > 0 && box.left < edge - 0.5);
        }).map((line) => line.textContent.trim().slice(0, 50))),
      );
      expect(under, `diagnostic text under the gutter at ${width}px`).toEqual([]);
    }
  }

  const tabs = page.getByRole('tab');
  for (const tab of await tabs.all()) {
    await tab.click();
    const sample = page.getByRole('tabpanel');
    await sample.getByRole('button', { name: 'Run' }).click();
    await sample.getByRole('button', { name: 'Full file' }).click();
    await sample.getByText('Full diagnostic').click();
    await checkWidths();
    await sample.getByRole('button', { name: 'Fix it' }).click();
    await sample.getByRole('button', { name: 'Run again' }).click();
    await expect(sample).toHaveAttribute('data-ran', '');
    await sample.getByRole('button', { name: 'Full file' }).click();
    await checkWidths();
  }
});
