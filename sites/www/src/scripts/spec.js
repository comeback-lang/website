import { chapters, path } from '../content/spec/reference.js';
import { productions } from '../content/spec/grammar.js';

const shell = document.querySelector('.reference');
const side = shell.querySelector('.spec-side');
const nav = side.querySelector('details');
const field = side.querySelector('input');
const panel = side.querySelector('.spec-matches');
const list = panel.querySelector('ul');
const status = panel.querySelector('[role="status"]');
const index = [];
for (const chapter of chapters) {
  const { slug, title, description } = chapter;
  index.push({ label: title, body: description, href: path(slug) });
  const rules = slug === 'grammar' ? productions : chapter.rules;
  for (const rule of rules) {
    index.push({
      label: rule.title ?? rule.id,
      body: rule.body ?? rule.expression ?? rule.description,
      section: title,
      href: path(slug, rule.id),
    });
  }
}

function search() {
  const query = field.value.trim().toLowerCase();
  panel.hidden = !query;
  nav.hidden = !!query;
  list.replaceChildren();
  if (!query) return;
  const score = (item) => {
    const label = item.label.toLowerCase();
    if (label === query) return 3;
    if (label.startsWith(query)) return 2;
    if (label.includes(query)) return 1;
    return item.body.toLowerCase().includes(query) ? 0 : -1;
  };
  const matches = index.filter((item) => score(item) >= 0).sort((a, b) => score(b) - score(a));
  status.textContent = matches.length ? matches.length + (matches.length === 1 ? ' match' : ' matches') : 'No matches. Try a shorter term.';
  for (const item of matches) {
    const link = document.createElement('a');
    link.href = item.href;
    link.textContent = item.label;
    if (item.section) {
      const note = document.createElement('small');
      note.textContent = item.section;
      link.append(note);
    }
    const li = document.createElement('li');
    li.append(link);
    list.append(li);
  }
}

field.addEventListener('input', search);
field.addEventListener('keydown', (event) => {
  if (event.key === 'Escape') {
    field.value = '';
    search();
  }
  if (event.key === 'Enter') list.querySelector('a')?.click();
});
list.addEventListener('click', (event) => {
  if (event.target.closest('a')) {
    field.value = '';
    search();
  }
});
side.querySelector('.spec-search').hidden = false;

let stacked;
new ResizeObserver(() => {
  const narrow = shell.querySelector('article').getBoundingClientRect().left < side.getBoundingClientRect().right;
  if (narrow === stacked) return;
  stacked = narrow;
  nav.open = !stacked;
  side.toggleAttribute('data-wide', !stacked);
}).observe(shell);
