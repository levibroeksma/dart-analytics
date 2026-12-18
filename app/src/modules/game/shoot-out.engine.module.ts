import type { Seated, ShootOutSnapshot } from "@lib/types";
import { registerEngineFactory } from "./engine.registry";
import { NO_INTENT, endedRefusal } from "./turn-log.module";
import {
  dartGameEngineClass,
  dartGameEngineFactory,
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

/** The numbers open at the start (`shoot-out.md` §Config & presets): 1–20, the bull out. */
export const SHOOT_OUT_NUMBERS = 20;

const DARTS_PER_VISIT = 3;

const GAME_ENDED = endedRefusal("game has ended");

/** Whether a dart is a hit: it landed in any ring of a number 1–20 still open. */
export function isShootOutHit(
  dart: Pick<DartFact, "hitTargetNumber" | "hitZoneKey">,
  closed: ReadonlySet<number>,
): boolean {
  const number = dart.hitTargetNumber;
  return (
    number !== null &&
    number >= 1 &&
    number <= SHOOT_OUT_NUMBERS &&
    dart.hitZoneKey !== "MISS" &&
    !closed.has(number)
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

/** The hits among `darts` against the numbers closed before them, closing each in `closed` as it lands. */
function closeHits(darts: readonly DartFact[], closed: Set<number>): number[] {
  const hits: number[] = [];
  for (const dart of darts) {
    if (closed.size === SHOOT_OUT_NUMBERS) break;
    if (!isShootOutHit(dart, closed)) continue;
    closed.add(dart.hitTargetNumber!);
    hits.push(dart.hitTargetNumber!);
  }
  return hits;
}

/** Whether each dart of the last turn was a hit, against the numbers the turns before it closed. */
export function lastVisitHits(turns: readonly TurnFact[]): boolean[] {
  const closed = new Set<number>();
  for (const turn of turns.slice(0, -1)) closeHits(turn.darts, closed);
  return (turns.at(-1)?.darts ?? []).map((dart) => {
    const hit = isShootOutHit(dart, closed);
    if (hit) closed.add(dart.hitTargetNumber!);
    return hit;
  });
}

/**
 * Steps one turn through its seat's Visit points kernel against the shared
 * closed set: the visit scores its hits times the open count when it
 * started, and the dart that closes the last number closes the visit.
 * Returns that multiplier.
 */
function walkTurn(
  tally: ShootOutTally,
  turn: TurnFact,
  closed: Set<number>,
): number {
  const multiplier = SHOOT_OUT_NUMBERS - closed.size;
  const hits = closeHits(turn.darts, closed);
  const lastDart =
    closed.size === SHOOT_OUT_NUMBERS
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
  seat: Seated<ShootOutSnapshot>["seats"][number],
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
 * every turn in write order against the numbers still open. The game ends
 * when the last number closes; the highest total wins and equal highest
 * totals are a `TIE`.
 */
export function foldShootOutState(
  facts: EngineFacts,
  config: Seated<ShootOutSnapshot>,
): ShootOutState {
  const tallies = new Map(
    config.seats.map((seat) => [seat.participantRef, freshTally()]),
  );
  const closed = new Set<number>();
  let lastMultiplier = SHOOT_OUT_NUMBERS;
  for (const turn of facts.turns) {
    const tally = tallies.get(turn.participantRef);
    if (tally) lastMultiplier = walkTurn(tally, turn, closed);
  }
  const seats = config.seats.map((seat) =>
    shootOutSeat(seat, tallies.get(seat.participantRef)!),
  );
  const done = closed.size === SHOOT_OUT_NUMBERS;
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
    open: openNumbers(closed),
    multiplier: inVisit ? lastMultiplier : SHOOT_OUT_NUMBERS - closed.size,
    seats,
  };
}

/** The numbers 1–20 not in `closed`, ascending. */
function openNumbers(closed: ReadonlySet<number>): number[] {
  return Array.from(
    { length: SHOOT_OUT_NUMBERS },
    (_, index) => index + 1,
  ).filter((number) => !closed.has(number));
}

/**
 * Shoot Out's rules for the dart engine shell over one `SHARED` stage
 * (`shoot-out.md`): three darts a visit, closed early by the dart that
 * closes the last number.
 */
const shootOutSpec: DartGameSpec<Seated<ShootOutSnapshot>, ShootOutState> = {
  rulesetVersionKey: "SHOOT_OUT_V1",
  stageOwnership: "SHARED",
  fold: foldShootOutState,
  refusal: (state) => (state.status === "IN_PROGRESS" ? null : GAME_ENDED),
  intent: () => NO_INTENT,
  isVisitOpen: visitRaceVisitOpen(DARTS_PER_VISIT),
  wouldComplete: (state, observation) =>
    state.status === "IN_PROGRESS" &&
    state.open.length === 1 &&
    observation.hitZoneKey !== "MISS" &&
    observation.hitTargetNumber === state.open[0],
};

/** Shoot Out engine (Pattern 18), built by the dart engine shell on the Visit points kernel. */
export class ShootOutEngine extends dartGameEngineClass(shootOutSpec) {}

export const shootOutEngineFactory = dartGameEngineFactory(
  shootOutSpec,
  ShootOutEngine,
);

registerEngineFactory(shootOutEngineFactory);
