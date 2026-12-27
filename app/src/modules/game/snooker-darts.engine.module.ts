import { SNOOKER_DARTS_DEFAULTS } from "@lib/game/rulesets/default-settings";
import type {
  SnookerDartsEngineConfig,
  SnookerDartsV2Snapshot,
} from "@lib/types";
import {
  dartGameEngineClass,
  dartGameEngineFactory,
  registerLaterVersions,
} from "./dart-engine-shell.module";
import { dartWalkSpec, walkDarts } from "./dart-walk.module";
import { registerEngineFactory } from "./engine.registry";
import { BULL_TARGET_NUMBER } from "./board-progression.module";
import { NO_INTENT } from "./turn-log.module";
import type {
  DartFact,
  DartIntent,
  DartObservation,
  EngineFacts,
  SnookerDartsSeatState,
  SnookerDartsState,
} from "./types";

/** A config's rules: V1 plays the defaults. */
const snookerDartsRulesOf = (
  config: SnookerDartsEngineConfig,
): SnookerDartsV2Snapshot => ({ ...SNOOKER_DARTS_DEFAULTS, ...config });

/** The colours in final order, yellow to black (16–20, then the bull). */
export const SNOOKER_COLOURS = [16, 17, 18, 19, 20, BULL_TARGET_NUMBER];
/** The least a foul pays the opponent (§Foul). */
const MIN_FOUL = 4;

/** A colour's value: yellow 2 up to black 7 (§Balls). */
export const colourValue = (number: number): number =>
  SNOOKER_COLOURS.indexOf(number) + 2;

type Dart = Pick<DartObservation, "hitTargetNumber" | "hitZoneKey" | "intent"> &
  Partial<Pick<DartFact, "intendedTargetNumber">>;

/** Whether a dart lands in any ring of `number`; the bull is either bull (§Balls). */
export function lands(dart: Dart, number: number): boolean {
  if (number === BULL_TARGET_NUMBER)
    return dart.hitZoneKey === "INNER_BULL" || dart.hitZoneKey === "OUTER_BULL";
  return dart.hitTargetNumber === number && dart.hitZoneKey !== "MISS";
}

/** The colour a dart was called at: declared live, or read back from the stored fact. */
export const calledColour = (dart: Dart): number | null =>
  dart.intent?.intendedTargetNumber ?? dart.intendedTargetNumber ?? null;

/** The ball a dart must pot in `state`: a red (0, any red), the called colour, or the final colour. */
function aimOf(state: SnookerDartsState, dart: Dart): number | null {
  if (state.phase === "RED") return 0;
  if (state.phase === "FINAL") return SNOOKER_COLOURS[state.finalIndex];
  return calledColour(dart);
}

/** The ball a dart pots, or null when it misses (§Turn and break: anything but the ball on is a miss). */
function pottedBall(state: SnookerDartsState, dart: Dart): number | null {
  const aim = aimOf(state, dart);
  if (aim === 0) return state.redsLeft.find((red) => lands(dart, red)) ?? null;
  return aim !== null && lands(dart, aim) ? aim : null;
}

/** A foul's value: the higher of 4 or the ball aimed at (a callless colour dart pays 4). */
function foulValue(state: SnookerDartsState, dart: Dart): number {
  const aim = aimOf(state, dart);
  return aim ? Math.max(MIN_FOUL, colourValue(aim)) : MIN_FOUL;
}

/** After a colour attempt, the next phase: a red while any remain, else the final colours from yellow. */
function afterColour(state: SnookerDartsState): void {
  state.phase = state.redsLeft.length > 0 ? "RED" : "FINAL";
}

/** What is left on the table: the reds (`1 red left`, `15 reds left`), or the final colours once none remain. */
export function snookerTableLabel(state: SnookerDartsState): string {
  const reds = state.redsLeft.length;
  if (state.phase === "FINAL" || reds === 0) return "Final colours";
  return reds === 1 ? "1 red left" : `${reds} reds left`;
}

/** Ends the frame on the black: the higher total wins; equal totals are a tie. */
export function endFrame(state: SnookerDartsState): void {
  state.status = "COMPLETE";
  const [first, second] = state.seats;
  if (first.score === second.score) return;
  const winner = first.score > second.score ? first : second;
  winner.won = true;
  state.winningSideKey = winner.sideKey;
}

/** A pot: its points onto the break, then the next ball on. */
function pot(state: SnookerDartsState, ball: number): void {
  const seat = state.seats[state.thrower];
  const points = state.phase === "RED" ? 1 : colourValue(ball);
  seat.score += points;
  seat.breakPoints += points;
  seat.bestBreak = Math.max(seat.bestBreak, seat.breakPoints);
  state.visitDarts = 1;
  if (state.phase === "RED") {
    seat.reds += 1;
    state.redsLeft = state.redsLeft.filter((red) => red !== ball);
    state.phase = "COLOUR";
    return;
  }
  seat.colours += 1;
  if (state.phase === "COLOUR") return afterColour(state);
  state.finalIndex += 1;
  if (state.finalIndex === SNOOKER_COLOURS.length) endFrame(state);
}

/** A miss: the foul pays the opponent, the break ends and the table passes. */
function foul(state: SnookerDartsState, dart: Dart): void {
  const seat = state.seats[state.thrower];
  const value = foulValue(state, dart);
  if (state.phase === "COLOUR") afterColour(state);
  seat.fouls += 1;
  seat.breakPoints = 0;
  state.thrower = 1 - state.thrower;
  state.seats[state.thrower].score += value;
  state.visitDarts = 0;
}

/** One dart: a pot keeps the break going, anything else is a foul. */
function applyDart(state: SnookerDartsState, dart: Dart): void {
  state.seats[state.thrower].darts += 1;
  const ball = pottedBall(state, dart);
  if (ball === null) foul(state, dart);
  else pot(state, ball);
}

const freshSeat = (
  seat: SnookerDartsEngineConfig["seats"][number],
): SnookerDartsSeatState => ({
  participantRef: seat.participantRef,
  sideKey: seat.sideKey,
  score: 0,
  won: false,
  reds: 0,
  colours: 0,
  fouls: 0,
  breakPoints: 0,
  bestBreak: 0,
  darts: 0,
});

/** Folds the fact log into Snooker Darts's state: every dart in throw order, seat 1 at the table first. */
export function foldSnookerDartsState(
  facts: EngineFacts,
  config: SnookerDartsEngineConfig,
): SnookerDartsState {
  const state: SnookerDartsState = {
    activeParticipantRef: "",
    status: "IN_PROGRESS",
    winningSideKey: null,
    redsLeft: Array.from(
      { length: snookerDartsRulesOf(config).reds },
      (_, index) => index + 1,
    ),
    phase: "RED",
    finalIndex: 0,
    thrower: 0,
    visitDarts: 0,
    seats: config.seats.map(freshSeat),
  };
  return walkDarts(state, facts, applyDart, (each) => each.thrower);
}

/** The engine's own intent: the fixed final colour, number only (any ring pots it); a red names nothing, a called colour comes from the dart. */
export function snookerIntent(state: SnookerDartsState): DartIntent {
  if (state.phase !== "FINAL") return NO_INTENT;
  return {
    intendedTargetNumber: SNOOKER_COLOURS[state.finalIndex],
    intendedZoneKey: null,
  };
}

/**
 * Snooker Darts's rules for the dart engine shell (`snooker-darts.md`): the
 * shared dart walk over one `SHARED` stage; a turn is a break, open while the
 * seat keeps potting, and the frame ends on the dart that pots the black.
 */
const snookerDartsSpec = dartWalkSpec<
  SnookerDartsEngineConfig,
  SnookerDartsState
>({
  rulesetVersionKey: "SNOOKER_DARTS_V1",
  rulesetVersionKeys: ["SNOOKER_DARTS_V2"],
  fold: foldSnookerDartsState,
  intent: snookerIntent,
});

/** Snooker Darts engine (Pattern 18), hand-written on the dart engine shell. */
export class SnookerDartsEngine extends dartGameEngineClass(snookerDartsSpec) {}

export const snookerDartsEngineFactory = dartGameEngineFactory(
  snookerDartsSpec,
  SnookerDartsEngine,
);

registerEngineFactory(snookerDartsEngineFactory);
registerLaterVersions(snookerDartsSpec, SnookerDartsEngine);
