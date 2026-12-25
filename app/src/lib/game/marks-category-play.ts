import {
  duelWinningSideKey,
  marksNumberTargets,
  marksPreviewSegments,
  recordMarksMiss,
  recordMarksTap,
  toggleMarksRing,
} from "@lib/game/marks-play.data";
import { BULL_TARGET_NUMBER } from "@modules/game/board-progression.module";
import { marksPerRound, marksTotals } from "@modules/game/marks-close.module";
import type { DartObservation, MarksSeatState, TurnFact } from "@modules/types";
import type {
  Bobs27PreviewSegment,
  MarksRing,
  TacticsSeatResult,
  TacticsTapTarget,
} from "./types";

type CategoryObjective = number | "DOUBLES" | "TRIPLES";
type CategorySeat = MarksSeatState & { points: number };

type CategoryInputContext = Parameters<typeof recordMarksMiss>[0] & {
  hiddenTurnKey: string | null;
  $store: { game: { turns: readonly TurnFact[] } };
};

/** One seat's results row: darts, MPR to 2 dp, bull hits, points, the dart each objective closed on. */
export function marksBullSeatResult(
  seat: CategorySeat,
  objectives: readonly CategoryObjective[],
): TacticsSeatResult {
  return {
    participantRef: seat.participantRef,
    sideKey: seat.sideKey,
    darts: seat.dartsThrown,
    marksPerRound: marksPerRound(seat).toFixed(2),
    bulls:
      marksTotals(seat).objectiveHits[objectives.indexOf(BULL_TARGET_NUMBER)],
    points: seat.points,
    dartsToClose: [...seat.closedAtDart],
  };
}

/** The results snapshot of a finished game: the winning side and one `seatResult` row per seat. */
export function marksResultsSnapshot<TSeat extends CategorySeat, TRow>(
  state: { seats: readonly TSeat[]; winnerParticipantRef: string | null },
  seatResult: (seat: TSeat) => TRow,
) {
  return {
    status: "COMPLETE" as const,
    winningSideKey: duelWinningSideKey(state),
    seats: state.seats.map(seatResult),
  };
}

/**
 * The recreational input of a marks game with Doubles and Triples objectives
 * (Tactics, Mickey Mouse): the visit preview, the ring toggle, the number
 * buttons and the taps. `highestLow` is the highest board number that is not an
 * objective of its own; `isHit` tells the preview what marks an empty board.
 */
export function marksCategoryInput(
  objectives: readonly CategoryObjective[],
  highestLow: number,
  isHit: (observation: DartObservation) => boolean,
) {
  const numbers = marksNumberTargets(objectives);
  const low: TacticsTapTarget[] = Array.from(
    { length: highestLow },
    (_, i) => ({
      number: highestLow - i,
      label: String(highestLow - i),
    }),
  );
  return {
    previewSegments(this: CategoryInputContext): Bobs27PreviewSegment[] {
      return marksPreviewSegments(
        this.$store.game.turns,
        this.hiddenTurnKey,
        isHit,
      );
    },

    /** Tapping the selected ring again returns to SINGLE. */
    setRing(this: CategoryInputContext, ring: MarksRing) {
      toggleMarksRing(this, ring);
    },

    /** The objectives' own numbers and Bull, plus the lower numbers once
     * Double or Treble is selected so a D/T on any number can be entered. */
    tapTargets(this: CategoryInputContext): TacticsTapTarget[] {
      return this.ring === "SINGLE" ? numbers : [...numbers, ...low];
    },

    /** A tap on a board number with the selected ring. The ring resets after
     * every tap; Treble on the bull (which has no such ring) records a single
     * bull. */
    async recordTarget(this: CategoryInputContext, number: number) {
      await recordMarksTap(this, number);
    },

    /** A dart off every objective: counts as thrown, marks nothing. */
    async recordMiss(this: CategoryInputContext) {
      await recordMarksMiss(this);
    },
  };
}
