// The learning pages under /learn/, once they are drawn: the answer about Go, what the
// reader has read, the course and the parts beside a lesson, and the cells.
//
// What the reader says and reads stays in this browser, in localStorage, and is sent
// nowhere: cb-learn-go ("yes" or "no"), cb-learn-words ("no" once the words of the compiler
// are turned off), cb-learn-read (the lessons read, as "unit/lesson") and cb-learn-last (the
// lesson opened last). Without scripts the pages are complete: every
// lesson in full, with no Go, and each cell with its recorded output or message.

import { run } from './wasi-run.js';

const root = document.documentElement;

function load(key) {
  try {
    return localStorage.getItem(key);
  } catch {
    return null;
  }
}

function save(key, value) {
  try {
    localStorage.setItem(key, value);
  } catch {
    // A browser that keeps nothing forgets the answer with the page; nothing else changes.
  }
}

// Go: the question, asked until it is answered, and the switches that change the answer.

const switches = [...document.querySelectorAll('[data-go-switch]')];
const cells = new Map();
const fold = document.querySelector('[data-fold]');

function explain(open) {
  fold.setAttribute('aria-expanded', open);
  document.getElementById(fold.getAttribute('aria-controls')).hidden = !open;
}

if (fold) {
  fold.addEventListener('click', () => explain(fold.getAttribute('aria-expanded') !== 'true'));
  // Following a link to the explanation also opens it, even on a second click on #how.
  document.querySelector('[data-part="how"]').addEventListener('click', () => explain(true));
  window.addEventListener('hashchange', () => {
    if (location.hash === '#how') explain(true);
  });
}

function applyPreference() {
  const go = root.dataset.go === 'yes';
  for (const control of switches) control.setAttribute('aria-checked', go);
  if (fold) {
    fold.hidden = !go;
    document.querySelector('[data-heading]').hidden = go;
    explain(!go || location.hash === '#how');
  }
  for (const [element, cell] of cells) {
    if (!go) cell.show('cb');
    if (element.dataset.state === 'ready') cell.full(!go);
  }
}

function answerGo(answer) {
  root.dataset.go = answer;
  save('cb-learn-go', answer);
  applyPreference();
}

for (const control of switches) {
  control.hidden = false;
  control.addEventListener('click', () => answerGo(control.getAttribute('aria-checked') === 'true' ? 'no' : 'yes'));
}

for (const button of document.querySelectorAll('[data-go-answer]')) {
  button.addEventListener('click', () => {
    answerGo(button.dataset.goAnswer);
    // The question is gone; go on from the top of what it was asked for.
    [...document.querySelectorAll('[data-go-focus]')].find((target) => !target.hidden)?.focus();
  });
}

// The words of the compiler between the code: the button that hides them, and shows them again.

for (const control of document.querySelectorAll('[data-words-switch]')) {
  control.hidden = false;
  control.addEventListener('click', () => {
    const on = root.dataset.words === 'no';
    if (on) delete root.dataset.words;
    else root.dataset.words = 'no';
    save('cb-learn-words', on ? 'yes' : 'no');
  });
}

// What the reader has read: a check beside each lesson read, and a count for each unit.

let read;
try {
  read = new Set(JSON.parse(load('cb-learn-read') ?? '[]'));
} catch {
  read = new Set();
}

function showRead() {
  for (const item of document.querySelectorAll('[data-lesson]')) item.toggleAttribute('data-read', read.has(item.dataset.lesson));
  for (const unit of document.querySelectorAll('[data-unit]')) {
    const count = unit.querySelector('[data-count]');
    const lessons = unit.querySelectorAll('[data-lesson]');
    const done = unit.querySelectorAll('[data-read]').length;
    count.textContent = `${done} of ${lessons.length} read`;
    count.hidden = done === 0;
  }
}
showRead();

// The course home: once the reader has opened a lesson, the way in is the first lesson not
// read yet, from the one opened last.

const start = document.querySelector('[data-start]');
if (start) {
  const available = [...document.querySelectorAll('.available [data-lesson]')];
  const last = load('cb-learn-last');
  const index = available.findIndex((item) => item.dataset.lesson === last);
  if (index >= 0) {
    const next = available.slice(index).concat(available.slice(0, index)).find((item) => !read.has(item.dataset.lesson));
    const done = available.filter((item) => read.has(item.dataset.lesson)).length;
    const progress = document.querySelector('[data-progress]');
    document.querySelector('[data-intro]').hidden = true;
    progress.hidden = false;
    progress.textContent = `${done} of ${available.length} available lessons read`;
    if (next) {
      start.href = next.querySelector('a').getAttribute('href');
      start.querySelector('span').textContent = `Continue · ${next.querySelector('.lesson-item-title').textContent}`;
    } else {
      progress.textContent = `You’re caught up. ${progress.textContent}.`;
      start.querySelector('span').textContent = 'Review lessons';
    }
  }
}

// Seeing the end on initial layout (or by opening a deep link) isn't reading the lesson.
// Count a scroll to the end, or an explicit choice to move on to the next lesson.
const lesson = document.querySelector('[data-lesson-id]');
if (lesson) {
  const id = lesson.dataset.lessonId;
  save('cb-learn-last', id);
  const end = document.getElementById('next');
  const finish = () => {
    if (read.has(id)) return;
    read.add(id);
    save('cb-learn-read', JSON.stringify([...read]));
    showRead();
  };
  for (const link of document.querySelectorAll('.pager-next, .toc-next, .pager-end a')) {
    link.addEventListener('click', finish);
  }
  if (!read.has(id)) {
    // Wait for the whole pager. Its top can peek into view alongside the diagnostic.
    let above = false;
    const seen = new IntersectionObserver(([entry]) => {
      if (above && entry.intersectionRatio === 1 && window.scrollY > 0) {
        seen.disconnect();
        finish();
      }
      above = entry.boundingClientRect.bottom > window.innerHeight;
    }, { threshold: 1 });
    seen.observe(end);
  }
}

// The frame: beside the page the course is always open; above it, on a narrow screen, it
// starts closed, to one line. The parts of a lesson are only shown beside it.

const rail = document.querySelector('.rail');
const frame = rail?.querySelector('[data-rail]');
const body = document.querySelector('.learn-body');
const main = document.querySelector('.learn-main');
const toc = document.querySelector('[data-toc]');
let stacked;

function layout() {
  if (rail) {
    const now = body.getBoundingClientRect().left < rail.getBoundingClientRect().right;
    if (now !== stacked) {
      stacked = now;
      rail.toggleAttribute('data-stacked', now);
      frame.open = !now;
      // Beside the page the title of the course opens nothing, so it is not a stop of Tab.
      frame.querySelector('summary').tabIndex = now ? 0 : -1;
    }
    // The course stays in view while the reader scrolls, when all of it fits the window.
    // Its top in the stylesheet is the margin kept above it, and as much is kept below.
    const room = window.innerHeight - 2 * parseFloat(getComputedStyle(rail).top);
    rail.toggleAttribute('data-sticky', !stacked && rail.scrollHeight <= room);
  }
  if (toc) toc.toggleAttribute('data-wrapped', toc.getBoundingClientRect().left < main.getBoundingClientRect().right);
}

// Without scripts the parts would only wrap below the lesson, so they wait for this.
if (toc) toc.hidden = false;
if (rail || toc) {
  layout();
  const watch = new ResizeObserver(layout);
  watch.observe(document.querySelector('[data-learn]'));
  if (rail) watch.observe(rail);
  window.addEventListener('resize', layout);
}
frame?.querySelector('summary').addEventListener('click', (event) => {
  if (!stacked) event.preventDefault();
});

// The part of the lesson the reader is in, marked in the parts beside it.

if (toc) {
  const links = [...toc.querySelectorAll('[data-part]')];
  const parts = links.map((link) => document.getElementById(link.dataset.part));
  let frameRequest = 0;
  const mark = () => {
    frameRequest = 0;
    const line = window.innerHeight / 2;
    // At the top of the lesson the first part is the one ahead.
    let current = parts.findIndex((part) => part.offsetParent !== null);
    parts.forEach((part, i) => {
      if (part.offsetParent !== null && part.getBoundingClientRect().top < line) current = i;
    });
    links.forEach((link, i) => (i === current ? link.setAttribute('aria-current', 'true') : link.removeAttribute('aria-current')));
  };
  window.addEventListener('scroll', () => (frameRequest ||= requestAnimationFrame(mark)), { passive: true });
  new ResizeObserver(mark).observe(lesson);
  mark();
}

// The cells. A cell is "ready" (the program), "broken" (the planted mistake and its
// message) or "fixed" (the program again, after Fix it); a ready cell may show main.go.

for (const element of document.querySelectorAll('[data-cell]')) {
  const version = (name) => element.querySelector(`[data-version="${name}"]`);
  const files = [...element.querySelectorAll('[data-show]')];
  const expand = element.querySelector('[data-expand]');
  const label = element.closest('section').querySelector('[data-excerpt-label]');
  const copy = element.querySelector('[data-copy]');
  const fix = element.querySelector('[data-fix]');
  const breakAgain = element.querySelector('[data-break]');
  const runButton = element.querySelector('[data-run]');
  const native = !element.dataset.module;
  const runLabel = runButton.querySelector('span');
  const diagnostic = element.querySelector('[data-diagnostic]');
  const output = element.querySelector('[data-output]');
  const outputText = output.querySelector('[data-output-text]');
  const outputNote = output.querySelector('[data-output-note]');
  let file = 'cb';

  function render() {
    const state = element.dataset.state;
    if (expand) {
      const full = element.hasAttribute('data-full');
      expand.setAttribute('aria-expanded', full);
      expand.textContent = full ? 'Excerpt' : 'Full file';
      if (label) {
        label.hidden = full;
        label.textContent = `Excerpt · lines ${version(file === 'go' ? 'go' : 'fixed').dataset.range}`;
      }
    }
    version('fixed').hidden = file !== 'cb' || state === 'broken';
    if (version('broken')) version('broken').hidden = state !== 'broken';
    if (version('go')) version('go').hidden = file !== 'go';
    if (diagnostic) diagnostic.hidden = state !== 'broken';
    if (fix) fix.hidden = state !== 'broken';
    if (breakAgain) breakAgain.hidden = state !== 'fixed';
    runButton.hidden = native || state === 'broken' || file === 'go';
    for (const tab of files) {
      const selected = tab.dataset.show === file;
      tab.setAttribute('aria-selected', selected);
      tab.tabIndex = selected ? 0 : -1;
    }
  }

  function recorded(note) {
    outputText.textContent = output.dataset.recorded;
    outputNote.textContent = note;
    output.hidden = false;
  }

  const cell = {
    full(value) {
      if (!expand) return;
      element.toggleAttribute('data-full', value);
      render();
    },
    show(name) {
      if (name === file || !version(name === 'go' ? 'go' : 'fixed')) return;
      file = name;
      if (element.dataset.state === 'ready') recorded(name === 'go' ? 'go run, recorded' : native ? 'native run, recorded' : 'recorded');
      render();
    },
  };
  cells.set(element, cell);

  for (const tab of files) {
    tab.addEventListener('click', () => cell.show(tab.dataset.show));
    tab.addEventListener('keydown', (event) => {
      if (event.key !== 'ArrowLeft' && event.key !== 'ArrowRight') return;
      event.preventDefault();
      const other = files.find((candidate) => candidate !== tab && candidate.offsetParent !== null);
      if (!other) return;
      cell.show(other.dataset.show);
      other.focus();
    });
  }

  expand?.addEventListener('click', () => cell.full(!element.hasAttribute('data-full')));

  fix?.addEventListener('click', () => {
    element.dataset.state = 'fixed';
    render();
    if (native) {
      recorded('native run, recorded');
      breakAgain.focus();
    } else {
      runButton.focus();
    }
  });

  breakAgain?.addEventListener('click', () => {
    element.dataset.state = 'broken';
    output.hidden = true;
    outputText.replaceChildren();
    render();
    fix.focus();
  });

  if (copy && navigator.clipboard) {
    const status = copy.querySelector('span');
    let timer;
    copy.addEventListener('click', async () => {
      const shown = [...element.querySelectorAll('[data-version]')].find((source) => !source.hidden);
      try {
        await navigator.clipboard.writeText(shown.querySelector('pre').textContent);
        copy.dataset.copied = '';
        status.textContent = 'Copied';
      } catch {
        status.textContent = 'Copy failed';
      }
      clearTimeout(timer);
      timer = setTimeout(() => {
        delete copy.dataset.copied;
        status.textContent = '';
      }, 1800);
    });
  } else if (copy) {
    copy.hidden = true;
  }

  runButton.addEventListener('click', () => {
    if (runButton.getAttribute('aria-disabled') === 'true') return;
    outputText.replaceChildren();
    outputNote.textContent = 'running in your browser';
    output.hidden = false;
    // Keep keyboard focus on the button while its worker runs.
    runButton.setAttribute('aria-disabled', 'true');
    runLabel.textContent = 'Running';
    run(element.dataset.module, outputText, (success) => {
      runButton.removeAttribute('aria-disabled');
      runLabel.textContent = 'Run again';
      outputNote.textContent = success ? 'ran in your browser' : 'did not finish';
      if (output.getBoundingClientRect().bottom > window.innerHeight) output.scrollIntoView({ block: 'nearest' });
    });
  });

  if (files.length) {
    element.querySelector('[data-file-label]').hidden = true;
    files[0].parentElement.hidden = false;
  }
  element.querySelector('[data-actions]').hidden = false;
  render();
}

applyPreference();

// A mention of a line lights the line in the cell of its part of the lesson, or in the
// program, while the pointer is on it or it has the focus. Pressing it also brings the line
// into view when it is out of sight.

for (const mention of document.querySelectorAll('.line-ref')) {
  const cell = mention.closest('section')?.querySelector('[data-cell]') ?? document.querySelector('#program [data-cell]');
  if (!cell) continue;
  const from = Number(mention.dataset.line);
  const to = Number(mention.dataset.to ?? from);
  // Lesson references always refer to comeback, even while the Go tab is active.
  const targets = [...cell.querySelectorAll('[data-version]:not([data-version="go"]) .cb-line')]
    .filter((line) => Number(line.dataset.line) >= from && Number(line.dataset.line) <= to);
  const lines = () => targets.filter((line) => !line.closest('[hidden]'));
  const light = () => {
    for (const line of lines()) line.dataset.lit = '';
  };
  const dim = () => {
    if (mention.matches(':hover') || document.activeElement === mention) return;
    for (const line of targets) delete line.dataset.lit;
  };
  const show = () => {
    const program = cells.get(cell);
    program.show('cb');
    const visible = lines();
    if (visible.some((line) => line.hasAttribute('data-context'))) program.full(true);
    light();
    const first = visible[0];
    if (first && (first.getBoundingClientRect().top < 0 || visible.at(-1).getBoundingClientRect().bottom > window.innerHeight)) {
      first.scrollIntoView({ block: 'center' });
    }
  };
  mention.dataset.live = '';
  mention.tabIndex = 0;
  mention.setAttribute('role', 'button');
  mention.title = `Show ${mention.textContent} of the program`;
  mention.addEventListener('pointerenter', light);
  mention.addEventListener('pointerleave', () => setTimeout(dim));
  mention.addEventListener('focus', light);
  mention.addEventListener('blur', () => setTimeout(dim));
  mention.addEventListener('click', show);
  mention.addEventListener('keydown', (event) => {
    if (event.key !== 'Enter' && event.key !== ' ') return;
    event.preventDefault();
    show();
  });
}
