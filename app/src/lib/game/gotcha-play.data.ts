import {
  playScreenState,
  boardPlayActions,
  playScreenActions,
  forActiveSeat,
  seatStateFor,
} from "@lib/game/play-screen.data";
import { playAgainStarterData } from "@lib/game/play-again-starter";
import { matchWinnerName } from "@lib/game/match-result-text";
import { gotchaLastVisitLabel, gotchaSeatResult } from "@lib/game/gotcha-seats";
import {
  playUploadAndCompleteSession,
  runPlayAgain,
  resumeGameEngine,
} from "@lib/game/play-lifecycle";
import { joinSubtitle } from "@lib/game/play-subtitle";
import { ScoreInputBuffer } from "@modules/game/score-input.module";
import type { RulesetVersionKey } from "@lib/types";
import type { GotchaSeatState, GotchaState } from "@modules/types";
import type { GotchaPlayContext, GotchaResultsSnapshot } from "./types";
import {
  GOTCHA_TARGET,
  GotchaEngine,
  foldGotchaState,
} from "@modules/game/gotcha.engine.module";

const GAME_TYPE_KEY = "GOTCHA";
const RULESET_VERSION_KEY: RulesetVersionKey = "GOTCHA_V1";

/** Rebuilds the engine for the persisted session from the store's fact log. */
function resumeEngine(
  game: GotchaPlayContext["$store"]["game"],
): GotchaEngine | null {
  return resumeGameEngine(
    game,
    RULESET_VERSION_KEY,
    (engine): engine is GotchaEngine => engine instanceof GotchaEngine,
  );
}

/** A seat's readout through `read`, or `""` before the fold has the seat. */
function readSeat(
  context: GotchaPlayContext,
  seatRef: string,
  read: (seat: GotchaSeatState) => string,
): string {
  const seat = seatStateFor(context.state(), seatRef);
  return seat ? read(seat) : "";
}

/** `gotchaPlay`'s seat readouts; each reads its instance through `this`. */
const gotchaPlayReadouts = {
  state(this: GotchaPlayContext): GotchaState | null {
    const { configSnapshot, stages, turns } = this.$store.game;
    return configSnapshot
      ? foldGotchaState({ stages, turns }, configSnapshot)
      : null;
  },

  /** Play-header subtitle: the exact target every seat counts up to. */
  subtitle(this: GotchaPlayContext): string {
    return this.$store.game.configSnapshot
      ? joinSubtitle([`First to exactly ${GOTCHA_TARGET}`])
      : "";
  },

  /** A seat's running total toward 301. */
  totalLabelFor(this: GotchaPlayContext, seatRef: string): string {
    return readSeat(this, seatRef, (seat) => String(seat.total));
  },

  /** The open board visit's dart sum; `—` with no dart thrown yet. */
  visitLabelFor(this: GotchaPlayContext, seatRef: string): string {
    return readSeat(this, seatRef, (seat) =>
      seat.dartsInVisit > 0 ? String(seat.openTotal) : "—",
    );
  },

  /** How the seat's last visit went: `+60`, `0`, `Bust` or `Kill`. */
  lastLabelFor(this: GotchaPlayContext, seatRef: string): string {
    const { configSnapshot, turns } = this.$store.game;
    return readSeat(this, seatRef, () =>
      configSnapshot
        ? gotchaLastVisitLabel(turns, configSnapshot, seatRef)
        : "",
    );
  },

  /** Kills the seat has made. */
  killsLabelFor(this: GotchaPlayContext, seatRef: string): string {
    return readSeat(this, seatRef, (seat) => String(seat.killsMade));
  },

  totalLabel(this: GotchaPlayContext): string {
    return forActiveSeat(this, (ref) => this.totalLabelFor(ref), "");
  },
  visitLabel(this: GotchaPlayContext): string {
    return forActiveSeat(this, (ref) => this.visitLabelFor(ref), "");
  },
  lastLabel(this: GotchaPlayContext): string {
    return forActiveSeat(this, (ref) => this.lastLabelFor(ref), "");
  },
  killsLabel(this: GotchaPlayContext): string {
    return forActiveSeat(this, (ref) => this.killsLabelFor(ref), "");
  },
};

/** `gotchaPlay`'s input and result methods; each reads its instance through `this`. */
const gotchaPlayActions = {
  /** The keypad's visit total: recorded as one closed visit; the visit on exactly 301 ends the game. */
  async submitVisit(this: GotchaPlayContext) {
    if (!this.engine || this.finished || !this.scoreInput.value) return;
    try {
      this.engine.record(Number(this.scoreInput.value));
    } catch (err: unknown) {
      this.error = (err as Error).message;
      return;
    }
    this.error = "";
    this.scoreInput.clear();
    this.$store.game.recordFacts(this.engine.facts());
    if (!this.engine.isComplete()) return;
    this.finished = true;
    this.completionStatus = "pending";
    await this.uploadAndCompleteSession();
  },

  uploadAndCompleteSession(this: GotchaPlayContext): Promise<void> {
    return playUploadAndCompleteSession(this, (finalState) => ({
      status: "COMPLETE",
      winningSideKey: finalState.winningSideKey,
      seats: finalState.seats.map(gotchaSeatResult),
    }));
  },

  /** `<name> wins!`; a finished Gotcha game always has one winner. */
  resultsTitle(this: GotchaPlayContext): string {
    const side = this.resultsSnapshot?.winningSideKey ?? null;
    const winner = matchWinnerName(this.$store.game.seats, side);
    return winner ? `${winner} wins!` : "Session complete";
  },

  /** Replays the same preset with the chosen starter seated first. */
  playAgain(this: GotchaPlayContext) {
    return runPlayAgain(
      this,
      GAME_TYPE_KEY,
      RULESET_VERSION_KEY,
      (engine) => (engine instanceof GotchaEngine ? engine : null),
      undefined,
      () => this.scoreInput.clear(),
    );
  },
};

export function gotchaPlay() {
  return {
    ...playScreenState<GotchaEngine, GotchaResultsSnapshot>(),
    ...playAgainStarterData(),
    ...boardPlayActions({ gameTypeKey: GAME_TYPE_KEY, resume: resumeEngine }),
    ...playScreenActions(),

    scoreInput: new ScoreInputBuffer({ maxLength: 3 }),
    ...gotchaPlayReadouts,
    ...gotchaPlayActions,
  };
}
