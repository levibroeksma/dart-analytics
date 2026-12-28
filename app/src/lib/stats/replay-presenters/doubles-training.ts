import { doublesPathTargetLabel } from "@lib/game/doubles-path-play";
import {
  finalLine,
  hitsCell,
  progressLabel,
  seatIn,
  valueCell,
} from "@lib/stats/replay-presenters/shared";
import { doublesPath, targetAt } from "@modules/game/board-progression.module";
import type {
  DoublesTrainingSnapshot,
  ReplayPresenter,
  ReplaySnapshot,
  ReplayStep,
} from "@lib/types";
import type { DoublesTrainingSeatState } from "@modules/types";

/** A Doubles seat's active target, labelled as `currentTargetLabelFor` does ("D16", "BULL"). */
function doublesTargetLabel(
  seat: DoublesTrainingSeatState,
  snapshot: ReplaySnapshot,
): string {
  const config = snapshot as unknown as DoublesTrainingSnapshot;
  return doublesPathTargetLabel(
    targetAt(doublesPath(config.targetOrder), seat.targetIndex),
  );
}

/**
 * The outcome `turn` itself recorded: the one its seat's `outcomes` gained
 * across it, or `undefined` for a visit that ended before it resolved (no
 * hit and fewer than three darts), which records none.
 */
function visitOutcome(
  { turn, before }: ReplayStep,
  seat: DoublesTrainingSeatState,
): DoublesTrainingSeatState["outcomes"][number] | undefined {
  const earlier = seatIn<DoublesTrainingSeatState>(before, turn.participantRef);
  return seat.outcomes.length > earlier.outcomes.length
    ? seat.outcomes.at(-1)
    : undefined;
}

/**
 * Doubles Training, read as `doubles-training-play.data.ts` does
 * (`currentTargetLabelFor`, the seat's `outcomes`): the hit dart is the one
 * the visit's own recorded outcome names, and a visit that recorded none
 * marks every dart a miss. Untimed Easy shows the target the seat moved on
 * to; every other session shows the target the visit was thrown at.
 */
export const DOUBLES: ReplayPresenter = {
  turn(step, snapshot) {
    const { turn, after } = step;
    const seat = seatIn<DoublesTrainingSeatState>(after, turn.participantRef);
    const outcome = visitOutcome(step, seat);
    const { mode, durationType } =
      snapshot as unknown as DoublesTrainingSnapshot;
    const shown =
      (mode === "EASY" && !durationType) || !outcome
        ? seat
        : { ...seat, targetIndex: outcome.targetIndex };
    return [
      valueCell("Target", doublesTargetLabel(shown, snapshot)),
      hitsCell(
        turn.darts.map((dart) => outcome?.hitDartNumber === dart.sequence),
      ),
    ];
  },
  session: (steps, snapshot) =>
    finalLine<DoublesTrainingSeatState>(steps, "Progress", (seat) =>
      progressLabel(seat.status, doublesTargetLabel(seat, snapshot)),
    ),
};
