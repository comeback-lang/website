// The programs that run in the project page, in Chromium under the page's Content Security
// Policy: each prints exactly its expected output; a module that asks the host for more than
// the page provides is refused before it starts; a module that never ends is stopped after
// five seconds.

import { readFile } from 'node:fs/promises';
import { test, expect } from '@playwright/test';

const samples = new URL('../sites/www/src/samples/', import.meta.url);
// The project page shows the three showcase programs, in this order; the learning pages
// show the others too, and tests/learn.spec.mjs tests them there.
const programs = JSON.parse(await readFile(new URL('programs.json', samples), 'utf8')).filter(({ name }) =>
  name.startsWith('showcase_'),
);

// Only Run again starts a worker, after the reader has seen the fix.
async function run(sample) {
  await sample.getByRole('button', { name: 'Run again' }).click();
  await expect(sample).toHaveAttribute('data-ran', '', { timeout: 10_000 });
  return sample.locator('.sample-output code').textContent();
}

test.describe('the programs of the page', () => {
  for (const [index, { name, plant }] of programs.entries()) {
    test(`${name} shows its real diagnostic, then runs the fix`, async ({ page }) => {
      const errors = [];
      const workers = [];
      page.on('worker', (worker) => workers.push(worker.url()));
      page.on('console', (message) => {
        if (message.type() === 'error') errors.push(message.text());
      });
      page.on('pageerror', (error) => errors.push(error.message));
      // Exercise Copy without writing to the system clipboard.
      await page.addInitScript(() => {
        navigator.clipboard.writeText = async (text) => { window.copied = text; };
      });
      await page.goto('/');
      await page.getByRole('tab').nth(index).click();
      const sample = page.getByRole('tabpanel');
      await expect(sample).toHaveCount(1);
      const source = await readFile(new URL(`${name}.cb`, samples), 'utf8');
      const broken = source.replace(plant.find, plant.replace);
      const diagnostic = await readFile(new URL(`${name}.planted.txt`, samples), 'utf8');
      const expected = await readFile(new URL(`${name}.out`, samples), 'utf8');
      const copy = sample.getByRole('button', { name: 'Copy full source' });
      await copy.click();
      expect(await page.evaluate(() => window.copied)).toBe(broken);
      const file = sample.locator('[data-version]:visible pre');
      await expect(file).not.toContainText('package main', { useInnerText: true });
      await sample.getByRole('button', { name: 'Full file' }).click();
      expect(await file.textContent()).toBe(broken);
      await expect(file).toContainText('package main', { useInnerText: true });

      await sample.getByRole('button', { name: 'Run' }).click();
      await expect(sample.locator('.sample-output')).toBeHidden();
      await expect(sample.locator('.sample-diagnostic')).toBeVisible();
      await sample.getByText('Full diagnostic').click();
      const message = await sample.locator('.sample-diagnostic pre').allTextContents();
      expect(message.join('\n')).toBe(diagnostic.trimEnd());
      expect(workers).toHaveLength(0);

      await sample.getByRole('button', { name: 'Fix it' }).click();
      await expect(sample.locator('.sample-diagnostic')).toBeHidden();
      await expect(sample.locator('.sample-output')).toBeHidden();
      await expect(sample.locator('.sample-output code')).toBeEmpty();
      await expect(sample.locator('[data-version="fixed"] [data-mark]').first()).toBeVisible();
      await expect(sample.locator('p[data-step="fixed"]')).toBeVisible();
      await copy.click();
      expect(await page.evaluate(() => window.copied)).toBe(source);
      expect(workers).toHaveLength(0);

      expect(await run(sample)).toBe(expected);
      expect(workers).toHaveLength(1);
      await expect(sample.locator('.sample-output')).toBeVisible();
      await expect(sample.locator('p[data-step="result"]')).toBeVisible();
      await expect(sample.locator('.sample-run')).toBeHidden();
      await expect(sample.locator('.sample-reset')).toBeFocused();

      await sample.getByRole('button', { name: 'Reset' }).click();
      await expect(sample.locator('.sample-output')).toBeHidden();
      await expect(sample.locator('.sample-diagnostic')).toBeHidden();
      await expect(sample.getByRole('button', { name: 'Run', exact: true })).toBeFocused();
      expect(await file.textContent()).toBe(broken);
      expect(errors).toEqual([]);
    });
  }

  test('Run, Fix it and Run again stay under the pointer', async ({ page }) => {
    await page.goto('/#try-it');
    await page.evaluate(() => document.fonts.ready);
    for (const width of [360, 1280]) {
      await page.setViewportSize({ width, height: 740 });
      for (const tab of await page.getByRole('tab').all()) {
        await tab.click();
        await page.locator('#try-it').evaluate((section) => section.scrollIntoView());
        const sample = page.getByRole('tabpanel');
        const button = sample.locator('.sample-run');
        const box = await button.boundingBox();
        for (const label of ['Run', 'Fix it', 'Run again']) {
          await expect(button).toHaveText(label);
          await page.mouse.click(box.x + box.width / 2, box.y + box.height / 2);
        }
        await expect(sample).toHaveAttribute('data-step', 'result');
        await sample.getByRole('button', { name: 'Reset' }).click();
      }
    }
  });

  test('the proof links to Ownership and back without resetting the example', async ({ page }) => {
    await page.goto('/#proof');
    const proof = page.locator('#proof');
    const example = proof.getByRole('link', { name: 'Try the ownership example' });
    const ownership = page.getByRole('tab', { name: /Ownership/ });
    const sample = page.locator('#ownership');
    const link = sample.getByRole('link', { name: 'See what we proved' });
    await example.click();
    await expect(ownership).toBeFocused();
    await expect(ownership).toHaveAttribute('aria-selected', 'true');
    await expect(link).toBeHidden();
    await sample.getByRole('button', { name: 'Run' }).click();
    await expect(sample.locator('.sample-diagnostic')).toContainText('E0703');
    await link.click();
    await expect(proof).toBeInViewport();
    await example.click();
    await expect(sample).toHaveAttribute('data-step', 'error');
    await sample.getByRole('button', { name: 'Fix it' }).click();
    await expect(link).toBeVisible();
    await run(sample);
    await link.click();
    await example.click();
    await expect(sample.locator('.sample-output')).toBeVisible();
    await sample.getByRole('button', { name: 'Reset' }).click();
    await expect(link).toBeHidden();
  });

  test('a direct link opens the right example with the tabs in view', async ({ page }) => {
    await page.setViewportSize({ width: 360, height: 740 });
    await page.goto('/#ownership');
    await expect(page.getByRole('tabpanel')).toHaveAttribute('id', 'ownership');
    await expect(page.getByRole('tablist')).toBeInViewport({ ratio: 1 });
    await page.getByRole('tab', { name: /Ownership/ }).press('ArrowLeft');
    await expect(page).toHaveURL(/#unions$/);
    await expect(page.getByRole('tabpanel')).toHaveAttribute('id', 'unions');
  });

  test('keyboard navigation keeps each example at its own step', async ({ page }) => {
    await page.goto('/');
    const tabs = page.getByRole('tab');
    await page.getByRole('tabpanel').getByRole('button', { name: 'Run' }).click();
    await tabs.first().focus();
    await page.keyboard.press('ArrowLeft');
    await expect(tabs.last()).toBeFocused();
    await expect(page.getByRole('tabpanel')).toHaveAttribute('data-step', 'start');
    await page.keyboard.press('ArrowRight');
    await expect(tabs.first()).toBeFocused();
    await expect(page.getByRole('tabpanel')).toHaveAttribute('data-step', 'error');
  });
});

// Two modules made by hand, byte by byte: one that loops for ever, and one that asks the
// host for fd_close, which the page does not provide.
const name = (text) => [text.length, ...new TextEncoder().encode(text)];
const section = (id, bytes) => [id, bytes.length, ...bytes];
const header = [0x00, 0x61, 0x73, 0x6d, 0x01, 0x00, 0x00, 0x00];
const memory = section(5, [1, 0, 1]);
const exports = (start) => section(7, [2, ...name('memory'), 2, 0, ...name('_start'), 0, start]);
const forever = [
  ...header,
  ...section(1, [1, 0x60, 0, 0]),
  ...section(3, [1, 0]),
  ...memory,
  ...exports(0),
  ...section(10, [1, 7, 0, 0x03, 0x40, 0x0c, 0x00, 0x0b, 0x0b]),
];
const asksMore = [
  ...header,
  ...section(1, [2, 0x60, 1, 0x7f, 1, 0x7f, 0x60, 0, 0]),
  ...section(2, [1, ...name('wasi_snapshot_preview1'), ...name('fd_close'), 0, 0]),
  ...section(3, [1, 1]),
  ...memory,
  ...exports(1),
  ...section(10, [1, 2, 0, 0x0b]),
];

// runModule points the first Run button at a module served by the test, and runs it.
async function runModule(page, bytes) {
  await page.route('**/test-module.wasm', (route) =>
    route.fulfill({ status: 200, contentType: 'application/wasm', body: Buffer.from(bytes) }),
  );
  await page.goto('/');
  const sample = page.locator('[data-sample]').first();
  await sample.locator('.sample-run').evaluate((button) => {
    button.dataset.module = '/test-module.wasm';
  });
  await sample.locator('.sample-run').click();
  await sample.getByRole('button', { name: 'Fix it' }).click();
  const output = await run(sample);
  await expect(sample.getByRole('button', { name: 'Run again' })).toBeEnabled();
  return output;
}

test('a module that asks for more than the page provides is refused', async ({ page }) => {
  expect(await runModule(page, asksMore)).toBe(
    'not run: the module asks for wasi_snapshot_preview1.fd_close, which this page does not provide\n',
  );
});

test('a module that never ends is stopped after five seconds', async ({ page }) => {
  const started = Date.now();
  expect(await runModule(page, forever)).toBe('stopped after five seconds\n');
  expect(Date.now() - started).toBeGreaterThanOrEqual(5000);
});

test('without scripts, no Run button shows', async ({ browser }) => {
  const context = await browser.newContext({ javaScriptEnabled: false });
  const page = await context.newPage();
  await page.goto('/');
  await expect(page.locator('[data-sample]')).toHaveCount(programs.length);
  await expect(page.locator('#try-it button:visible')).toHaveCount(0);
  await expect(page.locator('[data-version="fixed"]:visible')).toHaveCount(programs.length);
  await expect(page.locator('.sample-diagnostic:visible')).toHaveCount(programs.length);
  await page.locator('#proof a[href="#ownership"]').click();
  await expect(page.locator('#ownership')).toBeInViewport();
  await page.locator('#ownership a[href="#proof"]').click();
  await expect(page.locator('#proof')).toBeInViewport();
  await context.close();
});
