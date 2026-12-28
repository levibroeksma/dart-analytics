#!/usr/bin/env bash
# fallow gate wrapper — runs `npx fallow` and, when it fails, names the
# functions that actually breached the health thresholds.
#
# Why this wrapper exists (#292): fallow's own summary line
#
#   Failed: dead-code (N findings), health (M above threshold): start with <file>
#
# reads as though <file> is the file holding the M violations. It is not.
# "start with" names entry 1 of the `Refactoring targets` quick-win list —
# a ROI-ranked *suggestion* that is ranked independently of the threshold
# gate, so it routinely names a file with no violation at all. Reproduced
# on 2026-09-19: a single cognitive-16 function in
# src/modules/game/<probe>.module.ts failed the gate while the line said
# "start with src/modules/stats/visit-stats.module.ts" (pri 15.7), which
# breached nothing. Chasing that filename is how #292 was discovered, at
# the cost of an extended session spent refactoring the wrong files.
#
# `npx fallow --format json` carries the authoritative list in the `findings`
# array of each section (path, function name, line, which threshold, the
# numbers). This script prints that array on any failure, so the true
# violator is on screen next to the misleading line rather than behind a
# second command nobody knows to run.
#
# Dead-code and architecture failures (unused or duplicate exports, unresolved
# imports, circular dependencies) get the same treatment: every
# error-severity finding is listed with its symbol and file:line. A duplicate
# export can surface in files a diff never touched, once a new module
# imports both of them.
#
# Duplication is not on the Failed: line: clone groups are warnings, held by
# scripts/check-dupes.sh instead.
#
# The wrapper never changes the verdict: fallow's own stdout/stderr is
# passed through unmodified and its exit code is the script's exit code.
# The extra JSON run happens only on failure, and its own non-zero exit is
# expected and ignored.
set -u
cd "$(git rev-parse --show-toplevel 2>/dev/null || echo .)/app" || exit 1

TMP="$(mktemp "${TMPDIR:-/tmp}/fallow-gate.XXXXXX")"
trap 'rm -f "$TMP" "$TMP.json"' EXIT

npx --no-install fallow 2>&1 | tee "$TMP"
STATUS="${PIPESTATUS[0]}"

[ "$STATUS" = "0" ] && exit 0

npx --no-install fallow --format json >"$TMP.json" 2>/dev/null || true

node - "$TMP.json" <<'NODE'
const fs = require('node:fs');
let report;
try {
  report = JSON.parse(fs.readFileSync(process.argv[2], 'utf8'));
} catch {
  report = null;
}
if (!Array.isArray(report?.health?.findings)) {
  console.error('\nfallow-gate: could not read `fallow --format json` — read the error above. A "start with" file is a refactoring suggestion, not the violator (#292).');
  process.exit(0);
}
const errorsOf = (section) =>
  (report[section]?.findings ?? []).filter((f) => f.severity === 'error');
const at = (l) => `${l?.path}:${l?.line ?? '?'}`;

for (const [section, title] of [['dead_code', 'dead-code'], ['architecture', 'architecture']]) {
  const byRule = Map.groupBy(errorsOf(section), (f) => f.rule);
  if (byRule.size === 0) continue;
  console.error(`\n── ${title} gate: the findings behind the Failed: line ──`);
  for (const [rule, items] of byRule) {
    console.error(`  ${rule} (${items.length})`);
    for (const { location, details: d } of items) {
      const name = d.member_name
        ? `${d.parent_name}.${d.member_name}`
        : (d.export_name ?? d.name ?? d.package_name ?? d.specifier ?? '');
      const where = Array.isArray(d.locations)
        ? d.locations.map(at).join(' <-> ')
        : Array.isArray(d.files)
          ? d.files.join(' <-> ')
          : at(location);
      console.error(`    ${[name, where].filter(Boolean).join('  ')}`);
    }
  }
}

const findings = errorsOf('health');
if (findings.length === 0) {
  console.error('\nfallow-gate: no health-threshold violations — the failure above is a different gate (dead code, dependencies, architecture; listed above). The "start with" file is a refactoring suggestion, not a violator (#292).');
  process.exit(0);
}
console.error(`\n── health gate: ${findings.length} finding(s) above threshold ──`);
console.error('The "start with" file on the Failed: line above is fallow\'s top');
console.error('refactoring suggestion, NOT the violator (#292). These are the violators:\n');
for (const { rule, location, details: d } of findings) {
  const metrics = [
    ['cognitive', d.cognitive],
    ['cyclomatic', d.cyclomatic],
    ['CRAP', d.crap],
    ['params', d.param_count],
    ['lines', d.line_count],
  ]
    .filter(([, value]) => typeof value === 'number')
    .map(([label, value]) => `${label} ${value}`)
    .join(', ');
  console.error(`  ${at(location)}  ${d.name ?? '?'}`);
  console.error(`    ${rule} — ${metrics}`);
}
const t = report.health.summary ?? {};
console.error(
  `\nthresholds: cognitive ${t.max_cognitive_threshold}, cyclomatic ${t.max_cyclomatic_threshold}, CRAP ${t.max_crap_threshold}, unit size ${t.max_unit_size_threshold}`,
);
NODE

exit "$STATUS"
