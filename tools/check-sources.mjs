// Refuses styles written inside the pages and components of a site.
//
// Every style lives in a .css file, where the token lint of stylelint.config.mjs reads it. A
// style element in an .astro file would be bundled into the site's stylesheet without being
// linted, and a style attribute or an inline script would need 'unsafe-inline' in the
// Content Security Policy, which the sites never allow.
//
// Usage: node tools/check-sources.mjs DIR...

import { readdir, readFile } from 'node:fs/promises';
import { join, relative } from 'node:path';

const refused = [
  { pattern: /<style[\s>]/g, why: 'a style element; put the rules in a .css file and import it' },
  { pattern: /\sstyle\s*=/g, why: 'a style attribute; give the element a class and style it in a .css file' },
  { pattern: /\sdefine:vars\b/g, why: 'define:vars, which writes a style attribute or an inline script' },
  { pattern: /\sis:inline\b/g, why: 'is:inline, which writes the script or style into the page' },
  { pattern: /\sset:html\b/g, why: 'set:html, which writes markup that no check reads' },
  { pattern: /\son[a-z]+\s*=\s*["'{]/g, why: 'an event handler attribute, which is an inline script' },
];

// One use of is:inline is allowed: an empty script element that loads a file of the site
// by its path, such as the theme script in the head of a page. is:inline keeps Astro from
// bundling the file into a module, which would run too late; the element itself holds no
// code, so the Content Security Policy needs nothing inline for it.
const scriptFile = /<script\s+is:inline\s+src="\/(?!\/)[^"\s]*"\s*><\/script>/g;

// The frontmatter of an .astro file is code, not markup: it is blanked before the search,
// keeping its line breaks so that line numbers stay true. So is each allowed script element.
function markup(text) {
  const fence = /^---\r?\n[\s\S]*?\r?\n---(?=\r?\n|$)/;
  const blank = (code) => code.replace(/[^\n]/g, ' ');
  return text.replace(fence, blank).replace(scriptFile, blank);
}

async function* sources(dir) {
  for (const entry of await readdir(dir, { withFileTypes: true })) {
    if (entry.name === 'node_modules' || entry.name === 'dist' || entry.name.startsWith('.')) continue;
    const path = join(dir, entry.name);
    if (entry.isDirectory()) yield* sources(path);
    else if (entry.name.endsWith('.astro')) yield path;
  }
}

function lineOf(text, index) {
  let line = 1;
  for (let i = 0; i < index; i++) if (text.charCodeAt(i) === 10) line++;
  return line;
}

const dirs = process.argv.slice(2);
if (dirs.length === 0) {
  console.error('usage: node tools/check-sources.mjs DIR...');
  process.exit(2);
}

let problems = 0;
let files = 0;
for (const dir of dirs) {
  for await (const file of sources(dir)) {
    files++;
    const text = markup(await readFile(file, 'utf8'));
    for (const { pattern, why } of refused) {
      for (const match of text.matchAll(pattern)) {
        problems++;
        console.error(`${relative('.', file)}:${lineOf(text, match.index)}: ${why}`);
      }
    }
  }
}

if (problems > 0) {
  console.error(`check-sources: ${problems} problem${problems === 1 ? '' : 's'} in the .astro files`);
  process.exit(1);
}
console.log(`check-sources: ${files} .astro file${files === 1 ? '' : 's'}, no style or script inline`);
