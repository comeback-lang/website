# The comeback websites

The sites of the comeback programming language, starting with its project page at
[cblang.dev](https://cblang.dev), and the comeback style they share. The compiler lives in
[comeback-lang/comeback](https://github.com/comeback-lang/comeback).

## Layout

* `style/`: the comeback style. `tokens.css` holds the design tokens, the one vocabulary of
  color, type, size and space for every comeback site; `base.css` styles the plain elements
  with them; `fonts.css` loads Sora, Inter and JetBrains Mono from our own origin.
  `components/Code.astro` shows a block of code, colored by `highlight.mjs` and styled by
  `code.css`; `grammar/` holds the TextMate grammar of comeback it colors with.
* `sites/www/`: the project page, an [Astro](https://astro.build) project.
* `sites/www/headers.mjs`: the headers the project page is served with, its Content Security
  Policy among them.
* `deploy/cblang.dev.caddy`: the site block of cblang.dev for Caddy, which sets the same
  headers.
* `tests/`: the tests in a browser, and in `tests/screenshots/` the approved pictures of the
  pages.
* `tools/`: the checks that `just check` runs besides the token lint, and the small server the
  tests in the browser load the pages from.

The desktop menu, compact menu and footer share the links in
`sites/www/src/data/navigation.ts`. The Playground at [cblang.run](https://cblang.run) and
[the store](https://cblang.store) are separate sites.

The wallpaper gallery is in `sites/www/src/pages/wallpapers.astro`. Keep only PNGs in
`sites/www/public/wallpapers/`. Each design and theme pair has a 960×540 preview in
`previews/` and three downloads in its theme folder (1920×1080, 2560×1440 and 3840×2160).
The preview links to the same 4K file as the download button.

## Building

You need [just](https://just.systems) and Node 22.23.4 or later (24.15 or later on the 24
line). Every package is pinned to an exact version in `package-lock.json`, and no package
runs a script when it is installed.

```sh
just install   # the packages of the lockfile
just browser   # the headless Chromium of the tests, once
just dev       # serve the project page on this machine, rebuilt on every change
just build     # build the project page into sites/www/dist
just check     # everything the continuous integration runs
```

`just check` runs:

* the token lint (`stylelint.config.mjs`): outside `style/tokens.css`, no stylesheet names a
  color, a length, a font, a weight, a size or a leading of its own; it uses the tokens;
* the sources check: no page or component writes a style or a script inline, so every style
  is in a `.css` file that the lint reads;
* the Caddy check: the site block in `deploy/` sets every header of `sites/www/headers.mjs`
  to the same value, so production serves the pages under the policy they are tested under;
* the build, and the check of the built pages: nothing inline, nothing loaded from another
  origin, and every link inside the site leads to a page, and to the element it names;
* the tests in a browser (`just test`).

## Tests in a browser

`just test` builds the site, serves it on this machine with the headers of production
(`tools/serve.mjs`), and loads each page in the headless Chromium that Playwright pins. It
checks that:

* each page looks as approved: a picture of the whole page at 360, 768 and 1280 pixels wide,
  in the light theme and in the dark one, is compared with the approved picture in
  `tests/screenshots/`;
* each page loads nothing from another origin and breaks no rule of its Content Security
  Policy;
* each page draws every character with a font of the site, never with one of the reader's
  system;
* the theme switch changes the theme, and the next visit keeps it.

The browser draws text with the settings of `tests/fonts.conf`, not with those of the machine,
so the pictures are the same on every Linux. A change that alters how a page looks fails the
tests until its pictures are approved again:

```sh
just test-update   # rewrite the pictures from the pages as built now
```

Look at every picture that changed before you commit it. The page `/style/` shows every
token and every component of the comeback style in one place, so a change to the style shows
up in its pictures first. It is not linked from the project page, and it asks search engines
not to index it.

## How code is colored

Code is colored when a site is built, never in the reader's browser. `style/highlight.mjs`
reads comeback with the TextMate grammar of the compiler's repository, the one the editor
extension uses, through `vscode-textmate` and `vscode-oniguruma`, so a block on a page has
the colors VS Code gives it. The grammar is copied into `style/grammar/` by

```sh
just grammar ../comeback   # a checkout of comeback-lang/comeback
```

which refuses a grammar with changes on top of the checkout's commit and records that commit
and the file's SHA-256 in `style/grammar/source.json`. Terminal sessions and compiler messages
are colored by the same module, after the styles of `cb` in a terminal.

Between the code of a program stand the words of the compiler: `moved`, where a value is given
to another owner, and `frees x`, where what `x` owns is freed. `just samples` asks `cb lsp` for
them, as an editor does, and keeps them in `manifest.json` beside the program. The stylesheet
draws a word from an attribute, so it is never selected or copied with the code. In the
lessons a button hides the words, and the browser of the reader keeps the answer.

The sites are served under a Content Security Policy that allows nothing inline and nothing
from another origin, and the checks hold the build to it.

## Updating the language documentation

The main menu links to `/learn/` and `/spec/` on every page. Both sections still ask
search engines to skip them while the documentation is in draft.

After a language change lands, use a clean checkout of the compiler and its native and
WASI toolchains. From this repository run

```sh
just docs ../comeback
just check
```

The first command rebuilds the examples, records their diagnostics and the words that
`cb lsp` shows between their code, checks the Go programs, copies the TextMate grammar, and extracts the EBNF and predeclared names
from Git. The website builds from these snapshots without needing a compiler checkout.
The build checks that the reference and examples name the same revision and that the
built-in entries match the extracted names.

Use this checklist when closing a compiler milestone.

- [ ] Compare the language decisions with the compiler tests and update the design notes.
- [ ] Refresh the snapshots. Review changes in grammar, built-ins, output and diagnostics.
- [ ] Edit the rules in `sites/www/src/content/spec/reference.js`. Keep published fragment
      identifiers stable. Each example points to lines of a verified program in `src/samples`.
- [ ] Check the course outline in `src/data/course.json` and update the lessons under
      `src/content/learn`. Link each lesson to its rule in the `lessons` map in the reference.
- [ ] Update the project status and check the homepage examples and comparisons.
- [ ] Run the checks, inspect changed screenshots in both themes, and review navigation
      from a lesson to its rule and back.

For a browser example, name a compiler run case in `src/samples/programs.json`
and supply the edit that produces the expected diagnostic. For a shorter example
written for a lesson, set `"source": "local"` and keep its `.cb` and `.out` files
in `src/samples/`. Both sources get the same native and WASI checks.
When a feature requires a native target, set `native` to true and place its files in
`src/content/native/`. The generator runs that program locally. The lesson labels the
recording and offers no browser Run button. Both kinds support a Go counterpart in
`src/samples/`. Rerun `just docs` after changing examples.

## Publishing

cblang.dev is served by Caddy from `/var/www/comeback` on its server, with the site block of
`deploy/cblang.dev.caddy`; that block imports the snippet `security_headers` of the server's
Caddyfile. Anyone may propose changes to the sites, and only the publisher publishes them:

```sh
just publish --dry-run   # list what would change on the server, and change nothing
just publish             # copy the page to the server
```

`just publish` copies the page to the SSH host `cblang-publish`, which only the publisher's
`~/.ssh/config` defines: the address of the server, the login and the key are in no file of
this repository, and on a machine without that host `just publish` stops at once. It also
stops unless the working tree is clean, so that what is published is a commit, and runs
`just check` first. rsync then sends only what changed, over SSH, puts the new files in place
together at the end, and removes from the server what the build no longer has: the folder on
the server is an exact copy of `sites/www/dist`.

## Licenses

* The prose of the sites, that is the text of their pages and every file under
  `sites/*/src/content/`, is under the Creative Commons Attribution 4.0 International
  license (`LICENSE-CC-BY-4.0`). To reuse it, credit the comeback project and link to
  cblang.dev.
* Everything else (the code, the stylesheets, the tokens and the tools) is under the BSD
  3-Clause License (`LICENSE`).
* The fonts are under the SIL Open Font License 1.1, whose text comes with each font
  package.
