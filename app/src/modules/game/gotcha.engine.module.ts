import type { GotchaSnapshot, Seated } from "@lib/types";
import { registerEngineFactory } from "./engine.registry";
import { endedRefusal } from "./turn-log.module";
import {
  dartGameEngineClass,
  dartGameEngineFactory,
} from "./dart-engine-shell.module";
import {
  applyVisitPointsTurn,
  exactTargetRaceOutcome,
  foldVisitPoints,
  visitRaceVisitOpen,
  visitRaceWouldComplete,
} from "./visit-points-kernel.module";
import type { DartGameSpec, VisitPointsRules } from "./interfaces";
import type {
  DartObservation,
  EngineFacts,
  GotchaSeatState,
  GotchaState,
  TurnFact,
  VisitPointsSeat,
} from "./types";

/** The running total a seat must reach exactly to win. */
export const GOTCHA_TARGET = 301;

/** The highest total one three-dart visit can score. */
const GOTCHA_MAX_VISIT = 180;

const DARTS_PER_VISIT = 3;

const GAME_ENDED = endedRefusal("game has ended");

const OPEN_VISIT_REFUSAL =
  "Finish the open visit on the board before entering a keypad total.";

/** Gotcha V1 as Visit points rules: a visit scores its total; passing 301 busts. */
export const GOTCHA_RULES: VisitPointsRules = {
  dartsPerVisit: DARTS_PER_VISIT,
  goal: GOTCHA_TARGET,
  points: (total) => total,
};

type GotchaTally = {
  kernel: VisitPointsSeat;
  killsMade: number;
  killsSuffered: number;
};

function freshTally(): GotchaTally {
  return {
    kernel: foldVisitPoints([], GOTCHA_RULES),
    killsMade: 0,
    killsSuffered: 0,
  };
}

/**
 * One turn on the whole table: the thrower's seat through the kernel; when
 * the turn closes a visit that did not bust and the thrower's new total is
 * above 0, every opponent on that same total is killed back to 0.
 */
function applyGotchaTurn(
  tallies: Map<string, GotchaTally>,
  turn: TurnFact,
): void {
  const thrower = tallies.get(turn.participantRef);
  if (!thrower) return;
  const before = thrower.kernel;
  const after = applyVisitPointsTurn(before, turn, GOTCHA_RULES);
  thrower.kernel = after;
  const closedClean =
    after.visits > before.visits && after.busts === before.busts;
  if (!closedClean || after.points === 0) return;
  for (const [ref, tally] of tallies) {
    if (ref === turn.participantRef || tally.kernel.points !== after.points)
      continue;
    tally.kernel = { ...tally.kernel, points: 0 };
    tally.killsSuffered += 1;
    thrower.killsMade += 1;
  }
}

/**
 * Folds the whole fact log into Gotcha's state: every turn in write order,
 * each through the Visit points kernel for its own seat, then the kill rule
 * across the table. The first seat on exactly 301 wins at once.
 */
export function foldGotchaState(
  facts: EngineFacts,
  config: Seated<GotchaSnapshot>,
): GotchaState {
  const tallies = new Map(
    config.seats.map((seat) => [seat.participantRef, freshTally()]),
  );
  for (const turn of facts.turns) applyGotchaTurn(tallies, turn);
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
  return exactTargetRaceOutcome(seats, GOTCHA_TARGET, facts, config.seats);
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

function isPlayableTotal(total: number): boolean {
  return Number.isInteger(total) && total >= 0 && total <= GOTCHA_MAX_VISIT;
}

const dartsWouldComplete = visitRaceWouldComplete(
  DARTS_PER_VISIT,
  (total, darts) =>
    total + darts.reduce((sum, dart) => sum + dart.score, 0) === GOTCHA_TARGET,
);

function gotchaWouldComplete(
  state: GotchaState,
  input: DartObservation | number,
  config: Seated<GotchaSnapshot>,
  open: TurnFact | null,
): boolean {
  if (typeof input !== "number") {
    return dartsWouldComplete(state, input, config, open);
  }
  if (state.status !== "IN_PROGRESS" || open !== null) return false;
  if (!isPlayableTotal(input)) return false;
  const seat = state.seats.find(
    (candidate) => candidate.participantRef === state.activeParticipantRef,
  )!;
  return seat.total + input === GOTCHA_TARGET;
}

/**
 * Gotcha's rules for the dart engine shell over one `SHARED` stage
 * (`gotcha.md`): a visit is three board darts or one keypad total, judged on
 * its total; the visit that lands on exactly 301 ends the game.
 */
const gotchaSpec: DartGameSpec<Seated<GotchaSnapshot>, GotchaState, number> = {
  rulesetVersionKey: "GOTCHA_V1",
  stageOwnership: "SHARED",
  fold: foldGotchaState,
  refusal: (state) => (state.status === "IN_PROGRESS" ? null : GAME_ENDED),
  isVisitOpen: visitRaceVisitOpen(DARTS_PER_VISIT),
  wouldComplete: gotchaWouldComplete,
  visitInput: {
    isVisit: (input): input is number => typeof input === "number",
    refusal: (state, input, _config, open) => {
      if (state.status !== "IN_PROGRESS") return GAME_ENDED;
      if (open !== null) return OPEN_VISIT_REFUSAL;
      if (!isPlayableTotal(input))
        return `Enter a score between 0 and ${GOTCHA_MAX_VISIT}.`;
      return null;
    },
    total: (_state, input) => input,
  },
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
