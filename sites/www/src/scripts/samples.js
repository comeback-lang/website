// The Run buttons of the programs on the page. A run gets a worker of its own
// (wasi-worker.js), which is ended when the program ends, or after five seconds. Without
// scripts the buttons stay hidden, and the page shows each program and its message.

const limit = 5000;

for (const sample of document.querySelectorAll('[data-sample]')) {
  const button = sample.querySelector('.sample-run');
  const output = sample.querySelector('.sample-output');
  const lines = output.querySelector('code');

  // append adds what the program wrote, or a note of the page in the color of a comment.
  const append = (text, kind) => {
    const run = document.createElement('span');
    if (kind) run.className = kind;
    run.textContent = text;
    lines.append(run);
  };

  button.hidden = false;
  button.addEventListener('click', () => {
    button.disabled = true;
    lines.replaceChildren();
    output.hidden = false;

    const worker = new Worker(new URL('./wasi-worker.js', import.meta.url), { type: 'module' });
    let timer;
    const end = (note) => {
      clearTimeout(timer);
      worker.terminate();
      if (note) append(`${lines.textContent === '' || lines.textContent.endsWith('\n') ? '' : '\n'}${note}\n`, 'tok-comment');
      button.disabled = false;
      sample.dataset.ran = '';
    };
    timer = setTimeout(() => end('stopped after five seconds'), limit);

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
    delete sample.dataset.ran;
    worker.postMessage({ url: button.dataset.module });
  });
}
