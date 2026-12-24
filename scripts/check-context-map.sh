#!/usr/bin/env bash
# Context-map consistency checker — part of the mandatory Context Maintenance
# protocol (root CLAUDE.md). Fails when the context system has gone stale:
#   1. a path referenced from a CLAUDE.md / README.md / 00-Context-Map.md does not exist
#   2. a doc quotes a migration range that disagrees with database/migrations/
#   3. a canonical doc under docs/architecture/, database/, or decisions/ lacks a status front-matter header
#   4. a doc under docs/architecture/ is not registered in 00-Context-Map.md
#
# decisions/** glob note: `git ls-files 'decisions/**/*.md'` only matches
# files at least one directory below decisions/ under this repo's git (2.43).
# Records live at decisions/<domain>/D####-<slug>.md (frontend: one level
# deeper), plus decisions/TEMPLATE.md at the top level, so this script uses
# `decisions/**.md`, which matches every depth.
set -u
cd "$(git rev-parse --show-toplevel 2>/dev/null || echo .)"

# Check 2's ranges are written with a U+2013 en-dash. Under a POSIX/C locale
# that is three bytes, the `.?` slots in the pattern below are consumed by its
# continuation bytes, and every range silently stops matching — the check then
# passes by finding nothing rather than by finding nothing wrong. CI runs in a
# UTF-8 locale and does match, so the two disagree. Pin the locale so a stale
# range fails everywhere or nowhere.
UTF8_LOCALE=$(locale -a 2>/dev/null | grep -iE '(^C|en_US)\.utf-?8$' | head -1)
if [ -n "$UTF8_LOCALE" ]; then
  export LC_ALL="$UTF8_LOCALE"
else
  echo "WARN: no UTF-8 locale available; migration-range checks may under-report" >&2
fi

MAP="docs/architecture/00-Context-Map.md"
INVENTORY="docs/architecture/00-File-Inventory.md"
FAIL=0
err() { echo "FAIL: $*" >&2; FAIL=1; }

# --- 1. Referenced paths resolve -------------------------------------------
ROUTING_FILES=$(git ls-files '*CLAUDE.md' '*README.md' "$MAP" | grep -v node_modules | grep -v '^docs/superpowers/')
for f in $ROUTING_FILES; do
  refs=$(grep -oE '`[A-Za-z0-9_./-]+\.(md|sql|sh)`' "$f" 2>/dev/null | tr -d '`' | sort -u)
  for ref in $refs; do
    found=0
    for base in "" "docs/architecture/" "docs/architecture/05-Database/" \
                "docs/architecture/06-API/" "docs/architecture/07-Frontend/" \
                "docs/" "database/" "$(dirname "$f")/"; do
      [ -e "${base}${ref}" ] && { found=1; break; }
    done
    [ $found -eq 1 ] || err "$f references missing file: $ref"
  done
done

# --- 2. Migration range consistency ----------------------------------------
# decisions/** is excluded: a decision records what was true when it was made,
# and check-decision-ids.sh hashes the migrated rows so they cannot be edited
# to follow the chain. Demanding both is a contradiction, and the ledger is the
# side that must not move. A range is only checked when "migration(s)" sits
# directly (no other word between) before it — this is a positive requirement,
# not an exclusion list, so a seed range phrased without the literal word
# "seed" is never mistaken for a migration range (F5). The same adjacency
# requirement also keeps a range correctly unmatched when a line pairs a real
# migration range with a same-line seed range under a shared label (e.g.
# "migration/seed ranges bumped to A/B" in a version-history note) — neither
# range sits directly after the literal word "migration" there.
#
# A line naming the *applied* boundary (root CLAUDE.md's D344 carve-out and
# its mirrors, e.g. "applied migrations (`0001`-`0042`)") is checked
# per-line, not per-file, and skipped independently of every other range in
# the same file: it names what dbmate has run in production, which a
# database-phase PR's own migration file can precede by one merge and one
# deploy run (docs/superpowers/plans/*-phase-1a-*.md). Requiring the applied
# figure to already match the on-disk chain would make that two-phase
# author-then-apply split impossible to describe truthfully while its PR is
# open — the same class of contradiction the decisions/** exclusion above
# already exists to avoid, just scoped to a line instead of a whole file.
#
# Only the frozen numbered files (`NNNN_name.sql`) form a range. A migration
# with a timestamp name (`YYYYMMDDHHMMSS_name.sql`) never moves it.
ACTUAL_MAX=$(ls database/migrations/ | grep -oE '^[0-9]{4}_' | tr -d _ | sort | tail -1)
if [ -n "$ACTUAL_MAX" ]; then
  for f in CLAUDE.md DECISIONS.md $(git ls-files 'docs/architecture/*.md' 'database/*.md'); do
    head -6 "$f" | grep -q '^status: historical' && continue
    for q in $(grep -iE 'migrations?[^0-9A-Za-z]{0,20}0001.?[–-].?.?[0-9]{4}' "$f" \
      | grep -vi 'applied' \
      | grep -hoiE 'migrations?[^0-9A-Za-z]{0,20}0001.?[–-].?.?[0-9]{4}' \
      | grep -oE '0001.?[–-].?.?[0-9]{4}' | grep -oE '[0-9]{4}$' | sort -u); do
      [ "$q" \> "0002" ] && [ "$q" != "$ACTUAL_MAX" ] \
        && err "$f quotes migration range ending $q but chain ends at $ACTUAL_MAX"
    done
  done
fi

# --- 2b. Migration sections ------------------------------------------------
# 03-Migrations.md must carry one `## NNNN_name.sql` section per numbered file
# in database/migrations/, and none for a file that is not there. A file with a
# timestamp name needs no section: its header states its purpose, so two open
# pull requests do not edit the same list. Only the
# "Migration Execution Order" part is read: "Seed Files" reuses the same
# numbers for database/seeds/.
MIG_DOC=docs/architecture/05-Database/03-Migrations.md
if [ -f "$MIG_DOC" ]; then
  DOC_MIGS=$(awk '/^# Migration Execution Order/{on=1;next} /^# /{on=0} on' "$MIG_DOC" \
    | grep -oE '^## [0-9]{4}_[a-z0-9_]+\.sql' | sed 's/^## //' | sort -u)
  DISK_MIGS=$(ls database/migrations/ | grep -E '^[0-9]{4}_.*\.sql$' | sort -u)
  for m in $(comm -13 <(echo "$DOC_MIGS") <(echo "$DISK_MIGS")); do
    err "$MIG_DOC has no section for database/migrations/$m"
  done
  for m in $(comm -23 <(echo "$DOC_MIGS") <(echo "$DISK_MIGS")); do
    err "$MIG_DOC documents $m but database/migrations/ has no such file"
  done
fi

# --- 3. Front-matter headers -----------------------------------------------
for f in $(git ls-files 'docs/architecture/*.md' 'database/*.md' 'decisions/**.md' | grep -v -e 'CLAUDE.md' -e 'AGENT.md'); do
  case "$f" in
    decisions/*)
      # Decision records carry YAML front-matter (--- ... status: ... ---) in
      # place of the HTML-comment header (MADR ledger, spec section 7).
      head -1 "$f" | grep -qx -e '---' && head -12 "$f" | grep -q '^status:' \
        || err "$f lacks status front-matter header"
      ;;
    *)
      head -1 "$f" | grep -q '^<!--' && head -6 "$f" | grep -q '^status:' \
        || err "$f lacks status front-matter header"
      ;;
  esac
done

# --- 4. Inventory registration ----------------------------------------------
# Registration moved out of the map when it was split into router / inventory /
# history (D213): the router is deliberately small and no longer lists files.
for f in $(git ls-files 'docs/architecture/*.md' | grep -v -e 'CLAUDE.md' -e 'AGENT.md'); do
  base=$(basename "$f")
  grep -q "$base" "$INVENTORY" || err "$f is not registered in $INVENTORY"
done

if [ $FAIL -eq 0 ]; then
  echo "OK: context map, references, migration ranges, and front-matter are consistent."
fi
exit $FAIL
