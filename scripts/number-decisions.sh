#!/usr/bin/env bash
# Numbers every pending decision in the working tree: the next free ids, in path
# order, and every [pending:...] citation in the repo. decision-ids.yml runs it
# on main after a merge; never run it on a branch. `--check` writes nothing and
# fails when numbering would. See scripts/decisions/number.mjs.
set -euo pipefail
scripts="$(cd "$(dirname "$0")" && pwd)"
cd "$(git rev-parse --show-toplevel)"
{ git grep --untracked -lE '\[pending:[a-z0-9]' || true; } | node "$scripts/decisions/number.mjs" "$@"
