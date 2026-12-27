import { seatLabelReadouts } from "@lib/game/play-screen.data";
import {
  seatJudgedPreview,
  seatRaceBoardPlay,
  storeFoldedState,
  storedStandings,
} from "@lib/game/seat-race-play";
import {
  mulliganReachedLabel,
  mulliganSeatResult,
  mulliganStandings,
} from "@lib/game/mulligan-seats";
import type { MulliganSnapshot, Seated } from "@lib/types";
import { MULLIGAN_DEFAULTS } from "@lib/game/rulesets/default-settings";
import type { MulliganSeatState } from "@modules/types";
import type { MulliganLadderCell, MulliganPlayContext } from "./types";
import { activeSeatState } from "@modules/game/seat-state.module";
import {
  MulliganEngine,
  foldMulliganState,
  markedDarts,
  mulliganRulesOf,
} from "@modules/game/mulligan.engine.module";

const LADDER_LENGTH = 7;

function activeOf(context: MulliganPlayContext): MulliganSeatState | null {
  const state = context.state();
  return state ? activeSeatState(state) : null;
}

/** The ladder cell at `index` for `seat` on `numbers`: closed, current (the target, or any open number in any order) with its marks, or ahead. */
function ladderCell(
  seat: MulliganSeatState,
  numbers: readonly number[],
  index: number,
): MulliganLadderCell {
  const { numberMarks, marksToClose, status, target } = seat;
  if (index === numbers.length) {
    const reached = target === 25 ? "current" : "ahead";
    return {
      label: "B",
      state: status === "FINISHED" ? "closed" : reached,
      marks: 0,
    };
  }
  const label = String(numbers[index]);
  const marks = numberMarks[index];
  if (marks >= marksToClose) return { label, state: "closed", marks };
  const current = target === null ? marks > 0 : target === numbers[index];
  return { label, state: current ? "current" : "ahead", marks };
}

/** `mulliganPlay`'s readouts; each reads its instance through `this`. */
const mulliganPlayReadouts = {
  state: storeFoldedState(foldMulliganState),

  /** Play-header subtitle: the numbers in closing order. */
  subtitle(this: MulliganPlayContext): string {
    return this.state()?.numbers.join(" · ") ?? "";
  },

  /** The marks that close a number, for the ladder's pips. */
  marksToClose(this: MulliganPlayContext): number {
    return activeOf(this)?.marksToClose ?? MULLIGAN_DEFAULTS.marksToClose;
  },

  /** What marks the thrower's target: `Treble 17 marks`, `Any double or treble marks`, or `Either bull wins`. */
  targetCaption(this: MulliganPlayContext): string {
    const seat = activeOf(this);
    const config = this.$store.game.configSnapshot;
    if (!seat || !config) return "";
    if (seat.target === 25) return "Either bull wins";
    const ring =
      mulliganRulesOf(config).marksWith === "TREBLE"
        ? "treble"
        : "double or treble";
    return seat.target === null
      ? `Any ${ring} marks`
      : `${ring[0].toUpperCase()}${ring.slice(1)} ${seat.target} marks`;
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
      seat.target === 25 ? "–" : `${seat.marks}/${seat.marksToClose}`,
    closed: (seat) => `${seat.closed}/6`,
  }),

  /** The open (or last) visit's darts: a mark is a hit, judged from the thrower's state before the visit. */
  previewSegments: seatJudgedPreview(foldMulliganState, markedDarts),

  /** Final standings, furthest first; empty before results. */
  standings: storedStandings(mulliganStandings),
};

export function mulliganPlay() {
  return seatRaceBoardPlay(
    {
      gameTypeKey: "MULLIGAN",
      rulesetVersionKey: "MULLIGAN_V1",
      settingsVersionKey: "MULLIGAN_V2",
      isEngine: (engine): engine is MulliganEngine =>
        engine instanceof MulliganEngine,
      seatResult: mulliganSeatResult,
      wire: (prior: Seated<MulliganSnapshot>) => ({ numbers: prior.numbers }),
    },
    mulliganPlayReadouts,
  );
}
