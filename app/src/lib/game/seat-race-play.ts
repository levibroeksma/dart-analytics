import {
  playScreenState,
  boardPlayActions,
  playScreenActions,
} from "@lib/game/play-screen.data";
import { playAgainStarterData } from "@lib/game/play-again-starter";
import { matchWinnerName } from "@lib/game/match-result-text";
import { numberBullMissTapActions } from "@lib/game/marks-play.data";
import {
  playUploadAndCompleteSession,
  resumeGameEngine,
  runPlayAgain,
} from "@lib/game/play-lifecycle";
import type { RulesetVersionKey } from "@lib/types";
import type { GameEngine } from "@modules/interfaces";
import type {
  DartObservation,
  EngineFacts,
  MultiSeatState,
  SeatState,
} from "@modules/types";
import type { MarksRing, PlayLifecycleContext, SeatRaceResults } from "./types";

/** A finished seated game's state: one winning side (or none) and its seats. */
type SeatRaceState<TSeat extends SeatState> = MultiSeatState<TSeat> & {
  winningSideKey: string | null;
};

type SeatRaceContext<TSeat extends SeatState, TRow> = PlayLifecycleContext<
  unknown,
  GameEngine<DartObservation, SeatRaceState<TSeat>>,
  SeatRaceResults<TRow>
>;

/**
 * The play-page base of a seated board game on the number/bull/miss tap
 * input (Indy 500, Castle): screen state, the starter step, board darts and
 * resume for `rulesetVersionKey`, the shared actions, the tap handlers and
 * a plain Play Again (a game that resends per-seat config overrides it).
 */
export function numberBullMissBoardPlay<
  TEngine extends GameEngine<DartObservation, MultiSeatState>,
  TResults,
>(spec: {
  gameTypeKey: string;
  rulesetVersionKey: RulesetVersionKey;
  isEngine: (candidate: unknown) => candidate is TEngine;
}) {
  return {
    ...playScreenState<TEngine, TResults>(),
    ...playAgainStarterData(),
    ...boardPlayActions({
      gameTypeKey: spec.gameTypeKey,
      resume: (game) =>
        resumeGameEngine(game, spec.rulesetVersionKey, spec.isEngine),
    }),
    ...playScreenActions(),
    ring: "SINGLE" as MarksRing,
    ...numberBullMissTapActions(),

    /** Replays the same preset with the chosen starter seated first. */
    playAgain(this: PlayLifecycleContext<object, TEngine, TResults>) {
      return runPlayAgain(
        this,
        spec.gameTypeKey,
        spec.rulesetVersionKey,
        (engine) => (spec.isEngine(engine) ? engine : null),
      );
    },
  };
}

/**
 * The results methods of a seated game with one winner: the stored snapshot
 * is each folded seat's `seatResult` row, and the title `<name> wins!`, or
 * `noWinner` when the finished game has none (a draw).
 */
export function seatRaceResults<TSeat extends SeatState, TRow>(
  seatResult: (seat: TSeat) => TRow,
  noWinner = "Session complete",
) {
  return {
    /** `<name> wins!`, `noWinner` without one; `Session complete` before the results exist. */
    resultsTitle(this: SeatRaceContext<TSeat, TRow>): string {
      const snapshot = this.resultsSnapshot;
      if (!snapshot) return "Session complete";
      const winner = matchWinnerName(
        this.$store.game.seats,
        snapshot.winningSideKey,
      );
      return winner ? `${winner} wins!` : noWinner;
    },

    /** Stores each seat's result row once the game is won. */
    uploadAndCompleteSession(
      this: SeatRaceContext<TSeat, TRow>,
    ): Promise<void> {
      return playUploadAndCompleteSession(
        this,
        ({ winningSideKey, seats }) => ({
          status: "COMPLETE",
          winningSideKey,
          seats: seats.map(seatResult),
        }),
      );
    },
  };
}

/**
 * A play page's `state()`: `fold` over the store's stages and turns with its
 * config snapshot; null before the config loads.
 */
export function storeFoldedState<TConfig, TState>(
  fold: (facts: EngineFacts, config: TConfig) => TState,
) {
  return function state(this: {
    $store: { game: EngineFacts & { configSnapshot: TConfig | null } };
  }): TState | null {
    const { configSnapshot, stages, turns } = this.$store.game;
    return configSnapshot ? fold({ stages, turns }, configSnapshot) : null;
  };
}

/**
 * A whole seated number/bull/miss play page with one winner (Hare and Hounds,
 * English Cricket): `numberBullMissBoardPlay` for `spec`, the game's
 * `readouts`, then `seatRaceResults` with `seatResult` and `noWinner`.
 */
export function seatRaceBoardPlay<
  TEngine extends GameEngine<DartObservation, MultiSeatState>,
  TSeat extends SeatState,
  TRow,
  TReadouts extends object,
>(
  spec: {
    gameTypeKey: string;
    rulesetVersionKey: RulesetVersionKey;
    isEngine: (candidate: unknown) => candidate is TEngine;
    seatResult: (seat: TSeat) => TRow;
    noWinner?: string;
  },
  readouts: TReadouts,
) {
  return {
    ...numberBullMissBoardPlay<TEngine, SeatRaceResults<TRow>>(spec),
    ...readouts,
    ...seatRaceResults(spec.seatResult, spec.noWinner),
  };
}
