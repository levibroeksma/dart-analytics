import {
  playScreenState,
  boardPlayActions,
  playScreenActions,
  seatLabelReadouts,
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

type GotchaLabel = "total" | "visit" | "last" | "kills";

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

  /**
   * Total toward 301; the open board visit's dart sum (`—` before a dart);
   * the last visit (`+60`, `0`, `Bust`, `Kill`); kills made.
   */
  ...seatLabelReadouts<GotchaPlayContext, GotchaSeatState, GotchaLabel>({
    total: (seat) => String(seat.total),
    visit: (seat) => (seat.dartsInVisit > 0 ? String(seat.openTotal) : "—"),
    last: (seat, context) => {
      const { configSnapshot, turns } = context.$store.game;
      return configSnapshot
        ? gotchaLastVisitLabel(turns, configSnapshot, seat.participantRef)
        : "";
    },
    kills: (seat) => String(seat.killsMade),
  }),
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
