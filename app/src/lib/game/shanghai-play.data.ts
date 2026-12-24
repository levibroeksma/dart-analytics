import {
  activeSeatStateOf,
  playScreenState,
  boardPlayActions,
  botVisualBoardData,
  playScreenActions,
  resetTimerForPlayAgain,
  resumeBoardCountdown,
  timedBoardData,
  forActiveSeat,
  seatStateFor,
} from "@lib/game/play-screen.data";
import { botSeatState, botThrowObservation } from "@lib/game/play-bot-seat";
import { playAgainStarterData } from "@lib/game/play-again-starter";
import {
  lastTurnSeatRound,
  ringTapObservation,
} from "@lib/game/target-practice-play";
import { matchWinnerName } from "@lib/game/match-result-text";
import {
  playPreviewSegments,
  playUploadAndCompleteSession,
  runPlayAgain,
  variantsPlayAgain,
  resumeVersionedEngine,
} from "@lib/game/play-lifecycle";
import { restartCountdown } from "@lib/game/play-countdown";
import { joinSubtitle } from "@lib/game/play-subtitle";
import { accuracyDisplay } from "@lib/game/play-visit-stats";
import { chooseTarget } from "@modules/dartbot/strategy/dictated.strategy.module";
import type { RulesetVersionKey, DartbotSeat } from "@lib/types";
import type {
  DartObservation,
  ShanghaiSeatState,
  ShanghaiState,
  TurnFact,
} from "@modules/types";
import type {
  BotPacing,
  CountdownConfig,
  ShanghaiPlayContext,
  ShanghaiPreviewSegment,
  ShanghaiResultsSnapshot,
  ShanghaiSeatResult,
} from "./types";

// Value import, not `import type`: the class is the narrowing target below,
// and importing it also runs the module's side effect, which registers
// shanghaiEngineFactory so the registry can resolve this page's own
// RULESET_VERSION_KEY.
import {
  ShanghaiEngine,
  activeNumberOf,
  activeTargetOf,
  foldShanghaiState,
  numberAtVisit,
  roundCountOf,
  roundOf,
  zoneBucketOf,
} from "@modules/game/shanghai.engine.module";

const GAME_TYPE_KEY = "SHANGHAI";

const RESUMABLE_RULESET_VERSIONS = new Set<RulesetVersionKey>([
  "SHANGHAI_V1",
  "SHANGHAI_V2",
  "SHANGHAI_V3",
  "SHANGHAI_V4",
]);

const NO_RUN = "–";

/** The clock of a timed game, or null for an untimed one. */
function clockOf(
  config: ShanghaiPlayContext["$store"]["game"]["configSnapshot"],
): CountdownConfig | null {
  return config && "durationType" in config && config.durationType === "MINUTES"
    ? { durationType: config.durationType, durationValue: config.durationValue }
    : null;
}

/** The title of a timed game's results, null for any other. */
function timedTitle(snapshot: ShanghaiResultsSnapshot): string | null {
  const seat = snapshot.seats[0];
  if (seat?.runs === undefined) return null;
  return `Time — ${seat.runs} ${seat.runs === 1 ? "run" : "runs"}, on ${seat.targetAtEnd}`;
}

/**
 * The last resolved turn maps 1:1 to the round at its own array index within
 * that turn's own seat's history — never `turns.length - 1`, which counts
 * every seat's turns together and is wrong the moment a 1v1 session's turns
 * interleave (issue #166). `seatRoundIndex` is computed once from a count of
 * `turns` filtered to the last turn's own `participantRef`, so a solo
 * session (where every turn already belongs to the one seat) computes the
 * exact same value `turns.length - 1` always gave it — no behavior change
 * there.
 */
function previewSegmentsFor(
  turns: readonly TurnFact[],
  hiddenTurnKey: string | null,
  seat: Pick<ShanghaiSeatState, "rangeStart" | "rangeEnd">,
): ShanghaiPreviewSegment[] {
  const seatRoundIndex = lastTurnSeatRound(turns);
  return playPreviewSegments(turns, hiddenTurnKey, (dart) => {
    const targetNumber = numberAtVisit(seat, seatRoundIndex);
    return dart.hitTargetNumber === targetNumber ? "hit" : "miss";
  });
}

/** A timed seat's highest finished run; a dash before the first, blank in an untimed game. */
function bestRunLabel(seat: ShanghaiSeatState): string {
  if (seat.repeats === undefined) return "";
  return seat.repeats.best === null ? NO_RUN : String(seat.repeats.best);
}

/**
 * One seat's own results stats, replayed from its own darts in `turns` — a
 * seat's `targetIndex`/`totalScore` (from `finalState`) name where it ended
 * and its final score, but not its per-dart accuracy or zone breakdown,
 * which need each dart's own round at the time it was thrown. Every one of
 * a seat's own turns holds exactly 3 darts by the time a session is fully
 * complete (Shanghai has no early-visit-end rule), so grouping the seat's
 * flattened darts into 3s in throw order reproduces its round-by-round
 * history exactly.
 */
function statsFor(
  seat: ShanghaiSeatState,
  turns: readonly TurnFact[],
): ShanghaiSeatResult {
  const seatDarts = turns
    .filter((turn) => turn.participantRef === seat.participantRef)
    .flatMap((turn) => turn.darts);

  let hits = 0;
  let trebles = 0;
  let doubles = 0;
  let singles = 0;
  seatDarts.forEach((dart, index) => {
    const targetNumber = numberAtVisit(seat, Math.floor(index / 3));
    if (dart.hitTargetNumber === targetNumber) hits += 1;
    const bucket = zoneBucketOf(dart.hitZoneKey);
    if (bucket === "TREBLE") trebles += 1;
    if (bucket === "DOUBLE") doubles += 1;
    if (bucket === "SINGLE") singles += 1;
  });

  const accuracy = accuracyDisplay(hits, seatDarts.length);

  return {
    participantRef: seat.participantRef,
    sideKey: seat.sideKey,
    score: seat.totalScore,
    round: roundOf(seat),
    accuracy,
    trebles,
    doubles,
    singles,
    ...(seat.repeats === undefined
      ? {}
      : {
          runs: seat.repeats.completed,
          bestRun: bestRunLabel(seat),
          targetAtEnd: String(activeNumberOf(seat)),
        }),
  };
}

/**
 * Rebuilds the engine for the persisted session, replaying the store's fact
 * log so a reload restores the game exactly. Accepts every ruleset version
 * — all build the same `ShanghaiEngine` class (Pattern 18) — since
 * `/games/shanghai/play` is shared between them.
 */
function resumeEngine(
  game: ShanghaiPlayContext["$store"]["game"],
): ShanghaiEngine | null {
  return resumeVersionedEngine(
    game,
    RESUMABLE_RULESET_VERSIONS,
    (engine): engine is ShanghaiEngine => engine instanceof ShanghaiEngine,
  );
}

/**
 * The real per-dart thrower: reads the target off the bot's own seat state,
 * then `botThrowObservation` runs the shipped pipeline (skill curve, seeded
 * RNG, dictated strategy, throw engine). `dartIndex` is
 * re-derived from the fact log on every call — never held on this closure —
 * so an undone bot visit re-throws identically from the same seed
 * (`08-DartBot.md` §Determinism and Replay).
 */
function throwBotDart(
  context: ShanghaiPlayContext,
  botSeat: DartbotSeat,
): { observation: DartObservation; pacing: BotPacing } {
  const seatState = botSeatState(context.state(), botSeat);
  return botThrowObservation(
    botSeat,
    context.$store.game.turns,
    chooseTarget({ target: activeTargetOf(seatState) }),
  );
}

/** `shanghaiPlay`'s methods; each reads its instance through `this`. */
const shanghaiPlayMethods = {
  state(this: ShanghaiPlayContext): ShanghaiState | null {
    const config = this.$store.game.configSnapshot;
    if (!config) return null;
    return foldShanghaiState(
      { stages: this.$store.game.stages, turns: this.$store.game.turns },
      config,
      this.$store.game.timerExpired ?? false,
    );
  },

  isTimed(this: ShanghaiPlayContext): boolean {
    return clockOf(this.$store.game.configSnapshot) !== null;
  },

  /** Play-header subtitle: `ROUND 7 OF 20` (the range's length), after `RUN 2` in a timed game; blank before config loads. */
  subtitle(this: ShanghaiPlayContext): string {
    const seat = activeSeatStateOf(this.state());
    if (!seat) return "";
    return joinSubtitle([
      ...(seat.repeats ? [`RUN ${seat.repeats.completed + 1}`] : []),
      `ROUND ${Math.min(roundOf(seat), roundCountOf(seat))} OF ${roundCountOf(seat)}`,
    ]);
  },

  currentTargetLabelFor(this: ShanghaiPlayContext, seatRef: string): string {
    const seat = seatStateFor(this.state(), seatRef);
    return seat ? String(activeNumberOf(seat)) : "";
  },

  currentTargetLabel(this: ShanghaiPlayContext): string {
    return forActiveSeat(this, (ref) => this.currentTargetLabelFor(ref), "");
  },

  roundLabelFor(this: ShanghaiPlayContext, seatRef: string): string {
    const seat = seatStateFor(this.state(), seatRef);
    return seat ? `${roundOf(seat)}/${roundCountOf(seat)}` : "";
  },

  roundLabel(this: ShanghaiPlayContext): string {
    return forActiveSeat(this, (ref) => this.roundLabelFor(ref), "");
  },

  currentScoreFor(this: ShanghaiPlayContext, seatRef: string): string {
    const seat = seatStateFor(this.state(), seatRef);
    return seat ? String(seat.totalScore) : "";
  },

  currentScore(this: ShanghaiPlayContext): string {
    return forActiveSeat(this, (ref) => this.currentScoreFor(ref), "");
  },

  bestRunFor(this: ShanghaiPlayContext, seatRef: string): string {
    const seat = seatStateFor(this.state(), seatRef);
    return seat ? bestRunLabel(seat) : "";
  },

  bestRun(this: ShanghaiPlayContext): string {
    return forActiveSeat(this, (ref) => this.bestRunFor(ref), "");
  },

  isBullVisit(this: ShanghaiPlayContext): boolean {
    return false;
  },

  previewSegments(this: ShanghaiPlayContext): ShanghaiPreviewSegment[] {
    const seat = this.state()?.seats[0];
    return previewSegmentsFor(
      this.$store.game.turns,
      this.hiddenTurnKey,
      seat ?? { rangeStart: 1, rangeEnd: 20 },
    );
  },

  async recordTap(
    this: ShanghaiPlayContext,
    ring: "SINGLE" | "DOUBLE" | "TREBLE" | "MISS",
  ) {
    if (!this.engine || this.finished) return;
    const activeSeat = activeSeatStateOf(this.state());
    if (!activeSeat) return;
    const observation = ringTapObservation(
      { kind: "NUMBER", number: activeNumberOf(activeSeat) },
      ring,
    );
    if (observation) await this.commitDart(observation);
  },

  uploadAndCompleteSession(this: ShanghaiPlayContext): Promise<void> {
    const turns = this.$store.game.turns;
    return playUploadAndCompleteSession(this, (finalState) => ({
      status: finalState.status as "SHANGHAI" | "COMPLETE" | "TIE",
      winningSideKey: finalState.winningSideKey,
      seats: finalState.seats.map((seat) => statsFor(seat, turns)),
    }));
  },

  resultsTitle(this: ShanghaiPlayContext): string {
    if (!(this.completionStatus === "succeeded" && this.resultsSnapshot)) {
      return "Session complete";
    }
    const timed = timedTitle(this.resultsSnapshot);
    if (timed) return timed;
    if (this.resultsSnapshot.status === "TIE") return "Tie — same score!";
    const winner = matchWinnerName(
      this.$store.game.seats,
      this.resultsSnapshot.winningSideKey,
    );
    const isShanghai = this.resultsSnapshot.status === "SHANGHAI";
    if (!winner) return isShanghai ? "Shanghai!" : "Session complete";
    return isShanghai ? `${winner} hits a Shanghai!` : `${winner} wins!`;
  },

  playAgain(this: ShanghaiPlayContext) {
    const rulesetVersionKey = this.$store.game.rulesetVersionKey;
    if (
      !rulesetVersionKey ||
      !RESUMABLE_RULESET_VERSIONS.has(rulesetVersionKey)
    )
      return;
    return runPlayAgain(
      this,
      GAME_TYPE_KEY,
      rulesetVersionKey,
      (engine) => (engine instanceof ShanghaiEngine ? engine : null),
      rulesetVersionKey === "SHANGHAI_V1"
        ? undefined
        : variantsPlayAgain(rulesetVersionKey),
      () => resetTimerForPlayAgain(this),
      (engine) =>
        restartCountdown(
          this,
          clockOf(this.$store.game.configSnapshot),
          engine,
        ),
    );
  },
};

export function shanghaiPlay() {
  return {
    ...playScreenState<
      ShanghaiEngine,
      ShanghaiPlayContext["resultsSnapshot"]
    >(),
    ...playAgainStarterData(),
    ...boardPlayActions({
      gameTypeKey: GAME_TYPE_KEY,
      resume: resumeEngine,
      afterInit: (context: ShanghaiPlayContext) =>
        resumeBoardCountdown(
          context,
          clockOf(context.$store.game.configSnapshot),
        ),
    }),
    ...botVisualBoardData(throwBotDart),
    ...playScreenActions(),
    ...timedBoardData(),
    ...shanghaiPlayMethods,
  };
}
