-- ============================================================
-- Migration: 0057_dart_declared_results.sql
--
-- Purpose:
-- Store a result another seat declares for a dart, which the
-- board cannot tell: in Battleship Darts the defender announces
-- each dart as a miss, a hit or a hit that sinks, naming the
-- ship. The fleet stays on paper, so the call is the only fact
-- that decides the game ([pending:dart-declared-result]).
--
-- dart_declarations is a seeded lookup (SMALLINT ids from
-- seeds/0090, as dart_zones); darts.declared_result_id is
-- nullable, so every existing row and every other game stores
-- NULL and nothing changes for them.
--
-- v_game_replay is widened with declared_result_key so a replay
-- reader can refold a game whose state follows the declarations.
-- The new column lands after the existing 20 and the new LEFT
-- JOIN is to a lookup by its primary key: no fan-out, the row
-- count is unchanged, the view stays unfiltered by participant
-- (0023). CREATE OR REPLACE cannot drop a column back off, so
-- the down direction DROPs the view and recreates 0053's
-- definition verbatim.
-- ============================================================

-- migrate:up
CREATE TABLE dart_declarations (
    id SMALLINT PRIMARY KEY,
    implementation_key TEXT NOT NULL,
    name TEXT NOT NULL,
    description TEXT,
    created_at TIMESTAMPTZ NOT NULL,
    CONSTRAINT uq_dart_declarations_implementation_key UNIQUE (implementation_key)
);
COMMENT ON TABLE dart_declarations IS 'Results another seat declares for a dart that the board cannot tell (Battleship Darts: miss, hit or sunk, with the ship).';

ALTER TABLE darts
ADD COLUMN declared_result_id SMALLINT;

ALTER TABLE darts
ADD CONSTRAINT fk_darts_declared_result FOREIGN KEY (declared_result_id) REFERENCES dart_declarations(id) ON DELETE RESTRICT;

COMMENT ON COLUMN darts.declared_result_id IS 'The result another seat declared for this dart; NULL when the game declares none.';

CREATE OR REPLACE VIEW v_game_replay AS
SELECT es.id AS session_id,
    es.player_id,
    st.id                  AS stage_id,
    st.parent_stage_id,
    st.sequence_number     AS stage_sequence,
    stg.implementation_key AS stage_type_key,
    t.sequence_number      AS turn_sequence,
    p.display_name         AS participant_name,
    t.total_score          AS turn_total_score,
    d.dart_number,
    d.intended_target_number,
    dz1.implementation_key AS intended_zone_key,
    d.hit_target_number,
    dz2.implementation_key AS hit_zone_key,
    d.score,
    p.id                   AS participant_id,
    pt.implementation_key  AS participant_type_key,
    d.location_x,
    d.location_y,
    t.kept,
    dd.implementation_key  AS declared_result_key
FROM exercise_sessions es
    JOIN exercise_stages st    ON st.exercise_session_id = es.id
    JOIN stage_types stg       ON stg.id = st.stage_type_id
    JOIN turns t               ON t.exercise_stage_id = st.id
    JOIN participants p        ON p.id = t.participant_id
    JOIN participant_types pt  ON pt.id = p.participant_type_id
    LEFT JOIN darts d          ON d.turn_id = t.id
    LEFT JOIN dart_zones dz1   ON dz1.id = d.intended_zone_id
    LEFT JOIN dart_zones dz2   ON dz2.id = d.hit_zone_id
    LEFT JOIN dart_declarations dd ON dd.id = d.declared_result_id;
COMMENT ON VIEW v_game_replay IS 'Reconstructs chronological gameplay events at turn resolution (dart columns NULL for turn-total-only turns); carries participant identity (participant_id, participant_type_key), dart landing coordinates (location_x, location_y) the turn''s kept flag (kept) and the dart''s declared result (declared_result_key).';


-- migrate:down
DROP VIEW v_game_replay;
CREATE VIEW v_game_replay AS
SELECT es.id AS session_id,
    es.player_id,
    st.id                  AS stage_id,
    st.parent_stage_id,
    st.sequence_number     AS stage_sequence,
    stg.implementation_key AS stage_type_key,
    t.sequence_number      AS turn_sequence,
    p.display_name         AS participant_name,
    t.total_score          AS turn_total_score,
    d.dart_number,
    d.intended_target_number,
    dz1.implementation_key AS intended_zone_key,
    d.hit_target_number,
    dz2.implementation_key AS hit_zone_key,
    d.score,
    p.id                   AS participant_id,
    pt.implementation_key  AS participant_type_key,
    d.location_x,
    d.location_y,
    t.kept
FROM exercise_sessions es
    JOIN exercise_stages st    ON st.exercise_session_id = es.id
    JOIN stage_types stg       ON stg.id = st.stage_type_id
    JOIN turns t               ON t.exercise_stage_id = st.id
    JOIN participants p        ON p.id = t.participant_id
    JOIN participant_types pt  ON pt.id = p.participant_type_id
    LEFT JOIN darts d          ON d.turn_id = t.id
    LEFT JOIN dart_zones dz1   ON dz1.id = d.intended_zone_id
    LEFT JOIN dart_zones dz2   ON dz2.id = d.hit_zone_id;
COMMENT ON VIEW v_game_replay IS 'Reconstructs chronological gameplay events at turn resolution (dart columns NULL for turn-total-only turns); carries participant identity (participant_id, participant_type_key), dart landing coordinates (location_x, location_y) and the turn''s kept flag (kept).';


ALTER TABLE darts
DROP CONSTRAINT fk_darts_declared_result;

ALTER TABLE darts
DROP COLUMN declared_result_id;

DROP TABLE IF EXISTS dart_declarations;
