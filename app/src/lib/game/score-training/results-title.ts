import { matchWinnerName } from "@lib/game/match-result-text";
import type {
  ScoreTrainingPlayContext,
  ScoreTrainingVariant,
} from "@lib/types";

/** The pass/fail line of a solo session with a target score; null without one. */
export function targetTitle(context: ScoreTrainingPlayContext): string | null {
  const target = context.$store.game.configSnapshot?.targetScore;
  const total = context.resultsSnapshot?.seats[0]?.total;
  if (!target || total === undefined) return null;
  return total >= target
    ? `Target reached — ${total} of ${target}!`
    : `Target missed — ${total} of ${target}`;
}

/** The tie or winner line of a two-seat match; null for a solo session. */
export function matchTitle(
  context: ScoreTrainingPlayContext,
  variant: ScoreTrainingVariant,
): string | null {
  const results = context.resultsSnapshot;
  const [same, won] =
    variant === "STREAK"
      ? ["best streak", "best streak"]
      : ["total", "highest total"];
  if (results?.status === "TIE") return `Tie — same ${same}!`;
  const winner = matchWinnerName(
    context.$store.game.seats,
    results?.winningSideKey ?? null,
  );
  return winner ? `${winner} wins — ${won}!` : null;
}
