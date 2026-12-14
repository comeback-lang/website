// The programs that run in the project page, in Chromium under the page's Content Security
// Policy: each prints exactly its expected output; a module that asks the host for more than
// the page provides is refused before it starts; a module that never ends is stopped after
// five seconds.

import { readFile } from 'node:fs/promises';
import { test, expect } from '@playwright/test';

const samples = new URL('../sites/www/src/samples/', import.meta.url);
const programs = JSON.parse(await readFile(new URL('programs.json', samples), 'utf8'));

// The broken build replays the compiler's captured message. Only Fix it and
// Run again start workers.
async function run(sample) {
  await sample.locator('.sample-run').click();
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

      await expect(sample.locator('.sample-run')).toHaveText('Fix it');
      expect(await run(sample)).toBe(expected);
      await expect(sample.locator('.sample-diagnostic')).toBeHidden();
      await expect(sample.locator('.sample-output')).toBeVisible();
      await copy.click();
      expect(await page.evaluate(() => window.copied)).toBe(source);
      expect(await run(sample)).toBe(expected);
      expect(workers).toHaveLength(2);

      await sample.getByRole('button', { name: 'Reset' }).click();
      await expect(sample.locator('.sample-output')).toBeHidden();
      await expect(sample.locator('.sample-diagnostic')).toBeHidden();
      await expect(sample.locator('.sample-run')).toHaveText('Run');
      expect(await file.textContent()).toBe(broken);
      expect(errors).toEqual([]);
    });
  }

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
  return run(sample);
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
  await context.close();
});
