// Makes the programs that run in the project page, and checks the files it made:
//
//	node tools/samples.mjs make <comeback checkout> <samples dir>
//	node tools/samples.mjs check <samples dir>
//
// <samples dir>/programs.json names compiler run cases or local examples, each with a mistake to plant
// and the code of the error that mistake must give. make refuses a checkout with changes, so
// that the commit the page names is the code that built the programs, and builds cb there.
// Then, for each program, it builds a module for wasm32-wasip1 with -O and strips its debug
// information; runs the program natively, and the module under WASI with the checkout's own
// runner on Node; compares both with the expected output of the run case; plants the mistake
// and keeps cb's message for it. It writes beside programs.json <name>.cb, <name>.out,
// <name>.wasm and <name>.planted.txt, and manifest.json with the commit, its date, the
// versions of the tools, the SHA-256 of each module, and the words that cb lsp shows between
// the code of each program (see words.mjs). These files are committed, so the site builds
// without the compiler and without LLVM.
//
// A short example written for a lesson can keep its .cb and .out beside its Go twin.
// It goes through the same native, WASI and diagnostic checks as a compiler run case.
// Native recordings under src/content/native have a source and expected output
// in this repository. They run under cb and get the same diagnostic and Go checks.
// A program may have a Go twin, <name>.go beside programs.json, written by hand: the same
// program as Go writes it, which the learning pages show to readers who know Go. make checks
// that gofmt leaves it as it is and that go run prints the run case's expected output, so a
// twin can never say something the comeback program does not. A twin that calls C needs cgo,
// which is given clang here, the C compiler that cb asks for as well.
//
// check makes sure that every file is there, that each module is the one the manifest
// names, and that nothing else is in the folder but the Go twins of named programs.

import { spawnSync } from 'node:child_process';
import { createHash } from 'node:crypto';
import { access, mkdtemp, mkdir, readdir, readFile, rm, writeFile } from 'node:fs/promises';
import { tmpdir } from 'node:os';
import { join, resolve } from 'node:path';
import { wordsOf } from './words.mjs';

const made = ['.cb', '.out', '.wasm', '.planted.txt'];
const twin = '.go';
const usage = 'usage: node tools/samples.mjs make <comeback checkout> <samples dir>\n       node tools/samples.mjs check <samples dir>';

function fail(message) {
  console.error(`samples: ${message}`);
  process.exit(1);
}

// run runs a command to its end and gives back its status and output. cb colors nothing
// when NO_COLOR is set, so a message is kept as plain text.
function run(command, args, options = {}) {
  const result = spawnSync(command, args, { encoding: 'utf8', env: { ...process.env, NO_COLOR: '1' }, ...options });
  if (result.error) fail(`cannot run ${command}: ${result.error.message}`);
  return result;
}

function firstLine(text) {
  return text.split('\n').find((line) => line.trim() !== '') ?? '';
}

async function exists(path) {
  try {
    await access(path);
    return true;
  } catch {
    return false;
  }
}

function sha256(bytes) {
  return createHash('sha256').update(bytes).digest('hex');
}

async function programsOf(dir) {
  const programs = JSON.parse(await readFile(join(dir, 'programs.json'), 'utf8'));
  for (const p of programs) {
    if (!/^[a-z0-9_]+$/.test(p.name ?? '')) fail(`programs.json names a program ${JSON.stringify(p.name)}; a name is the name of a run case`);
    if (p.source !== undefined && (p.source !== 'local' || p.native)) fail('invalid source for ' + p.name);
    if (typeof p.plant?.find !== 'string' || typeof p.plant?.replace !== 'string') fail(`the program ${p.name} has no planted mistake, as { "find": ..., "replace": ... }`);
    if (!/^E\d{4}$/.test(p.code ?? '')) fail(`the program ${p.name} names no error code for its planted mistake`);
  }
  return programs;
}

async function make(checkout, dir) {
  const programs = await programsOf(dir);
  const git = (...args) => {
    const result = run('git', ['-C', checkout, ...args]);
    if (result.status !== 0) fail(`git ${args.join(' ')} failed in ${checkout}:\n${result.stderr}`);
    return result.stdout.trim();
  };
  const clean = () => {
    if (git('status', '--porcelain') !== '') {
      fail(`${checkout} has changes; commit them or set them aside, so that the commit the page names is the code that built the programs`);
    }
  };
  clean();
  const commit = git('rev-parse', 'HEAD');
  const date = git('show', '-s', '--format=%cs', 'HEAD');

  const build = run('just', ['build'], { cwd: checkout });
  if (build.status !== 0) fail(`just build failed in ${checkout}:\n${build.stderr}`);
  clean();
  const cb = join(checkout, '_OUT', 'cb');
  const runner = join(checkout, 'tests', 'wasi', 'run.mjs');
  const tools = {
    cb: firstLine(run(cb, ['version']).stdout),
    clang: firstLine(run('clang', ['--version']).stdout),
    'llvm-strip': run('llvm-strip', ['--version']).stdout.match(/LLVM version \S+/)?.[0] ?? 'unknown',
    node: process.version,
  };
  const twins = [];
  for (const p of programs) if (await exists(join(dir, `${p.name}${twin}`))) twins.push(p.name);
  if (twins.length > 0) tools.go = firstLine(run('go', ['version']).stdout);

  const cases = join(checkout, 'tests', 'run');
  const caseFiles = await readdir(cases);
  const work = await mkdtemp(join(tmpdir(), 'cb-samples-'));
  const entries = [];
  try {
    for (const p of programs) {
      const others = caseFiles.filter((f) => f.startsWith(`${p.name}.`) && f !== `${p.name}.cb` && f !== `${p.name}.out`);
      if (!p.native && !p.source && others.length > 0) fail(`${p.name} expects more than its output (${others.join(', ')}); the page shows only programs that end well and write nothing on standard error`);
      const inputs = p.native ? join(dir, '../content/native') : p.source === 'local' ? dir : cases;
      const source = await readFile(join(inputs, `${p.name}.cb`), 'utf8');
      const expected = await readFile(join(inputs, `${p.name}.out`), 'utf8');
      const compare = (how, result) => {
        if (result.status !== 0) fail(`${p.name}, ${how}, ended with status ${result.status}:\n${result.stderr}`);
        if (result.stderr !== '') fail(`${p.name}, ${how}, wrote on standard error:\n${result.stderr}`);
        if (result.stdout !== expected) fail(`${p.name}, ${how}, printed\n${result.stdout}\nwhere ${p.name}.out expects\n${expected}`);
      };

      // Each program is built as main.cb in a folder of its own: cb writes the path it was
      // given into the positions of a module's panics, and a path of this machine has no
      // place on the page, nor would the module be the same when made elsewhere.
      const copy = join(work, p.name);
      await mkdir(copy);
      await writeFile(join(copy, 'main.cb'), source);
      compare('run natively', run(cb, ['run', 'main.cb'], { cwd: copy }));

      const module = join(dir, `${p.name}.wasm`);
      if (!p.native || p.wasiPanic) {
        const full = join(copy, `${p.name}.wasm`);
        const built = run(cb, ['build', '-O', '--target=wasm32-wasip1', '-o', full, 'main.cb'], { cwd: copy });
        if (built.status !== 0) fail(`cb could not build ${p.name} for wasm32-wasip1:\n${built.stderr}`);
        const wasi = (file) => run(process.execPath, ['--no-warnings', '--no-turbo-fast-api-calls', runner, file], { cwd: work });
        if (p.native) {
          // A change in unwinding support means the recorded lesson needs another look.
          const result = wasi(full);
          if (result.status !== 2 || result.stdout !== '' || firstLine(result.stderr) !== p.wasiPanic) {
            fail(`review the native lesson ${p.name}: WASI no longer gives the expected panic`);
          }
        } else {
          const stripped = run('llvm-strip', ['-o', module, full]);
          if (stripped.status !== 0) fail(`llvm-strip failed on ${p.name}:\n${stripped.stderr}`);
          compare('run under WASI', wasi(module));
        }
      }

      const times = source.split(p.plant.find).length - 1;
      if (times !== 1) fail(`the planted mistake of ${p.name} replaces text that the program holds ${times} times, not once`);
      const planted = join(work, `${p.name}.planted`);
      await mkdir(planted);
      await writeFile(join(planted, 'main.cb'), source.replace(p.plant.find, p.plant.replace));
      const message = run(cb, ['build', 'main.cb'], { cwd: planted });
      if (message.status === 0) fail(`the planted mistake of ${p.name} compiles; it must give ${p.code}`);
      if (!message.stderr.startsWith(`error[${p.code}]`)) fail(`the planted mistake of ${p.name} gives\n${firstLine(message.stderr)}\nwhere ${p.code} was expected`);

      if (twins.includes(p.name)) {
        const file = join(dir, `${p.name}${twin}`);
        const unformatted = run('gofmt', ['-l', file]);
        if (unformatted.status !== 0 || unformatted.stdout !== '') fail(`gofmt would change ${p.name}${twin}; run gofmt -w on it`);
        const goCopy = join(work, `${p.name}.go-twin`);
        await mkdir(goCopy);
        await writeFile(join(goCopy, 'main.go'), await readFile(file, 'utf8'));
        const env = { ...process.env, NO_COLOR: '1', CGO_ENABLED: '1', CC: process.env.CC || 'clang' };
        compare('as its Go twin under go run', run('go', ['run', 'main.go'], { cwd: goCopy, env }));
      }

      if (inputs !== dir) {
        await writeFile(join(dir, `${p.name}.cb`), source);
        await writeFile(join(dir, `${p.name}.out`), expected);
      }
      await writeFile(join(dir, `${p.name}.planted.txt`), message.stderr);
      const words = await wordsOf(cb, join(copy, 'main.cb'), source);
      const files = { source: sha256(source), output: sha256(expected), diagnostic: sha256(message.stderr), words };
      if (p.native) {
        entries.push({ name: p.name, native: true, ...files });
      } else {
        const bytes = await readFile(module);
        entries.push({ name: p.name, module: `${p.name}.wasm`, bytes: bytes.length, sha256: sha256(bytes), ...files });
      }
    }
  } finally {
    await rm(work, { recursive: true, force: true });
  }

  // Only remove generated artifacts. A .cb or .out file may be a hand-written lesson.
  const names = new Set(programs.map((p) => p.name));
  for (const file of await readdir(dir)) {
    const suffix = made.find((s) => file.endsWith(s));
    if (['.wasm', '.planted.txt'].includes(suffix) && !names.has(file.slice(0, -suffix.length))) await rm(join(dir, file));
  }

  const manifest = { comeback: { commit, date }, tools, programs: entries };
  // Each word stands on one line.
  const text = JSON.stringify(manifest, null, 2).replace(/\[\s+(\d+),\s+(\d+),\s+("[^"]*")\s+\]/g, '[$1, $2, $3]');
  await writeFile(join(dir, 'manifest.json'), `${text}\n`);
  console.log(
    `samples: ${entries.length} programs from comeback ${commit.slice(0, 7)} (${date}); each runs natively and browser examples also run under WASI, and each planted mistake gives its error${twins.length > 0 ? `; ${twins.length} Go twin${twins.length === 1 ? '' : 's'} formatted by gofmt print the same under go run` : ''}`,
  );
}

async function check(dir) {
  const programs = await programsOf(dir);
  let manifest;
  try {
    manifest = JSON.parse(await readFile(join(dir, 'manifest.json'), 'utf8'));
  } catch {
    fail(`${dir} has no manifest.json; run just samples`);
  }
  const problems = [];
  const listed = manifest.programs.map((e) => e.name);
  if (listed.join() !== programs.map((p) => p.name).join()) {
    problems.push(`manifest.json lists ${listed.join(', ')}, where programs.json names ${programs.map((p) => p.name).join(', ')}; run just samples`);
  }
  const files = new Set(await readdir(dir));
  for (const p of programs) {
    for (const suffix of made) {
      if (suffix === '.wasm' && p.native) continue;
      if (!files.has(`${p.name}${suffix}`)) problems.push(`${p.name}${suffix} is missing; run just samples`);
    }
    const entry = manifest.programs.find((e) => e.name === p.name);
    if (!entry || !!entry.native !== !!p.native) {
      problems.push('refresh the target of ' + p.name);
      continue;
    }
    for (const [field, suffix] of [['source', '.cb'], ['output', '.out'], ['diagnostic', '.planted.txt']]) {
      const file = p.name + suffix;
      if (files.has(file) && sha256(await readFile(join(dir, file))) !== entry[field]) problems.push('stale ' + file);
      if (p.native && field !== 'diagnostic' && sha256(await readFile(join(dir, '../content/native', file))) !== entry[field]) problems.push('record ' + file + ' again');
    }
    if (!Array.isArray(entry.words)) problems.push('the words of ' + p.name + ' are missing; run just samples');
    if (p.native && files.has(p.name + '.wasm')) problems.push('unexpected browser module for ' + p.name);
    if (!p.native && entry.module !== p.name + '.wasm') problems.push('wrong module for ' + p.name);
    if (entry.module && files.has(entry.module)) {
      const bytes = await readFile(join(dir, entry.module));
      if (sha256(bytes) !== entry.sha256) problems.push(`${entry.module} is not the module manifest.json names; run just samples`);
    }
  }
  const names = new Set(programs.map((p) => p.name));
  for (const file of files) {
    if (file === 'programs.json' || file === 'manifest.json') continue;
    if (file.endsWith(twin) && names.has(file.slice(0, -twin.length))) continue;
    const suffix = made.find((s) => file.endsWith(s));
    if (!suffix || !names.has(file.slice(0, -suffix.length))) problems.push(`${file} belongs to no program of programs.json`);
  }
  if (problems.length > 0) {
    for (const problem of problems) console.error(`${dir}: ${problem}`);
    console.error(`check-samples: ${problems.length} problem${problems.length === 1 ? '' : 's'}`);
    process.exit(1);
  }
  console.log(`check-samples: ${programs.length} programs of comeback ${manifest.comeback.commit.slice(0, 7)}, each module the one the manifest names`);
}

const [command, ...args] = process.argv.slice(2);
if (command === 'make' && args.length === 2) await make(resolve(args[0]), resolve(args[1]));
else if (command === 'check' && args.length === 1) await check(resolve(args[0]));
else {
  console.error(usage);
  process.exit(2);
}
