import { LAWN_DARTS_DEFAULTS } from "@lib/game/rulesets/default-settings";
import type { LawnDartsEngineConfig, LawnDartsV2Snapshot } from "@lib/types";
import {
  dartGameEngineClass,
  dartGameEngineFactory,
  registerLaterVersions,
} from "./dart-engine-shell.module";
import { dartWalkSpec, walkDarts } from "./dart-walk.module";
import { registerEngineFactory } from "./engine.registry";
import { doubleTargetIntent } from "./turn-log.module";
import type {
  DartObservation,
  EngineFacts,
  LawnDartsSeatState,
  LawnDartsState,
} from "./types";

/** A config's rules: V1 plays the defaults. */
export const lawnDartsRulesOf = (
  config: LawnDartsEngineConfig,
): LawnDartsV2Snapshot => ({ ...LAWN_DARTS_DEFAULTS, ...config });

/** Darts each seat throws a round (`lawn-darts-indoor.md` §Round). */
const DARTS_PER_VISIT = 2;
/** Points a ringer is worth under Ringers Only (§Ringer). */
export const LAWN_DARTS_RINGER_POINTS = 3;

type Dart = Pick<DartObservation, "hitZoneKey">;

/** Whether a dart is a ringer: only the inner bull scores (§Ringer). */
export const isRinger = (dart: Dart): boolean =>
  dart.hitZoneKey === "INNER_BULL";

/**
 * Settles a round (§Settling the round, §Bust): the seat with more ringers
 * gains the difference times 3, unless that takes it past `playTo`, which voids its
 * gain. Returns the gaining seat and its gain, or null when nobody gains.
 */
export function settleRound(
  ringers: readonly number[],
  totals: readonly number[],
  playTo: number,
): { seat: number; gain: number; bust: boolean } | null {
  const [first, second] = ringers;
  if (first === second) return null;
  const seat = first > second ? 0 : 1;
  const gain = Math.abs(first - second) * LAWN_DARTS_RINGER_POINTS;
  return { seat, gain, bust: totals[seat] + gain > playTo };
}

const freshSeat = (
  seat: LawnDartsEngineConfig["seats"][number],
): LawnDartsSeatState => ({
  participantRef: seat.participantRef,
  sideKey: seat.sideKey,
  score: 0,
  won: false,
  ringers: 0,
  roundRingers: 0,
  busts: 0,
  darts: 0,
});

/** Settles the round both visits closed, ends the game on exactly `playTo`, and opens the next round with seat 1. */
function closeRound(state: LawnDartsState, playTo: number): void {
  const settled = settleRound(
    state.seats.map((seat) => seat.roundRingers),
    state.seats.map((seat) => seat.score),
    playTo,
  );
  if (settled) {
    const seat = state.seats[settled.seat];
    if (settled.bust) seat.busts += 1;
    else seat.score += settled.gain;
    if (seat.score === playTo) {
      seat.won = true;
      state.status = "COMPLETE";
      state.winningSideKey = seat.sideKey;
      return;
    }
  }
  for (const seat of state.seats) seat.roundRingers = 0;
  state.round += 1;
  state.thrower = 0;
}

/** One dart: a ringer counts for the thrower's round; the second dart closes its visit, and seat 2's closes the round. */
function applyDart(state: LawnDartsState, dart: Dart, playTo: number): void {
  const seat = state.seats[state.thrower];
  seat.darts += 1;
  if (isRinger(dart)) {
    seat.ringers += 1;
    seat.roundRingers += 1;
  }
  state.visitDarts += 1;
  if (state.visitDarts < DARTS_PER_VISIT) return;
  state.visitDarts = 0;
  if (state.thrower === 0) state.thrower = 1;
  else closeRound(state, playTo);
}

/** Folds the fact log into Lawn Darts's state: every dart in throw order, seat 1 first every round. */
export function foldLawnDartsState(
  facts: EngineFacts,
  config: LawnDartsEngineConfig,
): LawnDartsState {
  const { playTo } = lawnDartsRulesOf(config);
  const state: LawnDartsState = {
    activeParticipantRef: "",
    status: "IN_PROGRESS",
    winningSideKey: null,
    round: 1,
    thrower: 0,
    visitDarts: 0,
    seats: config.seats.map(freshSeat),
  };
  return walkDarts(
    state,
    facts,
    (each, dart) => applyDart(each, dart, playTo),
    (each) => each.thrower,
  );
}

/**
 * Lawn Darts's rules for the dart engine shell (`lawn-darts-indoor.md`): the
 * shared dart walk over one `SHARED` stage, every dart aimed at the inner
 * bull; a visit is two darts, and the game ends on the dart that settles a
 * round with a seat on exactly the winning total.
 */
const lawnDartsSpec = dartWalkSpec<LawnDartsEngineConfig, LawnDartsState>({
  rulesetVersionKey: "LAWN_DARTS_V1",
  rulesetVersionKeys: ["LAWN_DARTS_V2"],
  fold: foldLawnDartsState,
  intent: doubleTargetIntent({ kind: "BULL" }),
});

/** Lawn Darts engine (Pattern 18), hand-written on the dart engine shell. */
export class LawnDartsEngine extends dartGameEngineClass(lawnDartsSpec) {}

export const lawnDartsEngineFactory = dartGameEngineFactory(
  lawnDartsSpec,
  LawnDartsEngine,
);

registerEngineFactory(lawnDartsEngineFactory);
registerLaterVersions(lawnDartsSpec, LawnDartsEngine);
