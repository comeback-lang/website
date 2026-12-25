// Use Git objects so edits in a compiler worktree cannot enter a named snapshot.
import { execFileSync } from 'node:child_process';
import { writeFile } from 'node:fs/promises';

const checkout = process.argv[2];
if (!checkout) throw new Error('Usage: node tools/reference.mjs COMEBACK_CHECKOUT');
const git = (...args) => execFileSync('git', ['-C', checkout, ...args], { encoding: 'utf8' });
const commit = git('rev-parse', 'HEAD').trim();
const grammar = git('show', commit + ':doc/spec/grammar.ebnf');
const checker = git('show', commit + ':internal/check/check.go');
const table = checker.match(/var builtinNames = \[\]string\{([\s\S]*?)\n\}/);
if (!table) throw new Error('Cannot locate the compiler’s built-in name table.');
// Package-qualified operations (unsafe and c) have their own namespace. A name with a capital,
// as typeName, is known to a package that comes with the compiler, and to no program.
const builtins = [...table[1].matchAll(/\bBuiltin\w+:\s*"([^"]+)"/g)]
  .map((match) => match[1]).filter((name) => !name.includes('.') && name === name.toLowerCase()).sort();
if (!builtins.length || !grammar.includes('SourceFile')) throw new Error('Missing reference data.');
const snapshot = { commit, builtins, grammar };
await writeFile('sites/www/src/data/compiler.json', JSON.stringify(snapshot, null, 2) + '\n');
console.log('Reference for ' + commit.slice(0, 7) + ', ' + builtins.length + ' predeclared functions');
