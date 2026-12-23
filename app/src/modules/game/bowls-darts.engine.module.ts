import type { BowlsDartsSnapshot, Seated } from "@lib/types";
import {
  dartGameEngineClass,
  dartGameEngineFactory,
} from "./dart-engine-shell.module";
import { dartWalkSpec, walkDarts } from "./dart-walk.module";
import { registerEngineFactory } from "./engine.registry";
import type {
  BowlsDartsSeatState,
  BowlsDartsState,
  DartObservation,
  EngineFacts,
} from "./types";

const DARTS_PER_VISIT = 3;

type Dart = Pick<DartObservation, "hitTargetNumber" | "hitZoneKey">;

/** A dart's segment number 1–20, or null for a bull or a dart off the board (`bowls-darts.md` §Distance and dead darts). */
export function segmentOf(dart: Dart): number | null {
  const number = dart.hitTargetNumber;
  if (number === null || number < 1 || number > 20) return null;
  return dart.hitZoneKey === "MISS" ? null : number;
}

/**
 * Scores an end (`bowls-darts.md` §Scoring an end): each seat's live darts by
 * distance from the jack, nearest first; tied pairs are disregarded until one
 * seat is closer, which scores a point for each remaining live dart closer
 * than the other's nearest remaining one (every one, when the other has none
 * left). Returns the scoring seat and its points, or null for a scoreless end.
 */
export function scoreEnd(
  jack: number,
  hits: readonly (readonly (number | null)[])[],
): { seat: number; points: number } | null {
  const [first, second] = hits.map((each) =>
    each
      .filter((number): number is number => number !== null)
      .map((number) => Math.abs(number - jack))
      .sort((a, b) => a - b),
  );
  let at = 0;
  while (at < first.length && at < second.length && first[at] === second[at])
    at += 1;
  const own = [first.slice(at), second.slice(at)];
  if (own[0].length === 0 && own[1].length === 0) return null;
  const seat =
    own[1].length === 0 || (own[0].length > 0 && own[0][0] < own[1][0]) ? 0 : 1;
  const best = own[1 - seat][0] ?? Infinity;
  return { seat, points: own[seat].filter((each) => each < best).length };
}

/** The seat due to throw: the jack thrower for the jack and the last visit, the other seat for the first visit. */
export function bowlsThrowerOf(state: BowlsDartsState): number {
  return state.phase === "FIRST" ? 1 - state.jackSeat : state.jackSeat;
}

const freshSeat = (
  seat: Seated<BowlsDartsSnapshot>["seats"][number],
): BowlsDartsSeatState => ({
  participantRef: seat.participantRef,
  sideKey: seat.sideKey,
  score: 0,
  won: false,
  endsWon: 0,
  bestEnd: 0,
  darts: 0,
  endHits: [],
});

/** Scores the end both visits closed, ends the game at the target, and hands the jack to the other seat. */
function closeEnd(state: BowlsDartsState): void {
  const result = scoreEnd(
    state.jack ?? 0,
    state.seats.map((seat) => seat.endHits),
  );
  if (!result) state.scorelessEnds += 1;
  else {
    const seat = state.seats[result.seat];
    seat.score += result.points;
    seat.endsWon += 1;
    seat.bestEnd = Math.max(seat.bestEnd, result.points);
    if (seat.score >= state.target) {
      seat.won = true;
      state.status = "COMPLETE";
      state.winningSideKey = seat.sideKey;
      return;
    }
  }
  state.end += 1;
  state.jackSeat = 1 - state.jackSeat;
  state.jack = null;
  state.phase = "JACK";
}

/** One dart (`bowls-darts.md` §An end): a jack dart sets the jack from its number, or is thrown again from the bull or off the board; a scoring dart joins its seat's end, and the third closes the visit. */
function applyDart(state: BowlsDartsState, dart: Dart): void {
  const seat = state.seats[bowlsThrowerOf(state)];
  seat.darts += 1;
  const number = segmentOf(dart);
  if (state.phase === "JACK") {
    if (number === null) return;
    for (const each of state.seats) each.endHits = [];
    state.jack = number;
    state.phase = "FIRST";
    return;
  }
  seat.endHits.push(number);
  state.visitDarts += 1;
  if (state.visitDarts < DARTS_PER_VISIT) return;
  state.visitDarts = 0;
  if (state.phase === "FIRST") state.phase = "SECOND";
  else closeEnd(state);
}

/** Folds the fact log into Bowls Darts's state: every dart in throw order, seat 1 throwing the first jack. */
export function foldBowlsDartsState(
  facts: EngineFacts,
  config: Seated<BowlsDartsSnapshot>,
): BowlsDartsState {
  const state: BowlsDartsState = {
    activeParticipantRef: "",
    status: "IN_PROGRESS",
    winningSideKey: null,
    target: config.target,
    end: 1,
    jackSeat: 0,
    jack: null,
    phase: "JACK",
    visitDarts: 0,
    scorelessEnds: 0,
    seats: config.seats.map(freshSeat),
  };
  return walkDarts(state, facts, applyDart, bowlsThrowerOf);
}

/**
 * Bowls Darts's rules for the dart engine shell (`bowls-darts.md`): the
 * shared dart walk over one `SHARED` stage. A jack dart is a one-dart visit
 * of its own, each seat's scoring visit is three darts, and the game ends on
 * the dart that closes the end taking a seat to the target.
 */
const bowlsDartsSpec = dartWalkSpec<
  Seated<BowlsDartsSnapshot>,
  BowlsDartsState
>({
  rulesetVersionKey: "BOWLS_DARTS_V1",
  fold: foldBowlsDartsState,
  applyDart,
});

/** Bowls Darts engine (Pattern 18), hand-written on the dart engine shell. */
export class BowlsDartsEngine extends dartGameEngineClass(bowlsDartsSpec) {}

export const bowlsDartsEngineFactory = dartGameEngineFactory(
  bowlsDartsSpec,
  BowlsDartsEngine,
);

registerEngineFactory(bowlsDartsEngineFactory);
