-- ============================================================
-- Seed: 20261226125941_preset_practice_routines.sql
--
-- Purpose:
-- Insert nine system routines, two for scoring, two for doubles,
-- two for checkouts and three mixed, of 30 to 60 minutes. Each opens
-- with a 10-minute WARM_UP step, which records no darts. Rules:
-- docs/game-rules/training/routines/, one file per routine.
--
-- Every step uses an exercise template from an earlier seed, so this
-- file adds no template. The minutes of a GAME step overwrite its
-- template's duration_value at start (ROUTINE_GAME_STEPS).
-- ============================================================
BEGIN;

INSERT INTO routine_templates (id, player_id, name, description, is_system_template, created_at, updated_at)
VALUES
    ('01a2b26f-8444-7284-825c-a74d63c85909', NULL, 'Scoring Basics', 'Trebles first, then a scoring total to beat — 30 minutes.', TRUE, now(), now()),
    ('01a2b26f-8445-7206-8341-b762f0910e78', NULL, 'Heavy Scoring', 'Grouping, switching and steady scoring, then a total to beat — 50 minutes.', TRUE, now(), now()),
    ('01a2b26f-8445-71e5-aa39-43e0ae7edb6e', NULL, 'Doubles Basics', 'The doubles used most, then all of them in order — 30 minutes.', TRUE, now(), now()),
    ('01a2b26f-8445-71ef-8f64-a2fed190d436', NULL, 'Doubles Under Pressure', 'Doubles drills where every miss costs something — 40 minutes.', TRUE, now(), now()),
    ('01a2b26f-8445-76b1-93fa-1537df4297ed', NULL, 'Checkout Basics', 'From one double to finishes of 41 and up — 35 minutes.', TRUE, now(), now()),
    ('01a2b26f-8445-7f70-865b-60b55230b064', NULL, 'Checkout Climb', 'Finishes that get higher, then come in random order — 60 minutes.', TRUE, now(), now()),
    ('01a2b26f-8445-7ef1-9b55-f3c4dc1bbde2', NULL, 'One of Each', 'One drill each for scoring, doubles and checkouts — 40 minutes.', TRUE, now(), now()),
    ('01a2b26f-8445-792b-95d8-14166b398fcf', NULL, 'Match Practice', 'The parts of a leg, then whole legs of 501 — 50 minutes.', TRUE, now(), now()),
    ('01a2b26f-8445-7140-9796-897632af861b', NULL, 'Full Session', 'Switching, scoring, doubles and checkouts, then whole legs — 60 minutes.', TRUE, now(), now())
ON CONFLICT (id) DO NOTHING;

INSERT INTO routine_steps (id, routine_template_id, exercise_template_id, sequence_number, duration_type_id, duration_value, configuration, created_at)
VALUES
    -- Scoring Basics 1: Twenties Warm-Up
    ('01a2b26f-8445-749c-a497-1d3a800e5edb', '01a2b26f-8444-7284-825c-a74d63c85909', '01a2a959-3ef9-7f57-836a-b37b4f41e100', 1, (SELECT id FROM duration_types WHERE implementation_key = 'MINUTES'), 10, NULL, now()),
    -- Scoring Basics 2: Big Trebles
    ('01a2b26f-8445-7c1c-a18b-4fb29c1052c7', '01a2b26f-8444-7284-825c-a74d63c85909', '0199b000-0000-7000-8000-000000000012', 2, (SELECT id FROM duration_types WHERE implementation_key = 'MINUTES'), 10, NULL, now()),
    -- Scoring Basics 3: Score Training (timed)
    ('01a2b26f-8445-74bf-9c31-b4ee65dff92b', '01a2b26f-8444-7284-825c-a74d63c85909', '0199b000-0000-7000-8000-000000000005', 3, (SELECT id FROM duration_types WHERE implementation_key = 'MINUTES'), 10, NULL, now()),
    -- Heavy Scoring 1: Warm-Up
    ('01a2b26f-8445-7a8b-afe1-7a4401df94a8', '01a2b26f-8445-7206-8341-b762f0910e78', '0199b000-0000-7000-8000-000000000001', 1, (SELECT id FROM duration_types WHERE implementation_key = 'MINUTES'), 10, NULL, now()),
    -- Heavy Scoring 2: Target Scoring
    ('01a2b26f-8445-7548-8fea-d55f2fc81ee3', '01a2b26f-8445-7206-8341-b762f0910e78', '0199b000-0000-7000-8000-000000000007', 2, (SELECT id FROM duration_types WHERE implementation_key = 'MINUTES'), 10, NULL, now()),
    -- Heavy Scoring 3: SwitchBlade
    ('01a2b26f-8445-7cfd-bb43-036c8b656623', '01a2b26f-8445-7206-8341-b762f0910e78', '0199b000-0000-7000-8000-000000000013', 3, (SELECT id FROM duration_types WHERE implementation_key = 'MINUTES'), 10, NULL, now()),
    -- Heavy Scoring 4: 65 or More
    ('01a2b26f-8445-709f-a9b7-a6abe9429da2', '01a2b26f-8445-7206-8341-b762f0910e78', '0199b000-0000-7000-8000-000000000009', 4, (SELECT id FROM duration_types WHERE implementation_key = 'MINUTES'), 10, NULL, now()),
    -- Heavy Scoring 5: Score Training (timed)
    ('01a2b26f-8445-786a-ac1b-f6cdb8ccffd8', '01a2b26f-8445-7206-8341-b762f0910e78', '0199b000-0000-7000-8000-000000000005', 5, (SELECT id FROM duration_types WHERE implementation_key = 'MINUTES'), 10, NULL, now()),
    -- Doubles Basics 1: Warm-Up
    ('01a2b26f-8445-71d8-b781-d0c01e38cba6', '01a2b26f-8445-71e5-aa39-43e0ae7edb6e', '0199b000-0000-7000-8000-000000000001', 1, (SELECT id FROM duration_types WHERE implementation_key = 'MINUTES'), 10, NULL, now()),
    -- Doubles Basics 2: Double Pattern
    ('01a2b26f-8445-76c3-9edf-cd2e483e0093', '01a2b26f-8445-71e5-aa39-43e0ae7edb6e', '0199b000-0000-7000-8000-000000000003', 2, (SELECT id FROM duration_types WHERE implementation_key = 'MINUTES'), 10, NULL, now()),
    -- Doubles Basics 3: Doubles Training — Hard
    ('01a2b26f-8445-78f1-9c23-075ef1196c8e', '01a2b26f-8445-71e5-aa39-43e0ae7edb6e', '01a2a998-1ef0-78f2-a663-d85ca0312745', 3, (SELECT id FROM duration_types WHERE implementation_key = 'MINUTES'), 10, NULL, now()),
    -- Doubles Under Pressure 1: Warm-Up Advanced
    ('01a2b26f-8445-7c7f-8562-aea8bf178ae9', '01a2b26f-8445-71ef-8f64-a2fed190d436', '0199b000-0000-7000-8000-00000000000a', 1, (SELECT id FROM duration_types WHERE implementation_key = 'MINUTES'), 10, NULL, now()),
    -- Doubles Under Pressure 2: Halving Doubles
    ('01a2b26f-8445-79ca-afd1-a00586b031a9', '01a2b26f-8445-71ef-8f64-a2fed190d436', '0199b000-0000-7000-8000-000000000021', 2, (SELECT id FROM duration_types WHERE implementation_key = 'MINUTES'), 5, NULL, now()),
    -- Doubles Under Pressure 3: Doubles Lock
    ('01a2b26f-8445-7464-a869-d064fa38d935', '01a2b26f-8445-71ef-8f64-a2fed190d436', '0199b000-0000-7000-8000-000000000014', 3, (SELECT id FROM duration_types WHERE implementation_key = 'MINUTES'), 15, NULL, now()),
    -- Doubles Under Pressure 4: Bob's 27 (timed)
    ('01a2b26f-8445-7d30-93f9-4409139367d2', '01a2b26f-8445-71ef-8f64-a2fed190d436', '01a2a94d-7154-7521-8f22-ad3f5a296bc7', 4, (SELECT id FROM duration_types WHERE implementation_key = 'MINUTES'), 10, NULL, now()),
    -- Checkout Basics 1: Warm-Up
    ('01a2b26f-8445-7435-a539-6f56bf6bf216', '01a2b26f-8445-76b1-93fa-1537df4297ed', '0199b000-0000-7000-8000-000000000001', 1, (SELECT id FROM duration_types WHERE implementation_key = 'MINUTES'), 10, NULL, now()),
    -- Checkout Basics 2: Halving Doubles
    ('01a2b26f-8445-7632-b61a-9a567a40bd04', '01a2b26f-8445-76b1-93fa-1537df4297ed', '0199b000-0000-7000-8000-000000000021', 2, (SELECT id FROM duration_types WHERE implementation_key = 'MINUTES'), 5, NULL, now()),
    -- Checkout Basics 3: Double Down
    ('01a2b26f-8445-7da7-898c-858141cdce4f', '01a2b26f-8445-76b1-93fa-1537df4297ed', '01a2a959-3e2c-72b6-aabc-eda76fedcdef', 3, (SELECT id FROM duration_types WHERE implementation_key = 'MINUTES'), 10, NULL, now()),
    -- Checkout Basics 4: Finishing
    ('01a2b26f-8445-7ac8-91fa-e64a084bcc8f', '01a2b26f-8445-76b1-93fa-1537df4297ed', '0199b000-0000-7000-8000-000000000004', 4, (SELECT id FROM duration_types WHERE implementation_key = 'MINUTES'), 10, NULL, now()),
    -- Checkout Climb 1: Warm-Up Advanced
    ('01a2b26f-8445-7fab-bb52-907b44d1d07b', '01a2b26f-8445-7f70-865b-60b55230b064', '0199b000-0000-7000-8000-00000000000a', 1, (SELECT id FROM duration_types WHERE implementation_key = 'MINUTES'), 10, NULL, now()),
    -- Checkout Climb 2: Catch 40: 80–100
    ('01a2b26f-8445-7db2-95b9-b2baf650ee47', '01a2b26f-8445-7f70-865b-60b55230b064', '01a2a998-1ef0-750b-bb83-289ffdf3d7a7', 2, (SELECT id FROM duration_types WHERE implementation_key = 'MINUTES'), 15, NULL, now()),
    -- Checkout Climb 3: Hubbe
    ('01a2b26f-8445-73c1-9890-0059c078e1da', '01a2b26f-8445-7f70-865b-60b55230b064', '0199b000-0000-7000-8000-000000000022', 3, (SELECT id FROM duration_types WHERE implementation_key = 'MINUTES'), 15, NULL, now()),
    -- Checkout Climb 4: 121 (timed)
    ('01a2b26f-8445-717a-818e-af2a96e0f8b0', '01a2b26f-8445-7f70-865b-60b55230b064', '0199b000-0000-7000-8000-000000000006', 4, (SELECT id FROM duration_types WHERE implementation_key = 'MINUTES'), 10, NULL, now()),
    -- Checkout Climb 5: Random Checkout
    ('01a2b26f-8445-79bb-bea6-703e25b29974', '01a2b26f-8445-7f70-865b-60b55230b064', '0199b000-0000-7000-8000-000000000011', 5, (SELECT id FROM duration_types WHERE implementation_key = 'MINUTES'), 10, NULL, now()),
    -- One of Each 1: Warm-Up
    ('01a2b26f-8445-72e9-950d-91fcdc48f523', '01a2b26f-8445-7ef1-9b55-f3c4dc1bbde2', '0199b000-0000-7000-8000-000000000001', 1, (SELECT id FROM duration_types WHERE implementation_key = 'MINUTES'), 10, NULL, now()),
    -- One of Each 2: Big Trebles
    ('01a2b26f-8445-7952-81a8-574a0271753a', '01a2b26f-8445-7ef1-9b55-f3c4dc1bbde2', '0199b000-0000-7000-8000-000000000012', 2, (SELECT id FROM duration_types WHERE implementation_key = 'MINUTES'), 10, NULL, now()),
    -- One of Each 3: Doubles Training — Hard
    ('01a2b26f-8445-7655-b960-4118b0a931e8', '01a2b26f-8445-7ef1-9b55-f3c4dc1bbde2', '01a2a998-1ef0-78f2-a663-d85ca0312745', 3, (SELECT id FROM duration_types WHERE implementation_key = 'MINUTES'), 10, NULL, now()),
    -- One of Each 4: Random Checkout
    ('01a2b26f-8445-75f8-8f36-75132bcaae59', '01a2b26f-8445-7ef1-9b55-f3c4dc1bbde2', '0199b000-0000-7000-8000-000000000011', 4, (SELECT id FROM duration_types WHERE implementation_key = 'MINUTES'), 10, NULL, now()),
    -- Match Practice 1: Twenties Warm-Up
    ('01a2b26f-8445-77b5-841a-0b5241f48127', '01a2b26f-8445-792b-95d8-14166b398fcf', '01a2a959-3ef9-7f57-836a-b37b4f41e100', 1, (SELECT id FROM duration_types WHERE implementation_key = 'MINUTES'), 10, NULL, now()),
    -- Match Practice 2: Cricket Numbers
    ('01a2b26f-8445-7522-81c9-98cf67a8ce6c', '01a2b26f-8445-792b-95d8-14166b398fcf', '01a2a959-3d5d-7dd6-9ed1-6639636ddc1b', 2, (SELECT id FROM duration_types WHERE implementation_key = 'MINUTES'), 5, NULL, now()),
    -- Match Practice 3: Score Training (timed)
    ('01a2b26f-8445-79d6-aee9-62ab633acf7e', '01a2b26f-8445-792b-95d8-14166b398fcf', '0199b000-0000-7000-8000-000000000005', 3, (SELECT id FROM duration_types WHERE implementation_key = 'MINUTES'), 10, NULL, now()),
    -- Match Practice 4: Double Down
    ('01a2b26f-8445-7325-b838-e0bb2b51288c', '01a2b26f-8445-792b-95d8-14166b398fcf', '01a2a959-3e2c-72b6-aabc-eda76fedcdef', 4, (SELECT id FROM duration_types WHERE implementation_key = 'MINUTES'), 10, NULL, now()),
    -- Match Practice 5: Speed 501
    ('01a2b26f-8445-7dd1-9ef5-59a24f948f24', '01a2b26f-8445-792b-95d8-14166b398fcf', '01a2a94d-7154-79c5-8770-8e556e6e0747', 5, (SELECT id FROM duration_types WHERE implementation_key = 'MINUTES'), 15, NULL, now()),
    -- Full Session 1: Warm-Up
    ('01a2b26f-8445-769d-9d79-1707610c4e5c', '01a2b26f-8445-7140-9796-897632af861b', '0199b000-0000-7000-8000-000000000001', 1, (SELECT id FROM duration_types WHERE implementation_key = 'MINUTES'), 10, NULL, now()),
    -- Full Session 2: Chain
    ('01a2b26f-8445-7228-aad6-72fa2551a31e', '01a2b26f-8445-7140-9796-897632af861b', '0199b000-0000-7000-8000-000000000015', 2, (SELECT id FROM duration_types WHERE implementation_key = 'MINUTES'), 10, NULL, now()),
    -- Full Session 3: 65 or More
    ('01a2b26f-8445-7a5d-a9c4-eeb5551843ff', '01a2b26f-8445-7140-9796-897632af861b', '0199b000-0000-7000-8000-000000000009', 3, (SELECT id FROM duration_types WHERE implementation_key = 'MINUTES'), 10, NULL, now()),
    -- Full Session 4: Bob's 27 (timed)
    ('01a2b26f-8445-72cb-808a-9e4c6daf99c6', '01a2b26f-8445-7140-9796-897632af861b', '01a2a94d-7154-7521-8f22-ad3f5a296bc7', 4, (SELECT id FROM duration_types WHERE implementation_key = 'MINUTES'), 10, NULL, now()),
    -- Full Session 5: Finishing
    ('01a2b26f-8445-7bf9-9046-485d2c0c68cf', '01a2b26f-8445-7140-9796-897632af861b', '0199b000-0000-7000-8000-000000000004', 5, (SELECT id FROM duration_types WHERE implementation_key = 'MINUTES'), 10, NULL, now()),
    -- Full Session 6: Speed 501
    ('01a2b26f-8445-7a2b-83ea-2abc2fc323ed', '01a2b26f-8445-7140-9796-897632af861b', '01a2a94d-7154-79c5-8770-8e556e6e0747', 6, (SELECT id FROM duration_types WHERE implementation_key = 'MINUTES'), 10, NULL, now())
ON CONFLICT (id) DO NOTHING;

COMMIT;
