import { SHOOT_OUT_DEFAULTS } from "@lib/game/rulesets/default-settings";
import type { ShootOutEngineConfig, ShootOutV2Snapshot } from "@lib/types";
import { registerEngineFactory } from "./engine.registry";
import { BULL_TARGET_NUMBER } from "./board-progression.module";
import { NO_INTENT, endedRefusal } from "./turn-log.module";
import {
  dartGameEngineClass,
  dartGameEngineFactory,
  registerLaterVersions,
} from "./dart-engine-shell.module";
import {
  applyVisitPointsTurn,
  foldVisitPoints,
  visitRaceVisitOpen,
} from "./visit-points-kernel.module";
import { activeSeat } from "./seat-rota.module";
import { scoreCompareOutcome } from "./match-outcome.module";
import type { DartGameSpec } from "./interfaces";
import type {
  DartFact,
  EngineFacts,
  ShootOutSeatState,
  ShootOutState,
  TurnFact,
  VisitPointsSeat,
} from "./types";

/** A config's rules: V1 plays the defaults. */
export const shootOutRulesOf = (
  config: ShootOutEngineConfig,
): ShootOutV2Snapshot => ({ ...SHOOT_OUT_DEFAULTS, ...config });

/** The targets open at the start (`shoot-out.md` §Config & presets): 1–20, and the bull (25) when it is in play. */
function shootOutTargets(config: ShootOutEngineConfig): number[] {
  const numbers = Array.from({ length: 20 }, (_, index) => index + 1);
  return shootOutRulesOf(config).bull
    ? [...numbers, BULL_TARGET_NUMBER]
    : numbers;
}

const DARTS_PER_VISIT = 3;

const GAME_ENDED = endedRefusal("game has ended");

/** Whether a dart is a hit: it landed in any ring of a target still in `open`. */
export function isShootOutHit(
  dart: Pick<DartFact, "hitTargetNumber" | "hitZoneKey">,
  open: ReadonlySet<number>,
): boolean {
  return (
    dart.hitTargetNumber !== null &&
    dart.hitZoneKey !== "MISS" &&
    open.has(dart.hitTargetNumber)
  );
}

type ShootOutTally = {
  kernel: VisitPointsSeat;
  visitScores: number[];
  closed: number[];
  openPoints: number;
};

const freshTally = (): ShootOutTally => ({
  kernel: foldVisitPoints([], {
    dartsPerVisit: DARTS_PER_VISIT,
    points: () => 0,
  }),
  visitScores: [],
  closed: [],
  openPoints: 0,
});

/** The hits among `darts`, each taking its target out of `open` as it lands. */
function closeHits(darts: readonly DartFact[], open: Set<number>): number[] {
  const hits: number[] = [];
  for (const dart of darts) {
    if (!isShootOutHit(dart, open)) continue;
    open.delete(dart.hitTargetNumber!);
    hits.push(dart.hitTargetNumber!);
  }
  return hits;
}

/** Whether each dart of the last turn was a hit, against the targets the turns before it left open. */
export function lastVisitHits(
  turns: readonly TurnFact[],
  config: ShootOutEngineConfig,
): boolean[] {
  const open = new Set(shootOutTargets(config));
  for (const turn of turns.slice(0, -1)) closeHits(turn.darts, open);
  return (turns.at(-1)?.darts ?? []).map(
    (dart) => closeHits([dart], open).length > 0,
  );
}

/**
 * Steps one turn through its seat's Visit points kernel against the shared
 * open targets: the visit scores its hits times the open count when it
 * started, and the dart that closes the last target closes the visit.
 * Returns that multiplier.
 */
function walkTurn(
  tally: ShootOutTally,
  turn: TurnFact,
  open: Set<number>,
): number {
  const multiplier = open.size;
  const hits = closeHits(turn.darts, open);
  const lastDart =
    open.size === 0
      ? turn.darts.findIndex((dart) => dart.hitTargetNumber === hits.at(-1)) + 1
      : DARTS_PER_VISIT;
  const points = hits.length * multiplier;
  const before = tally.kernel.visits;
  tally.kernel = applyVisitPointsTurn(tally.kernel, turn, {
    dartsPerVisit: lastDart,
    visitPoints: () => points,
  });
  tally.closed.push(...hits);
  const booked = tally.kernel.visits > before;
  tally.openPoints = booked ? 0 : points;
  if (booked) tally.visitScores.push(points);
  return multiplier;
}

function shootOutSeat(
  seat: ShootOutEngineConfig["seats"][number],
  tally: ShootOutTally,
): ShootOutSeatState {
  return {
    participantRef: seat.participantRef,
    sideKey: seat.sideKey,
    total: tally.kernel.points,
    visits: tally.kernel.visits,
    visitScores: tally.visitScores,
    best: Math.max(0, ...tally.visitScores),
    closed: tally.closed,
    openPoints: tally.openPoints,
    dartsInVisit: tally.kernel.dartsInVisit,
  };
}

/**
 * Folds the whole fact log into Shoot Out's state on one `SHARED` stage:
 * every turn in write order against the targets still open. The game ends
 * when the last target closes; the highest total wins and equal highest
 * totals are a `TIE`.
 */
export function foldShootOutState(
  facts: EngineFacts,
  config: ShootOutEngineConfig,
): ShootOutState {
  const tallies = new Map(
    config.seats.map((seat) => [seat.participantRef, freshTally()]),
  );
  const open = new Set(shootOutTargets(config));
  let lastMultiplier = open.size;
  for (const turn of facts.turns) {
    const tally = tallies.get(turn.participantRef);
    if (tally) lastMultiplier = walkTurn(tally, turn, open);
  }
  const seats = config.seats.map((seat) =>
    shootOutSeat(seat, tallies.get(seat.participantRef)!),
  );
  const done = open.size === 0;
  const outcome = scoreCompareOutcome(
    seats.map((seat) => ({
      sideKey: seat.sideKey,
      completed: done,
      metric: seat.total,
    })),
    "HIGHEST",
    "IN_PROGRESS",
  );
  const active = activeSeat(facts, config.seats, "SHARED").participantRef;
  const inVisit = seats.some((seat) => seat.dartsInVisit > 0);
  return {
    activeParticipantRef: active,
    status: outcome.status,
    winningSideKey: outcome.winningSideKey,
    open: [...open],
    multiplier: inVisit ? lastMultiplier : open.size,
    seats,
  };
}

/**
 * Shoot Out's rules for the dart engine shell over one `SHARED` stage
 * (`shoot-out.md`): three darts a visit, closed early by the dart that
 * closes the last target.
 */
const shootOutSpec: DartGameSpec<ShootOutEngineConfig, ShootOutState> = {
  rulesetVersionKey: "SHOOT_OUT_V1",
  rulesetVersionKeys: ["SHOOT_OUT_V2"],
  stageOwnership: "SHARED",
  fold: foldShootOutState,
  refusal: (state) => (state.status === "IN_PROGRESS" ? null : GAME_ENDED),
  intent: () => NO_INTENT,
  isVisitOpen: visitRaceVisitOpen(DARTS_PER_VISIT),
};

/** Shoot Out engine (Pattern 18), built by the dart engine shell on the Visit points kernel. */
export class ShootOutEngine extends dartGameEngineClass(shootOutSpec) {}

export const shootOutEngineFactory = dartGameEngineFactory(
  shootOutSpec,
  ShootOutEngine,
);

registerEngineFactory(shootOutEngineFactory);
registerLaterVersions(shootOutSpec, ShootOutEngine);
