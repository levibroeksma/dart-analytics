import { getDb } from "@db/client";
import { BOARD_RADII_MM } from "@lib/game/board/board-geometry.module";
import { MAX_LANDING_DARTS, SKILL_GROUP_DARTS } from "@lib/stats/constants";
import { MAX_FOLD_DARTS } from "@lib/stats/section-registry";
import {
  CHECKOUT_EXERCISE_RULESETS,
  exerciseAttempts,
  x01Attempts,
} from "@modules/stats/checkout-attempts.module";
import {
  compareDoubles,
  doublesCounts,
} from "@modules/stats/doubles-progress.module";
import { preferredDoubles } from "@modules/stats/preferred-double.module";
import {
  SWITCHING_EXERCISES,
  switchingProgress,
} from "@modules/stats/switching-progress.module";
import {
  findLatestRoutineDoubleDarts,
  findRoutineCheckoutSessionIds,
  findRoutineDoubleCounts,
  findRoutineSwitchingDarts,
  findSetSequences,
  findStepRowsOfSessions,
  findX01RowsOfSessions,
} from "@repositories/statistics.repository";
import type {
  CheckoutAttempt,
  DoublesProgress,
  SwitchingProgress,
} from "@modules/types";
import type { ServiceResult, StatisticsDb } from "@services/types";

/** The checkout attempts of the player's latest routine steps that play checkouts, bounded by `MAX_FOLD_DARTS`. */
async function routineCheckoutAttempts(
  db: StatisticsDb,
  playerId: string,
): Promise<CheckoutAttempt[]> {
  const { x01, exercise } = await findRoutineCheckoutSessionIds(
    db,
    playerId,
    CHECKOUT_EXERCISE_RULESETS,
    MAX_FOLD_DARTS,
  );
  const [x01Rows, stepRows, setSequences] = await Promise.all([
    findX01RowsOfSessions(db, playerId, x01),
    findStepRowsOfSessions(db, playerId, exercise),
    findSetSequences(db, playerId),
  ]);
  return [...x01Attempts(x01Rows, setSequences), ...exerciseAttempts(stepRows)];
}

/** The owner's doubles across every routine: darts aimed at a double, plus the double checkouts were set up for. */
export async function getDoublesProgress(
  playerId: string,
): Promise<ServiceResult<DoublesProgress>> {
  const db = getDb();
  const [counts, latestDarts, attempts] = await Promise.all([
    findRoutineDoubleCounts(db, playerId, {
      inner: BOARD_RADII_MM.doubleInner,
      outer: BOARD_RADII_MM.doubleOuter,
    }),
    findLatestRoutineDoubleDarts(db, playerId, 2 * SKILL_GROUP_DARTS),
    routineCheckoutAttempts(db, playerId),
  ]);
  return {
    ok: true,
    data: {
      ...doublesCounts(counts),
      ...compareDoubles(latestDarts),
      preferred: preferredDoubles(attempts),
    },
  };
}

/** The owner's switching across every routine: the latest `MAX_LANDING_DARTS` darts of the exercises that train it. */
export async function getSwitchingProgress(
  playerId: string,
): Promise<ServiceResult<SwitchingProgress>> {
  const rows = await findRoutineSwitchingDarts(
    getDb(),
    playerId,
    SWITCHING_EXERCISES,
    MAX_LANDING_DARTS,
  );
  return { ok: true, data: switchingProgress(rows) };
}
