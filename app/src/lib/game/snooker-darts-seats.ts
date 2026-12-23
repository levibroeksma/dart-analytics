import { scoredStandings } from "@lib/game/last-standing-play";
import type { SnookerDartsSeatResult, SnookerDartsStanding } from "@lib/types";
import type { SnookerDartsSeatState } from "@modules/types";

/** Stored result rows as standings: the higher total first; equal totals share first place with no winner. `names` follow the stored seat order. */
export const snookerDartsStandings = (
  rows: readonly SnookerDartsSeatResult[],
  names: readonly string[],
): SnookerDartsStanding[] => scoredStandings(rows, names, (row) => row.score);

/** Projects one folded Snooker Darts seat to its stored result row (`snooker-darts.md` §Result). */
export const snookerDartsSeatResult = (
  seat: SnookerDartsSeatState,
): SnookerDartsSeatResult => ({
  participantRef: seat.participantRef,
  sideKey: seat.sideKey,
  won: seat.won,
  score: seat.score,
  reds: seat.reds,
  colours: seat.colours,
  fouls: seat.fouls,
  bestBreak: seat.bestBreak,
});

/** Guests Snooker Darts seats beside the owner: exactly one (head to head, `snooker-darts.md` §Config & presets). */
export const SNOOKER_DARTS_MIN_GUESTS = 1;
export const SNOOKER_DARTS_MAX_GUESTS = 1;
