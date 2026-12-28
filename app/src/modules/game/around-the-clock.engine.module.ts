import {
  dartGameEngineClass,
  dartGameEngineFactory,
} from "./dart-engine-shell.module";
import { registerEngineFactory } from "./engine.registry";
import { activeSeat } from "./seat-rota.module";
import { activeSeatState, otherSeatsComplete } from "./seat-state.module";
import { foldTrackSeats } from "./track-kernel.module";
import { isVisitsClosed } from "./turn-log.module";
import {
  applyAroundTheClockDart,
  clockRules,
  SESSION_ENDED,
  toClockSeat,
} from "./around-the-clock-dart.module";
import {
  bedOutcome,
  clockOutcome,
  isRoundClosed,
} from "./around-the-clock-outcome.module";
import {
  endsAtFirstFinish,
  rulesetKeyOf,
  rulesOf,
} from "./around-the-clock-rules.module";
import type { DartGameSpec } from "./interfaces";
import type {
  AroundTheClockRules,
  AroundTheClockSeatState,
  AroundTheClockState,
  DartIntent,
  DartObservation,
  EngineFacts,
  TurnFact,
} from "./types";
import type { AroundTheClockEngineConfig } from "@lib/types";

/**
 * Folds the whole fact log into the session's state — the function the
 * engine's own `deriveState()` delegates to, and the play controller's own
 * `state()` folds directly against `$store.game`'s reactive fields, exactly
 * like `foldTuodState`/`foldFiveOhOneState`.
 *
 * Score-compare, fewest darts wins: both seats always play out their own
 * full circuit — a completed seat is skipped by `activeSeat`'s completion
 * predicate, handing every remaining turn to the other, so a miss's extra
 * visit never steals a turn from a seat that has already finished. The
 * match resolves once both seats are `COMPLETE`; a lives, game-over or race
 * snapshot ends at the first seat to finish, or as soon as a seat is out.
 * Three in a Bed and a shared clock alternate strictly and resolve only on a
 * full round, so every seat has had equal visits.
 *
 * Timed (V2 MINUTES): no seat completes on darts — the bull restarts the lap.
 * Once `timerExpired`, a seat is `COMPLETE` when it has at least one closed
 * visit and no open one, so the visit in hand when time runs out still
 * finishes.
 */
export function foldAroundTheClockState(
  facts: EngineFacts,
  config: AroundTheClockEngineConfig,
  timerExpired = false,
): AroundTheClockState {
  const rules = rulesOf(config);
  const folded = foldTrackSeats(
    facts.turns,
    config.seats,
    () => ({ laps: 0, lives: rules.lives ?? null, visitHit: false }),
    clockRules(rules),
  ).map(toClockSeat);
  const seats =
    rules.timed && timerExpired
      ? folded.map((seat) =>
          timedSeatDone(rules, seat.participantRef, facts.turns, folded.length)
            ? { ...seat, status: "COMPLETE" as const }
            : seat,
        )
      : folded;
  const outcome = clockOutcome(rules, seats, facts.turns);

  return {
    activeParticipantRef: activeSeat(
      facts,
      config.seats,
      "PER_SEAT",
      (candidate) =>
        rules.bedRule === undefined &&
        seats.find((seat) => seat.participantRef === candidate.participantRef)
          ?.status !== "IN_PROGRESS",
    ).participantRef,
    status: outcome.status,
    winningSideKey: outcome.winningSideKey,
    timerExpired,
    seats,
  };
}

/**
 * A timed seat is done after expiry once it has a closed visit and no open
 * one; under a shared clock, once the round is closed.
 */
function timedSeatDone(
  rules: AroundTheClockRules,
  participantRef: string,
  turns: readonly TurnFact[],
  seatCount: number,
): boolean {
  if (rules.sharedClock) return isRoundClosed(turns, seatCount);
  return isVisitsClosed(
    turns.filter((turn) => turn.participantRef === participantRef),
  );
}

const NO_INTENT: DartIntent = {
  intendedTargetNumber: null,
  intendedZoneKey: null,
};

/**
 * Open while the turn is unstamped, short of three darts, the active seat's,
 * and that seat's folded visit still counts darts — a bull completion or a
 * timed lap restart closes it short (1 or 2 darts), and a closed visit is
 * never reused, by the other seat or the same one.
 */
function isClockVisitOpen(turn: TurnFact, state: AroundTheClockState): boolean {
  if (turn.completedAt !== null || turn.darts.length >= 3) return false;
  if (turn.participantRef !== state.activeParticipantRef) return false;
  return activeSeatState(state).dartsThisVisit > 0;
}

/** Whether the bed game is decided once `seat` stands at `after`. */
function bedDecidedBy(
  state: AroundTheClockState,
  seat: AroundTheClockSeatState,
  after: AroundTheClockSeatState,
  closesRound: boolean,
): boolean {
  const seats = state.seats.map((other) => (other === seat ? after : other));
  return bedOutcome(seats, closesRound).status !== "IN_PROGRESS";
}

/** Whether every seat is through its own path or timed run once `seat` stands at `after`. */
function allSeatsDone(
  state: AroundTheClockState,
  seat: AroundTheClockSeatState,
  after: AroundTheClockSeatState,
  isTimed: boolean,
): boolean {
  const seatDone = isTimed
    ? state.timerExpired && after.dartsThisVisit === 0
    : after.status !== "IN_PROGRESS";
  return (
    seatDone &&
    otherSeatsComplete(
      state.seats,
      seat.participantRef,
      (other) => other.status === "COMPLETE",
    )
  );
}

/**
 * Whether `observation` would complete the WHOLE session, not merely the
 * active seat's circuit: solo, those are the same; 1v1, every other seat
 * must already be finished. A timed seat completes only on the dart that
 * closes its visit after expiry. Under a shared clock and Three in a Bed the
 * dart must also close the round.
 */
function wouldCompleteSession(
  state: AroundTheClockState,
  observation: DartObservation,
  config: AroundTheClockEngineConfig,
): boolean {
  if (!isClockOpen(state)) return false;
  const seat = activeSeatState(state);
  const rules = rulesOf(config);
  const after = applyAroundTheClockDart(seat, observation, rules);
  if (endsAtFirstFinish(rules)) return after.status !== "IN_PROGRESS";
  const closesRound = after.dartsThisVisit === 0 && state.seats.at(-1) === seat;
  if (rules.sharedClock) return state.timerExpired && closesRound;
  if (rules.bedRule !== undefined && state.seats.length > 1)
    return bedDecidedBy(state, seat, after, closesRound);
  return allSeatsDone(state, seat, after, rules.timed);
}

/** Whether the session takes a dart: the match is open and the active seat still plays, or owes a Three in a Bed tiebreak. */
function isClockOpen(state: AroundTheClockState): boolean {
  const seat = activeSeatState(state);
  return (
    state.status === "IN_PROGRESS" &&
    (seat.status === "IN_PROGRESS" || seat.bed !== undefined)
  );
}

/** Around the Clock's rules for the dart engine shell, every version; refused once the active seat has finished its own circuit or the match is decided. */
const clockSpec: DartGameSpec<AroundTheClockEngineConfig, AroundTheClockState> =
  {
    rulesetVersionKey: "AROUND_THE_CLOCK_V1",
    rulesetVersionKeys: [
      "AROUND_THE_CLOCK_V2",
      "AROUND_THE_CLOCK_V3",
      "AROUND_THE_CLOCK_V5",
    ],
    stageOwnership: "PER_SEAT",
    fold: foldAroundTheClockState,
    refusal: (state) => (isClockOpen(state) ? null : SESSION_ENDED),
    intent: () => NO_INTENT,
    isVisitOpen: isClockVisitOpen,
    wouldComplete: wouldCompleteSession,
  };

/**
 * Around the Clock (Pattern 18), built by the dart engine shell: a 21-target
 * path (V1: 1..20, then BULL; V2: direction and odds-first order, BULL last;
 * V3: V2 on Easy with three lives; V5: every setting, plus Three in a Bed,
 * Chase the Dragon and Car Rally) walked per seat under the snapshot's rules.
 * Score-compare by default: both seats always play their whole circuit, then
 * whichever finished in fewer darts wins. A timed run ends only through
 * `expireTimer()`. The key is read
 * off the snapshot's shape, whatever key a factory passes.
 */
export class AroundTheClockEngine extends dartGameEngineClass(clockSpec) {
  constructor(config: AroundTheClockEngineConfig, prior?: EngineFacts) {
    super(config, prior, rulesetKeyOf(config));
  }
}

export const aroundTheClockEngineFactory = dartGameEngineFactory(
  clockSpec,
  AroundTheClockEngine,
);

export const aroundTheClockV2EngineFactory = dartGameEngineFactory(
  clockSpec,
  AroundTheClockEngine,
  "AROUND_THE_CLOCK_V2",
);

export const aroundTheClockV3EngineFactory = dartGameEngineFactory(
  clockSpec,
  AroundTheClockEngine,
  "AROUND_THE_CLOCK_V3",
);

export const aroundTheClockV5EngineFactory = dartGameEngineFactory(
  clockSpec,
  AroundTheClockEngine,
  "AROUND_THE_CLOCK_V5",
);

registerEngineFactory(aroundTheClockEngineFactory);

registerEngineFactory(aroundTheClockV2EngineFactory);

registerEngineFactory(aroundTheClockV3EngineFactory);

registerEngineFactory(aroundTheClockV5EngineFactory);
