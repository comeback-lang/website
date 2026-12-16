// Colors comeback code at build time with the TextMate grammar of the compiler's
// repository, the one VS Code uses, so a page shows code as the editor does. Nothing of
// this runs in the reader's browser: a page gets spans with classes, which code.css colors
// with the tokens.
//
// highlight returns the lines of the code, each a list of runs: {kind, text}. The kinds
// are the code tokens of tokens.css: comment, string, number, keyword, type, punct,
// ownership (inout, sink, &, clone and the other words of ownership) and absence (or, ?,
// !, none); text that is none of them is plain.

import { readFile } from 'node:fs/promises';
import { createRequire } from 'node:module';
import { dirname, join } from 'node:path';
import oniguruma from 'vscode-oniguruma';
import textmate from 'vscode-textmate';

// Found through the package, not next to this file: a site's build bundles this module
// somewhere else.
const require = createRequire(import.meta.url);
const grammarFile = require.resolve('@comeback-lang/style/grammar/comeback.tmLanguage.json');

// The kind of a token, from its scopes: the innermost scope that one of these names
// decides. The order matters: an operator is punctuation unless it is one of absence or
// of ownership, and the rest of the keywords are keywords.
const kinds = [
  [/^(comment|punctuation\.definition\.comment)\./, 'comment'],
  [/^(string|constant\.character\.escape|punctuation\.definition\.string)\./, 'string'],
  [/^constant\.numeric\./, 'number'],
  [/^(constant\.language\.none|keyword\.control\.absence|keyword\.operator\.optional|keyword\.operator\.result)\./, 'absence'],
  [/^(storage\.modifier\.ownership|keyword\.operator\.borrow|support\.function\.builtin\.ownership)\./, 'ownership'],
  [/^(entity\.name\.type|support\.type\.builtin)\./, 'type'],
  [/^keyword\.operator\./, 'punct'],
  [/^(keyword|storage\.modifier|constant\.language\.boolean)\./, 'keyword'],
  [/^punctuation\./, 'punct'],
];

function kindOf(scopes) {
  for (let i = scopes.length - 1; i >= 0; i--) {
    for (const [pattern, kind] of kinds) {
      if (pattern.test(scopes[i])) return kind;
    }
  }
  return 'plain';
}

let loading;

// The grammar, loaded once for the whole build.
function grammar() {
  loading ??= (async () => {
    const wasm = await readFile(join(dirname(require.resolve('vscode-oniguruma')), 'onig.wasm'));
    await oniguruma.loadWASM(wasm.buffer.slice(wasm.byteOffset, wasm.byteOffset + wasm.byteLength));
    const registry = new textmate.Registry({
      onigLib: Promise.resolve({
        createOnigScanner: (patterns) => new oniguruma.OnigScanner(patterns),
        createOnigString: (text) => new oniguruma.OnigString(text),
      }),
      loadGrammar: async (scopeName) =>
        scopeName === 'source.comeback' ? textmate.parseRawGrammar(await readFile(grammarFile, 'utf8'), grammarFile) : null,
    });
    return registry.loadGrammar('source.comeback');
  })();
  return loading;
}

// Adds a run to a line, joined to the last one when it is of the same kind.
function push(line, kind, text) {
  if (text === '') return;
  const last = line.at(-1);
  if (last && last.kind === kind) last.text += text;
  else line.push({ kind, text });
}

// The lines of comeback code, colored by the grammar. Go code is colored with the same
// grammar: comeback keeps Go's lexical grammar, so the two read alike.
export async function highlight(code) {
  const g = await grammar();
  const lines = [];
  let stack = textmate.INITIAL;
  for (const text of code.split('\n')) {
    const result = g.tokenizeLine(text, stack);
    const line = [];
    for (const t of result.tokens) {
      push(line, kindOf(t.scopes), text.slice(t.startIndex, Math.min(t.endIndex, text.length)));
    }
    lines.push(line);
    stack = result.ruleStack;
  }
  return lines;
}

// The lines of a session in a terminal: a line that starts with "$ " is a command, whose
// prompt is punctuation; every other line is what the command printed.
export function terminal(code) {
  return code.split('\n').map((text) => {
    const line = [];
    if (text.startsWith('$ ')) {
      push(line, 'punct', '$ ');
      push(line, 'plain', text.slice(2));
    } else {
      push(line, 'output', text);
    }
    return line;
  });
}

// The lines of a diagnostic as cb prints it in a terminal, colored as cb colors them
// (internal/diag of the compiler), in the colors of the tokens: the word error with its
// code and the ^ marks of the primary place with their label in the color of an error;
// the ~ marks of a related place with their label in the color of a related place; the
// headline, note: and help: in strong text; the gutter, the line numbers and "at" as
// punctuation; and under a fix, what it adds (+) in the color of help, what it puts in
// place of other text (~) in the color of absence, which is cb's yellow, and what it
// removes (-) in the color of an error. A line that starts with the gutter is marked
// gutter: its first run is the gutter, and Code.astro keeps the rest of the line, when it
// wraps on a narrow screen, to the right of it.
export function diagnostic(code) {
  let fixes = false; // past the first help:, marks are the marks of a fix
  return code.split('\n').map((text) => {
    const line = [];
    const headline = /^error\[[A-Z]\d{4}\]/.exec(text);
    if (headline) {
      fixes = false;
      push(line, 'error', headline[0]);
      push(line, 'strong', text.slice(headline[0].length));
      return line;
    }
    const lead = /^(help|note):/.exec(text);
    if (lead) {
      if (lead[1] === 'help') fixes = true;
      push(line, lead[1] === 'help' ? 'help' : 'strong', lead[0]);
      push(line, 'plain', text.slice(lead[0].length));
      return line;
    }
    const at = /^( +)(at)( .*)$/.exec(text);
    if (at) {
      push(line, 'plain', at[1]);
      push(line, 'punct', at[2]);
      push(line, 'plain', at[3]);
      return line;
    }
    const gutter = /^( *\d* *\||  *\.\.\.)/.exec(text);
    if (!gutter) {
      push(line, 'plain', text);
      return line;
    }
    push(line, 'punct', gutter[0]);
    line.gutter = true;
    // Keep the inset separate so narrow screens can reduce it equally
    // on a source line and the line of carets immediately below it.
    let rest = text.slice(gutter[0].length);
    if (rest.startsWith('     ')) {
      push(line, 'indent', rest.slice(0, 5));
      rest = rest.slice(5);
    }
    if (/\d/.test(gutter[0]) || !/^\s*[\^~+-]/.test(rest)) {
      push(line, 'plain', rest); // a line of source
      return line;
    }
    if (fixes) {
      for (const [run] of rest.matchAll(/\s+|\++|~+|-+|[^\s+~-]+/g)) {
        const kind = { '+': 'help', '~': 'swap', '-': 'error' }[run[0]] ?? 'plain';
        push(line, kind, run);
      }
      return line;
    }
    const marks = /^(\s*)([\^~])(.*)$/.exec(rest);
    push(line, 'plain', marks[1]);
    push(line, marks[2] === '^' ? 'error' : 'related', marks[2] + marks[3]);
    return line;
  });
}
