import { test, expect } from '@playwright/test';
import { readFile } from 'node:fs/promises';
import {
  fields,
  options,
  presets,
  initial,
  encode,
  decode,
  shuffle,
} from '../sites/www/src/comby/catalog.js';
import { illustration, layers, framing } from '../sites/www/src/comby/render.js';

const route = '/comebackify/';
const coffee = presets['coffee-break'];
const portrait = (page) => page.locator('#avatar svg').getAttribute('aria-label');

test('footer, persistence and canonical links', async ({ page, context, baseURL }) => {
  await context.grantPermissions(['clipboard-read', 'clipboard-write']);
  await page.goto('/');
  await page.getByRole('navigation', { name: 'Project' }).getByRole('link', { name: 'Comebackify' }).click();
  await expect(page).toHaveURL(route);
  const original = await portrait(page);
  await page.locator('[data-choice="coffee-break"]').click();
  const selected = await portrait(page);
  expect(selected).not.toBe(original);
  await page.reload();
  expect(await portrait(page)).toBe(selected);
  await page.locator('#copy').click();
  const href = await page.evaluate(() => navigator.clipboard.readText());
  expect(href).toBe(baseURL + route + '#' + encode(coffee));
  await page.locator('#reset').click();
  expect(await portrait(page)).toBe(original);
  await page.goto(href);
  expect(await portrait(page)).toBe(selected);
  await page.locator('[data-tab="face"]').click();
  await page.getByRole('button', { name: 'Vampire fangs' }).click();
  expect(await portrait(page)).toContain('Vampire fangs');
  await page.reload();
  expect(await portrait(page)).toContain('Vampire fangs');
});

test('lock keeps the selected extra through shuffle and reload, undo covers reset', async ({ page }) => {
  await page.goto(route + '#' + encode(coffee));
  await page.locator('[data-lock=extra]').click();
  await page.locator('#shuffle').click();
  const mixed = await portrait(page);
  expect(mixed).toContain('Extras Coffee');
  await page.locator('#undo').click();
  await expect(page.locator('[data-choice=coffee-break]')).toHaveAttribute('aria-pressed', 'true');
  await page.locator('#redo').click();
  expect(await portrait(page)).toBe(mixed);
  await page.reload();
  await expect(page.locator('[data-lock=extra]')).toHaveAttribute('aria-pressed', 'true');
  await page.locator('#reset').click();
  await page.keyboard.press('Control+z');
  expect(await portrait(page)).toBe(mixed);
  await page.locator('[data-tab=head]').click();
  await expect(page.locator('#custom-color')).toBeHidden();
  await page.locator('[data-tab=body]').click();
  await page.locator('input[type=color]').fill('#abc123');
  await expect(page.locator('#avatar svg')).toHaveAttribute('aria-label', /#abc123/);
});

test('sizes and downloads from a shared outfit under production headers', async ({ page }) => {
  const errors = [];
  page.on('pageerror', (e) => errors.push(e.message));
  page.on('console', (event) => {
    if (event.type() === 'error') errors.push(event.text());
  });
  await page.goto(route + '#' + encode(presets.debugger));
  await page.locator('[data-shape=circle]').click();
  await page.locator('#sizes').click();
  await expect(page.locator('#formats')).toBeHidden();
  expect(
    await page
      .locator('#actual-sizes svg')
      .evaluateAll((items) => items.map((s) => s.getBoundingClientRect().width)),
  ).toEqual([128, 64, 32]);
  await page.keyboard.press('Escape');
  for (const format of ['512', '1024', 'svg']) {
    await page.locator('#download').click();
    await page.selectOption('#format', format);
    if (format === '1024') await page.check('#transparent');
    // PNG encoding is asynchronous. Let the test deadline cover the click and export.
    const [file] = await test.step(`Download ${format}`, () =>
      Promise.all([
        page.waitForEvent('download'),
        page.locator('#formats button').click(),
      ]),
    );
    const data = await readFile(await file.path());
    if (format === 'svg') {
      expect(data.toString()).toBe(illustration(presets.debugger));
    } else {
      expect(data.readUInt32BE(16)).toBe(Number(format));
      expect(data.readUInt32BE(20)).toBe(Number(format));
      const corner = await page.evaluate(async (bytes) => {
        const blob = new Blob([Uint8Array.from(atob(bytes), (ch) => ch.charCodeAt(0))], {
          type: 'image/png',
        });
        const image = await createImageBitmap(blob);
        const ctx = document.createElement('canvas').getContext('2d');
        ctx.drawImage(image, 0, 0);
        return ctx.getImageData(0, 0, 1, 1).data[3];
      }, data.toString('base64'));
      expect(corner).toBe(format === '1024' ? 0 : 255);
    }
  }
  expect(errors).toEqual([]);
});

test('mobile categories, lock, custom color and scrolling', async ({ page }) => {
  await page.setViewportSize({ width: 320, height: 650 });
  await page.goto(route);
  await page.selectOption('#category', 'head');
  await page.locator('[data-choice=antenna]').click();
  await expect(page.locator('#avatar')).toBeInViewport();
  await page.locator('#mobile-lock').click();
  await page.locator('#shuffle').click();
  expect(await portrait(page)).toContain('Headwear Antenna');
  await page.selectOption('#category', 'tail');
  await expect(page.locator('#custom-color')).toBeVisible();
  await page.getByRole('button', { name: 'Rainbow' }).click();
  expect(await portrait(page)).toContain('Tail Rainbow');
  expect(await page.evaluate(() => document.documentElement.scrollWidth)).toBe(320);
});

test('storage denied and invalid links do not prevent editing', async ({ page }) => {
  await page.addInitScript(() =>
    Object.defineProperty(window, 'localStorage', {
      get() {
        throw Error('denied');
      },
    }),
  );
  await page.goto(route + '#v1/__proto__');
  await page.locator('#shuffle').click();
  await expect(page.locator('#reset')).toBeEnabled();
  await page.locator('#reset').click();
  await expect(page.locator('#reset')).toBeDisabled();
});

test('every pair of catalog choices renders and round-trips', () => {
  const invalid = [];
  for (const [i, a] of fields.entries())
    for (const b of fields.slice(i + 1)) {
      for (const first of Object.keys(options[a]))
        for (const second of Object.keys(options[b])) {
          const look = { ...initial, [a]: first, [b]: second };
          const code = encode(look);
          const svg = illustration(look);
          if (encode(decode(code)) !== code || /undefined|NaN|#null/.test(svg)) invalid.push(code);
        }
    }
  expect(invalid).toEqual([]);
  expect(shuffle(coffee, new Set(fields))).toEqual(coffee);
  for (const input of [
    'v1/',
    'v1/x',
    'v2/' + encode(coffee),
    encode(initial).replace('original', 'constructor'),
    encode(initial).replace('original', 'x000000"'),
  ])
    expect(decode(input)).toBeUndefined();
});

// Compare painted pixels in model space, not just rectangular bounding boxes.
// An accessory may rest on the body. It must never occupy the open arc with a prop.
test('the wardrobe leaves the inner arc and eyes clear', async ({ page }) => {
  const variants = (keys, visit, look = initial) => {
    if (!keys.length) return visit(look);
    const [key, ...rest] = keys;
    for (const id of Object.keys(options[key])) variants(rest, visit, { ...look, [key]: id });
  };
  const shapes = new Map(),
    checks = new Map();
  function index(markup) {
    if (!shapes.has(markup)) shapes.set(markup, shapes.size);
    return shapes.get(markup);
  }
  function compare(look, key, neighbors) {
    const parts = layers(look);
    const [span, cy] = framing(look.head);
    // Everything outside the circular avatar is forbidden, except the backdrop.
    parts.crop =
      '<circle cx="64" cy="' +
      cy +
      '" r="' +
      (span / 2 + 100) +
      '" fill="none" stroke="black" stroke-width="200"/>';
    if (look.eye === 'privateer' && key === 'eyeArt')
      parts.eyeArt = parts.eyeArt.slice(parts.eyeArt.indexOf('>') + 1);
    if (!parts[key]) return;
    for (const neighbor of neighbors) {
      if (!parts[neighbor]) continue;
      const a = index(parts[key]),
        b = index(parts[neighbor]);
      const label = [key, neighbor, look.head, look.face, look.extra, look.frames, look.eye].join(' ');
      if (!checks.has(a + '-' + b)) checks.set(a + '-' + b, [a, b, label]);
    }
  }
  variants(['face', 'extra', 'head'], (look) =>
    compare(look, 'prop', ['bodyArt', 'tailArt', 'crown', 'mouth', 'crop']),
  );
  variants(['head', 'frames', 'face'], (look) => compare(look, 'mouth', ['crown', 'eyeArt', 'crop']));
  variants(['face', 'extra', 'frames'], (look) => compare(look, 'prop', ['mouth', 'eyeArt']));
  variants(['eye', 'face'], (look) => compare(look, 'mouth', ['eyeArt']));
  // A pirate's strap runs underneath the hat by design. Check the patch itself.
  variants(['head', 'eye'], (look) => compare(look, 'eyeArt', ['crown']));
  variants(['head'], (look) => {
    for (const part of ['bodyArt', 'tailArt', 'crown', 'clasp', 'back'])
      compare({ ...look, mark: 'count-byte' }, part, ['crop']);
    compare({ ...look, mark: 'count-byte' }, 'clasp', ['crown']);
  });
  variants(['head', 'frames', 'face'], (look) => compare(look, 'eyeArt', ['crown']));
  const clashes = await page.evaluate(
    async ({ paths, pairs }) => {
      const canvas = document.createElement('canvas');
      canvas.width = canvas.height = 180;
      const ctx = canvas.getContext('2d', { willReadFrequently: true });
      const masks = await Promise.all(
        paths.map(async (markup) => {
          const image = new Image();
          image.src =
            'data:image/svg+xml,' +
            encodeURIComponent(
              '<svg xmlns="http://www.w3.org/2000/svg" width="180" height="180" viewBox="-20 -40 180 180">' +
                markup +
                '</svg>',
            );
          await image.decode();
          ctx.clearRect(0, 0, 180, 180);
          ctx.drawImage(image, 0, 0);
          const rgba = ctx.getImageData(0, 0, 180, 180).data;
          const mask = new Uint8Array(180 * 180);
          for (let i = 0; i < mask.length; i++) mask[i] = Number(rgba[4 * i + 3] > 127);
          return mask;
        }),
      );
      const failures = [];
      for (const [a, b, label] of pairs) {
        let pixels = 0,
          right = -1;
        for (let i = 0; i < masks[a].length; i++)
          if (masks[a][i] & masks[b][i]) {
            pixels++;
            right = Math.max(right, (i % 180) - 20);
          }
        if (pixels > 0) failures.push(label + ' ' + pixels + ' right ' + right);
      }
      return failures;
    },
    { paths: [...shapes.keys()], pairs: [...checks.values()] },
  );
  expect(clashes).toEqual([]);
});

test('a shared custom palette keeps the silhouette distinct, even with matching colors', () => {
  const look = { ...coffee, body: 'x101011', tail: 'x101011', bg: 'x101011' };
  expect(decode(encode(look))).toEqual(look);
  const { bodyArt, tailArt } = layers(look);
  for (const part of [bodyArt, tailArt]) {
    expect(part).toContain('stroke="#FFFFFF"');
    expect(part).toContain('fill="#101011"');
  }
  expect(decode(123)).toBeUndefined();
});
