import { V1_RULES } from "./around-the-clock-rules.module";
import { isHitOn } from "./board-progression.module";
import { applyTrackDart } from "./track-kernel.module";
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
import { endedRefusal } from "./turn-log.module";
import type { TrackRules } from "./interfaces";
import type {
  AroundTheClockLivesExt,
  AroundTheClockRules,
  AroundTheClockSeatState,
  ClockTarget,
  DartObservation,
  TrackSeat,
} from "./types";

/** Index of Three in a Bed's bull, thrown at only in a tiebreak. */
const BED_TIEBREAK_INDEX = 20;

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

export const SESSION_ENDED = endedRefusal("session has ended");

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
export function clockRules(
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
export function toClockSeat(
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
