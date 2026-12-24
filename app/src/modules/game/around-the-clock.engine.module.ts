import type {
  AroundTheClockEngineConfig,
  AroundTheClockV5Snapshot,
  RulesetVersionKey,
  SeatFact,
} from "@lib/types";
import {
  clockPath,
  doublesPath,
  isHitOn,
  numbersPath,
  targetAt,
  treblesPath,
} from "./board-progression.module";
import {
  dartGameEngineClass,
  dartGameEngineFactory,
} from "./dart-engine-shell.module";
import { registerEngineFactory } from "./engine.registry";
import { activeSeat } from "./seat-rota.module";
import { activeSeatState, otherSeatsComplete } from "./seat-state.module";
import { applyTrackDart, foldTrackSeats } from "./track-kernel.module";
import {
  advanceAfterHits,
  advanceOnHit,
  anyRingEitherBull,
  clearBed,
  closeAfter,
  closeAfterOrPastEnd,
  doneOnWrap,
  exactBedEitherBull,
  lapOnWrap,
  loseLifeOnBlank,
  noPoints,
  noteBedRing,
  noteVisitHit,
  outBelowHits,
  outerSingleOnly,
  pathTarget,
  stepBackBelowHits,
} from "./track-policies";
import { dartsThrownBy, endedRefusal } from "./turn-log.module";
import { livesOutcome, scoreCompareOutcome } from "./match-outcome.module";
import type { DartGameSpec, TrackRules } from "./interfaces";
import type {
  AroundTheClockRules,
  AroundTheClockSeatState,
  AroundTheClockState,
  AroundTheClockLivesExt,
  ClockTarget,
  DartIntent,
  DartObservation,
  EngineFacts,
  MatchOutcome,
  TrackSeat,
  TurnFact,
} from "./types";

const HITS_REQUIRED = { EASY: 0, INTERMEDIATE: 1, HARD: 2, PRO: 3 } as const;

const V1_RULES: AroundTheClockRules = {
  path: numbersPath(),
  segmentRule: "ANY",
  hitsRequired: 0,
  timed: false,
};

const SEGMENT_PATHS = {
  ANY: numbersPath,
  OUTER_SINGLE: numbersPath,
  DOUBLES: doublesPath,
  TREBLES: treblesPath,
} as const;

const HIT_RULE = {
  ANY: "ANY",
  OUTER_SINGLE: "OUTER_SINGLE",
  DOUBLES: "BED",
  TREBLES: "BED",
} as const;

/** Chase the Dragon's path: T10 to T20, the outer bull, the inner bull. */
const DRAGON_PATH: readonly ClockTarget[] = [
  ...treblesPath(Array.from({ length: 11 }, (_, i) => i + 10)),
  { kind: "OUTER_BULL" },
  { kind: "BULL" },
];

/** Index of Three in a Bed's bull, thrown at only in a tiebreak. */
const BED_TIEBREAK_INDEX = 20;

const VARIANT_BASE = { hitsRequired: 0, timed: false } as const;

/** The fixed rules of a V5 variant other than the clock itself. */
function variantRules(
  config: AroundTheClockV5Snapshot,
): AroundTheClockRules | null {
  if (config.bedRule !== null)
    return {
      ...VARIANT_BASE,
      path: numbersPath(),
      segmentRule: "ANY",
      bedRule: config.bedRule,
    };
  if (config.course !== null)
    return {
      ...VARIANT_BASE,
      path: numbersPath(config.course.map((segment) => segment.number)),
      segmentRule: "ANY",
      race: true,
      hitsPerTarget: config.course.map((segment) => segment.hits),
    };
  return config.variant === "CHASE_THE_DRAGON"
    ? { ...VARIANT_BASE, path: DRAGON_PATH, segmentRule: "EXACT", race: true }
    : null;
}

/** The settings V5 adds to the clock itself, present only when on. */
function clockV5Extras(
  config: AroundTheClockV5Snapshot,
  seatCount: number,
): Partial<AroundTheClockRules> {
  return {
    ...(config.onFail === "GAME_OVER"
      ? { gameOver: true as const, race: true as const }
      : {}),
    ...(config.durationType === "MINUTES" && seatCount > 1
      ? { sharedClock: true as const }
      : {}),
  };
}

/**
 * Resolves a snapshot to its rules. Presence check: a snapshot without
 * `pathDirection` is V1 (mirrors Singles' `scoringModeOf`), so V1 folds
 * exactly as before, and one with `variant` is V5.
 */
export function rulesOf(
  config: AroundTheClockEngineConfig,
): AroundTheClockRules {
  if (!("pathDirection" in config)) return V1_RULES;
  const variant = "variant" in config ? variantRules(config) : null;
  if (variant !== null) return variant;
  const rules: AroundTheClockRules = {
    path: SEGMENT_PATHS[config.segmentRule](
      clockPath(config.pathDirection, config.oddsFirst),
    ),
    segmentRule: HIT_RULE[config.segmentRule],
    hitsRequired: HITS_REQUIRED[config.difficulty],
    timed: config.durationType === "MINUTES",
    ...("variant" in config ? clockV5Extras(config, config.seats.length) : {}),
  };
  return "lives" in config && config.lives !== null
    ? { ...rules, lives: config.lives }
    : rules;
}

/** The target at `targetIndex` of an already-resolved rule set's path. */
function targetOnPath(
  rules: AroundTheClockRules,
  targetIndex: number,
): ClockTarget {
  return targetAt(rules.path, targetIndex);
}

/**
 * The seat's active target: `targetIndex` of the path `rulesOf(config)`
 * resolves. The reducer already carries its own resolved `rules`
 * rather than the raw `config` (resolved once per fold, not per dart), so it
 * reads the target through the same `targetOnPath` this delegates to, one
 * source of truth for the path-index lookup.
 */
export function activeTargetOf(
  state: AroundTheClockSeatState,
  config: AroundTheClockEngineConfig,
): ClockTarget {
  return targetOnPath(rulesOf(config), state.targetIndex);
}

function initialSeatState(
  seat: SeatFact,
  lives?: number,
): AroundTheClockSeatState {
  return {
    participantRef: seat.participantRef,
    sideKey: seat.sideKey,
    targetIndex: 0,
    dartsThisVisit: 0,
    hitsThisVisit: 0,
    laps: 0,
    ...(lives === undefined ? {} : { lives, visitHit: false }),
    status: "IN_PROGRESS",
  };
}

/** Around the Clock starting state: every configured seat aimed at its path's first target, no darts thrown. */
export function initialAroundTheClockState(
  config: AroundTheClockEngineConfig,
): AroundTheClockState {
  return {
    activeParticipantRef: config.seats[0].participantRef,
    status: "IN_PROGRESS",
    winningSideKey: null,
    timerExpired: false,
    seats: config.seats.map((seat) =>
      initialSeatState(seat, rulesOf(config).lives),
    ),
  };
}

/** Any ring on a NUMBER target's number, either bull on BULL (`anyRingEitherBull`). */
export function isAroundTheClockHit(
  target: ClockTarget,
  observation: DartObservation,
): boolean {
  return anyRingEitherBull(target, observation);
}

const HIT_POLICIES: Record<
  AroundTheClockRules["segmentRule"],
  (target: ClockTarget, observation: DartObservation) => boolean
> = {
  ANY: anyRingEitherBull,
  OUTER_SINGLE: outerSingleOnly,
  BED: exactBedEitherBull,
  EXACT: isHitOn,
};

/** Whether `observation` hits `target` under `rules.segmentRule`. */
export function isClockHit(
  rules: AroundTheClockRules,
  target: ClockTarget,
  observation: DartObservation,
): boolean {
  return HIT_POLICIES[rules.segmentRule](target, observation);
}

const SESSION_ENDED = endedRefusal("session has ended");

/**
 * Three in a Bed as Track policies: always three darts a visit, the target
 * cleared by three in one bed. A seat that has cleared the path still takes
 * darts, its tiebreak visit; the match-level refusal says when.
 */
function bedRules(
  rules: AroundTheClockRules,
  bedRule: "WEDGE" | "STRICT",
): TrackRules<AroundTheClockLivesExt, ClockTarget> {
  return {
    target: pathTarget(rules.path),
    hit: HIT_POLICIES[rules.segmentRule],
    points: noPoints,
    onDart: noteBedRing,
    visitOpen: closeAfter(3),
    onVisitClose: clearBed(bedRule, BED_TIEBREAK_INDEX),
  };
}

/**
 * Around the Clock as Track policies: the resolved path, the segment rule's
 * hit test, no points, three-dart visits that also close when the seat moves
 * past the path's end. Easy advances on each hit mid-visit, a Car Rally
 * target on its last required one; a 1/2/3-dart difficulty judges the visit
 * on close and, below the bar, steps back or ends the run. Past the end a timed
 * seat laps and an untimed one is done. With lives, a visit that never hit
 * costs a life and the last life lost puts the seat out.
 */
function clockRules(
  rules: AroundTheClockRules,
): TrackRules<AroundTheClockLivesExt, ClockTarget> {
  if (rules.bedRule !== undefined) return bedRules(rules, rules.bedRule);
  const lastIndex = rules.path.length - 1;
  const wrap = rules.timed
    ? lapOnWrap<AroundTheClockLivesExt>(lastIndex)
    : doneOnWrap<AroundTheClockLivesExt>(lastIndex);
  const judge = visitJudge(rules);
  const easy = rules.hitsRequired === 0;
  const advance = rules.hitsPerTarget
    ? advanceAfterHits<AroundTheClockLivesExt>(rules.hitsPerTarget)
    : advanceOnHit<AroundTheClockLivesExt>;
  return {
    doneMessage: SESSION_ENDED,
    target: pathTarget(rules.path),
    hit: HIT_POLICIES[rules.segmentRule],
    points: noPoints,
    onDart: easy
      ? (seat, dart) => advance(noteVisitHit(seat, dart), dart)
      : noteVisitHit,
    visitOpen: closeAfterOrPastEnd(3, lastIndex),
    onVisitClose: easy
      ? (seat) => wrap(loseLifeOnBlank(seat))
      : (seat) => wrap(judge(loseLifeOnBlank(seat))),
  };
}

/** What a closed 1/2/3-dart visit does: up one at the bar; below it, back one or `OUT`. */
function visitJudge({
  hitsRequired,
  gameOver,
}: AroundTheClockRules): (
  seat: TrackSeat<AroundTheClockLivesExt>,
) => TrackSeat<AroundTheClockLivesExt> {
  const step = stepBackBelowHits<AroundTheClockLivesExt>(hitsRequired);
  if (!gameOver) return step;
  const out = outBelowHits<AroundTheClockLivesExt>(hitsRequired);
  return (seat) => {
    const judged = out(seat);
    return judged.status === "OUT" ? judged : step(judged);
  };
}

const TRACK_STATUS = {
  IN_PROGRESS: "IN_PROGRESS",
  COMPLETE: "DONE",
  OUT: "OUT",
} as const;

const CLOCK_STATUS = {
  IN_PROGRESS: "IN_PROGRESS",
  DONE: "COMPLETE",
  OUT: "OUT",
} as const;

/** Lifts a clock seat into the kernel's shape: no score, `laps` and the lives rule as the extra. */
function toTrackSeat(
  state: AroundTheClockSeatState,
): TrackSeat<AroundTheClockLivesExt> {
  const { laps, lives, visitHit, hitsOnTarget, bed, status, ...progress } =
    state;
  return {
    ...progress,
    score: 0,
    status: TRACK_STATUS[status],
    ext: {
      laps,
      lives: lives ?? null,
      visitHit: visitHit ?? false,
      hitsOnTarget,
      bed,
    },
  };
}

/** Projects a kernel seat back to the clock's seat state; each optional field rides along only under the rule that sets it. */
function toClockSeat(
  seat: TrackSeat<AroundTheClockLivesExt>,
): AroundTheClockSeatState {
  return {
    participantRef: seat.participantRef,
    sideKey: seat.sideKey,
    targetIndex: seat.targetIndex,
    dartsThisVisit: seat.dartsThisVisit,
    hitsThisVisit: seat.hitsThisVisit,
    laps: seat.ext.laps,
    ...(seat.ext.lives === null
      ? {}
      : { lives: seat.ext.lives, visitHit: seat.ext.visitHit }),
    ...(seat.ext.hitsOnTarget === undefined
      ? {}
      : { hitsOnTarget: seat.ext.hitsOnTarget }),
    ...(seat.ext.bed === undefined ? {} : { bed: seat.ext.bed }),
    status: CLOCK_STATUS[seat.status],
  };
}

/**
 * Pure reducer, via the Track kernel: folds one dart observation onto one seat's
 * `AroundTheClockSeatState` under `rules` (V1's when omitted). Easy: a hit
 * advances the target immediately, mid-visit. 1/2/3-dart difficulty: the
 * visit is judged when it closes on its 3rd dart — enough hits move up one,
 * too few step back one, never below the path's first target. At the path's
 * end (BULL) an untimed seat completes; a timed seat adds a lap and restarts
 * at the first target, and that dart closes the visit. `dartsThisVisit`
 * reads 0 after a dart exactly when that dart closed the visit.
 * Under Three in a Bed a `COMPLETE` seat's next three darts are its tiebreak.
 * @throws when `state.status` is not `IN_PROGRESS`, except under Three in a
 *   Bed; undo first to correct it.
 */
export function applyAroundTheClockDart(
  state: AroundTheClockSeatState,
  observation: DartObservation,
  rules: AroundTheClockRules = V1_RULES,
): AroundTheClockSeatState {
  return toClockSeat(
    applyTrackDart(toTrackSeat(state), observation, clockRules(rules)),
  );
}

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

/** Whether the match ends at the first seat to finish or go out. */
function endsAtFirstFinish(rules: AroundTheClockRules): boolean {
  return rules.lives !== undefined || rules.race === true;
}

/** Targets cleared so far: whole laps plus the position on the path. */
export function targetsCleared(
  rules: AroundTheClockRules,
  seat: Pick<AroundTheClockSeatState, "laps" | "targetIndex">,
): number {
  return seat.laps * rules.path.length + seat.targetIndex;
}

/** Whether every seat has closed the same number of visits, at least one each. */
function isRoundClosed(turns: readonly TurnFact[], seatCount: number): boolean {
  const last = turns.at(-1);
  return (
    last !== undefined &&
    last.completedAt !== null &&
    turns.length % seatCount === 0
  );
}

/** The match's outcome under the ending `rules` selects; a solo run reports its seat's own status. */
function clockOutcome(
  rules: AroundTheClockRules,
  seats: readonly AroundTheClockSeatState[],
  turns: readonly TurnFact[],
): MatchOutcome {
  const soloStatus = seats[0].status === "OUT" ? "COMPLETE" : seats[0].status;
  if (rules.bedRule !== undefined && seats.length > 1)
    return bedOutcome(seats, isRoundClosed(turns, seats.length));
  if (endsAtFirstFinish(rules))
    return livesOutcome(
      seats.map((seat) => ({
        sideKey: seat.sideKey,
        finished: seat.status === "COMPLETE",
        out: seat.status === "OUT",
      })),
      soloStatus,
    );
  return scoreCompareOutcome(
    seats.map((seat) => ({
      sideKey: seat.sideKey,
      completed: seat.status === "COMPLETE",
      metric: rules.sharedClock
        ? targetsCleared(rules, seat)
        : dartsThrownBy(seat.participantRef, turns),
    })),
    rules.sharedClock ? "HIGHEST" : "LOWEST",
    soloStatus,
  );
}

const OPEN_MATCH: MatchOutcome = {
  status: "IN_PROGRESS",
  winningSideKey: null,
};

/**
 * Three in a Bed between seats, decided on a full round only: a lone seat
 * that cleared the path wins; when all cleared in the same round, the most
 * tiebreak darts in one bed win and an equal count is a tie.
 */
function bedOutcome(
  seats: readonly AroundTheClockSeatState[],
  roundClosed: boolean,
): MatchOutcome {
  const cleared = seats.filter((seat) => seat.status === "COMPLETE");
  if (!roundClosed || cleared.length === 0) return OPEN_MATCH;
  if (cleared.length === 1)
    return { status: "COMPLETE", winningSideKey: cleared[0].sideKey };
  return scoreCompareOutcome(
    cleared.map((seat) => ({
      sideKey: seat.sideKey,
      completed: (seat.bed?.tiebreak ?? null) !== null,
      metric: seat.bed?.tiebreak ?? 0,
    })),
    "HIGHEST",
    "COMPLETE",
  );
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
  const own = turns.filter((turn) => turn.participantRef === participantRef);
  return (
    own.some((turn) => turn.completedAt !== null) &&
    own.every((turn) => turn.completedAt !== null)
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

/** The ruleset key a snapshot's shape names: a `variant` field is V5, else a `lives` field V3, else a `pathDirection` field V2. */
export function rulesetKeyOf(
  config: AroundTheClockEngineConfig,
): RulesetVersionKey {
  if ("variant" in config) return "AROUND_THE_CLOCK_V5";
  if ("lives" in config) return "AROUND_THE_CLOCK_V3";
  return "pathDirection" in config
    ? "AROUND_THE_CLOCK_V2"
    : "AROUND_THE_CLOCK_V1";
}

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
