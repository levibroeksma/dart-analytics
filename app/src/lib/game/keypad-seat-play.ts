import {
  playScreenState,
  boardPlayActions,
  playScreenActions,
} from "@lib/game/play-screen.data";
import { playAgainStarterData } from "@lib/game/play-again-starter";
import { seatRaceResults } from "@lib/game/seat-race-play";
import {
  replayedVersion,
  resumePlayVersion,
  runPlayAgain,
} from "@lib/game/play-lifecycle";
import { ScoreInputBuffer } from "@modules/game/score-input.module";
import type { RulesetVersionKey } from "@lib/types";
import type { GameEngine } from "@modules/interfaces";
import type {
  DartObservation,
  MultiSeatState,
  SeatState,
} from "@modules/types";
import type { PlayLifecycleContext, SeatRaceResults } from "./types";

/** What `submitVisit` and Play Again read: the lifecycle plus the keypad buffer. */
type KeypadVisitContext<
  TEngine extends GameEngine<DartObservation, MultiSeatState>,
  TRow,
> = PlayLifecycleContext<object, TEngine, SeatRaceResults<TRow>> & {
  scoreInput: ScoreInputBuffer;
};

/** The keypad's visit total: recorded as one closed visit; the visit that decides the game ends it. */
async function keypadSubmitVisit<
  TEngine extends GameEngine<DartObservation, MultiSeatState> & {
    record(input: DartObservation | number): void;
  },
  TRow,
>(this: KeypadVisitContext<TEngine, TRow>) {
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
}

/**
 * The whole play page of a seated game played on the board or a visit-total
 * keypad (Gotcha, Overs): screen state, the starter step, board darts and
 * resume, the keypad buffer and `submitVisit`, the game's `readouts`, one
 * result row per seat by `seatResult`, and Play Again with
 * the same version and settings.
 */
export function keypadSeatRacePlay<
  TEngine extends GameEngine<DartObservation, MultiSeatState> & {
    record(input: DartObservation | number): void;
  },
  TSeat extends SeatState,
  TRow,
  TReadouts extends object,
>(
  spec: {
    gameTypeKey: string;
    rulesetVersionKey: RulesetVersionKey;
    settingsVersionKey?: RulesetVersionKey;
    engineClass: abstract new (...args: never[]) => TEngine;
    seatResult: (seat: TSeat) => TRow;
  },
  readouts: TReadouts,
) {
  const isEngine = (candidate: unknown): candidate is TEngine =>
    candidate instanceof spec.engineClass;
  return {
    ...playScreenState<TEngine, SeatRaceResults<TRow>>(),
    ...playAgainStarterData(),
    ...boardPlayActions({
      gameTypeKey: spec.gameTypeKey,
      resume: (game) => resumePlayVersion(game, spec, isEngine),
    }),
    ...playScreenActions(),

    scoreInput: new ScoreInputBuffer({ maxLength: 3 }),
    ...readouts,

    submitVisit: keypadSubmitVisit,

    ...seatRaceResults(spec.seatResult),

    /** Replays the same preset with the chosen starter seated first. */
    playAgain(this: KeypadVisitContext<TEngine, TRow>) {
      const { key, buildOverrides } = replayedVersion(
        this.$store.game.rulesetVersionKey,
        spec,
      );
      return runPlayAgain(
        this,
        spec.gameTypeKey,
        key,
        (engine) => (isEngine(engine) ? engine : null),
        buildOverrides,
        () => this.scoreInput.clear(),
      );
    },
  };
}
