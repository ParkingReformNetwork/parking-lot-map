#!/usr/bin/env bash
# Builds both apps and compares them with `images/`. Arguments go to `playwright test`.
#
# It runs in Playwright's Linux image, since a Mac draws text differently from CI. Everything does, not only the
# browser, so the apps need no port on this computer and several worktrees can run it at once.

set -euo pipefail
cd "$(dirname "$0")/.."

pnpm -F primary -F ct build

# The image only has the browsers of its own version of Playwright.
version=$(node -p 'require("@playwright/test/package.json").version')

# Chromium crashes in Docker's default 64 MB of shared memory, hence `--ipc=host`.
docker run --rm --init --ipc=host --platform=linux/arm64 \
  --user "$(id -u):$(id -g)" --env HOME=/tmp \
  --volume "$PWD:/repo" --workdir /repo/screenshots \
  "mcr.microsoft.com/playwright:v$version-noble" \
  node ../node_modules/@playwright/test/cli.js test "$@"
