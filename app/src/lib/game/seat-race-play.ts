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
} from "@lib/game/play-lifecycle";
import type { RulesetVersionKey } from "@lib/types";
import type { GameEngine } from "@modules/interfaces";
import type {
  DartObservation,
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
 * resume for `rulesetVersionKey`, the shared actions and the tap handlers.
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
  };
}

/**
 * The results methods of a seated game with one winner: the stored snapshot
 * is each folded seat's `seatResult` row, and the title `<name> wins!`.
 */
export function seatRaceResults<TSeat extends SeatState, TRow>(
  seatResult: (seat: TSeat) => TRow,
) {
  return {
    /** `<name> wins!`; `Session complete` before the results exist. */
    resultsTitle(this: SeatRaceContext<TSeat, TRow>): string {
      const side = this.resultsSnapshot?.winningSideKey ?? null;
      const winner = matchWinnerName(this.$store.game.seats, side);
      return winner ? `${winner} wins!` : "Session complete";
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
