// Without scripts the three examples are ordinary articles. Enable the tabs and
// show the relevant lines of each file once their controls are ready.
const tablist = document.querySelector('.sample-tabs');
const tabs = [...tablist.querySelectorAll('[role="tab"]')];
const panels = tabs.map((tab) => document.getElementById(tab.getAttribute('aria-controls')));

function select(index) {
  tabs.forEach((tab, i) => {
    tab.setAttribute('aria-selected', i === index);
    tab.tabIndex = i === index ? 0 : -1;
    panels[i].hidden = i !== index;
  });
}

// A link to an example selects its tab without resetting the reader's progress.
function linkedExample() {
  return panels.findIndex((panel) => location.hash === '#' + panel.id);
}

function selectTab(index) {
  select(index);
  if (linkedExample() !== -1) history.replaceState(history.state, '', '#' + panels[index].id);
}

tabs.forEach((tab, index) => {
  const panel = panels[index];
  panel.setAttribute('role', 'tabpanel');
  panel.setAttribute('aria-labelledby', tab.id);
  tab.addEventListener('click', () => selectTab(index));
  tab.addEventListener('keydown', (event) => {
    const next = {
      ArrowLeft: (index + tabs.length - 1) % tabs.length,
      ArrowRight: (index + 1) % tabs.length,
      Home: 0,
      End: tabs.length - 1,
    }[event.key];
    if (next === undefined) return;
    event.preventDefault();
    selectTab(next);
    tabs[next].focus();
  });
});
select(Math.max(0, linkedExample()));
tablist.hidden = false;
window.addEventListener('hashchange', () => {
  const index = linkedExample();
  if (index < 0) return;
  select(index);
  tabs[index].focus({ preventScroll: true });
  tablist.closest('section').scrollIntoView();
});

for (const sample of panels) {
  const button = sample.querySelector('.sample-run');
  const label = button.querySelector('span');
  const reset = sample.querySelector('.sample-reset');
  const diagnostic = sample.querySelector('.sample-diagnostic');
  const output = sample.querySelector('.sample-output');
  const lines = output.querySelector('code');

  const expanders = sample.querySelectorAll('.sample-expand');
  function expandFile(control, full) {
    control.setAttribute('aria-expanded', full);
    control.textContent = full ? 'Excerpt' : 'Full file';
  }
  for (const control of expanders) {
    control.hidden = false;
    control.addEventListener('click', () => expandFile(control, control.getAttribute('aria-expanded') !== 'true'));
  }

  function show(step) {
    sample.dataset.step = step;
    for (const copy of sample.querySelectorAll('[data-step]')) {
      copy.classList.toggle('inactive', copy.dataset.step !== step);
    }

    if (step === 'result') {
      if (document.activeElement === button) reset.focus({ preventScroll: true });
      button.hidden = true;
      return;
    }

    for (const file of sample.querySelectorAll('[data-version]')) {
      file.hidden = file.dataset.version !== (step === 'fixed' ? 'fixed' : 'broken');
    }
    for (const control of expanders) expandFile(control, false);
    diagnostic.hidden = step !== 'error';
    diagnostic.querySelector('details').open = false;
    output.hidden = true;
    button.hidden = false;
    reset.hidden = step === 'start';
    label.textContent = { start: 'Run', error: 'Fix it', fixed: 'Run again' }[step];
    lines.replaceChildren();
    delete sample.dataset.ran;
  }

  sample.querySelector('.actions').hidden = false;
  show('start');
  reset.addEventListener('click', () => {
    show('start');
    button.focus();
  });
  button.addEventListener('click', () => {
    if (button.getAttribute('aria-disabled') === 'true') return;
    if (sample.dataset.step === 'start') {
      // This file cannot compile. Its message was recorded when cb built the samples.
      show('error');
      return;
    }
    if (sample.dataset.step === 'error') {
      show('fixed');
      return;
    }

    lines.replaceChildren();
    delete sample.dataset.ran;
    output.hidden = false;
    // Keep keyboard focus on the action while its worker is running.
    button.setAttribute('aria-disabled', 'true');
    reset.disabled = true;
    label.textContent = 'Running...';
    run(button.dataset.module, lines, (success) => {
      button.removeAttribute('aria-disabled');
      reset.disabled = false;
      label.textContent = 'Run again';
      sample.dataset.ran = '';
      if (success) show('result');
      // Keep the button in place until the reader has run the corrected file.
      const end = sample.querySelector('.sample-note') ?? output;
      if (!sample.hidden && end.getBoundingClientRect().bottom > window.innerHeight) {
        end.scrollIntoView({ block: 'nearest' });
      }
    });
  });
}

// Only the corrected file has a module. Give every run a fresh WASI worker.
function run(url, lines, done) {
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
