// The learning pages under /learn/, in Chromium under their Content Security Policy: every
// written lesson runs its program and breaks it exactly as recorded; the question about Go is
// asked once and every page follows the answer; readers who know Go can skip
// familiar explanations; without scripts every lesson is whole and shows no Go; nothing
// overflows at any width; and the course home leads on to the first lesson not read yet.
// How the pages look is tested with the other pages, in pages.spec.mjs.

import { readFile } from 'node:fs/promises';
import { test, expect } from '@playwright/test';

const www = new URL('../sites/www/src/', import.meta.url);
const course = JSON.parse(await readFile(new URL('data/course.json', www), 'utf8'));
const programs = JSON.parse(await readFile(new URL('samples/programs.json', www), 'utf8'));
const lessons = course.units
  .filter((unit) => unit.lessons)
  .flatMap((unit) => unit.lessons.filter((lesson) => lesson.written).map((lesson) => ({ ...lesson, path: `/learn/${unit.slug}/${lesson.slug}/` })));
const manifest = JSON.parse(await readFile(new URL('samples/manifest.json', www), 'utf8'));
const sample = (name, ext) => readFile(new URL(`samples/${name}${ext}`, www), 'utf8');

// answer sets what the reader said about Go before the page loads: "yes", "no", or nothing.
async function answer(page, go) {
  await page.addInitScript((go) => {
    if (!sessionStorage.getItem('answered')) {
      localStorage.clear();
      if (go) localStorage.setItem('cb-learn-go', go);
      sessionStorage.setItem('answered', 'yes');
    }
  }, go);
}

// wordsIn reads the words of the compiler from a block of code, in the form of the manifest.
const wordsIn = (block) =>
  block.locator('.cb-word').evaluateAll((marks) =>
    marks.map((mark) => {
      const line = mark.closest('.cb-line');
      const before = document.createRange();
      before.setStart(line, 0);
      before.setEndBefore(mark);
      return [Number(line.dataset.line) - 1, before.toString().length, mark.dataset.word];
    }),
  );

for (const lesson of lessons) {
  test(`${lesson.title} runs its program, and breaks and fixes it as recorded`, async ({ page }) => {
    const errors = [];
    page.on('console', (message) => message.type() === 'error' && errors.push(message.text()));
    page.on('pageerror', (error) => errors.push(error.message));
    await page.addInitScript(() => {
      navigator.clipboard.writeText = async (text) => { window.copied = text; };
    });
    await answer(page, 'no');
    await page.goto(lesson.path);

    const program = page.locator('#program [data-cell]');
    const name = await program.getAttribute('data-name');
    const { plant, native } = programs.find((p) => p.name === name) ?? {};
    expect(plant, `the program of ${lesson.path}`).toBeDefined();
    const source = await sample(name, '.cb');
    const expected = (await sample(name, '.out')).trimEnd();
    const diagnostic = (await sample(name, '.planted.txt')).trimEnd();

    // The words of the compiler stand in the right program alone, and are explained once.
    const { words } = manifest.programs.find((p) => p.name === name);
    expect(await wordsIn(program.locator('[data-version="fixed"]'))).toEqual(words);
    expect(await wordsIn(page.locator('#break [data-version="fixed"]'))).toEqual(words);
    await expect(page.locator('.cb-word')).toHaveCount(2 * words.length);
    await expect(page.locator('.words-note')).toHaveCount(words.length > 0 ? 1 : 0);

    await expect(program.locator('[data-output-text]')).toHaveText(expected);
    if (native) {
      await expect(program.getByRole('button', { name: 'Run' })).toHaveCount(0);
      await expect(program.locator('[data-output-note]')).toHaveText('native run, recorded');
      await expect(program).not.toHaveAttribute('data-module');
    } else {
      await program.getByRole('button', { name: 'Run' }).click();
      await expect(program.getByRole('button', { name: 'Run again' })).toBeVisible({ timeout: 10_000 });
      await expect(program.locator('[data-output-note]')).toHaveText('ran in your browser');
    }
    expect((await program.locator('[data-output-text]').textContent()).trimEnd()).toBe(expected);
    await program.getByRole('button', { name: 'Copy the program' }).click();
    expect(await page.evaluate(() => window.copied)).toBe(source.trimEnd() + '\n');

    const broken = page.locator('#break [data-cell]');
    await expect(broken.locator('[data-diagnostic] pre')).toHaveText(diagnostic);
    await expect(broken.getByRole('button', { name: 'Run' })).toBeHidden();
    await broken.getByRole('button', { name: 'Full file' }).click();
    expect((await broken.locator('[data-version="broken"] pre').textContent()).trimEnd()).toBe(source.replace(plant.find, plant.replace).trimEnd());
    await broken.getByRole('button', { name: 'Fix it' }).click();
    await expect(broken.locator('[data-diagnostic]')).toBeHidden();
    // Marked are the lines the fix writes, and only those: the rest of the fixed program is
    // the first and the last lines of the broken one, and a fix that only takes lines away
    // marks none.
    const fixedLines = source.trimEnd().split('\n');
    const brokenLines = source.replace(plant.find, plant.replace).trimEnd().split('\n');
    const marked = await broken.locator('[data-version="fixed"] [data-mark]').evaluateAll((lines) => lines.map((line) => Number(line.dataset.line)));
    const same = (a, b) => JSON.stringify(a) === JSON.stringify(b);
    if (marked.length === 0) {
      const taken = brokenLines.length - fixedLines.length;
      expect(taken).toBeGreaterThan(0);
      const cuts = fixedLines.map((_, k) => k).filter((k) => same(fixedLines, [...brokenLines.slice(0, k), ...brokenLines.slice(k + taken)]));
      expect(cuts.length).toBeGreaterThan(0);
    } else {
      const [a, b] = [marked[0], marked.at(-1)];
      const after = fixedLines.length - b;
      expect(marked).toEqual(Array.from({ length: b - a + 1 }, (_, i) => a + i));
      expect(fixedLines.slice(0, a - 1)).toEqual(brokenLines.slice(0, a - 1));
      expect(fixedLines.slice(b)).toEqual(brokenLines.slice(brokenLines.length - after));
      expect(fixedLines[a - 1]).not.toBe(brokenLines[a - 1]);
      expect(fixedLines[b - 1]).not.toBe(brokenLines[brokenLines.length - after - 1]);
    }
    if (native) {
      await expect(broken.getByRole('button', { name: 'Run' })).toHaveCount(0);
      await expect(broken.locator('[data-output-note]')).toHaveText('native run, recorded');
    } else {
      await broken.getByRole('button', { name: 'Run' }).click();
      await expect(broken.getByRole('button', { name: 'Run again' })).toBeVisible({ timeout: 10_000 });
    }
    await expect(broken.locator('[data-output]')).toBeVisible();
    expect((await broken.locator('[data-output-text]').textContent()).trimEnd()).toBe(expected);
    await broken.getByRole('button', { name: 'Break it again' }).click();
    await expect(broken.locator('[data-diagnostic]')).toBeVisible();
    await expect(broken.locator('[data-output]')).toBeHidden();
    expect(errors).toEqual([]);
  });
}

test('a button hides the words of the compiler, and every page follows it', async ({ page }) => {
  await answer(page, 'no');
  await page.goto('/learn/ownership/sink/');
  const program = page.locator('#program');
  const moved = program.locator('.cb-word[data-word="moved"]');
  const note = program.locator('.words-note p');
  await expect(moved).toBeVisible();
  await expect(note).toBeVisible();
  await expect(note.getByRole('link')).toHaveCount(0);
  // What is selected is the program alone.
  const selected = await program.locator('[data-version="fixed"] pre').evaluate((pre) => {
    getSelection().selectAllChildren(pre);
    return getSelection().toString();
  });
  expect(selected).toContain('archive(log)');
  expect(selected).not.toMatch(/moved|frees/);

  const hide = program.getByRole('button', { name: 'Hide the words' });
  const show = program.getByRole('button', { name: 'Show moved and frees' });
  await expect(show).toHaveCount(0);
  await hide.click();
  await expect(show).toBeFocused();
  await expect(moved).toBeHidden();
  await expect(note).toBeHidden();

  await page.goto('/learn/generics/optional-loops/');
  await expect(page.locator('#program .cb-word')).toBeHidden();
  await show.click();
  await expect(page.locator('#program .cb-word')).toBeVisible();
  await expect(page.locator('.words-note').getByRole('link', { name: 'Taking ownership: sink' })).toHaveAttribute('href', '/learn/ownership/sink/');
  await page.reload();
  await expect(hide).toBeVisible();
});

test('the question about Go is asked once, and every page follows the answer', async ({ page }) => {
  await answer(page, null);
  await page.goto('/learn/');
  const ask = page.getByRole('region', { name: 'Do you already know Go?' });
  await expect(ask).toBeVisible();
  await expect(page.locator('.mark').first()).toBeHidden();
  await ask.getByRole('button', { name: /^I know Go/ }).click();
  await expect(ask).toBeHidden();
  await expect(page.getByRole('link', { name: 'Start with lesson 1' })).toBeFocused();
  await expect(page.getByRole('switch', { name: 'I know Go' })).toHaveAttribute('aria-checked', 'true');
  await expect(page.locator('.mark').first()).toBeVisible();

  await page.goto('/learn/errors/or-return/');
  await expect(page.getByRole('region', { name: 'Do you already know Go?' })).toBeHidden();
  await expect(page.getByText('Different from Go')).toBeVisible();
  await expect(page.getByRole('heading', { name: 'In Go' })).toBeVisible();
  const program = page.locator('#program [data-cell]');
  await program.getByRole('tab', { name: 'main.go' }).click();
  await expect(program.locator('[data-version="go"]')).toBeVisible();
  await expect(program.locator('[data-output-note]')).toHaveText('go run, recorded');
  await expect(program.getByRole('button', { name: 'Run' })).toBeHidden();

  await page.getByRole('switch', { name: 'I know Go' }).click();
  await expect(page.getByRole('heading', { name: 'In Go' })).toBeHidden();
  await expect(program.getByRole('tab', { name: 'main.go' })).toBeHidden();
  await expect(program.locator('[data-version="fixed"]')).toBeVisible();
  await page.reload();
  await expect(page.locator('html')).toHaveAttribute('data-go', 'no');
  await expect(page.getByText('Different from Go')).toBeHidden();
});

test('familiar lessons keep the program, output and mistake in view for readers who know Go', async ({ page }) => {
  await answer(page, 'yes');
  await page.goto('/learn/basics/welcome-back/');
  await expect(page).toHaveTitle('Welcome back, World. · Learn comeback');
  await expect(page.getByText('Familiar from Go')).toBeVisible();
  await expect(page.locator('.lesson-lead:visible')).toContainText('standard output');
  await expect(page.locator('#program [data-output]')).toBeVisible();
  await expect(page.getByRole('tab', { name: 'main.go' })).toBeVisible();
  await expect(page.locator('#break [data-diagnostic]')).toBeVisible();
  const fold = page.getByRole('button', { name: /^How it works/ });
  await expect(fold).toHaveAttribute('aria-expanded', 'false');
  await expect(page.locator('#how-text')).toBeHidden();
  await fold.click();
  await expect(page.locator('#how-text')).toBeVisible();
  await fold.click();
  await page.getByRole('switch').click();
  await expect(fold).toBeHidden();
  await expect(page.locator('#how-text')).toBeVisible();
  await expect(page.locator('.lesson-lead:visible')).toContainText('greeting');
});

test('links open the requested section, including the folded explanation', async ({ page }) => {
  await answer(page, 'yes');
  await page.setViewportSize({ width: 1440, height: 900 });
  const path = '/learn/basics/welcome-back/';
  await page.goto(path + '#break');
  await expect(page.locator('#break-title')).toBeInViewport();
  await expect(page.locator('#how-text')).toBeHidden();
  await expect(page.locator('[data-read]')).toHaveCount(0);
  await page.goto(path + '#how');
  await expect(page.locator('#how-text')).toBeInViewport();
  await page.reload();
  await expect(page.locator('#how-text')).toBeInViewport();
  await page.locator('[data-fold]').click();
  await expect(page.locator('#how-text')).toBeHidden();
  await page.locator('[data-part="how"]').click();
  await expect(page.locator('#how-text')).toBeInViewport();
});

test('excerpts keep file line numbers and run and copy the complete programs', async ({ page }) => {
  await answer(page, 'yes');
  await page.addInitScript(() => {
    navigator.clipboard.writeText = async (text) => { window.copied = text; };
  });
  await page.goto('/learn/errors/or-return/');
  const program = page.locator('#program');
  const shown = program.locator('.cb-line:visible');
  await expect(program.locator('[data-excerpt-label]')).toHaveText('Excerpt · lines 23–27');
  await expect(shown).toHaveCount(5);
  await expect(shown.first()).toHaveAttribute('data-line', '23');
  await program.getByRole('button', { name: 'Copy the program' }).click();
  expect(await page.evaluate(() => window.copied)).toBe(await sample('showcase_or_return', '.cb'));
  await program.getByRole('button', { name: 'Run' }).click();
  await expect(program.locator('[data-output-note]')).toHaveText('ran in your browser');
  await expect(program.locator('[data-output-text]')).toHaveText(await sample('showcase_or_return', '.out'));

  await program.getByRole('tab', { name: 'main.go' }).click();
  await expect(program.locator('[data-excerpt-label]')).toHaveText('Excerpt · lines 29–39');
  await expect(shown.first()).toHaveAttribute('data-line', '29');
  await program.getByRole('button', { name: 'Copy the program' }).click();
  expect(await page.evaluate(() => window.copied)).toBe(await sample('showcase_or_return', '.go'));
  await program.getByRole('button', { name: 'Full file' }).click();
  await expect(shown.first()).toHaveAttribute('data-line', '1');
  await expect(program.locator('[data-excerpt-label]')).toBeHidden();
  await program.getByRole('button', { name: 'Excerpt' }).click();
  await expect(shown.first()).toHaveAttribute('data-line', '29');
  await page.getByRole('switch').click();
  await expect(shown.first()).toHaveAttribute('data-line', '1');
  await expect(shown).toHaveCount(36);
});

test('a line reference returns to main.cb and reveals code outside the excerpt', async ({ page }) => {
  await answer(page, 'yes');
  await page.goto('/learn/errors/or-return/');
  const program = page.locator('#program');
  await program.getByRole('tab', { name: 'main.go' }).click();
  const mention = page.locator('#how [data-line="24"]');
  await mention.hover();
  await expect(program.locator('[data-version="go"] [data-lit]')).toHaveCount(0);
  await mention.click();
  await expect(program.getByRole('tab', { name: 'main.cb' })).toHaveAttribute('aria-selected', 'true');
  await expect(program.locator('[data-lit]:visible')).toHaveText(['x := parse(a) or return', 'y := parse(b) or return']);
  await expect(program.locator('[data-excerpt-label]')).toBeVisible();
  await program.getByRole('tab', { name: 'main.go' }).click();
  await page.locator('#how [data-line="11"]').press('Enter');
  await expect(program.locator('[data-version="fixed"] [data-line="11"][data-lit]')).toBeInViewport();
  await expect(program.getByRole('button', { name: 'Excerpt' })).toHaveAttribute('aria-expanded', 'true');
});

test('without scripts every lesson is whole, with its recorded output, and shows no Go', async ({ browser }) => {
  const context = await browser.newContext({ javaScriptEnabled: false });
  const page = await context.newPage();
  for (const lesson of lessons) {
    await page.goto(lesson.path);
    await expect(page.locator('#program [data-output]')).toBeVisible();
    await expect(page.locator('#program [data-version="fixed"] [data-line="1"]')).toBeVisible();
    await expect(page.locator('#how p').first()).toBeVisible();
    await expect(page.locator('#break [data-diagnostic]')).toBeVisible();
    await expect(page.locator('#go')).toBeHidden();
    await expect(page.locator('.go-ask:visible, .mark:visible, [data-go-switch]:visible, [data-words-switch]:visible, [data-toc]:visible')).toHaveCount(0);
    await expect(page.locator('#program .cb-word:visible')).toHaveCount(await page.locator('#program .cb-line:visible .cb-word').count());
    await expect(page.locator('main button:visible')).toHaveCount(0);
  }
  await context.close();
});

test('the lessons fit at every width, with the whole file and the course open', async ({ page }) => {
  await answer(page, 'yes');
  for (const lesson of lessons) {
    await page.goto(lesson.path);
    if (lesson.go === 'familiar') await page.locator('[data-fold]').click();
    const expand = page.locator('#program').getByRole('button', { name: 'Full file' });
    if (await expand.count()) await expand.click();
    await expect(page.locator('#program [data-version="fixed"] [data-line="1"]')).toBeVisible();
    await page.locator('#break').getByRole('button', { name: 'Full file' }).click();
    await page.locator('details').evaluateAll((all) => all.forEach((el) => { el.open = true; }));
    for (const width of [320, 360, 390, 768, 912, 1024, 1280, 1440]) {
      await page.setViewportSize({ width, height: 800 });
      const overflows = await page.evaluate(() => {
        const nodes = [document.documentElement, ...document.querySelectorAll('pre, .cb-code, .cb-line, .cell, .rail, .toc')];
        return nodes.filter((node) => node.scrollWidth > node.clientWidth).map((node) => node.textContent.trim().slice(0, 50));
      });
      expect(overflows, `overflow in ${lesson.path} at ${width}px`).toEqual([]);
      // What wraps of a line of a compiler message stays to the right of its gutter.
      const under = await page.locator('[data-diagnostic] pre').evaluateAll((blocks) =>
        blocks.flatMap((block) => [...block.querySelectorAll('.cb-hang')].filter((line) => {
          const edge = line.firstElementChild.getBoundingClientRect().right;
          const range = document.createRange();
          range.selectNodeContents(line.lastElementChild);
          return [...range.getClientRects()].some((box) => box.width > 0 && box.left < edge - 0.5);
        }).map((line) => line.textContent.trim().slice(0, 50))),
      );
      expect(under, `message text under the gutter in ${lesson.path} at ${width}px`).toEqual([]);
    }
  }
});

test('the course is beside a lesson on a wide screen, and one line above it on a narrow one', async ({ page }) => {
  await answer(page, 'no');
  await page.setViewportSize({ width: 1280, height: 800 });
  await page.goto('/learn/unions/closed-unions/');
  const course = page.getByRole('navigation', { name: 'Course' });
  await expect(course.getByRole('link', { name: 'Closed unions' })).toBeVisible();
  await expect(course.getByRole('link', { name: 'Closed unions' })).toHaveAttribute('aria-current', 'page');
  await expect(page.locator('[data-toc]')).toBeVisible();
  await expect(page.locator('.toc-parts [aria-current="true"]')).toHaveText('The program');
  // All of it fits the window, so it stays in view; beside the page its title is no stop of Tab.
  await expect(course).toHaveAttribute('data-sticky', '');
  await page.mouse.wheel(0, 2000);
  await expect(course.getByRole('link', { name: 'Closed unions' })).toBeInViewport();
  await expect(course.locator('.rail-summary')).toHaveAttribute('tabindex', '-1');

  await page.setViewportSize({ width: 768, height: 800 });
  await expect(course.getByRole('link', { name: 'Closed unions' })).toBeHidden();
  await expect(course.getByText('3. Interfaces, unions and enums').first()).toBeVisible();
  await expect(page.locator('[data-toc]')).toBeHidden();
  await course.getByText('Learn comeback').click();
  await expect(course.getByRole('link', { name: 'Closed unions' })).toBeVisible();
});

test('the course home leads on to the first lesson not read yet', async ({ page }) => {
  await answer(page, 'no');
  await page.goto('/learn/');
  await expect(page.getByRole('link', { name: /^Continue/ })).toBeHidden();

  await expect(page.locator('.available a')).toHaveCount(lessons.length);
  await expect(page.locator('.lesson-soon:visible')).toHaveCount(0);
  await page.getByText('Full course outline').click();
  await expect(page.locator('.lesson-soon:visible')).toHaveCount(course.units.flatMap((unit) => unit.lessons ?? []).length - lessons.length);

  await page.goto(lessons[0].path);
  await page.locator('#next').scrollIntoViewIfNeeded();
  await expect(page.locator(`[data-lesson="basics/welcome-back"]`).first()).toHaveAttribute('data-read', '');
  await page.goto('/learn/');
  const resume = page.getByRole('link', { name: `Continue · ${lessons[1].title}` });
  await expect(resume).toBeVisible();
  await expect(resume).toHaveAttribute('href', lessons[1].path);
  await expect(page.getByText(`1 of ${lessons.length} available lessons read`)).toBeVisible();
  await expect(page.locator('.available .lesson-item-read:visible')).toHaveCount(1);
});

test('a mention of a line lights it, from the keyboard too, and brings it into view', async ({ page }) => {
  await answer(page, 'no');
  await page.setViewportSize({ width: 1280, height: 800 });
  await page.goto('/learn/unions/closed-unions/');
  const mention = page.locator('#how .line-ref', { hasText: 'line 36' });
  const line = page.locator('#program [data-version="fixed"] .cb-line[data-line="36"]');
  await mention.scrollIntoViewIfNeeded();
  await mention.focus();
  await expect(line).toHaveAttribute('data-lit', '');
  await page.keyboard.press('Enter');
  await expect(line).toBeInViewport();
  await mention.blur();
  await expect(line).not.toHaveAttribute('data-lit', '');
});

test('opening a familiar lesson leaves it unread even when its end is already visible', async ({ page }) => {
  await answer(page, 'yes');
  await page.setViewportSize({ width: 1440, height: 2200 });
  await page.goto(lessons[0].path);
  await expect(page.locator('#next')).toBeInViewport();
  await page.getByRole('link', { name: 'Course home' }).click();
  await expect(page.locator('.available [data-read]')).toHaveCount(0);
  await expect(page.locator('[data-start]')).toHaveAttribute('href', lessons[0].path);
  await page.locator('[data-start]').click();
  await page.locator('.toc-next').click();
  await expect(page.locator('[data-lesson="basics/welcome-back"]')).toHaveAttribute('data-read', '');
});

test('readers who finished the available lessons can review them', async ({ page }) => {
  await answer(page, 'yes');
  for (const lesson of lessons) {
    await page.goto(lesson.path);
    await page.locator('#next').scrollIntoViewIfNeeded();
    await expect(page.locator('.lesson-item:has([aria-current="page"])')).toHaveAttribute('data-read', '');
  }
  await page.goto('/learn/');
  await expect(page.locator('[data-progress]')).toContainText('You’re caught up');
  await expect(page.getByRole('link', { name: 'Review lessons' })).toHaveAttribute('href', lessons[0].path);
  await expect(page.locator('.available [data-read]')).toHaveCount(lessons.length);
});

test('the course outline stays within the page when Go badges and read checks are visible', async ({ page }) => {
  await answer(page, 'yes');
  await page.addInitScript((lessons) => {
    localStorage.setItem('cb-learn-read', JSON.stringify(lessons.map(({ path }) => path.split('/').slice(2, -1).join('/'))));
    localStorage.setItem('cb-learn-last', 'ownership/sink');
  }, lessons);
  await page.goto('/learn/');
  await page.getByText('Full course outline').click();
  await expect(page.locator('.course .lesson-item-read:visible')).toHaveCount(lessons.length);
  await page.getByText('How a lesson works').click();
  for (const width of [320, 360, 390, 768, 912, 1024, 1280, 1440]) {
    await page.setViewportSize({ width, height: 800 });
    const overflows = await page.evaluate(() => [...document.querySelectorAll('.learn-home, .course-unit, .lesson-item, .available a')]
      .filter((item) => item.scrollWidth > item.clientWidth).map((item) => item.innerText.slice(0, 60)));
    expect(overflows, `overflow at ${width}px`).toEqual([]);
  }
});

test('a constraint error shows the declaration to fix even when the diagnostic points at the call', async ({ page }) => {
  await answer(page, 'yes');
  await page.goto('/learn/generics/constraints/');
  const mistake = page.locator('#break');
  const term = mistake.locator('.cb-line[data-line="6"]:visible');
  await expect(term).toHaveText('int | ~string');
  await expect(mistake.locator('[data-diagnostic]')).toContainText('at main.cb:17');
  await mistake.getByRole('button', { name: 'Fix it' }).click();
  await expect(term).toHaveText('~int | ~string');
});
