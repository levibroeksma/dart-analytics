import { playCommitDart, playPreviewSegments } from "@lib/game/play-lifecycle";
import { seatLabelReadouts } from "@lib/game/play-screen.data";
import {
  seatRaceBoardPlay,
  storeFoldedState,
  storedStandings,
} from "@lib/game/seat-race-play";
import {
  snookerDartsSeatResult,
  snookerDartsStandings,
} from "@lib/game/snooker-darts-seats";
import {
  SNOOKER_COLOURS,
  SnookerDartsEngine,
  colourValue,
  foldSnookerDartsState,
} from "@modules/game/snooker-darts.engine.module";
import type {
  DartObservation,
  SnookerDartsSeatState,
  SnookerDartsState,
} from "@modules/types";
import type {
  GamePreviewSegment,
  SnookerColourChip,
  SnookerDartsPlayContext,
} from "./types";

const COLOUR_NAMES = ["Yellow", "Green", "Brown", "Blue", "Pink", "Black"];
const nameOf = (number: number) =>
  COLOUR_NAMES[SNOOKER_COLOURS.indexOf(number)];

/** A chip's state: the final colours strike off as potted; while a colour is on, each is callable and the call lights. */
function chipState(
  state: SnookerDartsState,
  index: number,
  call: number | null,
): SnookerColourChip["state"] {
  if (state.phase === "FINAL") {
    if (index < state.finalIndex) return "potted";
    return index === state.finalIndex ? "on" : "idle";
  }
  if (state.phase === "RED") return "idle";
  return SNOOKER_COLOURS[index] === call ? "called" : "on";
}

/** The table caption: the ball on and the break, or the call to make. */
function caption(state: SnookerDartsState, call: number | null): string {
  if (state.status === "COMPLETE") return "Frame over";
  const runs = state.seats[state.thrower].breakPoints;
  if (state.phase === "RED") return `Red on · break ${runs}`;
  if (state.phase === "FINAL") {
    const ball = SNOOKER_COLOURS[state.finalIndex];
    return `${nameOf(ball)} on · ${colourValue(ball)}`;
  }
  return call === null
    ? "Call a colour"
    : `${nameOf(call)} called · ${colourValue(call)}`;
}

/** `snookerDartsPlay`'s readouts; each reads its instance through `this`. */
const snookerDartsPlayReadouts = {
  /** The colour called for the next dart; cleared once it is thrown. */
  call: null as number | null,

  /** Calls a colour, only while one is on after a red. */
  callColour(this: SnookerDartsPlayContext, number: number): void {
    if (this.state()?.phase === "COLOUR") this.call = number;
  },

  /** Records a dart, carrying the call while a colour is on; a colour dart waits for its call. */
  async commitDart(
    this: SnookerDartsPlayContext,
    observation: DartObservation,
  ): Promise<void> {
    let dart = observation;
    if (this.state()?.phase === "COLOUR") {
      if (this.call === null) return;
      dart = {
        ...observation,
        intent: { intendedTargetNumber: this.call, intendedZoneKey: null },
      };
    }
    this.call = null;
    await playCommitDart(this, dart);
  },

  /** Final standings, the winner first; empty before results. */
  standings: storedStandings(snookerDartsStandings),

  /** Play-header subtitle: the frame, or the final score; blank before the state folds. */
  subtitle(this: SnookerDartsPlayContext): string {
    const state = this.state();
    if (!state) return "";
    return state.status === "COMPLETE"
      ? `Final · ${state.seats.map((seat) => seat.score).join("–")}`
      : "Frame 1 of 1";
  },

  state: storeFoldedState(foldSnookerDartsState),

  /** Each seat's snooker total and highest break. */
  ...seatLabelReadouts<
    SnookerDartsPlayContext,
    SnookerDartsSeatState,
    "score" | "best"
  >({
    score: (seat) => String(seat.score),
    best: (seat) => String(seat.bestBreak),
  }),

  /** The table eyebrow: reds left, or the final colours. */
  tableLabel(this: SnookerDartsPlayContext): string {
    const state = this.state();
    if (!state) return "";
    return state.phase === "FINAL" || state.redsLeft.length === 0
      ? "Final colours"
      : `${state.redsLeft.length} reds left`;
  },

  /** The six colour chips, yellow to black. */
  colourChips(this: SnookerDartsPlayContext): SnookerColourChip[] {
    const state = this.state();
    return SNOOKER_COLOURS.map((number, index) => ({
      number,
      label: number === 25 ? "B" : String(number),
      value: colourValue(number),
      state: state ? chipState(state, index, this.call) : "idle",
    }));
  },

  /** The caption under the chips. */
  tableCaption(this: SnookerDartsPlayContext): string {
    const state = this.state();
    return state ? caption(state, this.call) : "";
  },

  /** The break's last three darts: every dart a pot, except the miss that closed it. */
  previewSegments(this: SnookerDartsPlayContext): GamePreviewSegment[] {
    const { turns } = this.$store.game;
    const last = turns.at(-1);
    const missed =
      last?.completedAt != null && this.state()?.status !== "COMPLETE";
    return playPreviewSegments(turns, this.hiddenTurnKey, (_dart, index) =>
      missed && index === last.darts.length - 1 ? "miss" : "hit",
    );
  },
};

/** Snooker Darts play page. */
export function snookerDartsPlay() {
  return seatRaceBoardPlay(
    {
      gameTypeKey: "SNOOKER_DARTS",
      rulesetVersionKey: "SNOOKER_DARTS_V1",
      isEngine: (engine): engine is SnookerDartsEngine =>
        engine instanceof SnookerDartsEngine,
      seatResult: snookerDartsSeatResult,
      noWinner: "Frame tied",
    },
    snookerDartsPlayReadouts,
  );
}
