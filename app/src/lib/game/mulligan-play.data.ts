import { seatLabelReadouts } from "@lib/game/play-screen.data";
import {
  numberBullMissBoardPlay,
  seatRaceResults,
  storeFoldedState,
} from "@lib/game/seat-race-play";
import {
  mulliganReachedLabel,
  mulliganSeatResult,
  mulliganStandings,
} from "@lib/game/mulligan-seats";
import type { MulliganSeatState } from "@modules/types";
import type {
  GamePreviewSegment,
  MulliganLadderCell,
  MulliganPlayContext,
  MulliganResultsSnapshot,
  MulliganStanding,
} from "./types";
import { playPreviewSegments } from "@lib/game/play-lifecycle";
import { activeSeatState } from "@modules/game/seat-state.module";
import {
  MULLIGAN_MARKS_TO_CLOSE,
  MulliganEngine,
  foldMulliganState,
  markedDarts,
} from "@modules/game/mulligan.engine.module";

const LADDER_LENGTH = 7;

function activeOf(context: MulliganPlayContext): MulliganSeatState | null {
  const state = context.state();
  return state ? activeSeatState(state) : null;
}

/** The ladder cell at `index` for `seat` on `numbers`: closed, current (with its marks) or ahead. */
function ladderCell(
  seat: MulliganSeatState,
  numbers: readonly number[],
  index: number,
): MulliganLadderCell {
  const label = index < numbers.length ? String(numbers[index]) : "B";
  if (seat.status === "FINISHED" || index < seat.position)
    return { label, state: "closed", marks: MULLIGAN_MARKS_TO_CLOSE };
  return index === seat.position
    ? { label, state: "current", marks: seat.marks }
    : { label, state: "ahead", marks: 0 };
}

/** `mulliganPlay`'s readouts; each reads its instance through `this`. */
const mulliganPlayReadouts = {
  state: storeFoldedState(foldMulliganState),

  /** Play-header subtitle: the numbers in closing order. */
  subtitle(this: MulliganPlayContext): string {
    return this.state()?.numbers.join(" · ") ?? "";
  },

  /** What marks the thrower's target: `Treble 17 marks`, or `Either bull wins`. */
  targetCaption(this: MulliganPlayContext): string {
    const seat = activeOf(this);
    if (!seat) return "";
    return seat.target === 25
      ? "Either bull wins"
      : `Treble ${seat.target} marks`;
  },

  /** The thrower's six numbers and the bull, each closed, current or ahead; seven loading cells before the state folds. */
  ladder(this: MulliganPlayContext): MulliganLadderCell[] {
    const state = this.state();
    if (!state)
      return Array.from({ length: LADDER_LENGTH }, () => ({
        label: "",
        state: "loading",
        marks: 0,
      }));
    const seat = activeSeatState(state);
    return Array.from({ length: LADDER_LENGTH }, (_, index) =>
      ladderCell(seat, state.numbers, index),
    );
  },

  /** Each seat's target, marks on it (`2/3`, `–` on the bull) and numbers closed of six. */
  ...seatLabelReadouts<
    MulliganPlayContext,
    MulliganSeatState,
    "target" | "marks" | "closed"
  >({
    target: (seat) => mulliganReachedLabel(seat),
    marks: (seat) =>
      seat.target === 25 ? "–" : `${seat.marks}/${MULLIGAN_MARKS_TO_CLOSE}`,
    closed: (seat) => `${seat.closed}/6`,
  }),

  /** The open (or last) visit's darts: a mark is a hit, judged from the thrower's state before the visit. */
  previewSegments(this: MulliganPlayContext): GamePreviewSegment[] {
    const { turns, stages, configSnapshot } = this.$store.game;
    const last = turns.at(-1);
    if (!last || !configSnapshot)
      return playPreviewSegments(turns, this.hiddenTurnKey, () => "miss");
    const before = foldMulliganState(
      { stages, turns: turns.slice(0, -1) },
      configSnapshot,
    ).seats.find((seat) => seat.participantRef === last.participantRef);
    const marked = before
      ? markedDarts(before, configSnapshot.numbers, last.darts)
      : [];
    return playPreviewSegments(turns, this.hiddenTurnKey, (_dart, index) =>
      marked[index] ? "hit" : "miss",
    );
  },

  /** Final standings, furthest first; empty before results. */
  standings(this: MulliganPlayContext): MulliganStanding[] {
    return mulliganStandings(
      this.resultsSnapshot?.seats ?? [],
      this.$store.game.seats.map((seat) => seat.displayName),
    );
  },
};

export function mulliganPlay() {
  return {
    ...numberBullMissBoardPlay<MulliganEngine, MulliganResultsSnapshot>({
      gameTypeKey: "MULLIGAN",
      rulesetVersionKey: "MULLIGAN_V1",
      isEngine: (engine): engine is MulliganEngine =>
        engine instanceof MulliganEngine,
    }),
    ...mulliganPlayReadouts,
    ...seatRaceResults(mulliganSeatResult),
  };
}
