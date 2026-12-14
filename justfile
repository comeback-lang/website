# The comeback websites. Requires `just` and Node; this project never uses make.

# The project page, and the origin it is served from.
www := "sites/www"
www_origin := "https://cblang.dev"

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

# The token lint of every stylesheet, and no style or script written inline in a page.
lint:
    node_modules/.bin/stylelint "**/*.css"
    node tools/check-sources.mjs sites style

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

# Copy the TextMate grammar from a checkout of the compiler and record its commit.
grammar checkout="../comeback":
    node tools/grammar.mjs {{checkout}}

# Remove what the builds write.
clean:
    rm -rf sites/*/dist sites/*/.astro
