import { replayVisits, targetHitCounts } from "@lib/game/singles-training-hits";
import type { TurnFact } from "@modules/types";
import type {
  SeatReadouts,
  SinglesConfigSnapshot,
  SinglesTrainingPlayContext,
} from "./types";

type RingTally = keyof ReturnType<typeof targetHitCounts>;

/** One `targetHitCounts` tally over the run in progress for display; "0" before config loads. */
function ringCountLabel(
  config: SinglesConfigSnapshot | null,
  turns: readonly TurnFact[],
  tally: RingTally,
): string {
  if (!config) return "0";
  const lastEnd = replayVisits(turns, config).findLastIndex(
    (visit) => visit.endsRun,
  );
  return String(targetHitCounts(turns.slice(lastEnd + 1), config)[tally]);
}

/** The ring counts of the run in progress: `<k>For(seatRef)` over one seat's turns, `<k>()` over all. */
export function ringCountReadouts<K extends string>(
  tallies: Readonly<Record<K, RingTally>>,
) {
  const readouts: Record<string, unknown> = {};
  for (const [key, tally] of Object.entries<RingTally>(tallies)) {
    readouts[`${key}For`] = function (
      this: SinglesTrainingPlayContext,
      seatRef: string,
    ): string {
      const { configSnapshot, turns } = this.$store.game;
      const own = turns.filter((turn) => turn.participantRef === seatRef);
      return ringCountLabel(configSnapshot, own, tally);
    };
    readouts[key] = function (this: SinglesTrainingPlayContext): string {
      const { configSnapshot, turns } = this.$store.game;
      return ringCountLabel(configSnapshot, turns, tally);
    };
  }
  return readouts as SeatReadouts<SinglesTrainingPlayContext, K>;
}
