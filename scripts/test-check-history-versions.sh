#!/usr/bin/env bash
# Fixture test for scripts/check-history-versions.sh: a descending file and one
# whose only disorder sits below the floor pass; a duplicated or ascending
# version at or above the floor fails, and so does any version above the
# freeze. In the entry directory, well-named dated files and README.md pass; a
# bad name, an impossible month and an empty file fail.
set -uo pipefail

ROOT="$(cd "$(dirname "${BASH_SOURCE[0]}")/.." && pwd)"
GATE="$ROOT/scripts/check-history-versions.sh"
TMP="$(mktemp -d)"
trap 'rm -rf "$TMP"' EXIT

PASSED=0
FAILED=0

fixture() {
  local name="$1"; shift
  : > "$TMP/$name"
  for version in "$@"; do
    printf '> **Version:** %s (2026-11-10 — entry)\n>\n' "$version" >> "$TMP/$name"
  done
}

entries() {
  local name="$1"; shift
  mkdir -p "$TMP/$name"
  for file in "$@"; do
    echo "2026-12-12 — entry" > "$TMP/$name/$file"
  done
}

check() {
  local name="$1" want="$2" dir="${3:-$TMP/no-such-dir}" out code
  out="$(HISTORY_FLOOR=1.200.0 HISTORY_FROZEN=1.203.0 bash "$GATE" "$TMP/$name" "$dir" 2>&1)"; code=$?
  if [ "$code" -eq "$want" ]; then
    PASSED=$((PASSED + 1))
  else
    FAILED=$((FAILED + 1))
    echo "FAIL: $name ${dir##*/} exited $code, wanted $want: $out" >&2
  fi
}

fixture descending 1.203.0 1.202.0 1.201.0
fixture duplicate 1.203.0 1.203.0 1.202.0
fixture ascending 1.201.0 1.202.0
fixture below-floor 1.201.0 1.150.0 1.151.0 1.151.0
fixture above-freeze 1.204.0 1.203.0 1.202.0
fixture empty

entries good README.md 2026-12-12-context-history-entry-files.md 2026-12-12-indy-500-v1.md
entries bad-name 2026-12-12_Indy.md
entries bad-month 2026-13-01-indy-500.md
entries no-date indy-500.md
mkdir -p "$TMP/blank" && : > "$TMP/blank/2026-12-12-blank.md"

check descending 0
check duplicate 1
check ascending 1
check below-floor 0
check above-freeze 1
check empty 0
check missing 1
check descending 0 "$TMP/good"
check descending 1 "$TMP/bad-name"
check descending 1 "$TMP/bad-month"
check descending 1 "$TMP/no-date"
check descending 1 "$TMP/blank"

echo "test-check-history-versions: $PASSED passed, $FAILED failed"
[ "$FAILED" -eq 0 ]
