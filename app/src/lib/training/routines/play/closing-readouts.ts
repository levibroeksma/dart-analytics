import { boardTargetLabel } from "@modules/game/board-progression.module";
import { marksPerVisitDisplay } from "@lib/game/play-visit-stats";
import {
  CLOSE_SEQUENCE_PATH,
  HITS_TO_CLOSE,
} from "@modules/training/exercises/close-sequence.engine.module";
import {
  CRICKET_NUMBERS_MARKS,
  CRICKET_NUMBERS_PATH,
} from "@modules/training/exercises/cricket-numbers.engine.module";
import {
  MARKS_TO_CLOSE,
  MARKS_TO_CLOSE_TARGETS,
} from "@modules/training/exercises/marks-to-close.engine.module";
import {
  WIDE_CHIPS,
  countReadouts,
  pathChipReadouts,
  rateReadouts,
  stateReadouts,
} from "./readouts";

/** Panel readouts of the exercises that close targets by marks or hits. */
export const closingReadouts = {
  ...countReadouts("marksToCloseEngine", { marksToCloseMarks: "marks" }),
  ...stateReadouts("marksToCloseEngine", 1, {
    marksToCloseRound: (state) => state.round,
  }),
  /** The current target's label (`20`, `25`). */
  ...stateReadouts("marksToCloseEngine", "", {
    marksToCloseTargetLabel: (state) =>
      boardTargetLabel(MARKS_TO_CLOSE_TARGETS[state.targetIndex]),
  }),
  /** The current target's marks out of five, as "3/5". */
  ...stateReadouts("marksToCloseEngine", `0/${MARKS_TO_CLOSE}`, {
    marksToCloseTargetMarks: (state) =>
      `${state.marksPerTarget[state.targetIndex] ?? 0}/${MARKS_TO_CLOSE}`,
  }),
  /** Closed targets out of nine, as "4/9". */
  ...stateReadouts("marksToCloseEngine", `0/${MARKS_TO_CLOSE_TARGETS.length}`, {
    marksToCloseClosed: (state) =>
      `${state.closed}/${MARKS_TO_CLOSE_TARGETS.length}`,
  }),
  ...pathChipReadouts(
    "marksToClose",
    MARKS_TO_CLOSE_TARGETS,
    (ctx) => ctx.marksToCloseEngine?.state().targetIndex ?? 0,
  ),

  /** The bed being closed, "T20", "D8" or "BULL". */
  ...stateReadouts("closeSequenceEngine", "", {
    closeSequenceTargetLabel: (state) => boardTargetLabel(state.currentTarget),
  }),
  /** Hits towards closing the target, "1/2"; a carried hit counts. */
  ...stateReadouts("closeSequenceEngine", `0/${HITS_TO_CLOSE}`, {
    closeSequenceTargetHits: (state) => `${state.targetHits}/${HITS_TO_CLOSE}`,
  }),
  /** Targets closed, "3/20". */
  ...stateReadouts("closeSequenceEngine", `0/${CLOSE_SEQUENCE_PATH.length}`, {
    closeSequenceClosed: (state) =>
      `${state.closed}/${CLOSE_SEQUENCE_PATH.length}`,
  }),
  ...rateReadouts("closeSequenceEngine", {
    closeSequenceRate: ["hits", "dartsThrown"],
  }),
  ...pathChipReadouts(
    "closeSequence",
    CLOSE_SEQUENCE_PATH,
    (ctx) => ctx.closeSequenceEngine?.state().targetIndex ?? 0,
    WIDE_CHIPS,
  ),

  ...countReadouts("cricketNumbersEngine", {
    cricketNumbersMarks: "marks",
    cricketNumbersLaps: "laps",
  }),
  /** The number in play (`20`, `25`). */
  ...stateReadouts("cricketNumbersEngine", "", {
    cricketNumbersTargetLabel: (state) =>
      boardTargetLabel(CRICKET_NUMBERS_PATH[state.targetIndex]),
  }),
  /** Marks on the number in play, "2/3". */
  ...stateReadouts("cricketNumbersEngine", `0/${CRICKET_NUMBERS_MARKS}`, {
    cricketNumbersTargetMarks: (state) =>
      `${state.targetMarks}/${CRICKET_NUMBERS_MARKS}`,
  }),
  ...rateReadouts(
    "cricketNumbersEngine",
    { cricketNumbersMarksPerVisit: ["marks", "dartsThrown"] },
    marksPerVisitDisplay,
  ),
  ...pathChipReadouts(
    "cricketNumbers",
    CRICKET_NUMBERS_PATH,
    (ctx) => ctx.cricketNumbersEngine?.state().targetIndex ?? 0,
    WIDE_CHIPS,
  ),
};
