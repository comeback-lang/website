// The learning pages under /learn/, once they are drawn: the answer about Go, what the
// reader has read, the course and the parts beside a lesson, and the cells.
//
// What the reader says and reads stays in this browser, in localStorage, and is sent
// nowhere: cb-learn-go ("yes" or "no"), cb-learn-read (the lessons read, as "unit/lesson")
// and cb-learn-last (the lesson opened last). Without scripts the pages are complete: every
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
const cells = [];

function answerGo(answer) {
  root.dataset.go = answer;
  save('cb-learn-go', answer);
  for (const control of switches) control.setAttribute('aria-checked', answer === 'yes');
  if (answer !== 'yes') for (const cell of cells) cell.show('cb');
}

for (const control of switches) {
  control.setAttribute('aria-checked', root.dataset.go === 'yes');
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
    const done = [...unit.querySelectorAll('[data-lesson]')].filter((item) => read.has(item.dataset.lesson)).length;
    count.textContent = `${done} of ${count.dataset.total} read`;
    count.hidden = done === 0;
  }
}
showRead();

// The course home: once the reader has opened a lesson, the way in is the first lesson not
// read yet, from the one opened last.

const start = document.querySelector('[data-start]');
const resume = document.querySelector('[data-continue]');
if (start && resume) {
  const links = [...document.querySelectorAll('.course [data-lesson] a')];
  const last = links.findIndex((link) => link.closest('[data-lesson]').dataset.lesson === load('cb-learn-last'));
  if (last >= 0) {
    const order = links.slice(last).concat(links.slice(0, last));
    const next = order.find((link) => !read.has(link.closest('[data-lesson]').dataset.lesson));
    if (next) {
      resume.href = next.getAttribute('href');
      resume.querySelector('span').textContent = `Continue: ${next.textContent.trim()}`;
      resume.hidden = false;
      start.classList.remove('primary');
    }
  }
}

// A lesson: remember it, and count it read once the reader reaches its end.

const lesson = document.querySelector('[data-lesson-id]');
if (lesson) {
  const id = lesson.dataset.lessonId;
  save('cb-learn-last', id);
  const end = document.getElementById('next');
  const seen = new IntersectionObserver((entries) => {
    if (!entries.some((entry) => entry.isIntersecting)) return;
    seen.disconnect();
    read.add(id);
    save('cb-learn-read', JSON.stringify([...read]));
    showRead();
  });
  seen.observe(end);

  // A lesson that is the same as Go shows readers who know Go one sentence and this button.
  const expand = lesson.querySelector('[data-expand-lesson]');
  const open = () => {
    lesson.dataset.expanded = '';
    if (expand) expand.hidden = true;
  };
  if (expand) {
    expand.hidden = false;
    expand.addEventListener('click', () => {
      open();
      document.getElementById('program-title')?.setAttribute('tabindex', '-1');
      document.getElementById('program-title')?.focus();
    });
  }
  for (const link of document.querySelectorAll('[data-part]')) link.addEventListener('click', open);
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
  mark();
}

// The cells. A cell is "ready" (the program), "broken" (the planted mistake and its
// message) or "fixed" (the program again, after Fix it); a ready cell may show main.go.

for (const element of document.querySelectorAll('[data-cell]')) {
  const version = (name) => element.querySelector(`[data-version="${name}"]`);
  const files = [...element.querySelectorAll('[data-show]')];
  const expand = element.querySelector('[data-expand]');
  const copy = element.querySelector('[data-copy]');
  const fix = element.querySelector('[data-fix]');
  const breakAgain = element.querySelector('[data-break]');
  const runButton = element.querySelector('[data-run]');
  const runLabel = runButton.querySelector('span');
  const diagnostic = element.querySelector('[data-diagnostic]');
  const output = element.querySelector('[data-output]');
  const outputText = output.querySelector('[data-output-text]');
  const outputNote = output.querySelector('[data-output-note]');
  let file = 'cb';

  function render() {
    const state = element.dataset.state;
    version('fixed').hidden = file !== 'cb' || state === 'broken';
    if (version('broken')) version('broken').hidden = state !== 'broken';
    if (version('go')) version('go').hidden = file !== 'go';
    if (diagnostic) diagnostic.hidden = state !== 'broken';
    if (fix) fix.hidden = state !== 'broken';
    if (breakAgain) breakAgain.hidden = state !== 'fixed';
    runButton.hidden = state === 'broken' || file === 'go';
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
    show(name) {
      if (name === file || !version(name === 'go' ? 'go' : 'fixed')) return;
      file = name;
      if (element.dataset.state === 'ready') recorded(name === 'go' ? 'go run, recorded' : 'recorded');
      render();
    },
  };
  cells.push(cell);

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

  expand?.addEventListener('click', () => {
    const full = !element.hasAttribute('data-full');
    element.toggleAttribute('data-full', full);
    expand.setAttribute('aria-expanded', full);
    expand.textContent = full ? 'Only the function' : 'Full file';
  });

  fix?.addEventListener('click', () => {
    element.dataset.state = 'fixed';
    render();
    runButton.focus();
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

// A mention of a line lights the line in the cell of its part of the lesson, or in the
// program, while the pointer is on it or it has the focus. Pressing it also brings the line
// into view when it is out of sight.

for (const mention of document.querySelectorAll('.line-ref')) {
  const cell = mention.closest('section')?.querySelector('[data-cell]') ?? document.querySelector('#program [data-cell]');
  if (!cell) continue;
  const from = Number(mention.dataset.line);
  const to = Number(mention.dataset.to ?? from);
  const lines = () => {
    const shown = [...cell.querySelectorAll('[data-version]')].find((source) => !source.hidden);
    return [...shown.querySelectorAll('.cb-line')].filter((line) => Number(line.dataset.line) >= from && Number(line.dataset.line) <= to);
  };
  const light = () => {
    for (const line of lines()) line.dataset.lit = '';
  };
  const dim = () => {
    if (mention.matches(':hover') || document.activeElement === mention) return;
    for (const line of cell.querySelectorAll('[data-lit]')) delete line.dataset.lit;
  };
  const show = () => {
    light();
    const [first] = lines();
    const box = first?.getBoundingClientRect();
    if (box && (box.top < 0 || box.bottom > window.innerHeight)) first.scrollIntoView({ block: 'center' });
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
