import "@modules/training/exercises/checkout-pyramid.engine.module";
import "@modules/training/exercises/checkout-sequence.engine.module";
import "@modules/training/exercises/checkout-tiers.engine.module";
import "@modules/training/exercises/double-down.engine.module";
import "@modules/training/exercises/random-checkout.engine.module";
import { groupBySession, sessionFactsOf } from "@modules/stats/replay.module";
import { sessionCheckoutVisits } from "@modules/stats/x01-checkout-sessions.module";
import { getDartExerciseEngineFactory } from "@modules/training/exercises/dart-engine.registry";
import type { ExerciseRulesetVersionKey } from "@lib/types";
import type {
  CheckoutAttempt,
  SessionCheckoutVisits,
  StepFoldSession,
  X01CheckoutDartRow,
} from "@modules/types";

/** The exercises whose engine state carries the score left and the attempts judged so far. */
export const CHECKOUT_EXERCISE_RULESETS = [
  "CHECKOUT_SEQUENCE_V1",
  "RANDOM_CHECKOUT_V1",
  "DOUBLE_DOWN_V1",
  "CHECKOUT_PYRAMID_V1",
  "CHECKOUT_TIERS_V1",
] as const satisfies readonly ExerciseRulesetVersionKey[];

type Visit = CheckoutAttempt["visits"][number];

/** Gathers consecutive visits that share a key into one attempt. */
function attemptsByKey(
  visits: readonly { key: string | number; visit: Visit }[],
  bullFinish: boolean,
): CheckoutAttempt[] {
  const attempts = new Map<string | number, CheckoutAttempt>();
  for (const { key, visit } of visits) {
    const attempt = attempts.get(key);
    if (attempt) {
      attempt.visits.push(visit);
    } else {
      attempts.set(key, { visits: [visit], bullFinish });
    }
  }
  return [...attempts.values()];
}

/** A Ten Up One Down visit is an attempt of its own; a 121 round or a 501 leg is one attempt. */
function sessionAttempts(session: SessionCheckoutVisits): CheckoutAttempt[] {
  const perVisit = session.gameTypeKey === "TUOD";
  return attemptsByKey(
    session.visits.map(({ stageId, startingRemaining, darts }, index) => ({
      key: perVisit ? index : stageId,
      visit: { startingRemaining, darts },
    })),
    true,
  );
}

/** The checkout attempts of 501, 121 and Ten Up One Down sessions; an undecodable session adds none. */
export function x01Attempts(
  rows: readonly X01CheckoutDartRow[],
  setSequences: ReadonlyMap<string, number> = new Map(),
): CheckoutAttempt[] {
  return sessionCheckoutVisits(rows, setSequences).flatMap(sessionAttempts);
}

/** Whether the session's own configuration bars the bull as a finish. */
function barsBullFinish(configuration: unknown): boolean {
  return (
    typeof configuration === "object" &&
    configuration !== null &&
    "bullFinish" in configuration &&
    configuration.bullFinish === false
  );
}

/** One exercise session's attempts, each visit opened on the engine state before it; none when it cannot be replayed. */
function replayAttempts(rows: readonly StepFoldSession[]): CheckoutAttempt[] {
  const { exerciseRulesetVersionKey, configuration } = rows[0]!;
  const rulesetKey = CHECKOUT_EXERCISE_RULESETS.find(
    (key) => key === exerciseRulesetVersionKey,
  );
  const factory = rulesetKey && getDartExerciseEngineFactory(rulesetKey);
  if (!factory) return [];

  try {
    const facts = sessionFactsOf(rows);
    const visits = facts.turns.map((turn, index) => {
      const before = factory
        .create(configuration, { ...facts, turns: facts.turns.slice(0, index) })
        .state() as { remaining: number; attempts: number };
      return {
        key: before.attempts,
        visit: { startingRemaining: before.remaining, darts: turn.darts },
      };
    });
    return attemptsByKey(visits, !barsBullFinish(configuration));
  } catch {
    return [];
  }
}

/** The checkout attempts of exercise sessions, in session order. */
export function exerciseAttempts(
  rows: readonly StepFoldSession[],
): CheckoutAttempt[] {
  return [...groupBySession(rows).values()].flatMap(replayAttempts);
}
