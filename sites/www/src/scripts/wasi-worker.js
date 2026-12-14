// Runs one WebAssembly module built for WASI preview 1, as cb builds the programs of the
// page. It is given the module's URL, and posts back what the program writes and how it
// ended. The host it offers is the least a comeback program needs: standard output and
// standard error, exit, random bytes, and no arguments and no environment. A module that
// asks for anything else is refused before it starts, with the names of what it asked for.
//
// Messages posted: { kind: 'write', fd, text }, then one of { kind: 'exit', code },
// { kind: 'trap', message }, { kind: 'refused', names } or { kind: 'error', message }.

const success = 0;
const badDescriptor = 8;

// Exit is thrown by proc_exit to leave the program's code at once, as exit does.
class Exit {
  constructor(code) {
    this.code = code;
  }
}

let memory;
const decoders = { 1: new TextDecoder(), 2: new TextDecoder() };

function words() {
  return new DataView(memory.buffer);
}

function noneOf(count, size) {
  const view = words();
  view.setUint32(count, 0, true);
  view.setUint32(size, 0, true);
  return success;
}

const host = {
  fd_write(fd, vectors, count, written) {
    if (fd !== 1 && fd !== 2) return badDescriptor;
    const view = words();
    let total = 0;
    let text = '';
    for (let i = 0; i < count; i++) {
      const base = view.getUint32(vectors + i * 8, true);
      const length = view.getUint32(vectors + i * 8 + 4, true);
      text += decoders[fd].decode(new Uint8Array(memory.buffer, base, length), { stream: true });
      total += length;
    }
    view.setUint32(written, total, true);
    if (text !== '') postMessage({ kind: 'write', fd, text });
    return success;
  },
  proc_exit(code) {
    throw new Exit(code);
  },
  random_get(buffer, length) {
    // getRandomValues fills at most 65536 bytes a call.
    for (let at = 0; at < length; at += 65536) {
      crypto.getRandomValues(new Uint8Array(memory.buffer, buffer + at, Math.min(65536, length - at)));
    }
    return success;
  },
  args_sizes_get: noneOf,
  args_get: () => success,
  environ_sizes_get: noneOf,
  environ_get: () => success,
};

function flush() {
  for (const fd of [1, 2]) {
    const text = decoders[fd].decode();
    if (text !== '') postMessage({ kind: 'write', fd, text });
  }
}

onmessage = async ({ data }) => {
  try {
    const response = await fetch(data.url);
    if (!response.ok) throw new Error(`the module answered ${response.status}`);
    const module = await WebAssembly.compile(await response.arrayBuffer());
    const missing = WebAssembly.Module.imports(module)
      .filter((i) => i.module !== 'wasi_snapshot_preview1' || i.kind !== 'function' || !Object.hasOwn(host, i.name))
      .map((i) => `${i.module}.${i.name}`);
    if (missing.length > 0) {
      postMessage({ kind: 'refused', names: missing });
      return;
    }
    const instance = await WebAssembly.instantiate(module, { wasi_snapshot_preview1: host });
    memory = instance.exports.memory;
    if (!(memory instanceof WebAssembly.Memory) || typeof instance.exports._start !== 'function') {
      throw new Error('the module exports no memory and _start, as a WASI program does');
    }
    let code = 0;
    try {
      instance.exports._start();
    } catch (error) {
      if (!(error instanceof Exit)) throw error;
      code = error.code;
    }
    flush();
    postMessage({ kind: 'exit', code });
  } catch (error) {
    flush();
    const kind = error instanceof WebAssembly.RuntimeError ? 'trap' : 'error';
    postMessage({ kind, message: String(error?.message ?? error) });
  }
};
