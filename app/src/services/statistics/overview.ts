import { getDb } from "@db/client";
import { classifyDoubleAttempts } from "@modules/game/double-attempt.module";
import { highestCheckout } from "@modules/game/highest-checkout.module";
import {
  currentPlayStreakDays,
  favoriteGameTypeKey,
  longestPlayStreakDays,
  totalGamesPlayed,
  totalPlayTimeSeconds,
} from "@modules/stats/career-summary.module";
import {
  averageDartsPerLeg,
  bestLegDarts,
} from "@modules/stats/leg-stats.module";
import { scoringAverageExcludingDoubles } from "@modules/stats/scoring-average.module";
import {
  firstNineCareerAverage,
  highestGameAverage,
  isStandardRulesVisit,
  medianVisitScore,
  scoreBandCounts,
  scoringVisits,
  totalDartsThrown,
} from "@modules/stats/visit-stats.module";
import { checkoutVisitsWithSession } from "@modules/stats/x01-checkout-sessions.module";
import {
  findLegFacts,
  findSessionSummaries,
  findSetSequences,
  findVisitFacts,
  findX01CheckoutDarts,
} from "@repositories/statistics.repository";
import type { StatisticsOverview } from "@services/types";

/**
 * Assembles the caller's career-wide stat overview from the 4 statistics views.
 * Sessions, play time and darts thrown count every 501 session; the scoring,
 * leg and checkout figures count 501 under standard rules only.
 */
export async function getStatisticsOverview(
  playerId: string,
): Promise<StatisticsOverview> {
  const db = getDb();
  const [sessions, visits, legs, checkoutDarts, setSequences] =
    await Promise.all([
      findSessionSummaries(db, playerId),
      findVisitFacts(db, playerId),
      findLegFacts(db, playerId),
      findX01CheckoutDarts(db, playerId),
      findSetSequences(db, playerId),
    ]);

  const scoring = scoringVisits(visits).filter(isStandardRulesVisit);
  const bands = scoreBandCounts(scoring);
  const checkoutVisits = checkoutVisitsWithSession(checkoutDarts, setSequences);
  const { hits, misses } = classifyDoubleAttempts(checkoutVisits);

  return {
    totalGamesPlayed: totalGamesPlayed(sessions),
    totalPlayTimeSeconds: totalPlayTimeSeconds(sessions),
    favoriteGameTypeKey: favoriteGameTypeKey(sessions),
    longestPlayStreakDays: longestPlayStreakDays(sessions),
    currentPlayStreakDays: currentPlayStreakDays(sessions),
    totalDartsThrown: totalDartsThrown(visits),
    hundredPlusCount: bands.hundredPlus,
    oneTwentyPlusCount: bands.oneTwentyPlus,
    oneFortyPlusCount: bands.oneFortyPlus,
    oneEightiesCount: bands.oneEighties,
    medianVisitScore: medianVisitScore(scoring),
    highestGameAverage: highestGameAverage(scoring),
    firstNineCareerAverage: firstNineCareerAverage(scoring),
    scoringAverageExcludingDoubles: scoringAverageExcludingDoubles(
      scoring,
      checkoutVisits,
    ),
    bestLegDarts: bestLegDarts(legs),
    averageDartsPerLeg: averageDartsPerLeg(legs),
    checkoutPercentage: hits + misses === 0 ? null : hits / (hits + misses),
    highestCheckout: highestCheckout(checkoutVisits),
  };
}
