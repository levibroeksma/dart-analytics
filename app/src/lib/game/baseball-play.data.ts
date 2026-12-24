import {
  playScreenState,
  boardPlayActions,
  playScreenActions,
  forActiveSeat,
  seatStateFor,
  activeSeatStateOf,
  resetTimerForPlayAgain,
  timedPlayData,
} from "@lib/game/play-screen.data";
import { playAgainStarterData } from "@lib/game/play-again-starter";
import {
  resumeTimedRun,
  startTimedRun,
  timedRunActions,
} from "@lib/game/timed-run-play";
import { joinSubtitle } from "@lib/game/play-subtitle";
import {
  lastTurnSeatRound,
  ringTapObservation,
} from "@lib/game/target-practice-play";
import { matchWinnerName } from "@lib/game/match-result-text";
import { accuracyDisplay } from "@lib/game/play-visit-stats";
import {
  playPreviewSegments,
  playUploadAndCompleteSession,
  runPlayAgain,
  resumeVersionedEngine,
  variantsPlayAgain,
} from "@lib/game/play-lifecycle";
import type { RulesetVersionKey } from "@lib/types";
import type {
  BaseballSeatState,
  BaseballState,
  TurnFact,
} from "@modules/types";
import type {
  BaseballPlayContext,
  BaseballResultsSnapshot,
  BaseballSeatResult,
  GamePreviewSegment,
} from "./types";
import {
  BASEBALL_INNINGS,
  BaseballEngine,
  bestGameOf,
  foldBaseballState,
  sessionRunsOf,
} from "@modules/game/baseball.engine.module";

const GAME_TYPE_KEY = "BASEBALL";

const RESUMABLE_RULESET_VERSIONS = new Set<RulesetVersionKey>([
  "BASEBALL_V1",
  "BASEBALL_V2",
]);

const NO_GAME = "—";

/** The 0-indexed inning of a seat's `visitIndex`th visit; a timed session's next game starts over. */
function inningIndexOf(visitIndex: number): number {
  return visitIndex % BASEBALL_INNINGS;
}

/** The 1-indexed inning a seat is on, capped at 9 once the game ends. */
function inningOf(seat: BaseballSeatState): number {
  return Math.min(seat.targetIndex + 1, BASEBALL_INNINGS);
}

/** One seat's results, its accuracy replayed from its own darts: dart i was thrown in the inning of visit floor(i / 3). */
export function baseballSeatResult(
  seat: BaseballSeatState,
  turns: readonly TurnFact[],
): BaseballSeatResult {
  const darts = turns
    .filter((turn) => turn.participantRef === seat.participantRef)
    .flatMap((turn) => turn.darts);
  const hits = darts.filter(
    (dart, index) =>
      dart.hitTargetNumber === inningIndexOf(Math.floor(index / 3)) + 1,
  ).length;
  const best = Math.max(...seat.runsPerInning);
  return {
    participantRef: seat.participantRef,
    sideKey: seat.sideKey,
    runs: seat.runs,
    accuracy: accuracyDisplay(hits, darts.length),
    bestInning: best > 0 ? seat.runsPerInning.indexOf(best) + 1 : null,
    runsPerInning: [...seat.runsPerInning],
    ...(seat.games
      ? {
          gamesCompleted: seat.games.completed,
          bestGame: bestGameOf(seat),
          totalRuns: sessionRunsOf(seat),
          totalDarts: darts.length,
        }
      : {}),
  };
}

/** Rebuilds the engine for the persisted session from the store's fact log. */
function resumeEngine(
  game: BaseballPlayContext["$store"]["game"],
): BaseballEngine | null {
  return resumeVersionedEngine(
    game,
    RESUMABLE_RULESET_VERSIONS,
    (engine): engine is BaseballEngine => engine instanceof BaseballEngine,
  );
}

/** `baseballPlay`'s methods; each reads its instance through `this`. */
const baseballPlayMethods = {
  state(this: BaseballPlayContext): BaseballState | null {
    const config = this.$store.game.configSnapshot;
    if (!config) return null;
    return foldBaseballState(
      { stages: this.$store.game.stages, turns: this.$store.game.turns },
      config,
      this.$store.game.timerExpired ?? false,
    );
  },

  /** Play-header subtitle: `INNING 3 OF 9`, after `GAME 2` in a timed session; blank before config loads. */
  subtitle(this: BaseballPlayContext): string {
    const seat = activeSeatStateOf(this.state());
    if (!seat) return "";
    return joinSubtitle([
      ...(seat.games ? [`GAME ${seat.games.completed + 1}`] : []),
      `INNING ${inningOf(seat)} OF ${BASEBALL_INNINGS}`,
    ]);
  },

  currentTargetLabelFor(this: BaseballPlayContext, seatRef: string): string {
    const seat = seatStateFor(this.state(), seatRef);
    return seat ? String(inningOf(seat)) : "";
  },

  currentTargetLabel(this: BaseballPlayContext): string {
    return forActiveSeat(this, (ref) => this.currentTargetLabelFor(ref), "");
  },

  inningLabelFor(this: BaseballPlayContext, seatRef: string): string {
    const seat = seatStateFor(this.state(), seatRef);
    return seat ? `${inningOf(seat)}/${BASEBALL_INNINGS}` : "";
  },

  inningLabel(this: BaseballPlayContext): string {
    return forActiveSeat(this, (ref) => this.inningLabelFor(ref), "");
  },

  currentScoreFor(this: BaseballPlayContext, seatRef: string): string {
    const seat = seatStateFor(this.state(), seatRef);
    return seat ? String(seat.runs) : "";
  },

  currentScore(this: BaseballPlayContext): string {
    return forActiveSeat(this, (ref) => this.currentScoreFor(ref), "");
  },

  /** A timed seat's most runs in a finished game; a dash before the first, blank for nine innings. */
  bestGameFor(this: BaseballPlayContext, seatRef: string): string {
    const seat = seatStateFor(this.state(), seatRef);
    return seat?.games ? String(bestGameOf(seat) ?? NO_GAME) : "";
  },

  bestGame(this: BaseballPlayContext): string {
    return forActiveSeat(this, (ref) => this.bestGameFor(ref), "");
  },

  isBullVisit(): boolean {
    return false;
  },

  /** The open (or last) visit's darts against its own inning's number. */
  previewSegments(this: BaseballPlayContext): GamePreviewSegment[] {
    const turns = this.$store.game.turns;
    const inning = inningIndexOf(lastTurnSeatRound(turns)) + 1;
    return playPreviewSegments(turns, this.hiddenTurnKey, (dart) =>
      dart.hitTargetNumber === inning ? "hit" : "miss",
    );
  },

  /** The recreational tap: S/D/T on the inning's number, or MISS. */
  async recordTap(
    this: BaseballPlayContext,
    ring: "SINGLE" | "DOUBLE" | "TREBLE" | "MISS",
  ) {
    const state = this.state();
    if (!this.engine || !state) return;
    const inning = Number(
      this.currentTargetLabelFor(state.activeParticipantRef),
    );
    const observation = ringTapObservation(
      { kind: "NUMBER", number: inning },
      ring,
    );
    if (observation) await this.commitDart(observation);
  },

  uploadAndCompleteSession(this: BaseballPlayContext): Promise<void> {
    const turns = this.$store.game.turns;
    return playUploadAndCompleteSession(this, (finalState) => ({
      status: finalState.status === "TIE" ? "TIE" : "COMPLETE",
      winningSideKey: finalState.winningSideKey,
      seats: finalState.seats.map((seat) => baseballSeatResult(seat, turns)),
    }));
  },

  resultsTitle(this: BaseballPlayContext): string {
    const snapshot = this.resultsSnapshot;
    if (this.isTimed()) return "Time's up";
    if (!snapshot || snapshot.seats.length === 1) {
      return "Nine innings played";
    }
    if (snapshot.status === "TIE") return "Tie — same runs!";
    const winner = matchWinnerName(
      this.$store.game.seats,
      snapshot.winningSideKey,
    );
    return winner ? `${winner} wins!` : "Session complete";
  },

  /** Replays the same preset: nine innings with nothing to resend, a timed session with its minutes and a fresh clock. */
  playAgain(this: BaseballPlayContext) {
    const rulesetVersionKey = this.isTimed() ? "BASEBALL_V2" : "BASEBALL_V1";
    return runPlayAgain(
      this,
      GAME_TYPE_KEY,
      rulesetVersionKey,
      (engine) => (engine instanceof BaseballEngine ? engine : null),
      this.isTimed() ? variantsPlayAgain(rulesetVersionKey) : undefined,
      () => resetTimerForPlayAgain(this),
      (engine) => startTimedRun(this, engine),
    );
  },
};

export function baseballPlay() {
  return {
    ...playScreenState<BaseballEngine, BaseballResultsSnapshot>(),
    ...playAgainStarterData(),
    ...boardPlayActions({
      gameTypeKey: GAME_TYPE_KEY,
      resume: resumeEngine,
      afterInit: (context: BaseballPlayContext) => resumeTimedRun(context),
    }),
    ...playScreenActions(),
    ...timedPlayData(),
    ...timedRunActions(),
    ...baseballPlayMethods,
  };
}
