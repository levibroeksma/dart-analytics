import { markersForTurns } from "@lib/game/board-input.data";
import { findBotSeat } from "@lib/game/play-bot-seat";
import type {
  BoardMarker,
  GamePreviewSegment,
  PlayLifecycleContext,
} from "@lib/types";
import type { GameEngine } from "@modules/interfaces";
import type {
  DartFact,
  DartObservation,
  MultiSeatState,
  TurnFact,
} from "@modules/types";
import type { SegmentTimer } from "@modules/ui/segment-timer.module";

/**
 * Toggles a MINUTES-mode countdown: stops it and marks the store paused, or
 * resumes it from wherever `SegmentTimer.stop()` left `remaining`. A no-op
 * without a timer or once the session has finished.
 */
export function playToggleTimerPause<
  TConfig,
  TEngine extends GameEngine<DartObservation, unknown>,
  TResults,
>(
  context: PlayLifecycleContext<TConfig, TEngine, TResults> & {
    timer: SegmentTimer | null;
  },
): void {
  if (!context.timer || context.finished) return;
  context.timer.unlockAudio();
  if (context.$store.game.timerPaused) {
    context.timer.start();
    context.$store.game.timerPaused = false;
  } else {
    context.timer.stop();
    context.$store.game.timerPaused = true;
  }
}

function clearTimerHandle(context: {
  hiddenTimer?: ReturnType<typeof setTimeout> | null;
}): void {
  if (context.hiddenTimer) {
    clearTimeout(context.hiddenTimer);
    context.hiddenTimer = null;
  }
}

/**
 * Arms the 1500ms reveal-then-clear timer once `turns`' last entry has
 * resolved (`completedAt` set). This is the primitive `playCommitDart` uses
 * internally, and the one a caller whose engine has different completion
 * semantics (Score Training, D234) calls directly instead of adopting the
 * whole `playCommitDart` composite. A no-op while the last turn is open, or
 * when there are no turns yet.
 */
export function armHiddenTimer(
  context: {
    hiddenTurnKey: string | null;
    hiddenTimer?: ReturnType<typeof setTimeout> | null;
  },
  turns: readonly TurnFact[],
): void {
  const resolvedTurn = turns.at(-1);
  if (!resolvedTurn?.completedAt) return;
  clearTimerHandle(context);
  const clientKey = resolvedTurn.clientKey;
  context.hiddenTimer = setTimeout(() => {
    context.hiddenTurnKey = clientKey;
  }, 1500);
}

/**
 * Cancels a pending reveal-then-clear timer and clears `hiddenTurnKey`, so
 * an undone or replayed visit's markers/preview stay visible instead of
 * disappearing on a timer that no longer applies to it.
 */
export function clearHiddenTimer(context: {
  hiddenTurnKey: string | null;
  hiddenTimer?: ReturnType<typeof setTimeout> | null;
}): void {
  clearTimerHandle(context);
  context.hiddenTurnKey = null;
}

/**
 * Records one dart, mirrors it into the store and arms the reveal timer.
 * Completion defaults to a post-record `engine.isComplete()` read. A caller
 * whose `isComplete()` can already read true before the dart resolves its
 * visit (TUOD's MINUTES mode, see `tuod-play.data.ts`'s `commitDart`) passes
 * `wouldComplete`: it is asked before recording, and its answer alone decides
 * whether the session ends, so `isComplete()` is never consulted.
 */
export async function playCommitDart<
  TConfig,
  TEngine extends GameEngine<DartObservation, unknown>,
  TResults,
>(
  context: PlayLifecycleContext<TConfig, TEngine, TResults>,
  observation: DartObservation,
  wouldComplete?: (observation: DartObservation) => boolean,
): Promise<void> {
  if (!context.engine || context.$store.game.timerPaused) return;
  const completes = wouldComplete?.(observation);
  try {
    context.engine.record(observation);
  } catch (err: unknown) {
    context.error = (err as Error).message;
    return;
  }
  context.error = "";
  const facts = context.engine.facts();
  context.$store.game.recordFacts(facts);
  armHiddenTimer(context, facts.turns);

  if (completes ?? context.engine.isComplete()) {
    context.finished = true;
    context.completionStatus = "pending";
    await context.uploadAndCompleteSession();
  }
}

export function playUndoVisit<
  TConfig,
  TEngine extends GameEngine<DartObservation, unknown>,
  TResults,
>(context: PlayLifecycleContext<TConfig, TEngine, TResults>): void {
  if (context.finished) return;
  if (!context.engine || !context.engine.undo()) return;
  clearHiddenTimer(context);
  context.$store.game.recordFacts(context.engine.facts());
  context.error = "";
}

/**
 * Records a board dart that would end the session and holds it in
 * `pendingDartObservation`, so the board and totals show it while the
 * caller's finish confirm is open. `releaseHeldDart` undoes it on cancel.
 */
export function holdFinishingDart<
  TConfig,
  TEngine extends GameEngine<DartObservation, unknown>,
  TResults,
>(
  context: PlayLifecycleContext<TConfig, TEngine, TResults> & {
    pendingDartObservation: DartObservation | null;
  },
  observation: DartObservation,
): void {
  if (!context.engine) return;
  context.engine.record(observation);
  context.error = "";
  context.$store.game.recordFacts(context.engine.facts());
  context.pendingDartObservation = observation;
}

/** Undoes the dart `holdFinishingDart` recorded and clears it; a no-op when none is held. */
export function releaseHeldDart<
  TConfig,
  TEngine extends GameEngine<DartObservation, unknown>,
  TResults,
>(
  context: PlayLifecycleContext<TConfig, TEngine, TResults> & {
    pendingDartObservation: DartObservation | null;
  },
): void {
  if (!context.pendingDartObservation) return;
  context.pendingDartObservation = null;
  if (!context.engine) return;
  context.engine.undo();
  context.$store.game.recordFacts(context.engine.facts());
}

/**
 * Pops visits until `participantRef`'s own seat is active again, or the fact
 * log is empty. Always pops at least once, even when that seat is already
 * active — a solo session's only seat never stops being active, so a loop
 * that pops only *while* it is not would pop nothing at all, and the undo
 * button would go dead in every solo session in the app. Existing single-pop
 * callers (`playUndoVisit`, every non-bot page) are unaffected: this is a new
 * export, not a change to that one.
 */
export function undoToActiveSeat<
  TConfig,
  TEngine extends GameEngine<DartObservation, MultiSeatState>,
  TResults,
>(
  context: PlayLifecycleContext<TConfig, TEngine, TResults>,
  participantRef: string,
): void {
  if (context.finished) return;
  const engine = context.engine;
  if (!engine) return;
  if (!engine.undo()) return;
  while (
    engine.facts().turns.length > 0 &&
    engine.state().activeParticipantRef !== participantRef
  ) {
    if (!engine.undo()) break;
  }
  clearHiddenTimer(context);
  context.$store.game.recordFacts(engine.facts());
  context.error = "";
}

/**
 * With a DartBot seated, pops back to the human seat's own turn and returns
 * true; returns false, having done nothing, when no bot is seated.
 */
export function undoPastBot<
  TConfig,
  TEngine extends GameEngine<DartObservation, MultiSeatState>,
  TResults,
>(context: PlayLifecycleContext<TConfig, TEngine, TResults>): boolean {
  const seats = context.$store.game.seats;
  if (!findBotSeat(seats)) return false;
  const humanSeat = seats.find((seat) => seat.participantTypeKey === "PLAYER")!;
  undoToActiveSeat(context, humanSeat.participantRef);
  return true;
}

/**
 * The play-page input guard: true once the session is finished, while the
 * segment timer is paused, or while any of the caller's own confirm dialogs
 * is open. Each page passes its own confirm flags.
 */
export function isInputBlocked<
  TConfig,
  TEngine extends GameEngine<DartObservation, unknown>,
  TResults,
>(
  context: PlayLifecycleContext<TConfig, TEngine, TResults>,
  ...confirmFlags: boolean[]
): boolean {
  return (
    context.finished ||
    context.$store.game.timerPaused === true ||
    confirmFlags.some(Boolean)
  );
}

/**
 * Undoes one visit on a page that may seat a DartBot. With a bot seat it
 * rewinds to the human's seat (`undoToActiveSeat`); without one it pops a
 * single visit and stops if there is nothing to pop. Then it clears the
 * score input and error and re-enters the bot loop. The caller owns its
 * input guard (`isInputBlocked`, or five-oh-one's own).
 */
export function undoBotAwareVisit<
  TConfig,
  TEngine extends GameEngine<DartObservation, MultiSeatState>,
  TResults,
>(
  context: PlayLifecycleContext<TConfig, TEngine, TResults> & {
    scoreInput: { clear(): void };
    maybeRunBotVisit(): Promise<void>;
  },
): void {
  if (!context.engine) return;
  if (!undoPastBot(context)) {
    if (!context.engine.undo()) return;
    clearHiddenTimer(context);
    context.$store.game.recordFacts(context.engine.facts());
  }
  context.scoreInput.clear();
  context.error = "";
  void context.maybeRunBotVisit();
}

/**
 * The darts a VISUAL_BOARD session's board should currently show stuck in
 * it: the last turn's located darts, or none once that turn's own
 * reveal-then-clear timer (`playCommitDart`) has fired. Extracted from Bob's
 * 27's own `visitMarkers` override so Singles/Doubles Training can reuse it
 * instead of hand-rolling the same hidden-turn check.
 */
export function playVisitMarkers<
  TConfig,
  TEngine extends GameEngine<DartObservation, unknown>,
  TResults,
>(context: PlayLifecycleContext<TConfig, TEngine, TResults>): BoardMarker[] {
  if (context.$store.game.turns.at(-1)?.clientKey === context.hiddenTurnKey) {
    return [];
  }
  return markersForTurns(context.$store.game.turns);
}

const EMPTY_PREVIEW_SEGMENTS: readonly GamePreviewSegment[] = [
  { status: "empty" },
  { status: "empty" },
  { status: "empty" },
];

/**
 * The open visit's preview strip, `slots` darts wide (3 unless the game's
 * visit is shorter, as Lawn Darts' 2): the last turn's darts classified
 * hit/miss by the caller's own rule, padded with placeholders (a longer
 * visit, such as DOLF's bonus darts, shows its last `slots`), or all
 * empty once there is no turn yet or its reveal-then-clear timer
 * (`playCommitDart`) has fired. `classify` only runs once a turn exists, so
 * a caller may safely read state that assumes one (e.g. `turns.length - 1`
 * as the current visit's index).
 */
export function playPreviewSegments(
  turns: readonly TurnFact[],
  hiddenTurnKey: string | null,
  classify: (dart: DartFact, index: number) => "hit" | "miss",
  slots = EMPTY_PREVIEW_SEGMENTS.length,
): GamePreviewSegment[] {
  const lastTurn = turns.at(-1);
  if (!lastTurn || lastTurn.clientKey === hiddenTurnKey) {
    return EMPTY_PREVIEW_SEGMENTS.slice(0, slots);
  }
  const first = Math.max(0, lastTurn.darts.length - slots);
  return Array.from({ length: slots }, (_, i) => {
    const dart = lastTurn.darts[first + i];
    if (!dart) return { status: "empty" };
    return { status: classify(dart, first + i) };
  });
}
