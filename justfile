# The comeback websites. Requires `just` and Node; this project never uses make.

# The project page, and the origin it is served from.
www := "sites/www"
www_origin := "https://cblang.dev"

# Where `just publish` copies the project page: the SSH host cblang-publish, which only the
# publisher's ~/.ssh/config defines, so that the server's address, the login and the key are
# in no file of this repository; and the folder Caddy serves, which deploy/cblang.dev.caddy
# names too.
publish_host := "cblang-publish"
publish_dir := "/var/www/comeback"

# No recipe lets Astro send its usage telemetry.
export ASTRO_TELEMETRY_DISABLED := "1"

# List available recipes.
default:
    @just --list

# Install the exact versions of the lockfile. No package runs an install script.
install:
    npm ci --ignore-scripts --no-audit --no-fund

# Serve the project page on this machine, rebuilt on every change.
dev:
    npm run dev --workspace={{www}}

# Build the project page into sites/www/dist.
build:
    npm run build --workspace={{www}}

# The token lint, nothing inline, the same headers in the Caddy block, and the made programs.
lint:
    node_modules/.bin/stylelint "**/*.css"
    node tools/check-sources.mjs sites style
    node tools/check-caddy.mjs deploy/cblang.dev.caddy {{www}}/headers.mjs
    node tools/samples.mjs check {{www}}/src/samples

# Check the built page: nothing inline or from another origin, and every link resolves.
check-dist: build
    node tools/check-dist.mjs {{www}}/dist {{www_origin}}

# The CI passes --with-deps, which installs the system libraries the browser needs as well.
# Download the browser of the tests, the headless Chromium that Playwright pins.
browser *flags:
    node_modules/.bin/playwright install {{flags}} --only-shell chromium

# The pages in a browser, under their headers: looks, origins, policy and the theme switch.
test: build
    node_modules/.bin/playwright test

# Rewrite the reference images from the pages as built now; approve them before a commit.
test-update: build
    node_modules/.bin/playwright test --update-snapshots

# Everything the continuous integration runs.
check: lint check-dist test

# rsync sends only what changed, puts the new files in place together at the end, and then
# removes what the build no longer has. Flags go to rsync: --dry-run lists the changes only.
# Copy the project page to the server, from a commit that passes every check.
publish *flags: _publisher _committed check
    @echo "publishing the build of $(git rev-parse --short HEAD) to {{publish_host}}:{{publish_dir}}"
    rsync --recursive --links --times --perms --chmod=D755,F644 --checksum \
        --delete-after --delay-updates --itemize-changes {{flags}} \
        {{www}}/dist/ {{publish_host}}:{{publish_dir}}/

# Stop unless the SSH configuration of this machine defines the host of the publisher.
_publisher:
    @test "$(ssh -G {{publish_host}} 2>/dev/null | awk '$1 == "hostname" { print $2 }')" != "{{publish_host}}" || { echo "publish: this machine defines no SSH host {{publish_host}}; only the publisher of cblang.dev has it" >&2; exit 1; }

# Stop when the working tree differs from its commit, so that what is published is a commit.
_committed:
    @test -z "$(git status --porcelain)" || { echo "publish: the working tree has changes; commit them first" >&2; exit 1; }

# Each is built for wasm32 and stripped, run natively and under WASI against its expected
# output, and compiled again with its mistake planted for cb's message. The files are
# committed. Needs the compiler's toolchain, wasi-libc and llvm-strip.
# Make the programs that run in the project page from a clean checkout of the compiler.
samples checkout="../comeback":
    node tools/samples.mjs make {{checkout}} {{www}}/src/samples

# Copy the TextMate grammar from a checkout of the compiler and record its commit.
grammar checkout="../comeback":
    node tools/grammar.mjs {{checkout}}

# Remove what the builds write.
clean:
    rm -rf sites/*/dist sites/*/.astro

# Refresh the language reference and the lessons from the same compiler.
docs checkout="../comeback": (samples checkout) (grammar checkout)
    node tools/reference.mjs {{checkout}}
