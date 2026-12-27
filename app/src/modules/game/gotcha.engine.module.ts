import { GOTCHA_DEFAULTS } from "@lib/game/rulesets/default-settings";
import type {
  GotchaEngineConfig,
  GotchaV2Snapshot,
  SeatFact,
} from "@lib/types";
import { registerEngineFactory } from "./engine.registry";
import { endedRefusal } from "./turn-log.module";
import {
  dartGameEngineClass,
  dartGameEngineFactory,
  registerLaterVersions,
} from "./dart-engine-shell.module";
import {
  applyVisitPointsTurn,
  keypadVisitInput,
  targetRaceOutcome,
  foldVisitPoints,
  visitRaceVisitOpen,
} from "./visit-points-kernel.module";
import type { DartGameSpec, VisitPointsRules } from "./interfaces";
import type {
  DartFact,
  EngineFacts,
  GotchaSeatState,
  GotchaState,
  TurnFact,
  VisitPointsSeat,
} from "./types";

/** A config's rules: V1 plays the defaults. */
export const gotchaRulesOf = (
  config: GotchaEngineConfig,
): GotchaV2Snapshot => ({
  ...GOTCHA_DEFAULTS,
  ...config,
});

/** The highest total one three-dart visit can score. */
const GOTCHA_MAX_VISIT = 180;

export const GOTCHA_DARTS_PER_VISIT = 3;

const GAME_ENDED = endedRefusal("game has ended");

/** Whether a visit's last scoring dart is a double or the inner bull; a keypad total carries no darts and is taken on the player's word. */
function finishesOnDouble(darts: readonly DartFact[]): boolean {
  const last = darts.findLast((dart) => dart.score > 0);
  return (
    darts.length === 0 ||
    last?.hitZoneKey === "DOUBLE" ||
    last?.hitZoneKey === "INNER_BULL"
  );
}

/**
 * Gotcha as Visit points rules (`gotcha.md`): a visit scores its total and
 * passing the target busts. With a double finish, landing on the target
 * without one busts too, and so does leaving 1, which no double takes out.
 */
function visitRules({ target, finish }: GotchaV2Snapshot): VisitPointsRules {
  return {
    dartsPerVisit: GOTCHA_DARTS_PER_VISIT,
    goal: target,
    points: (total) => total,
    busts: (reached, darts) =>
      finish === "DOUBLE" &&
      (reached === target - 1 ||
        (reached === target && !finishesOnDouble(darts))),
  };
}

type GotchaTally = {
  kernel: VisitPointsSeat;
  killsMade: number;
  killsSuffered: number;
  /** Turns this seat still misses for its kills. */
  skips: number;
};

/**
 * One turn on the whole table: the thrower's seat through the kernel; when
 * the turn closes a visit that moved the thrower to a new total, every
 * opponent on that same total is killed: back to 0, or out of a turn.
 */
function applyGotchaTurn(
  tallies: Map<string, GotchaTally>,
  turn: TurnFact,
  visit: VisitPointsRules,
  kill: GotchaV2Snapshot["kill"],
): void {
  const thrower = tallies.get(turn.participantRef);
  if (!thrower) return;
  const before = thrower.kernel;
  const after = applyVisitPointsTurn(before, turn, visit);
  thrower.kernel = after;
  if (after.points === before.points) return;
  for (const [ref, tally] of tallies) {
    if (ref === turn.participantRef || tally.kernel.points !== after.points)
      continue;
    if (kill === "RESET") tally.kernel = { ...tally.kernel, points: 0 };
    else tally.skips += 1;
    tally.killsSuffered += 1;
    thrower.killsMade += 1;
  }
}

/** The seat after `thrower` in seat order that misses no turn; a seat passed over has served one of its skips. */
function nextThrower(
  tallies: Map<string, GotchaTally>,
  seats: readonly SeatFact[],
  thrower: string,
): string {
  let index = seats.findIndex((seat) => seat.participantRef === thrower);
  for (;;) {
    index = (index + 1) % seats.length;
    const { participantRef } = seats[index];
    const tally = tallies.get(participantRef)!;
    if (tally.skips === 0) return participantRef;
    tally.skips -= 1;
  }
}

/**
 * Folds the whole fact log into Gotcha's state: every turn in write order,
 * each through the Visit points kernel for its own seat, then the kill rule
 * across the table. The first seat on exactly the target wins at once.
 */
export function foldGotchaState(
  facts: EngineFacts,
  config: GotchaEngineConfig,
): GotchaState {
  const rules = gotchaRulesOf(config);
  const visit = visitRules(rules);
  const tallies = new Map<string, GotchaTally>(
    config.seats.map((seat) => [
      seat.participantRef,
      {
        kernel: foldVisitPoints([], visit),
        killsMade: 0,
        killsSuffered: 0,
        skips: 0,
      },
    ]),
  );
  let thrower = config.seats[0].participantRef;
  for (const turn of facts.turns) {
    applyGotchaTurn(tallies, turn, visit, rules.kill);
    thrower =
      turn.completedAt === null
        ? turn.participantRef
        : nextThrower(tallies, config.seats, turn.participantRef);
  }
  const seats: GotchaSeatState[] = config.seats.map((seat) => {
    const { kernel, killsMade, killsSuffered } = tallies.get(
      seat.participantRef,
    )!;
    return {
      participantRef: seat.participantRef,
      sideKey: seat.sideKey,
      total: kernel.points,
      visits: kernel.visits,
      dartsThrown: kernel.dartsThrown,
      busts: kernel.busts,
      killsMade,
      killsSuffered,
      openTotal: kernel.openTotal,
      dartsInVisit: kernel.dartsInVisit,
    };
  });
  const outcome = targetRaceOutcome(seats, rules.target, facts, config.seats);
  return outcome.status === "COMPLETE"
    ? outcome
    : { ...outcome, activeParticipantRef: thrower };
}

/**
 * What one closed visit did to its thrower, from the seat before and after:
 * `Bust`, `Kill` (`Kill ×2`), the points it booked (`+60`) or `0`.
 */
export function gotchaVisitResult(
  prior: GotchaSeatState,
  seat: GotchaSeatState,
): string {
  if (seat.busts > prior.busts) return "Bust";
  const kills = seat.killsMade - prior.killsMade;
  if (kills > 1) return `Kill ×${kills}`;
  if (kills === 1) return "Kill";
  const booked = seat.total - prior.total;
  return booked > 0 ? `+${booked}` : "0";
}

/**
 * Gotcha's rules for the dart engine shell over one `SHARED` stage
 * (`gotcha.md`): a visit is three board darts or one keypad total, judged on
 * its total; the visit that lands on exactly the target ends the game.
 */
const gotchaSpec: DartGameSpec<GotchaEngineConfig, GotchaState, number> = {
  rulesetVersionKey: "GOTCHA_V1",
  rulesetVersionKeys: ["GOTCHA_V2"],
  stageOwnership: "SHARED",
  fold: foldGotchaState,
  refusal: (state) => (state.status === "IN_PROGRESS" ? null : GAME_ENDED),
  isVisitOpen: visitRaceVisitOpen(GOTCHA_DARTS_PER_VISIT),
  ...keypadVisitInput(GOTCHA_MAX_VISIT),
  coordinateCapture: true,
  liveTotal: true,
};

/** Gotcha engine (Pattern 18), built by the dart engine shell on the Visit points kernel. */
export class GotchaEngine extends dartGameEngineClass(gotchaSpec) {}

export const gotchaEngineFactory = dartGameEngineFactory(
  gotchaSpec,
  GotchaEngine,
);

registerEngineFactory(gotchaEngineFactory);
registerLaterVersions(gotchaSpec, GotchaEngine);
