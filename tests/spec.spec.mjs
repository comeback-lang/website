import { readFile } from 'node:fs/promises';
import { test, expect } from '@playwright/test';

const snapshot = JSON.parse(await readFile(new URL('../sites/www/src/data/compiler.json', import.meta.url), 'utf8'));

test('the reference and course remain noindex while in draft', async ({ page }) => {
  await page.goto('/spec/');
  const chapters = await page.locator('.spec-nav nav a').evaluateAll((links) => links.map((link) => link.pathname));
  expect(chapters).toContain('/spec/ownership/');
  for (const path of [...chapters, '/learn/']) {
    await page.goto(path);
    await expect(page.locator('meta[name="robots"]')).toHaveAttribute('content', 'noindex');
    if (path === '/learn/') continue;
    await expect(page.locator('.spec-meta')).toContainText(snapshot.commit.slice(0, 7));
    await expect(page.locator('.spec-nav [aria-current]')).toHaveAttribute('href', path);
    const ids = await page.locator('[id]').evaluateAll((nodes) => nodes.map((n) => n.id));
    expect(new Set(ids).size).toBe(ids.length);
    for (const width of [320, 768, 1280]) {
      await page.setViewportSize({ width, height: 800 });
      const overflow = await page.evaluate(() => document.documentElement.scrollWidth > window.innerWidth);
      expect(overflow, path + ' at ' + width).toBe(false);
    }
  }
});

test('the grammar links unquoted names and preserves every production', async ({ page }) => {
  await page.goto('/spec/grammar/');
  const names = [...snapshot.grammar.matchAll(/^(\w+)\s*=/gm)].map((match) => match[1]);
  const displayed = await page.locator('.production').evaluateAll((nodes) => nodes.map((n) => n.id));
  expect(displayed).toEqual(['newline', 'unicode_char', 'unicode_letter', 'unicode_digit', ...names]);
  await page.locator('#SourceFile a[href="#PackageClause"]').click();
  await expect(page.locator('#PackageClause')).toBeInViewport();
  await expect(page.locator('#keyword a')).toHaveCount(1);
  await expect(page.locator('#operator')).toContainText('"?"');
  await page.goto('/spec/builtins/');
  expect(await page.locator('article section').evaluateAll((nodes) => nodes.map((n) => n.id))).toEqual(snapshot.builtins);
});

test('search finds rules and grammar, and a lesson links back to the same rule', async ({ page }) => {
  await page.goto('/spec/');
  const search = page.getByRole('searchbox');
  await search.fill('nonsenseXYZ');
  await expect(page.getByRole('status')).toContainText('No matches');
  await search.press('Escape');
  await expect(page.locator('.spec-nav')).toBeVisible();
  await search.fill('parameterdecl');
  await search.press('Enter');
  await expect(page).toHaveURL(/grammar\/#ParameterDecl$/);
  await expect(page.locator('#ParameterDecl')).toBeInViewport();
  await search.fill('sink');
  await page.locator('.spec-matches a[href="/spec/ownership/#sink"]').click();
  await page.locator('#sink a[href="/learn/ownership/sink/"]').click();
  await page.locator('.lesson-reference a').click();
  await expect(page).toHaveURL(/ownership\/#sink$/);
  await expect(page.locator('#sink')).toBeInViewport();
  await page.emulateMedia({ media: 'print' });
  await expect(page.locator('.spec-side')).toBeHidden();
  await expect(page.locator('#sink')).toBeVisible();
});

test('the reference still works without scripts', async ({ browser }) => {
  const page = await browser.newPage({ javaScriptEnabled: false });
  await page.goto('/spec/');
  await expect(page.locator('.spec-search')).toBeHidden();
  await page.locator('.spec-nav a[href="/spec/types/"]').click();
  await page.locator('#optional a[href="/spec/grammar/#Type"]').click();
  await expect(page.locator('#Type')).toBeInViewport();
  await page.close();
});

test('a rule that is linked to stays in the window when the fonts arrive late', async ({ browser }) => {
  // Without scripts, so that nothing but the browser keeps the rule in its place.
  const page = await browser.newPage({ javaScriptEnabled: false });
  const waiting = [];
  let late = true;
  await page.route('**/*.woff2', (route) => (late ? waiting.push(route) : route.continue()));
  for (const [path, id] of [['/spec/grammar/', 'Type'], ['/spec/builtins/', 'append']]) {
    late = true;
    await page.goto(path + '#' + id, { waitUntil: 'commit' });
    const rule = page.locator('#' + id);
    await expect(rule).toBeInViewport();
    await expect.poll(() => waiting.length).toBeGreaterThan(0);
    const width = () => rule.evaluate((n) => [n, ...n.querySelectorAll('p')].map((e) => e.getBoundingClientRect().width));
    const before = await width();
    late = false;
    for (const route of waiting.splice(0)) await route.continue();
    await expect.poll(() => page.evaluate(() => document.fonts.status)).toBe('loaded');
    expect(await width(), path).toEqual(before);
    await expect(rule).toBeInViewport();
  }
  await page.close();
});

test('the generics rules and runnable lessons link to each other', async ({ page }) => {
  await page.goto('/spec/');
  const search = page.getByRole('searchbox');
  await search.fill('copyable');
  await search.press('Enter');
  await expect(page).toHaveURL('/spec/generics/#copyable');
  const links = await page.locator('.spec-related a[href^="/learn/generics/"]').evaluateAll((nodes) =>
    nodes.map((a) => ({ lesson: a.pathname, rule: a.closest('section').id })));
  await page.goto('/learn/');
  const available = await page.locator('.available a[href^="/learn/generics/"]').evaluateAll((nodes) => nodes.map((a) => a.pathname));
  expect(available).toContain('/learn/generics/type-parameters/');
  expect(links.map(({ lesson }) => lesson)).toEqual(available);
  for (const { lesson, rule } of links) {
    await page.goto(lesson);
    await expect(page.locator('#program [data-module]')).toHaveCount(1);
    await expect(page.locator('.lesson-reference a')).toHaveAttribute('href', '/spec/generics/#' + rule);
  }
});
