#!/usr/bin/env bash
# Context-history guard.
#
# 1. docs/architecture/00-Context-Map-History.md is frozen at HISTORY_FROZEN
#    (1.274.0). Its entries at or above HISTORY_FLOOR must be unique and
#    strictly descending, and none may sit above the freeze: a new entry goes
#    in its own file under docs/context-history/ instead. Every PR prepending a
#    line at the top of one shared file conflicted on GitHub, which ignores the
#    `merge=union` attribute that only helps a local merge.
# 2. Every file in docs/context-history/ other than README.md is named
#    YYYY-MM-DD-<slug>.md with a plausible date and a lowercase slug, and is not
#    empty. One file per PR, so two PRs never touch the same lines.
#
# Optional $1 overrides the history file and $2 the entry directory (used by
# test-check-history-versions.sh).
set -u
cd "$(git rev-parse --show-toplevel 2>/dev/null || echo .)"

FILE="${1:-docs/architecture/00-Context-Map-History.md}"
DIR="${2:-docs/context-history}"
FLOOR="${HISTORY_FLOOR:-1.200.0}"
FROZEN="${HISTORY_FROZEN:-1.274.0}"

if [ ! -f "$FILE" ]; then
  echo "FAIL: $FILE not found" >&2
  exit 1
fi

lower() { [ "$(printf '%s\n%s\n' "$1" "$2" | sort -V | head -1)" = "$1" ]; }

previous=""
status=0
while read -r version; do
  lower "$FLOOR" "$version" || continue
  if [ "$version" != "$FROZEN" ] && lower "$FROZEN" "$version"; then
    echo "FAIL: version $version in $FILE is above the freeze at $FROZEN — write the entry as $DIR/YYYY-MM-DD-<slug>.md instead" >&2
    status=1
  fi
  if [ -n "$previous" ]; then
    if [ "$version" = "$previous" ]; then
      echo "FAIL: version $version appears twice in $FILE" >&2
      status=1
    elif lower "$previous" "$version"; then
      echo "FAIL: version $version follows $previous in $FILE — entries must descend from the top" >&2
      status=1
    fi
  fi
  previous="$version"
done < <(grep -oE '^> \*\*Version:\*\* [0-9]+\.[0-9]+\.[0-9]+' "$FILE" | awk '{print $3}')

if [ -d "$DIR" ]; then
  for f in "$DIR"/*; do
    [ -e "$f" ] || continue
    name=$(basename "$f")
    [ "$name" = README.md ] && continue
    if ! [[ "$name" =~ ^20[0-9]{2}-(0[1-9]|1[0-2])-(0[1-9]|[12][0-9]|3[01])-[a-z0-9]+(-[a-z0-9]+)*\.md$ ]]; then
      echo "FAIL: $f is not named YYYY-MM-DD-<slug>.md (real month and day, lowercase slug, hyphens)" >&2
      status=1
      continue
    fi
    if ! grep -q '[^[:space:]]' "$f"; then
      echo "FAIL: $f is empty" >&2
      status=1
    fi
  done
fi

if [ "$status" -eq 0 ]; then
  echo "OK: history frozen at $FROZEN and ordered; context-history entries are well named."
fi
exit "$status"
