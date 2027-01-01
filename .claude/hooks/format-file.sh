#!/usr/bin/env bash
# Formats the file Claude just edited, so formatting never shows up in review.
#
# Always exits 0. A formatter that fails or is not installed is not something Claude should stop
# and fix mid-edit: `pnpm lint` is what gates a change.

set -uo pipefail

git_dir_of() {
  git -C "$1" rev-parse --path-format=absolute --git-common-dir 2>/dev/null
}

file=$(jq -r '.tool_input.file_path // empty')
[[ -n $file && -f $file ]] || exit 0

# The file can be in another worktree than the one the session started in. Files outside the repo
# have nothing here to format.
dir=$(dirname "$file")
git_dir=$(git_dir_of "$dir")
[[ -n $git_dir && $git_dir == "$(git_dir_of "${CLAUDE_PROJECT_DIR:-.}")" ]] || exit 0
cd "$(git -C "$dir" rev-parse --show-toplevel)" || exit 0

# The binary directly, not `pnpm exec`, which is slower, and this runs on every edit. Biome skips the
# file types it doesn't know.
node_modules/.bin/biome check --write --no-errors-on-unmatched "$file"

exit 0
