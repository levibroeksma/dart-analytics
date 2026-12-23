-- ============================================================
-- Seed: 0090_dart_declarations.sql
--
-- The results a defender declares for a Battleship Darts dart
-- (migrations/0057, [pending:dart-declared-result]): a miss, or a
-- hit or a hit-and-sunk on one of the five ship types
-- (docs/game-rules/rulesets/battleship-darts.md §The fleet).
-- SMALLINT ids are seeded here, never generated.
-- ============================================================
BEGIN;

INSERT INTO dart_declarations (
        id,
        implementation_key,
        name,
        description,
        created_at
    )
VALUES (
        1,
        'MISS',
        'Miss',
        'No ship on that segment, a segment already hit, a bull or off the board.',
        now()
    ),
    (
        2,
        'HIT_AIRCRAFT_CARRIER',
        'Hit, Aircraft Carrier',
        'A hit on the Aircraft Carrier; the ship still floats.',
        now()
    ),
    (
        3,
        'SUNK_AIRCRAFT_CARRIER',
        'Hit and sunk, Aircraft Carrier',
        'The hit that takes the Aircraft Carrier''s last segment.',
        now()
    ),
    (
        4,
        'HIT_FRIGATE',
        'Hit, Frigate',
        'A hit on the Frigate; the ship still floats.',
        now()
    ),
    (
        5,
        'SUNK_FRIGATE',
        'Hit and sunk, Frigate',
        'The hit that takes the Frigate''s last segment.',
        now()
    ),
    (
        6,
        'HIT_CRUISER',
        'Hit, Cruiser',
        'A hit on the Cruiser; the ship still floats.',
        now()
    ),
    (
        7,
        'SUNK_CRUISER',
        'Hit and sunk, Cruiser',
        'The hit that takes the Cruiser''s last segment.',
        now()
    ),
    (
        8,
        'HIT_DESTROYER',
        'Hit, Destroyer',
        'A hit on the Destroyer; the ship still floats.',
        now()
    ),
    (
        9,
        'SUNK_DESTROYER',
        'Hit and sunk, Destroyer',
        'The hit that takes the Destroyer''s last segment.',
        now()
    ),
    (
        10,
        'HIT_SUBMARINE',
        'Hit, Submarine',
        'A hit on the Submarine; the ship still floats.',
        now()
    ),
    (
        11,
        'SUNK_SUBMARINE',
        'Hit and sunk, Submarine',
        'The hit that takes the Submarine''s last segment.',
        now()
    ) ON CONFLICT (id) DO NOTHING;

COMMIT;
