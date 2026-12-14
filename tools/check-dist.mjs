// Checks a built site the way its Content Security Policy and its readers will meet it.
//
// For every page: nothing is written inline (no style element or attribute, no script
// without a src, no event handler attribute), nothing is loaded from another origin, and
// every link inside the site leads to a file that exists, and to an element with that id
// when the link names one. For every stylesheet: each url() is a path of the site that
// exists. Links to other sites are allowed, since following one is the reader's choice; a
// stylesheet, script, image or font from another origin is not.
//
// Usage: node tools/check-dist.mjs DIST ORIGIN
// For example: node tools/check-dist.mjs sites/www/dist https://cblang.dev

import { readdir, readFile, stat } from 'node:fs/promises';
import { join, relative, posix } from 'node:path';

const [dist, origin] = process.argv.slice(2);
if (!dist || !origin) {
  console.error('usage: node tools/check-dist.mjs DIST ORIGIN');
  process.exit(2);
}
const site = new URL(origin);

const problems = [];
const problem = (file, what) => problems.push(`${relative('.', file)}: ${what}`);

// Why a URL that is not of the site is refused.
const elsewhere = (url) =>
  url.protocol === 'data:' ? 'a data: URL, which the Content Security Policy refuses' : `from another origin, ${url.origin}`;

async function* files(dir) {
  for (const entry of await readdir(dir, { withFileTypes: true })) {
    const path = join(dir, entry.name);
    if (entry.isDirectory()) yield* files(path);
    else yield path;
  }
}

// The path of the site that a file is served at.
function servedAt(file) {
  return '/' + relative(dist, file).split(/[\\/]/).join('/');
}

async function isFile(path) {
  try {
    return (await stat(path)).isFile();
  } catch {
    return false;
  }
}

// The file a path of the site is served from, as a static server serves a directory build:
// /a/ and /a give /a/index.html, and /a.css gives itself.
async function fileFor(path) {
  const clean = posix.normalize(decodeURIComponent(path));
  if (!clean.startsWith('/')) return null;
  const local = join(dist, ...clean.split('/').filter(Boolean));
  if (!clean.endsWith('/') && (await isFile(local))) return local;
  const index = join(local, 'index.html');
  if (await isFile(index)) return index;
  return null;
}

// Each start tag of a page: its name, its attributes and where it is. The pages are
// Astro's own output, so a tag never holds a raw < or >, and code in a page is escaped.
function* tags(html) {
  const tag = /<([a-zA-Z][a-zA-Z0-9-]*)((?:\s+[^\s=>/]+(?:\s*=\s*(?:"[^"]*"|'[^']*'|[^\s"'>]+))?)*)\s*\/?>/g;
  const attribute = /([^\s=>/]+)(?:\s*=\s*("([^"]*)"|'([^']*)'|([^\s"'>]+)))?/g;
  for (const match of html.matchAll(tag)) {
    const attributes = new Map();
    for (const a of match[2].matchAll(attribute)) {
      const value = a[3] ?? a[4] ?? a[5] ?? '';
      attributes.set(a[1].toLowerCase(), value.replaceAll('&amp;', '&'));
    }
    yield { name: match[1].toLowerCase(), attributes, index: match.index };
  }
}

// The attributes through which a page loads something by itself, rather than when the
// reader follows a link.
const loads = new Map([
  ['script', ['src']],
  ['img', ['src', 'srcset']],
  ['source', ['src', 'srcset']],
  ['video', ['src', 'poster']],
  ['audio', ['src']],
  ['track', ['src']],
  ['iframe', ['src']],
  ['embed', ['src']],
  ['object', ['data']],
  ['input', ['src']],
]);
const loadingLinks = /\b(stylesheet|preload|modulepreload|prefetch|icon|apple-touch-icon|manifest|preconnect|dns-prefetch)\b/;

// The URLs of a srcset, without their sizes.
const urlsOf = (name, value) =>
  name === 'srcset' ? value.split(',').map((part) => part.trim().split(/\s+/)[0]).filter(Boolean) : [value];

const pages = new Map(); // file -> { ids, links: [{ url, from }] }

async function readPage(file) {
  const html = await readFile(file, 'utf8');
  const base = new URL(servedAt(file).replace(/index\.html$/, ''), site);
  const ids = new Set();
  const links = [];
  for (const { name, attributes, index } of tags(html)) {
    const id = attributes.get('id');
    if (id !== undefined) ids.add(id);
    if (name === 'a' && attributes.has('name')) ids.add(attributes.get('name'));

    for (const attr of attributes.keys()) {
      if (attr === 'style') problem(file, `a style attribute on <${name}> at offset ${index}`);
      if (/^on[a-z]+$/.test(attr)) problem(file, `an event handler attribute ${attr} on <${name}> at offset ${index}`);
    }
    if (name === 'style') problem(file, `a style element at offset ${index}`);
    if (name === 'script' && !attributes.has('src')) problem(file, `a script without a src at offset ${index}`);

    const loaded = [];
    for (const attr of loads.get(name) ?? []) {
      if (attributes.has(attr)) loaded.push(...urlsOf(attr, attributes.get(attr)));
    }
    if (name === 'link' && attributes.has('href') && loadingLinks.test(attributes.get('rel') ?? '')) {
      loaded.push(attributes.get('href'));
    }
    for (const value of loaded) {
      const url = new URL(value, base);
      if (url.origin !== site.origin) problem(file, `<${name}> loads ${value}: ${elsewhere(url)}`);
      else links.push({ url, from: `<${name}>` });
    }

    if ((name === 'a' || name === 'area') && attributes.has('href')) {
      const url = new URL(attributes.get('href'), base);
      if (url.origin === site.origin) links.push({ url, from: '<a>' });
    }
  }
  pages.set(file, { ids, links });
}

async function checkStylesheet(file) {
  const css = await readFile(file, 'utf8');
  const base = new URL(servedAt(file), site);
  for (const match of css.matchAll(/url\(\s*(?:"([^"]*)"|'([^']*)'|([^)\s]*))\s*\)/g)) {
    const value = match[1] ?? match[2] ?? match[3];
    if (value.startsWith('#')) continue;
    const url = new URL(value, base);
    if (url.origin !== site.origin) {
      problem(file, `url(${value.slice(0, 60)}) loads ${elsewhere(url)}`);
    } else if (!(await fileFor(url.pathname))) {
      problem(file, `url(${value}) names ${url.pathname}, which the build does not have`);
    }
  }
  for (const match of css.matchAll(/@import\s+(?:url\()?\s*["']?([^"')\s;]+)/g)) {
    const url = new URL(match[1], base);
    if (url.origin !== site.origin) problem(file, `@import ${match[1]} loads ${elsewhere(url)}`);
  }
}

let stylesheets = 0;
for await (const file of files(dist)) {
  if (file.endsWith('.html')) await readPage(file);
  else if (file.endsWith('.css')) {
    stylesheets++;
    await checkStylesheet(file);
  }
}

let links = 0;
for (const [file, page] of pages) {
  for (const { url, from } of page.links) {
    links++;
    const target = await fileFor(url.pathname);
    if (!target) {
      problem(file, `${from} names ${url.pathname}, which the build does not have`);
      continue;
    }
    const fragment = decodeURIComponent(url.hash.slice(1));
    if (fragment && target.endsWith('.html') && !pages.get(target)?.ids.has(fragment)) {
      problem(file, `${from} names #${fragment} in ${servedAt(target)}, which has no element with that id`);
    }
  }
}

if (pages.size === 0) problem(dist, 'no page was built');

if (problems.length > 0) {
  for (const p of problems) console.error(p);
  console.error(`check-dist: ${problems.length} problem${problems.length === 1 ? '' : 's'}`);
  process.exit(1);
}
console.log(
  `check-dist: ${pages.size} page${pages.size === 1 ? '' : 's'}, ${stylesheets} stylesheet${stylesheets === 1 ? '' : 's'}, ` +
    `${links} link${links === 1 ? '' : 's'} inside the site, nothing inline, nothing from another origin`,
);
