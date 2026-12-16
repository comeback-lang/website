// Runs a program of the page, a WebAssembly module built for WASI by tools/samples.mjs, in a
// fresh worker of its own, and appends what it writes to an element as it comes: standard
// error in the color of an error, and a note in the color of a comment when the program
// does not end well. done(true) is called when it exits with status 0, done(false)
// otherwise. A run that takes more than five seconds is stopped.

export function run(url, lines, done) {
  const append = (text, kind) => {
    const run = document.createElement('span');
    if (kind) run.className = kind;
    run.textContent = text;
    lines.append(run);
  };

  let worker;
  const timer = setTimeout(() => end('stopped after five seconds'), 5000);
  function end(note) {
    clearTimeout(timer);
    worker?.terminate();
    if (note) append(`${lines.textContent === '' || lines.textContent.endsWith('\n') ? '' : '\n'}${note}\n`, 'tok-comment');
    done(!note);
  }

  try {
    worker = new Worker(new URL('./wasi-worker.js', import.meta.url), { type: 'module' });
    worker.onmessage = ({ data }) => {
      if (data.kind === 'write') append(data.text, data.fd === 2 ? 'tok-error' : '');
      else if (data.kind === 'exit') end(data.code === 0 ? '' : `exit status ${data.code}`);
      else if (data.kind === 'trap') end(`trap: ${data.message}`);
      else if (data.kind === 'refused') end(`not run: the module asks for ${data.names.join(', ')}, which this page does not provide`);
      else end(`not run: ${data.message}`);
    };
    worker.onerror = (event) => {
      event.preventDefault();
      end(`not run: ${event.message}`);
    };
    worker.postMessage({ url });
  } catch (error) {
    end(`not run: ${error.message}`);
  }
}
