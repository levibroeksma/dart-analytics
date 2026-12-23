-- ============================================================
-- Migration: 0056_dart_intent_number_without_zone.sql
--
-- Purpose:
-- Let a dart record an intended target number with no intended
-- zone. Snooker Darts' called colour is a number (16-20, or the
-- bull) that any ring pots, so naming a ring would store an aim
-- the player never held. 0007's chk_dart_target_consistency
-- admitted only both intention columns NULL or a NOT NULL zone,
-- so the call could not be stored.
--
-- Dropping the check leaves every pairing of the two nullable
-- columns valid. chk_intended_target (0006) still bounds the
-- number to 1-25. The intended-vs-hit views (0033 and later)
-- already filter on intended_zone_id IS NOT NULL, so a
-- number-only intent never enters ring accuracy.
--
-- The down direction restores 0007's check verbatim; it fails
-- while any number-only intent row exists, which is the point.
-- ============================================================

-- migrate:up
ALTER TABLE darts
DROP CONSTRAINT chk_dart_target_consistency;

-- migrate:down
ALTER TABLE darts
ADD CONSTRAINT chk_dart_target_consistency CHECK (
        (
            intended_zone_id IS NULL
            AND intended_target_number IS NULL
        )
        OR (intended_zone_id IS NOT NULL)
    );
