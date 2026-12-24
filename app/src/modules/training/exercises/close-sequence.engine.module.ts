import type {
  BoardTarget,
  CloseSequenceTrackExt,
  DartIntent,
  TrackSeat,
} from "@modules/types";
import type { TrackRules } from "@modules/interfaces";
import type { EmptyConfigData } from "@lib/types";
import { EmptyV1Config } from "@lib/training/exercises/rulesets/types";
import { isHitOn } from "@modules/game/board-progression.module";
import { doubleTargetIntent } from "@modules/game/turn-log.module";
import {
  advanceToEnd,
  closeAfter,
  noPoints,
  pathTarget,
} from "@modules/game/track-policies";
import { trackExercise } from "./track-exercise-spec.module";
import type { CloseSequenceState } from "./types";

const DARTS_PER_VISIT = 3;

/** Hits in one visit that close a target. */
export const HITS_TO_CLOSE = 2;

const TREBLE_20: BoardTarget = { kind: "TREBLE", number: 20 };

/** The targets between the T20s, in order. */
const STOPS: readonly BoardTarget[] = [
  { kind: "DOUBLE", number: 20 },
  { kind: "DOUBLE", number: 18 },
  { kind: "TREBLE", number: 19 },
  { kind: "DOUBLE", number: 16 },
  { kind: "TREBLE", number: 18 },
  { kind: "DOUBLE", number: 12 },
  { kind: "DOUBLE", number: 10 },
  { kind: "TREBLE", number: 17 },
  { kind: "DOUBLE", number: 8 },
  { kind: "BULL" },
];

/** Mikko's Megatrain's twenty targets: T20 before every stop, the bullseye last. */
export const CLOSE_SEQUENCE_PATH: readonly BoardTarget[] = STOPS.flatMap(
  (stop) => [TREBLE_20, stop],
);

type CloseSequenceSeat = TrackSeat<CloseSequenceTrackExt>;

/** Hits that count towards closing: the open visit's own, plus a carried burn dart. */
function closingHits({ hitsThisVisit, ext }: CloseSequenceSeat): number {
  return hitsThisVisit + (ext.carried ? 1 : 0);
}

const nextTarget = advanceToEnd<CloseSequenceTrackExt>(
  CLOSE_SEQUENCE_PATH.length - 1,
);

/**
 * Visit-close policy: two closing hits move the run to the next target or
 * finish it. Otherwise the target stays, and a hit with the visit's last dart
 * is carried into the next visit.
 */
function onVisitClose(seat: CloseSequenceSeat): CloseSequenceSeat {
  const closed = closingHits(seat) >= HITS_TO_CLOSE;
  const carried = !closed && seat.ext.lastDartHit;
  const settled = { ...seat, ext: { ...seat.ext, carried } };
  return closed ? nextTarget(settled) : settled;
}

/**
 * Mikko's Megatrain's Track rules: a visit is three darts at one target,
 * also after it closed. A carried hit lives until the next visit's first
 * dart: a miss there drops it.
 */
function closeSequenceRules(): TrackRules<CloseSequenceTrackExt> {
  return {
    doneMessage: "A finished Mikko's Megatrain takes no more darts.",
    target: pathTarget(CLOSE_SEQUENCE_PATH),
    hit: isHitOn,
    points: noPoints,
    onDart: (seat, { hit }) => ({
      ...seat,
      ext: {
        hits: seat.ext.hits + (hit ? 1 : 0),
        lastDartHit: hit,
        carried: seat.ext.carried && (seat.dartsThisVisit > 1 || hit),
      },
    }),
    visitOpen: closeAfter(DARTS_PER_VISIT),
    onVisitClose,
  };
}

/** The bed a target is aimed at: a treble's own, a double's or the inner bull. */
function targetIntent(target: BoardTarget): DartIntent {
  return target.kind === "TREBLE"
    ? { intendedTargetNumber: target.number, intendedZoneKey: "TREBLE" }
    : doubleTargetIntent(target);
}

const run = trackExercise<
  EmptyConfigData,
  CloseSequenceTrackExt,
  CloseSequenceState
>({
  exerciseRulesetVersionKey: "CLOSE_SEQUENCE_V1",
  parse: (config) => EmptyV1Config.parse(config),
  rules: closeSequenceRules,
  initialExt: () => ({ hits: 0, carried: false, lastDartHit: false }),
  project(seat, _config, expired, facts) {
    const finished = seat.status === "DONE";
    return {
      currentTarget: CLOSE_SEQUENCE_PATH[seat.targetIndex],
      targetIndex: seat.targetIndex,
      targetHits: Math.min(closingHits(seat), HITS_TO_CLOSE),
      closed: seat.targetIndex + (finished ? 1 : 0),
      hits: seat.ext.hits,
      finishes: finished ? 1 : 0,
      dartsThrown: facts.turns.flatMap((turn) => turn.darts).length,
      status: expired || finished ? "COMPLETE" : "IN_PROGRESS",
    };
  },
  ends: (state) => state.finishes === 1,
  intent: (state) => targetIntent(state.currentTarget),
});

/**
 * Close Sequence ("Mikko's Megatrain"): twenty targets in a fixed order, T20
 * before every other one; two hits in a visit close a target, and a hit with
 * the last dart may be completed by the next visit's first
 * (`docs/game-rules/training/exercises/mikkos-megatrain.md`), on the Track
 * kernel and the exercise shell.
 */
export class CloseSequenceEngine extends run.Engine {}

/** `foldCloseSequenceState` derives the state from a fact log alone, as the engine does. */
export const {
  factory: closeSequenceEngineFactory,
  fold: foldCloseSequenceState,
} = run.register(CloseSequenceEngine);
