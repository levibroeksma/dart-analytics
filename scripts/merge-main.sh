#!/usr/bin/env bash
# Merges origin/main into the current branch, stopping at the merge before each
# decision-numbering commit. A branch stacked on a PR that has since landed
# still cites that PR's records as [pending:...]; merging the squash first makes
# the numbering commit a plain change on top, where one merge would conflict on
# every such line. On a real conflict: resolve, commit, run it again.
set -euo pipefail
cd "$(git rev-parse --show-toplevel)"
[ "${1:-}" = --no-fetch ] || git fetch origin main
steps=$(git log --first-parent --reverse --format='%H%x09%s' HEAD..origin/main |
  awk -F'\t' '$2 == "chore(decisions): number pending decisions" { print $1 "^" }')
for ref in $steps origin/main; do
  git merge --no-edit "$ref"
done
