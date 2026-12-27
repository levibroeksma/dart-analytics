import type { GoldHuntEngineConfig } from "@lib/types";
import {
  dartGameEngineClass,
  dartGameEngineFactory,
  registerLaterVersions,
} from "./dart-engine-shell.module";
import { registerEngineFactory } from "./engine.registry";
import { foldEachSeat } from "./seat-state.module";
import {
  extraRoundsOutcome,
  foldVisitPoints,
  roundsOutcome,
  roundsVisitSpec,
} from "./visit-points-kernel.module";
import type { DartGameSpec } from "./interfaces";
import type {
  DartFact,
  EngineFacts,
  GoldHuntSeatState,
  GoldHuntState,
  TurnFact,
} from "./types";

/** The running score that earns gold when landed on exactly. */
export const GOLD_HUNT_TARGET = 181;

/** Gold earned on each exact 181. */
const GOLD_HUNT_GOLD = 3;

const DARTS_PER_VISIT = 3;

/** A run of darts walked from a running score: where it ends, the gold earned and the wraps. */
type GoldHuntWalk = { running: number; gold: number; wraps: number };

/**
 * Walks darts in throwing order from `running` (`gold-hunt.md`): each dart
 * adds its board score; exactly 181 earns 3 gold and resets to 0; past 181
 * the score wraps to the total minus 181, with no gold. There is no bust.
 */
export function walkGoldHuntDarts(
  running: number,
  darts: readonly Pick<DartFact, "score">[],
): GoldHuntWalk {
  const walk = { running, gold: 0, wraps: 0 };
  for (const dart of darts) {
    const total = walk.running + dart.score;
    if (total === GOLD_HUNT_TARGET) {
      walk.gold += GOLD_HUNT_GOLD;
      walk.running = 0;
    } else if (total > GOLD_HUNT_TARGET) {
      walk.wraps += 1;
      walk.running = total - GOLD_HUNT_TARGET;
    } else {
      walk.running = total;
    }
  }
  return walk;
}

/**
 * One seat's turns through the Visit points kernel: a visit's points are
 * the gold its darts earn from the running score left by the visits before
 * it. Gold, the running score and the wraps are walked over every dart, the
 * open visit's included.
 */
function foldGoldHuntSeat(
  turns: readonly TurnFact[],
): Omit<GoldHuntSeatState, "participantRef" | "sideKey"> {
  const goldOf = (darts: readonly DartFact[], visitIndex: number) =>
    walkGoldHuntDarts(
      walkGoldHuntDarts(
        0,
        turns.slice(0, visitIndex).flatMap((turn) => turn.darts),
      ).running,
      darts,
    ).gold;
  const kernel = foldVisitPoints(turns, {
    dartsPerVisit: DARTS_PER_VISIT,
    visitPoints: goldOf,
  });
  const live = walkGoldHuntDarts(
    0,
    turns.flatMap((turn) => turn.darts),
  );
  return {
    ...live,
    visitGold: turns
      .slice(0, kernel.visits)
      .map((turn, index) => goldOf(turn.darts, index)),
    hits: kernel.scoringVisits,
    visits: kernel.visits,
    dartsInVisit: kernel.dartsInVisit,
  };
}

/**
 * What one closed visit did to its thrower, from the seat before and after:
 * `Gold` when it landed on 181, `Wrap` when it overshot, else `0`.
 */
export function goldHuntVisitResult(
  prior: GoldHuntSeatState,
  seat: GoldHuntSeatState,
): string {
  if (seat.gold > prior.gold) return "Gold";
  if (seat.wraps > prior.wraps) return "Wrap";
  return "0";
}

/** Whether equal most gold is played off in extra rounds (V2) instead of drawn. */
const playsExtraRounds = (config: GoldHuntEngineConfig): boolean =>
  "equalGold" in config && config.equalGold === "EXTRA_ROUND";

/**
 * Folds the whole fact log into Gold Hunt's state: each seat's own turns,
 * independent of the others. The game ends when every seat has thrown
 * `rounds` visits; the most gold wins and equal most gold is a `TIE`, or is
 * played off in extra rounds until one seat earns the most in a round.
 */
export function foldGoldHuntState(
  facts: EngineFacts,
  config: GoldHuntEngineConfig,
): GoldHuntState {
  const seats = foldEachSeat<GoldHuntSeatState>(
    facts,
    config.seats,
    foldGoldHuntSeat,
  );
  const outcome = playsExtraRounds(config)
    ? extraRoundsOutcome(
        seats,
        facts,
        config.seats,
        config.rounds,
        (seat) => seat.visitGold,
      )
    : roundsOutcome(
        seats,
        facts,
        config.seats,
        config.rounds,
        (seat) => seat.gold,
      );
  return { ...outcome, seats };
}

/**
 * Gold Hunt's rules for the dart engine shell, one `PER_SEAT` stage per
 * seat (`gold-hunt.md`): three darts a visit, always all three.
 */
const goldHuntSpec: DartGameSpec<GoldHuntEngineConfig, GoldHuntState> = {
  rulesetVersionKey: "GOLD_HUNT_V1",
  rulesetVersionKeys: ["GOLD_HUNT_V2"],
  stageOwnership: "PER_SEAT",
  fold: foldGoldHuntState,
  ...roundsVisitSpec<GoldHuntEngineConfig, GoldHuntState>(DARTS_PER_VISIT),
};

/** Gold Hunt engine (Pattern 18), built by the dart engine shell on the Visit points kernel. */
export class GoldHuntEngine extends dartGameEngineClass(goldHuntSpec) {}

export const goldHuntEngineFactory = dartGameEngineFactory(
  goldHuntSpec,
  GoldHuntEngine,
);

registerEngineFactory(goldHuntEngineFactory);
registerLaterVersions(goldHuntSpec, GoldHuntEngine);
