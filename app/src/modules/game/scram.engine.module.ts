import { SCRAM_DEFAULTS } from "@lib/game/rulesets/default-settings";
import type { ScramEngineConfig, ScramV2Snapshot } from "@lib/types";
import { registerEngineFactory } from "./engine.registry";
import { NO_INTENT, endedRefusal } from "./turn-log.module";
import {
  dartGameEngineClass,
  dartGameEngineFactory,
  registerLaterVersions,
} from "./dart-engine-shell.module";
import { BULL_TARGET_NUMBER, boardScore } from "./board-progression.module";
import { BULL_RING_MARKS, NUMBER_RING_MARKS } from "./marks-close.module";
import { scoreCompareOutcome } from "./match-outcome.module";
import type { DartGameSpec } from "./interfaces";
import type {
  DartObservation,
  EngineFacts,
  ScramSeatState,
  ScramState,
  StageFact,
  TurnFact,
} from "./types";

/** A config's rules: V1 plays the defaults. */
const scramRulesOf = (config: ScramEngineConfig): ScramV2Snapshot => ({
  ...SCRAM_DEFAULTS,
  ...config,
});

/** The 21 targets every phase starts with (`scram.md` §Phase): 1–20 and the bull (25). */
export const SCRAM_TARGETS: readonly number[] = [
  ...Array.from({ length: 20 }, (_, index) => index + 1),
  BULL_TARGET_NUMBER,
];

/** The lowest target of the short board, 15–20 and the bull. */
const HIGH_TARGETS_FROM = 15;

const RING_MARKS = { ...NUMBER_RING_MARKS, ...BULL_RING_MARKS };

const DARTS_PER_VISIT = 3;
const GAME_ENDED = endedRefusal("game has ended");

/** A game's targets: all 21, or 15–20 and the bull. */
function scramTargets(config: ScramEngineConfig): readonly number[] {
  return scramRulesOf(config).targets === "ALL"
    ? SCRAM_TARGETS
    : SCRAM_TARGETS.filter((target) => target >= HIGH_TARGETS_FROM);
}

/** The target a dart lands on: its number 1–20 in any ring, 25 for either bull, null for a miss. */
export function scramTargetOf(
  dart: Pick<DartObservation, "hitTargetNumber" | "hitZoneKey">,
): number | null {
  if (dart.hitZoneKey === "MISS" || dart.hitTargetNumber === null) return null;
  return SCRAM_TARGETS.includes(dart.hitTargetNumber)
    ? dart.hitTargetNumber
    : null;
}

/** The targets still open, low to high, each with the marks on it. */
type OpenTargets = ReadonlyMap<number, number>;

const freshTargets = (config: ScramEngineConfig): OpenTargets =>
  new Map(scramTargets(config).map((target) => [target, 0]));

/**
 * The open targets after the Stopper's `dart`: its marks (single 1, double 2,
 * treble 3; outer bull 1, inner bull 2) go on the open target it lands on,
 * which leaves once it holds `marksToClose`. `IN_ORDER` takes marks on the
 * lowest open target only. Returns `open` itself when the dart did nothing.
 */
function stopDart(
  open: OpenTargets,
  dart: Pick<DartObservation, "hitTargetNumber" | "hitZoneKey">,
  { marksToClose, closingOrder }: ScramV2Snapshot,
): OpenTargets {
  const target = scramTargetOf(dart);
  if (target === null || !open.has(target)) return open;
  if (closingOrder === "IN_ORDER" && target !== [...open.keys()][0])
    return open;
  const marks = open.get(target)! + (RING_MARKS[dart.hitZoneKey] ?? 0);
  const next = new Map(open);
  if (marks >= marksToClose) next.delete(target);
  else next.set(target, marks);
  return next;
}

/** The `LEG` stage phase `phase` plays in. */
function legOf(phase: number): StageFact {
  return {
    clientKey: `leg-${phase}`,
    stageTypeKey: "LEG",
    parentClientKey: null,
    sequence: phase,
  };
}

type SeatTally = { total: number; best: number; stopDarts: number };

type Walk = {
  phase: 1 | 2;
  open: OpenTargets;
  done: boolean;
  phaseEndedOnLast: boolean;
  tallies: SeatTally[];
};

/** Applies one turn to the walk: the Stopper's darts mark and close targets, the Scorer's score on open ones. */
function walkTurn(
  walk: Walk,
  turn: TurnFact,
  refs: readonly string[],
  config: ScramEngineConfig,
): Walk {
  const rules = scramRulesOf(config);
  const stopper = walk.phase - 1;
  const seat = refs.indexOf(turn.participantRef);
  const tallies = walk.tallies.map((tally) => ({ ...tally }));
  let open = walk.open;
  let points = 0;
  for (const dart of turn.darts) {
    const target = scramTargetOf(dart);
    if (seat === stopper) {
      tallies[seat].stopDarts += 1;
      open = stopDart(open, dart, rules);
    } else if (target !== null && open.has(target)) {
      points += boardScore(dart.hitTargetNumber, dart.hitZoneKey);
    }
  }
  if (seat !== stopper) {
    tallies[seat].total += points;
    tallies[seat].best = Math.max(tallies[seat].best, points);
  }
  if (open.size > 0) return { ...walk, open, tallies, phaseEndedOnLast: false };
  if (walk.phase === 2)
    return { ...walk, open, tallies, done: true, phaseEndedOnLast: true };
  return {
    phase: 2,
    open: freshTargets(config),
    done: false,
    phaseEndedOnLast: true,
    tallies,
  };
}

/** Whose throw it is: the open visit's seat, the phase's Stopper after a phase ends, else the other seat. */
function activeRef(
  turns: readonly TurnFact[],
  walk: Walk,
  refs: readonly string[],
): string {
  const last = turns.at(-1);
  if (!last) return refs[0];
  if (walk.phaseEndedOnLast) return refs[walk.phase - 1];
  if (last.completedAt === null) return last.participantRef;
  return refs.find((ref) => ref !== last.participantRef) ?? refs[0];
}

/** The open visit's points (Scorer) and dart count; zero once it closed or the phase ended. */
function openVisit(turns: readonly TurnFact[], walk: Walk, before: Walk) {
  const last = turns.at(-1);
  if (!last || last.completedAt !== null || walk.phaseEndedOnLast)
    return { visitPoints: 0, dartsInVisit: 0 };
  const seat = before.tallies.findIndex((_, index) => index !== walk.phase - 1);
  return {
    visitPoints: walk.tallies[seat].total - before.tallies[seat].total,
    dartsInVisit: last.darts.length,
  };
}

function roleOf(walk: Walk, index: number): ScramSeatState["role"] {
  if (walk.done) return "DONE";
  return index === walk.phase - 1 ? "STOPPER" : "SCORER";
}

/**
 * Folds the fact log: phase 1 has seat 1 as Stopper, phase 2 swaps roles on
 * a fresh board. The Stopper marks the open target its dart lands on; the Scorer
 * scores a dart's board score on a target still open. A phase ends on the
 * dart that closes the last target; after phase 2 the higher Scorer total
 * wins, and equal totals are a `TIE`.
 */
export function foldScramState(
  facts: EngineFacts,
  config: ScramEngineConfig,
): ScramState {
  const refs = config.seats.map((seat) => seat.participantRef);
  const start: Walk = {
    phase: 1,
    open: freshTargets(config),
    done: false,
    phaseEndedOnLast: false,
    tallies: refs.map(() => ({ total: 0, best: 0, stopDarts: 0 })),
  };
  const before = facts.turns
    .slice(0, -1)
    .reduce((walk, turn) => walkTurn(walk, turn, refs, config), start);
  const last = facts.turns.at(-1);
  const walk = last ? walkTurn(before, last, refs, config) : before;
  const seats = config.seats.map((seat, index) => ({
    participantRef: seat.participantRef,
    sideKey: seat.sideKey,
    ...walk.tallies[index],
    role: roleOf(walk, index),
  }));
  const outcome = scoreCompareOutcome(
    seats.map((seat) => ({
      sideKey: seat.sideKey,
      metric: seat.total,
      completed: walk.done,
    })),
    "HIGHEST",
    "IN_PROGRESS",
  );
  return {
    activeParticipantRef: activeRef(facts.turns, walk, refs),
    status: outcome.status as ScramState["status"],
    winningSideKey: outcome.winningSideKey,
    phase: walk.phase,
    open: [...walk.open.keys()],
    marks: Object.fromEntries(walk.open),
    ...openVisit(facts.turns, walk, before),
    seats,
  };
}

/**
 * Which darts of the log's last visit counted: a Stopper dart that marked an
 * open target, or a Scorer dart that scored on one. Empty with no turns.
 */
export function scramVisitHits(
  facts: EngineFacts,
  config: ScramEngineConfig,
): boolean[] {
  const last = facts.turns.at(-1);
  if (!last) return [];
  const before = foldScramState(
    { stages: facts.stages, turns: facts.turns.slice(0, -1) },
    config,
  );
  const rules = scramRulesOf(config);
  let open: OpenTargets = new Map(
    before.open.map((target) => [target, before.marks[target]]),
  );
  const stopping =
    before.seats.find((seat) => seat.participantRef === last.participantRef)
      ?.role === "STOPPER";
  return last.darts.map((dart) => {
    if (!stopping) return open.has(scramTargetOf(dart) ?? 0);
    const after = stopDart(open, dart, rules);
    const counted = after !== open;
    open = after;
    return counted;
  });
}

/** Open while unstamped, short of three darts, the active seat's, in the current phase's leg, and still counting darts. */
function isScramVisitOpen(turn: TurnFact, state: ScramState): boolean {
  if (turn.completedAt !== null || turn.darts.length >= DARTS_PER_VISIT)
    return false;
  if (turn.participantRef !== state.activeParticipantRef) return false;
  return state.status === "IN_PROGRESS" && state.dartsInVisit > 0;
}

/** Scram's rules for the dart engine shell: one shared `LEG` per phase, no stored intent. */
const scramSpec: DartGameSpec<ScramEngineConfig, ScramState> = {
  rulesetVersionKey: "SCRAM_V1",
  rulesetVersionKeys: ["SCRAM_V2"],
  stageOwnership: "SHARED",
  fold: foldScramState,
  refusal: (state) => (state.status === "IN_PROGRESS" ? null : GAME_ENDED),
  intent: () => NO_INTENT,
  isVisitOpen: isScramVisitOpen,
  stageFor: (state) => legOf(state.phase),
};

/** Scram (Pattern 18), built by the dart engine shell. */
export class ScramEngine extends dartGameEngineClass(scramSpec) {}

export const scramEngineFactory = dartGameEngineFactory(scramSpec, ScramEngine);

registerEngineFactory(scramEngineFactory);
registerLaterVersions(scramSpec, ScramEngine);
