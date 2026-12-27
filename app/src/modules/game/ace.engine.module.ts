import type { AceEngineConfig } from "@lib/types";
import { registerEngineFactory } from "./engine.registry";
import { NO_INTENT } from "./turn-log.module";
import { BULL_TARGET_NUMBER } from "./board-progression.module";
import {
  dartGameEngineClass,
  dartGameEngineFactory,
  registerLaterVersions,
} from "./dart-engine-shell.module";
import {
  extraRoundsOutcome,
  foldVisitPoints,
  roundsOutcome,
  roundsVisitSpec,
} from "./visit-points-kernel.module";
import { seededPoolDraw } from "./checkout-policies";
import type { DartGameSpec, VisitPointsRules } from "./interfaces";
import type {
  AceSeatState,
  AceState,
  DartFact,
  DartZoneKey,
  EngineFacts,
  TurnFact,
} from "./types";

const DARTS_PER_VISIT = 3;

/** Every round's target comes from 1-20 and the bull (25), repeats allowed. */
export const ACE_TARGET_POOL: readonly number[] = [
  ...Array.from({ length: 20 }, (_, index) => index + 1),
  BULL_TARGET_NUMBER,
];

const RING_POINTS: Partial<Record<DartZoneKey, number>> = {
  SINGLE: 1,
  INNER_SINGLE: 1,
  OUTER_SINGLE: 1,
  DOUBLE: 2,
  TREBLE: 3,
};

/**
 * The target (a number, or 25 for the bull) every seat throws at in `round`
 * (zero-based). Keyed by `(drawSeed, round)` alone, so undo and replay
 * redraw it exactly.
 */
export function aceTargetFor(drawSeed: number, round: number): number {
  return seededPoolDraw(drawSeed, ACE_TARGET_POOL, round);
}

/**
 * What one dart earns against `target`: a single 1, a double 2, a treble 3
 * on a number; outer bull 4, inner bull 6 on the bull; anything else 0.
 */
export function aceDartPoints(
  target: number,
  dart: Pick<DartFact, "hitTargetNumber" | "hitZoneKey">,
): number {
  if (target === BULL_TARGET_NUMBER) {
    if (dart.hitZoneKey === "OUTER_BULL") return 4;
    return dart.hitZoneKey === "INNER_BULL" ? 6 : 0;
  }
  return dart.hitTargetNumber === target
    ? (RING_POINTS[dart.hitZoneKey] ?? 0)
    : 0;
}

function visitAcePoints(
  darts: readonly DartFact[],
  drawSeed: number,
  round: number,
): number {
  const target = aceTargetFor(drawSeed, round);
  return darts.reduce((sum, dart) => sum + aceDartPoints(target, dart), 0);
}

/** Whether equal highest totals throw extra rounds (V2) instead of sharing the win. */
const playsExtraRounds = (config: AceEngineConfig): boolean =>
  "equalTotals" in config && config.equalTotals === "EXTRA_ROUND";

/** Ace as Visit points rules: a visit earns the sum of its darts' Ace points on the round's target. */
function aceRules(drawSeed: number): VisitPointsRules {
  return {
    dartsPerVisit: DARTS_PER_VISIT,
    visitPoints: (darts, round) => visitAcePoints(darts, drawSeed, round),
  };
}

function seatTurns(
  facts: EngineFacts,
  participantRef: string,
): readonly TurnFact[] {
  return facts.turns.filter((turn) => turn.participantRef === participantRef);
}

/**
 * Folds the whole fact log into Ace's state: each seat's turns through the
 * Visit points kernel with the round's target. The game ends when every seat
 * has thrown `rounds` visits; the highest total wins and equal highest
 * totals share it (`TIE`), or throw an extra round each, at a new target,
 * until one is best.
 */
export function foldAceState(
  facts: EngineFacts,
  config: AceEngineConfig,
): AceState {
  const rules = aceRules(config.drawSeed);
  const seats: AceSeatState[] = config.seats.map((seat) => {
    const turns = seatTurns(facts, seat.participantRef);
    const kernel = foldVisitPoints(turns, rules);
    const open = kernel.dartsInVisit > 0 ? turns.at(-1)! : null;
    return {
      participantRef: seat.participantRef,
      sideKey: seat.sideKey,
      total: kernel.points,
      roundPoints: aceRoundScores(facts, config, seat.participantRef).map(
        (round) => round.points,
      ),
      visits: kernel.visits,
      scoringVisits: kernel.scoringVisits,
      openPoints: open
        ? visitAcePoints(open.darts, config.drawSeed, kernel.visits)
        : 0,
      dartsInVisit: kernel.dartsInVisit,
    };
  });
  const outcome = playsExtraRounds(config)
    ? extraRoundsOutcome(
        seats,
        facts,
        config.seats,
        config.rounds,
        (seat) => seat.roundPoints,
      )
    : roundsOutcome(
        seats,
        facts,
        config.seats,
        config.rounds,
        (seat) => seat.total,
      );
  const activeVisits = seats.find(
    (seat) => seat.participantRef === outcome.activeParticipantRef,
  )!.visits;
  return {
    ...outcome,
    target:
      outcome.status === "IN_PROGRESS"
        ? aceTargetFor(config.drawSeed, activeVisits)
        : null,
    seats,
  };
}

/**
 * One seat's closed rounds, each with its target and the Ace points it
 * scored (`round` is 1-based): what the result lists beside each target.
 */
export function aceRoundScores(
  facts: EngineFacts,
  config: AceEngineConfig,
  participantRef: string,
): { round: number; target: number; points: number }[] {
  return seatTurns(facts, participantRef)
    .filter((turn) => turn.darts.length === DARTS_PER_VISIT)
    .map((turn, index) => ({
      round: index + 1,
      target: aceTargetFor(config.drawSeed, index),
      points: visitAcePoints(turn.darts, config.drawSeed, index),
    }));
}

/**
 * Ace's rules for the dart engine shell, one `PER_SEAT` stage per seat
 * (`ace.md`): three darts a visit, no early close.
 */
const aceSpec: DartGameSpec<AceEngineConfig, AceState> = {
  rulesetVersionKey: "ACE_V1",
  rulesetVersionKeys: ["ACE_V2"],
  stageOwnership: "PER_SEAT",
  fold: foldAceState,
  intent: () => NO_INTENT,
  ...roundsVisitSpec<AceEngineConfig, AceState>(DARTS_PER_VISIT),
};

/** Ace engine (Pattern 18), built by the dart engine shell on the Visit points kernel. */
export class AceEngine extends dartGameEngineClass(aceSpec) {}

export const aceEngineFactory = dartGameEngineFactory(aceSpec, AceEngine);

registerEngineFactory(aceEngineFactory);
registerLaterVersions(aceSpec, AceEngine);
