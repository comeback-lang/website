// Copies the TextMate grammar of comeback from a checkout of the compiler's repository into
// style/grammar, with a record of the commit it came from. The sites color their code with
// it at build time, so their colors are the ones VS Code shows.
//
// The grammar must be the one of the checkout's commit, with no change on top, so that the
// commit recorded is the source of what was copied.
//
// Usage: node tools/grammar.mjs COMEBACK_CHECKOUT

import { execFileSync } from 'node:child_process';
import { createHash } from 'node:crypto';
import { mkdir, readFile, writeFile } from 'node:fs/promises';
import { join } from 'node:path';

const grammarPath = 'editors/textmate/comeback.tmLanguage.json';
const into = 'style/grammar';

const checkout = process.argv[2];
if (!checkout) {
  console.error('usage: node tools/grammar.mjs COMEBACK_CHECKOUT');
  process.exit(2);
}

const git = (...args) => execFileSync('git', ['-C', checkout, ...args], { encoding: 'utf8' }).trim();

let commit;
try {
  commit = git('rev-parse', 'HEAD');
} catch {
  console.error(`grammar: ${checkout} is not a checkout of the comeback repository`);
  process.exit(1);
}
const changed = git('status', '--porcelain', '--', grammarPath);
if (changed !== '') {
  console.error(`grammar: ${grammarPath} in ${checkout} differs from commit ${commit.slice(0, 7)}:`);
  console.error(changed);
  console.error('commit the change or set it aside first, so the commit recorded is the source of the copy');
  process.exit(1);
}

const text = await readFile(join(checkout, grammarPath), 'utf8');
const grammar = JSON.parse(text);
if (grammar.scopeName !== 'source.comeback') {
  console.error(`grammar: ${grammarPath} names the scope ${grammar.scopeName}, not source.comeback`);
  process.exit(1);
}

await mkdir(into, { recursive: true });
await writeFile(join(into, 'comeback.tmLanguage.json'), text);
const source = {
  repository: 'https://github.com/comeback-lang/comeback',
  path: grammarPath,
  commit,
  date: git('show', '-s', '--format=%cs', commit),
  sha256: createHash('sha256').update(text).digest('hex'),
};
await writeFile(join(into, 'source.json'), JSON.stringify(source, null, 2) + '\n');
console.log(`grammar: copied ${grammarPath} of commit ${commit.slice(0, 7)} (${source.date}) into ${into}`);
