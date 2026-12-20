import {
  categories,
  options,
  colors,
  fields,
  starters,
  presets,
  recipes,
  initial,
  shuffle,
  encode,
  decode,
} from './catalog.js';
import { illustration, colorOf } from './render.js';
import { download } from './download.js';

const $ = (selector) => document.querySelector(selector);
const all = (selector) => document.querySelectorAll(selector);
const key = 'comeback.comby.v1';
const currentLink = () => decode(location.hash.slice(1));
const select = $('#category');
const dialog = $('#comby-dialog');
const lockButton = $('#mobile-lock');
const choices = $('#choices');
const picker = $('#custom-color input');
const undo = [],
  redo = [];
const locked = new Set();
let look = initial,
  tab = 'presets',
  shape = 'square',
  messageTimer;
try {
  const saved = JSON.parse(localStorage.getItem(key));
  look = decode(saved?.avatar) ?? initial;
  if (saved?.shape === 'circle') shape = 'circle';
  for (const field of fields) if (saved?.locked?.includes(field)) locked.add(field);
} catch {
  /* Storage is optional. */
}
look = currentLink() ?? look;

function notice(text) {
  clearTimeout(messageTimer);
  $('.comby-status').textContent = text;
  messageTimer = setTimeout(() => ($('.comby-status').textContent = ''), 3200);
}
function save() {
  try {
    localStorage.setItem(key, JSON.stringify({ avatar: encode(look), locked: [...locked], shape }));
  } catch {
    /* Private browsing may disallow storage. */
  }
}
function pressed(el, value) {
  el.setAttribute('aria-pressed', String(value));
}
function updateLocks() {
  for (const button of all('[data-lock]')) {
    const field = button.dataset.lock;
    const active = locked.has(field);
    pressed(button, active);
    button.querySelector('use').setAttribute('href', active ? '#i-lock' : '#i-unlock');
    button.title =
      (active ? 'Unlock ' : 'Keep ') +
      categories[field].toLowerCase() +
      (active ? ' for shuffle' : ' when shuffling');
    select.querySelector('option[value="' + field + '"]').textContent =
      categories[field] + (active ? ' · locked' : '');
  }
  lockButton.hidden = tab === 'presets';
  const active = locked.has(tab);
  pressed(lockButton, active);
  lockButton.querySelector('use').setAttribute('href', active ? '#i-lock' : '#i-unlock');
  lockButton.querySelector('span').textContent = active ? 'Locked' : 'Lock';
  lockButton.title = 'Keep this choice when shuffling';
  $('#shuffle').disabled = locked.size === fields.length;
}
function toggleLock(field) {
  if (locked.has(field)) locked.delete(field);
  else locked.add(field);
  updateLocks();
  save();
  notice(categories[field] + (locked.has(field) ? ' locked for shuffle.' : ' unlocked.'));
}
function updateChoices() {
  const list = tab === 'presets' ? starters : options[tab];
  const focused = choices.contains(document.activeElement)
    ? document.activeElement.dataset.choice
    : null;
  const code = encode(look);
  const fragment = document.createDocumentFragment();
  for (const [id, label] of Object.entries(list)) {
    if (tab === 'presets' && id === Object.keys(recipes)[0]) {
      const heading = document.createElement('h3');
      heading.textContent = 'From the compiler';
      fragment.append(heading);
    }
    const next = tab === 'presets' ? presets[id] : { ...look, [tab]: id };
    const button = document.createElement('button');
    button.className = 'choice';
    button.dataset.choice = id;
    pressed(button, encode(next) === code);
    const thumb = document.createElement('span');
    thumb.className = 'thumb';
    thumb.setAttribute('aria-hidden', 'true');
    thumb.innerHTML =
      illustration(next, 'sample-' + id, 192) + '<svg class="tick"><use href="#i-check"/></svg>';
    button.append(thumb, label);
    button.onclick = () => change(next);
    fragment.append(button);
  }
  choices.replaceChildren(fragment);
  if (focused) choices.querySelector('[data-choice="' + focused + '"]')?.focus({ preventScroll: true });
  $('#custom-color').hidden = !colors[tab];
  if (colors[tab]) picker.value = '#' + colorOf(tab, look[tab]);
  $('.comby-tip').textContent =
    tab === 'presets'
      ? 'Pick a starting point. You can change every detail.'
      : 'Lock a category to keep it when you shuffle.';
}
function draw() {
  const portrait = $('#avatar');
  portrait.innerHTML = illustration(look, 'portrait');
  portrait.dataset.shape = shape;
  for (const button of all('[data-shape]')) pressed(button, button.dataset.shape === shape);
  $('#undo').disabled = !undo.length;
  $('#redo').disabled = !redo.length;
  $('#reset').disabled = encode(look) === encode(initial);
  updateChoices();
}
function category(field) {
  tab = field;
  select.value = field;
  for (const button of all('[data-tab]')) pressed(button, button.dataset.tab === field);
  $('#choices-title').textContent = categories[tab] ?? 'Presets';
  updateLocks();
  updateChoices();
}
function apply(next) {
  look = next;
  if (location.hash) history.replaceState(null, '', location.pathname + location.search);
  save();
  draw();
}
function change(next) {
  if (encode(next) === encode(look)) return;
  undo.push(look);
  if (undo.length > 100) undo.shift();
  redo.length = 0;
  apply(next);
}
function step(from, to) {
  if (!from.length) return;
  to.push(look);
  apply(from.pop());
}
for (const el of all('[data-tab]'))
  el.onclick = () => {
    category(el.dataset.tab);
    const panel = $('.comby-options');
    if (panel.getBoundingClientRect().top < 0) panel.scrollIntoView({ block: 'start' });
  };
for (const el of all('[data-lock]')) el.onclick = () => toggleLock(el.dataset.lock);
select.onchange = () => category(select.value);
lockButton.onclick = () => toggleLock(tab);
picker.oninput = () => {
  $('#avatar').innerHTML = illustration({ ...look, [tab]: 'x' + picker.value.slice(1) }, 'portrait');
};
picker.onchange = () => change({ ...look, [tab]: 'x' + picker.value.slice(1) });
for (const el of all('[data-shape]'))
  el.onclick = () => {
    shape = el.dataset.shape;
    draw();
    save();
  };
$('#undo').onclick = () => step(undo, redo);
$('#redo').onclick = () => step(redo, undo);
$('#shuffle').onclick = () => change(shuffle(look, locked));
$('#reset').onclick = () => change(initial);
window.addEventListener('hashchange', () => {
  const linked = currentLink();
  if (linked && encode(linked) !== encode(look)) {
    undo.push(look);
    redo.length = 0;
    look = linked;
    draw();
  }
});
document.addEventListener('keydown', (event) => {
  if (
    !(event.ctrlKey || event.metaKey) ||
    event.altKey ||
    dialog.open ||
    event.target.matches('input,select')
  )
    return;
  const letter = event.key.toLowerCase();
  if (letter !== 'z' && letter !== 'y') return;
  event.preventDefault();
  if (letter === 'y' || event.shiftKey) step(redo, undo);
  else step(undo, redo);
});

function show(type) {
  $('#dialog-title').textContent = {
    sizes: 'Avatar sizes',
    download: 'Download Comby',
    copy: 'Copy link',
  }[type];
  $('#formats').hidden = type !== 'download';
  $('#manual-link').hidden = type !== 'copy';
  const samples = $('#actual-sizes');
  samples.hidden = type === 'copy';
  const transparent = type === 'download' && $('#transparent').checked;
  samples.dataset.shape = type === 'download' ? 'square' : shape;
  samples.innerHTML = [128, 64, 32]
    .map(
      (n) =>
        '<figure>' +
        illustration(look, 'size-' + n, n, transparent) +
        '<figcaption>' +
        n +
        ' px</figcaption></figure>',
    )
    .join('');
  if (!dialog.open) dialog.showModal();
}
$('#sizes').onclick = () => show('sizes');
$('#download').onclick = () => {
  $('#transparent').checked = look.bg === 'clear';
  $('#transparent').disabled = look.bg === 'clear';
  $('#formats p').hidden = true;
  show('download');
};
$('#transparent').onchange = () => show('download');
$('#close').onclick = () => dialog.close();
$('#formats').onsubmit = async (event) => {
  event.preventDefault();
  try {
    await download(look, $('#format').value, $('#transparent').checked);
    dialog.close();
  } catch {
    $('#formats p').hidden = false;
  }
};
$('#copy').onclick = async () => {
  const href = new URL('/comebackify/#' + encode(look), location.origin).href;
  try {
    await navigator.clipboard.writeText(href);
    notice('Link copied.');
  } catch {
    show('copy');
    const input = $('#manual-link input');
    input.value = href;
    input.select();
  }
};
for (const button of all('[data-tab]')) pressed(button, button.dataset.tab === tab);
updateLocks();
draw();
$('.studio').hidden = false;
