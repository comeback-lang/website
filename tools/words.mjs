// The words that cb lsp shows between the code: "moved", where a value is given to another owner,
// and "frees x", where what x owns is freed. wordsOf asks for those of one program, as an editor
// does, and gives each as [line, character, word], counted from 0.

import { spawn } from 'node:child_process';
import { pathToFileURL } from 'node:url';

export async function wordsOf(cb, file, text) {
  const server = spawn(cb, ['lsp'], { stdio: ['pipe', 'pipe', 'inherit'] });
  const waiting = new Map();
  const ended = new Promise((_, reject) => {
    server.on('error', reject);
    server.on('exit', (code) => reject(new Error(`cb lsp ended with ${code} before it had answered`)));
  });
  ended.catch(() => {});

  // Each message is JSON behind its length in bytes.
  let input = Buffer.alloc(0);
  server.stdout.on('data', (chunk) => {
    input = Buffer.concat([input, chunk]);
    for (;;) {
      const end = input.indexOf('\r\n\r\n');
      if (end < 0) return;
      const length = Number(/Content-Length: (\d+)/i.exec(input.subarray(0, end))?.[1]);
      if (input.length < end + 4 + length) return;
      const message = JSON.parse(input.subarray(end + 4, end + 4 + length));
      input = input.subarray(end + 4 + length);
      if (message.method === undefined) waiting.get(message.id)?.(message);
    }
  });
  const tell = (message) => {
    const body = JSON.stringify({ jsonrpc: '2.0', ...message });
    server.stdin.write(`Content-Length: ${Buffer.byteLength(body)}\r\n\r\n${body}`);
  };
  const ask = (method, params) => {
    const id = waiting.size + 1;
    const answer = new Promise((resolve, reject) => {
      waiting.set(id, ({ result, error }) => (error ? reject(new Error(`${method}: ${error.message}`)) : resolve(result)));
    });
    tell({ id, method, params });
    return Promise.race([answer, ended]);
  };

  try {
    const textDocument = { uri: pathToFileURL(file).href };
    await ask('initialize', { processId: process.pid, rootUri: null, capabilities: {} });
    tell({ method: 'initialized', params: {} });
    tell({ method: 'textDocument/didOpen', params: { textDocument: { ...textDocument, languageId: 'comeback', version: 1, text } } });
    const range = { start: { line: 0, character: 0 }, end: { line: text.split('\n').length, character: 0 } };
    const hints = await ask('textDocument/inlayHint', { textDocument, range });
    await ask('shutdown');
    tell({ method: 'exit' });
    return (hints ?? []).map(({ position, label }) => [position.line, position.character, label]);
  } finally {
    server.stdin.end();
  }
}
