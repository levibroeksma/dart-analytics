-- ============================================================
-- Seed: 0103_501_v3_ruleset.sql
--
-- 501_V3: 501_V2's match formats plus in rules (straight, double,
-- master), out rules (double, master, straight) and Speed 501, a
-- solo race for completed legs against a clock
-- (docs/game-rules/rulesets/501.md). Same game type as 501_V1.
--
-- No new configuration_templates row: setup reuses the V2-shaped
-- "501 — Match" preset (seeds/0037) and always supplies check_in,
-- check_out, duration_type, duration_value and the format keys
-- through its overrides.
--
-- UUID allocation:
-- - 0198f100-...-00004a ruleset_versions (501_V3)
--
-- Capability rows are in seeds/0007 (the running ledger);
-- verification/0103_501_v3_capability_checks.sql asserts them.
-- ============================================================
BEGIN;

INSERT INTO ruleset_versions (
        id,
        game_type_id,
        implementation_key,
        version_number,
        description,
        created_at
    )
VALUES (
        '0198f100-0000-7000-8000-00000000004a',
        '0198f000-0000-7000-8000-000000000001',
        '501_V3',
        3,
        '501 V3: V2''s match formats plus straight, double or master in, double, master or straight out, and Speed 501 (solo, most legs completed within 3 to 30 minutes).',
        now()
    ) ON CONFLICT (id) DO NOTHING;

COMMIT;
