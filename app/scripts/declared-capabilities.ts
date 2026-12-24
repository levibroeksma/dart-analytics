import { RULESET_CAPABILITIES } from "../src/lib/game/rulesets/capabilities";

const SETTING = "verify.ruleset_capabilities";

/**
 * Gives a verification script the capability triples the code declares.
 *
 * `database/verification/0007_capability_seed_checks.sql` compares the live
 * table with `RULESET_CAPABILITIES`. SQL cannot import that constant, so the
 * runner passes it in as a session setting. The script reads it with
 * `current_setting()`, which raises an error when the setting is absent: a run
 * without the runner fails and never passes on an empty list.
 *
 * The `SET` travels in the same query message as the script, so a connection
 * pooler cannot separate the two. A script that does not read the setting is
 * returned unchanged.
 */
export function withDeclaredCapabilities(sql: string): string {
  if (!sql.includes(`current_setting('${SETTING}')`)) return sql;

  const triples = Object.entries(RULESET_CAPABILITIES).flatMap(
    ([ruleset_key, pairs]) =>
      pairs.map((pair) => ({
        ruleset_key,
        capture_key: pair.captureModeKey,
        input_key: pair.inputModeKey,
      })),
  );
  const literal = JSON.stringify(triples).replaceAll("'", "''");
  return `SET ${SETTING} = '${literal}';\n${sql}`;
}
