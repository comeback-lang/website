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

# Check the built project page: nothing inline, nothing loaded from another origin, and
# every link inside the site leads somewhere.
check-dist: build
    node tools/check-dist.mjs {{www}}/dist {{www_origin}}

# Everything the continuous integration runs.
check: lint check-dist

# Remove what the builds write.
clean:
    rm -rf sites/*/dist sites/*/.astro
