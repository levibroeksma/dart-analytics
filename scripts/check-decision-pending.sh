#!/usr/bin/env bash
# Pending-decision gate. Pending records merge as they are and are numbered on
# main (decision-ids.yml), so this proves that numbering will succeed there:
# every [pending:...] citation names one record, no pending file repeats a
# numbered one, and no citation sits in a file the bot must not rewrite.
set -euo pipefail
scripts="$(cd "$(dirname "$0")" && pwd)"
cd "$(git rev-parse --show-toplevel)"
fail=0
# Migrations are immutable once applied, a seed edit makes deploy.yml rehearse
# the database again, and the bot's token may not write workflow files.
hits=$(git grep --untracked -nE '\[pending:[a-z0-9]' -- database/migrations database/seeds .github/workflows || true)
if [ -n "$hits" ]; then
  echo "FAIL: [pending:...] in a file the bot does not rewrite; name the record's slug without brackets:" >&2
  echo "$hits" >&2
  fail=1
fi
bash "$scripts/number-decisions.sh" --check || fail=1
exit "$fail"
