#!/usr/bin/env bash
# Quality-benchmark ratchet. Reduces fallow's output to 8 numbers and compares
# them to scripts/quality-benchmarks.json. Each row's `now` only moves toward
# its `target`: a worse number fails ("regressed"), and so does a recorded
# number looser than reality ("stale benchmark, tighten it").
#   bash scripts/check-quality-benchmarks.sh            check
#   bash scripts/check-quality-benchmarks.sh --update   tighten improved rows
# QUALITY_CURRENT=<file> replaces the fallow runs with a JSON object of the 8
# current values and `mi_files` (path to index); QUALITY_BENCHMARKS=<file> replaces the benchmark file.
#
# The score is read with `-c .fallowrc.score.jsonc --score`: production code
# only, no hotspot penalty, so a shallow CI clone and a full clone agree.
# Float rows may improve by up to 0.5 before the row counts as stale.
# A row's optional `margin` lets it worsen by that much before it counts as
# regressed, so a value sitting on fallow's 0.1 rounding edge cannot fail a PR
# (mi_average: 0.2, #1327).
#
# fallow lists large functions only while at least 3 % of the analysed ones are
# over 60 lines, so `large_test_bodies` is read with `-c .fallowrc.tests.jsonc`
# (tests only, 3.8 %); if the list is absent, the row is reported missing.
#
# fallow 4 has no `weak` or `semantic` duplication mode; `.fallowrc.dupes-weak.jsonc`
# and `.fallowrc.dupes-semantic.jsonc` rebuild both, so the `dup_pct_*` rows
# measure what they did under fallow 3.
#
# `mi_floor` holds every production file to its `threshold` (85): a file below
# it fails, unless `below` lists it with the value it was recorded at. A listed
# file may dip by `margin` at most, and leaves the list (--update) once it
# reaches the threshold; nothing adds a file to the list.
#
# WHAT THIS CANNOT CATCH: a regression that an equal improvement elsewhere
# offsets inside one row; a long `describe` block (tests are scored only by
# `large_test_bodies`, the `it`/`test` callbacks over 60 lines); a hand edit
# that loosens a `now` or adds a file to `below` (review the diff of the benchmark file).
set -uo pipefail
ROOT="$(cd "$(dirname "${BASH_SOURCE[0]}")/.." && pwd)"
BENCH="${QUALITY_BENCHMARKS:-$ROOT/scripts/quality-benchmarks.json}"
TMP="$(mktemp -d)"
trap 'rm -rf "$TMP"' EXIT

fallow() { (cd "$ROOT/app" && npx --no-install fallow "$@" 2>/dev/null); }

if [ -n "${QUALITY_CURRENT:-}" ]; then
  cp "$QUALITY_CURRENT" "$TMP/cur.json"
else
  fallow health --score --file-scores --format json -q -c .fallowrc.score.jsonc > "$TMP/score.json"
  fallow health --score --file-scores --format json -q > "$TMP/all.json"
  fallow health --format json -q -c .fallowrc.tests.jsonc > "$TMP/tests.json"
  for m in weak semantic; do fallow duplication -c ".fallowrc.dupes-$m.jsonc" --format json --no-fragments -q > "$TMP/dupes-$m.json"; done
  jq -n --slurpfile s "$TMP/score.json" --slurpfile a "$TMP/all.json" --slurpfile t "$TMP/tests.json" \
    --slurpfile w "$TMP/dupes-weak.json" --slurpfile m "$TMP/dupes-semantic.json" '
    def up1: (. * 10 | ceil) / 10;
    {
      health_score: $s[0].health_score.score,
      mi_average: $s[0].vital_signs.maintainability_avg,
      mi_lowest_file: ([$s[0].file_scores[].maintainability_index] | min),
      mi_files: ($s[0].file_scores | map({(.path): .maintainability_index}) | add),
      large_functions_src: ($s[0].vital_signs.functions_over_60_loc_per_k * $s[0].summary.functions_analyzed / 1000 | round),
      large_test_bodies: (if ($t[0] | has("large_functions")) then ([$t[0].large_functions[] | select((.path | startswith("tests/")) and (.name | test("^(it|test)[.(]")))] | length) else null end),
      max_cyclomatic: $a[0].vital_signs.cyclomatic_population.functions.max,
      dup_pct_weak: ($w[0].stats.duplication_percentage | up1),
      dup_pct_semantic: ($m[0].stats.duplication_percentage | up1)
    }' > "$TMP/cur.json" || { echo "check-quality-benchmarks: unreadable fallow output" >&2; exit 1; }
fi

jq -r --slurpfile cur "$TMP/cur.json" '
  ["health_score", "mi_average", "mi_lowest_file", "dup_pct_weak", "dup_pct_semantic"] as $floats
  | .rows | to_entries[] | .key as $k | .value as $row | $cur[0][$k] as $c
  | (if ($floats | index($k)) then 0.5 else 0 end) as $tol
  | ($row.margin // 0) as $m
  | if $c == null then "missing value: \($k)"
    elif $row.dir == "min" and $c < $row.now - $m then "regressed: \($k) \($c) < \($row.now)\(if $m > 0 then " - margin \($m)" else "" end)"
    elif $row.dir == "max" and $c > $row.now + $m then "regressed: \($k) \($c) > \($row.now)\(if $m > 0 then " + margin \($m)" else "" end)"
    elif $row.dir == "min" and $c > $row.now + $tol then "stale benchmark, tighten it: \($k) (benchmark \($row.now), now \($c)); run: bash scripts/check-quality-benchmarks.sh --update"
    elif $row.dir == "max" and $c < $row.now - $tol then "stale benchmark, tighten it: \($k) (benchmark \($row.now), now \($c)); run: bash scripts/check-quality-benchmarks.sh --update"
    else empty end' "$BENCH" > "$TMP/issues.txt" || { echo "check-quality-benchmarks: unreadable benchmark file" >&2; exit 1; }

jq -r --slurpfile cur "$TMP/cur.json" '
  .mi_floor // empty
  | .threshold as $t | .margin as $m | .below as $below | $cur[0].mi_files as $files
  | if $files == null then "missing value: mi_files" else
      ($files | to_entries[] | select(.value < $t and $below[.key] == null)
        | "below threshold: \(.key) maintainability \(.value) < \($t); split the file or simplify it (.claude/skills/validate-app/references/fallow-scoring.md)"),
      ($below | to_entries[] | .key as $path | .value as $was | $files[$path] as $c
        | if $c == null or $c >= $t then "stale benchmark, tighten it: \($path) no longer belongs in mi_floor.below; run: bash scripts/check-quality-benchmarks.sh --update"
          elif $c < $was - $m then "regressed: \($path) maintainability \($c) < \($was) - margin \($m)"
          elif $c > $was + $m then "stale benchmark, tighten it: \($path) maintainability (benchmark \($was), now \($c)); run: bash scripts/check-quality-benchmarks.sh --update"
          else empty end)
    end' "$BENCH" >> "$TMP/issues.txt" || { echo "check-quality-benchmarks: unreadable mi_floor" >&2; exit 1; }

if [ "${1:-}" = "--update" ]; then
  if grep -qE '^(regressed|missing value|below threshold)' "$TMP/issues.txt"; then
    grep -E '^(regressed|missing value|below threshold)' "$TMP/issues.txt" >&2
    echo "check-quality-benchmarks: --update refused, a row got worse" >&2
    exit 1
  fi
  jq --slurpfile cur "$TMP/cur.json" '
    .rows |= with_entries(
        [.value.now, $cur[0][.key]] as $both
        | .value.now = (if .value.dir == "min" then $both | max else $both | min end))
    | if .mi_floor then
        .mi_floor.threshold as $t
        | .mi_floor.below |= with_entries(
            $cur[0].mi_files[.key] as $c
            | select($c != null and $c < $t)
            | .value = ([.value, $c] | max))
      else . end' "$BENCH" > "$TMP/new.json" && cp "$TMP/new.json" "$BENCH"
  echo "check-quality-benchmarks: benchmarks tightened"
  exit 0
fi

if [ -s "$TMP/issues.txt" ]; then cat "$TMP/issues.txt" >&2; exit 1; fi
echo "check-quality-benchmarks: ok ($(jq '.rows | length' "$BENCH") rows, score $(jq '.health_score' "$TMP/cur.json"), target $(jq '.rows.health_score.target' "$BENCH"), $(jq '.mi_floor.below // {} | length' "$BENCH") files below maintainability $(jq '.mi_floor.threshold // 0' "$BENCH"))"
