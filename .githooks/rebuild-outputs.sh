#!/usr/bin/env bash
# ABOUTME: Shared by post-merge, post-checkout and post-rewrite: rebuilds the untracked build outputs (topic pages, bundles,
# ABOUTME: changelogs, …) when the commits just checked out changed anything they are built from.
#
# Usage: .githooks/rebuild-outputs.sh <hook-name> <old-commit> <new-commit>
#
# The topic pages and data files are not in git, so after a pull or a branch
# switch the copies on disk describe the old commit until they are rebuilt.
# `node scripts/rebuild.mjs --build-outputs` takes a few seconds; it runs only
# when the change touches what the outputs are built from (the paths below:
# content, story and quiz sources, the concept graph, the widget registry, the
# template and build scripts, the page runtime, and the HTML pages, which feed
# the template and the changelogs), with its output in a log file and a
# one-line summary here. A hook's exit status cannot undo the checkout, so a
# failed build only says so.

set -u
hook=$1 old=$2 new=$3
cd "$(git rev-parse --show-toplevel)" || exit 0

if ! git cat-file -e "$new^{commit}" 2>/dev/null; then exit 0; fi
if ! git cat-file -e "$old^{commit}" 2>/dev/null; then
  changed=yes  # a new clone or worktree: nothing to compare against
elif [ "$(git rev-parse "$old")" = "$(git rev-parse "$new")" ]; then
  exit 0
else
  changed=$(git diff --name-only "$old" "$new" -- content stories concepts quizzes widgets scripts js '*.html' ':(exclude)*.md' | head -n 1)
fi
if [ -z "$changed" ]; then exit 0; fi

if [ ! -d scripts/node_modules ]; then
  echo "$hook: build outputs not rebuilt (no scripts/node_modules): run \`npm ci --prefix scripts && node scripts/rebuild.mjs --build-outputs\`"
  exit 0
fi

log=$(git rev-parse --git-path mvnb-build-outputs.log)
start=$(date +%s)
if node scripts/rebuild.mjs --build-outputs > "$log" 2>&1; then
  echo "$hook: rebuilt the build outputs (topic pages, bundles, changelogs) in $(( $(date +%s) - start )) s"
else
  echo "$hook: \`node scripts/rebuild.mjs --build-outputs\` FAILED; pages on disk may be stale. Log: $log"
  tail -n 15 "$log" | sed 's/^/  /'
fi
exit 0
