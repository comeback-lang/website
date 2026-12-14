// Serves a built site on this machine, with the headers of production, for the tests in the
// browser:
//
//	node tools/serve.mjs <dist> <headers.mjs> <port>
//
// It answers as Caddy's file server does: a folder is served by its index.html, a folder asked
// for without its final slash is redirected to it, and anything that is not a file is 404. It
// listens on 127.0.0.1 only and serves nothing outside <dist>. Every response carries the
// headers that <headers.mjs> exports.
//
// The tests do not use `astro preview`: it moves itself to the background when it detects
// that an AI agent started it, so it would behave differently depending on who runs them.

import { createServer } from 'node:http';
import { readFile, stat } from 'node:fs/promises';
import { extname, join, resolve, sep } from 'node:path';
import { pathToFileURL } from 'node:url';

const [dist, headersModule, port] = process.argv.slice(2);
if (!dist || !headersModule || !port) {
  console.error('usage: node tools/serve.mjs <dist> <headers.mjs> <port>');
  process.exit(2);
}

const root = resolve(dist);
const { headers } = await import(pathToFileURL(resolve(headersModule)).href);

const types = {
  '.css': 'text/css; charset=utf-8',
  '.html': 'text/html; charset=utf-8',
  '.ico': 'image/x-icon',
  '.js': 'text/javascript; charset=utf-8',
  '.json': 'application/json',
  '.png': 'image/png',
  '.svg': 'image/svg+xml',
  '.txt': 'text/plain; charset=utf-8',
  '.wasm': 'application/wasm',
  '.woff2': 'font/woff2',
  '.xml': 'application/xml',
};

// kind tells whether path is a file, a folder, or neither.
async function kind(path) {
  try {
    const info = await stat(path);
    if (info.isFile()) return 'file';
    if (info.isDirectory()) return 'folder';
  } catch {
    // Neither: a name that does not exist, or one the file system refuses.
  }
  return null;
}

function send(response, status, extra = {}, body = undefined) {
  response.writeHead(status, { ...headers, ...extra });
  response.end(body);
}

function notFound(response) {
  send(response, 404, { 'Content-Type': 'text/plain; charset=utf-8' }, 'not found\n');
}

async function answer(request, response) {
  if (request.method !== 'GET' && request.method !== 'HEAD') {
    send(response, 405, { Allow: 'GET, HEAD' });
    return;
  }
  const url = new URL(request.url, 'http://127.0.0.1');
  let pathname;
  try {
    pathname = decodeURIComponent(url.pathname);
  } catch {
    send(response, 400);
    return;
  }
  const path = resolve(root, '.' + pathname);
  if (path !== root && !path.startsWith(root + sep)) {
    notFound(response);
    return;
  }

  let file = path;
  const found = await kind(path);
  if (found === 'folder') {
    if (!url.pathname.endsWith('/')) {
      send(response, 308, { Location: url.pathname + '/' + url.search });
      return;
    }
    file = join(path, 'index.html');
    if ((await kind(file)) !== 'file') {
      notFound(response);
      return;
    }
  } else if (found !== 'file') {
    notFound(response);
    return;
  }

  const body = await readFile(file);
  const type = types[extname(file)] ?? 'application/octet-stream';
  send(response, 200, { 'Content-Type': type, 'Content-Length': body.length }, request.method === 'HEAD' ? undefined : body);
}

const server = createServer((request, response) => {
  answer(request, response).catch((error) => {
    console.error(error);
    if (!response.headersSent) send(response, 500);
    else response.destroy();
  });
});

server.listen(Number(port), '127.0.0.1', () => {
  console.log(`serving ${root} at http://127.0.0.1:${port}/`);
});
