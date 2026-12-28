-- ============================================================
-- Migration: 20261228002228_routine_step_key_without_draw_seed.sql
--
-- Purpose:
-- Leave the per-run draw seed out of v_stats_routine_step_facts'
-- step identity. The server mints configuration.drawSeed for every
-- run of a seeded exercise (Random Checkout, Double Down, Random
-- Targets), and 0045 hashed it into step_fingerprint, so each run
-- became a step of its own and no trend formed (issue #1706,
-- decision record draw-seed-is-not-step-identity).
--
-- step_fingerprint is now the md5 of the snapshot element without
-- sequenceNumber and configuration.drawSeed. An element without a
-- drawSeed hashes exactly as before, so its step_key is unchanged;
-- a seeded step's stored runs collapse to one key. The key is
-- derived on read, so no data changes.
--
-- The CASE keeps a malformed snapshot from failing every query on
-- the view: deleting a named path inside a JSON array raises an
-- error, so a configuration that is not an object is hashed whole.
--
-- step still carries the full element and configuration the
-- session's own snapshot, both with their drawSeed, which replay
-- needs. Columns, joins and row count are unchanged.
-- ============================================================

-- migrate:up
CREATE OR REPLACE VIEW v_stats_routine_step_facts AS
SELECT es.id AS session_id,
    es.activity_id,
    es.player_id,
    COALESCE(
        ac.configuration ->> 'routineTemplateId',
        'name-' || md5(COALESCE(ac.configuration ->> 'routineName', ''))
    ) AS routine_key,
    ac.configuration ->> 'routineName' AS routine_name,
    es.routine_step_sequence_number AS sequence_number,
    se.fingerprint AS step_fingerprint,
    es.routine_step_sequence_number::text || '-' || se.fingerprint AS step_key,
    se.element AS step,
    et.implementation_key  AS exercise_type_key,
    erv.implementation_key AS exercise_ruleset_version_key,
    gt.implementation_key  AS game_type_key,
    rv.implementation_key  AS ruleset_version_key,
    im.implementation_key  AS input_mode_key,
    gs.implementation_key  AS status_key,
    ec.configuration AS configuration,
    es.started_at,
    es.completed_at,
    FLOOR(EXTRACT(EPOCH FROM (es.completed_at - es.started_at)))::integer AS duration_seconds,
    COALESCE(tf.turn_count, 0) AS turn_count,
    COALESCE(tf.counted_score, 0) AS counted_score,
    COALESCE(df.dart_count, 0) AS dart_count
FROM exercise_sessions es
    JOIN activity_configurations ac ON ac.activity_id = es.activity_id
    JOIN game_statuses gs           ON gs.id = es.status_id
    JOIN exercise_types et          ON et.id = es.exercise_type_id
    LEFT JOIN exercise_ruleset_versions erv ON erv.id = es.exercise_ruleset_version_id
    LEFT JOIN game_types gt                 ON gt.id = es.game_type_id
    LEFT JOIN ruleset_versions rv           ON rv.id = es.ruleset_version_id
    LEFT JOIN input_modes im                ON im.id = es.input_mode_id
    LEFT JOIN exercise_configurations ec    ON ec.exercise_session_id = es.id
    LEFT JOIN LATERAL (
        SELECT e AS element,
            md5((
                CASE WHEN jsonb_typeof(e -> 'configuration') = 'object'
                    THEN e #- '{configuration,drawSeed}'
                    ELSE e
                END - 'sequenceNumber'
            )::text) AS fingerprint
        FROM jsonb_array_elements(
            CASE WHEN jsonb_typeof(ac.configuration -> 'steps') = 'array'
                THEN ac.configuration -> 'steps'
            END
        ) e
        WHERE jsonb_typeof(e -> 'sequenceNumber') = 'number'
            AND e ->> 'sequenceNumber' = es.routine_step_sequence_number::text
        LIMIT 1
    ) se ON TRUE
    LEFT JOIN LATERAL (
        SELECT COUNT(*)::integer AS turn_count,
            SUM(t.total_score)::integer AS counted_score
        FROM turns t
            JOIN participants p     ON p.id = t.participant_id
            JOIN exercise_stages st ON st.id = t.exercise_stage_id
        WHERE st.exercise_session_id = es.id
            AND p.player_id = es.player_id
    ) tf ON TRUE
    LEFT JOIN LATERAL (
        SELECT COUNT(*)::integer AS dart_count
        FROM darts d
            JOIN turns t             ON t.id = d.turn_id
            JOIN participants p      ON p.id = t.participant_id
            JOIN exercise_stages st  ON st.id = t.exercise_stage_id
        WHERE st.exercise_session_id = es.id
            AND p.player_id = es.player_id
    ) df ON TRUE
WHERE gs.implementation_key IN ('COMPLETED', 'ABANDONED')
    AND es.routine_step_sequence_number IS NOT NULL
    AND se.element IS NOT NULL;

-- migrate:down
CREATE OR REPLACE VIEW v_stats_routine_step_facts AS
SELECT es.id AS session_id,
    es.activity_id,
    es.player_id,
    COALESCE(
        ac.configuration ->> 'routineTemplateId',
        'name-' || md5(COALESCE(ac.configuration ->> 'routineName', ''))
    ) AS routine_key,
    ac.configuration ->> 'routineName' AS routine_name,
    es.routine_step_sequence_number AS sequence_number,
    md5((se.element - 'sequenceNumber')::text) AS step_fingerprint,
    es.routine_step_sequence_number::text || '-' || md5((se.element - 'sequenceNumber')::text) AS step_key,
    se.element AS step,
    et.implementation_key  AS exercise_type_key,
    erv.implementation_key AS exercise_ruleset_version_key,
    gt.implementation_key  AS game_type_key,
    rv.implementation_key  AS ruleset_version_key,
    im.implementation_key  AS input_mode_key,
    gs.implementation_key  AS status_key,
    ec.configuration AS configuration,
    es.started_at,
    es.completed_at,
    FLOOR(EXTRACT(EPOCH FROM (es.completed_at - es.started_at)))::integer AS duration_seconds,
    COALESCE(tf.turn_count, 0) AS turn_count,
    COALESCE(tf.counted_score, 0) AS counted_score,
    COALESCE(df.dart_count, 0) AS dart_count
FROM exercise_sessions es
    JOIN activity_configurations ac ON ac.activity_id = es.activity_id
    JOIN game_statuses gs           ON gs.id = es.status_id
    JOIN exercise_types et          ON et.id = es.exercise_type_id
    LEFT JOIN exercise_ruleset_versions erv ON erv.id = es.exercise_ruleset_version_id
    LEFT JOIN game_types gt                 ON gt.id = es.game_type_id
    LEFT JOIN ruleset_versions rv           ON rv.id = es.ruleset_version_id
    LEFT JOIN input_modes im                ON im.id = es.input_mode_id
    LEFT JOIN exercise_configurations ec    ON ec.exercise_session_id = es.id
    LEFT JOIN LATERAL (
        SELECT e AS element
        FROM jsonb_array_elements(
            CASE WHEN jsonb_typeof(ac.configuration -> 'steps') = 'array'
                THEN ac.configuration -> 'steps'
            END
        ) e
        WHERE jsonb_typeof(e -> 'sequenceNumber') = 'number'
            AND e ->> 'sequenceNumber' = es.routine_step_sequence_number::text
        LIMIT 1
    ) se ON TRUE
    LEFT JOIN LATERAL (
        SELECT COUNT(*)::integer AS turn_count,
            SUM(t.total_score)::integer AS counted_score
        FROM turns t
            JOIN participants p     ON p.id = t.participant_id
            JOIN exercise_stages st ON st.id = t.exercise_stage_id
        WHERE st.exercise_session_id = es.id
            AND p.player_id = es.player_id
    ) tf ON TRUE
    LEFT JOIN LATERAL (
        SELECT COUNT(*)::integer AS dart_count
        FROM darts d
            JOIN turns t             ON t.id = d.turn_id
            JOIN participants p      ON p.id = t.participant_id
            JOIN exercise_stages st  ON st.id = t.exercise_stage_id
        WHERE st.exercise_session_id = es.id
            AND p.player_id = es.player_id
    ) df ON TRUE
WHERE gs.implementation_key IN ('COMPLETED', 'ABANDONED')
    AND es.routine_step_sequence_number IS NOT NULL
    AND se.element IS NOT NULL;
