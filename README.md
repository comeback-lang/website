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
* `tools/`: the checks that `just check` runs besides the token lint.

The repository is a set of npm workspaces, so the sites to come (a playground, a package
site) join under `sites/` and share `style/`.

## Building

You need [just](https://just.systems) and Node 22.23.4 or later (24.15 or later on the 24
line). Every package is pinned to an exact version in `package-lock.json`, and no package
runs a script when it is installed.

```sh
just install   # the packages of the lockfile
just dev       # serve the project page on this machine, rebuilt on every change
just build     # build the project page into sites/www/dist
just check     # everything the continuous integration runs
```

`just check` runs:

* the token lint (`stylelint.config.mjs`): outside `style/tokens.css`, no stylesheet names a
  color, a length, a font, a weight, a size or a leading of its own; it uses the tokens;
* the sources check: no page or component writes a style or a script inline, so every style
  is in a `.css` file that the lint reads;
* the build, and the check of the built pages: nothing inline, nothing loaded from another
  origin, and every link inside the site leads to a page, and to the element it names.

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

The sites are served under a Content Security Policy that allows nothing inline and nothing
from another origin, and the checks hold the build to it.

## Licenses

* The prose of the sites, that is the text of their pages and every file under
  `sites/*/src/content/`, is under the Creative Commons Attribution 4.0 International
  license (`LICENSE-CC-BY-4.0`). To reuse it, credit the comeback project and link to
  cblang.dev.
* Everything else (the code, the stylesheets, the tokens and the tools) is under the BSD
  3-Clause License (`LICENSE`).
* The fonts are under the SIL Open Font License 1.1, whose text comes with each font
  package.
