#!/usr/bin/env bash
# Builds the app whose folder this runs in, and compares it with the images in its `tests/screenshots/`. Arguments go to
# `playwright test`.
#
# It runs in Playwright's Linux image, since a Mac draws text differently from CI. Everything does, not only the
# browser, so the app needs no port on this computer and several worktrees can run it at once.

set -euo pipefail

app=$(basename "$PWD")
repo=$(cd ../.. && pwd)

# Vite otherwise lists every city's files.
pnpm build --logLevel warn

# The image only has the browsers of its own version of Playwright.
version=$(node -p 'require("@playwright/test/package.json").version')

# Chromium crashes in Docker's default 64 MB of shared memory, hence `--ipc=host`.
docker run --rm --init --ipc=host --platform=linux/arm64 \
  --user "$(id -u):$(id -g)" --env HOME=/tmp \
  --volume "$repo:/repo" --workdir "/repo/packages/$app" \
  "mcr.microsoft.com/playwright:v$version-noble" \
  node ../../node_modules/@playwright/test/cli.js test --config playwright.screenshots.config.js "$@"
