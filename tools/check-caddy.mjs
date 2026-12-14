// Checks that a Caddy site block sets every header of a headers module to the same value,
// so that production serves the pages under the headers the tests load them under:
//
//	node tools/check-caddy.mjs <site.caddy> <headers.mjs>

import { readFile } from 'node:fs/promises';
import { resolve } from 'node:path';
import { pathToFileURL } from 'node:url';

const [caddyFile, headersModule] = process.argv.slice(2);
if (!caddyFile || !headersModule) {
  console.error('usage: node tools/check-caddy.mjs <site.caddy> <headers.mjs>');
  process.exit(2);
}

const { headers } = await import(pathToFileURL(resolve(headersModule)).href);
// The lines of the block, without its comments.
const lines = (await readFile(caddyFile, 'utf8')).split('\n').map((line) => line.replace(/^\s*#.*$/, '').trim());

let problems = 0;
for (const [name, value] of Object.entries(headers)) {
  // `header Name "value"`, or `Name "value"` inside a header block.
  const set = lines
    .map((line) => line.match(new RegExp(`^(?:header\\s+(?:@\\S+\\s+)?)?${name}\\s+"(.*)"$`, 'i')))
    .filter(Boolean)
    .map((match) => match[1]);
  if (set.length === 0) {
    console.error(`${caddyFile}: sets no ${name}; ${headersModule} sends:\n  ${value}`);
    problems++;
  }
  for (const other of set.filter((v) => v !== value)) {
    console.error(`${caddyFile}: sets ${name} to\n  ${other}\nwhere ${headersModule} sends\n  ${value}`);
    problems++;
  }
}
if (problems > 0) {
  console.error(`check-caddy: ${problems} problem${problems === 1 ? '' : 's'}`);
  process.exit(1);
}
console.log(`check-caddy: ${caddyFile} sets the ${Object.keys(headers).length} header${Object.keys(headers).length === 1 ? '' : 's'} of ${headersModule}`);
