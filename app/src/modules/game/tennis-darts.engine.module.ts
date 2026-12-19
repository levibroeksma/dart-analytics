import type { Seated, TennisDartsSnapshot } from "@lib/types";
import {
  dartGameEngineClass,
  dartGameEngineFactory,
} from "./dart-engine-shell.module";
import { registerEngineFactory } from "./engine.registry";
import { NO_INTENT, endedRefusal } from "./turn-log.module";
import type { DartGameSpec } from "./interfaces";
import type {
  DartObservation,
  EngineFacts,
  TennisDartsSeatState,
  TennisDartsState,
  TennisHalf,
} from "./types";

/** The two halves' numbers (`tennis-darts.md` §The halves); 20, 3 and the bull are in neither. */
export const TENNIS_HALVES: Readonly<Record<TennisHalf, readonly number[]>> = {
  LEFT: [5, 12, 9, 14, 11, 8, 16, 7, 19],
  RIGHT: [1, 18, 4, 13, 6, 10, 15, 2, 17],
};

const DARTS_PER_VISIT = 3;
const POINTS_TO_WIN_GAME = 4;
const GAMES_TO_WIN_SET = 4;
const TIEBREAK_AT = 3;
const TIEBREAK_POINTS = 7;
const WIN_BY = 2;

const MULTIPLIER: Partial<Record<DartObservation["hitZoneKey"], number>> = {
  SINGLE: 1,
  INNER_SINGLE: 1,
  OUTER_SINGLE: 1,
  DOUBLE: 2,
  TREBLE: 3,
};

const GAME_ENDED = endedRefusal("game has ended");

type Dart = Pick<DartObservation, "hitTargetNumber" | "hitZoneKey">;

/** A dart's value in `half`: its board score when its number is in the half, else 0 (`tennis-darts.md` §A point). */
export function halfValue(dart: Dart, half: TennisHalf): number {
  const number = dart.hitTargetNumber;
  if (number === null || !TENNIS_HALVES[half].includes(number)) return 0;
  return number * (MULTIPLIER[dart.hitZoneKey] ?? 0);
}

/** An Ace: the double ring of any number 1–20 (the bulls are not doubles of a number). */
export function isAce(dart: Dart): boolean {
  return dart.hitZoneKey === "DOUBLE" && (dart.hitTargetNumber ?? 0) <= 20;
}

/** The seat that throws the next dart: the server, or the receiver once the server's total is posted. */
export function throwerOf(state: TennisDartsState): number {
  return state.phase === "SERVE" ? state.server : 1 - state.server;
}

const freshSeat = (
  seat: Seated<TennisDartsSnapshot>["seats"][number],
): TennisDartsSeatState => ({
  participantRef: seat.participantRef,
  sideKey: seat.sideKey,
  won: false,
  sets: 0,
  games: 0,
  points: 0,
  setGames: [],
  gamesWon: 0,
  pointsWon: 0,
  aces: 0,
  servePointsWon: 0,
  returnPointsWon: 0,
  darts: 0,
  visitTotal: null,
});

/** Whether `at` has won the game or tiebreak it is playing: 4 points (7 in a tiebreak), two clear. */
function wonGame(state: TennisDartsState, at: number): boolean {
  const own = state.seats[at].points;
  const lead = own - state.seats[1 - at].points;
  const target = state.tiebreak ? TIEBREAK_POINTS : POINTS_TO_WIN_GAME;
  return own >= target && lead >= WIN_BY;
}

/** Points reset for the next game; the half starts Left again. */
function nextGame(state: TennisDartsState, server: number): void {
  for (const seat of state.seats) seat.points = 0;
  state.pointInGame = 0;
  state.gameServer = server;
  state.server = server;
}

/** `at` takes the set: each seat's games are filed, the match ends on the majority, and the other seat from the set's last game server (after a tiebreak, the seat that did not serve its first point) serves the next set. */
function winSet(state: TennisDartsState, at: number): void {
  const nextServer = 1 - state.gameServer;
  for (const seat of state.seats) {
    seat.setGames.push(seat.games);
    seat.games = 0;
  }
  state.seats[at].sets += 1;
  state.tiebreak = false;
  if (state.seats[at].sets >= state.setsToWin) {
    state.status = "COMPLETE";
    state.winningSideKey = state.seats[at].sideKey;
    state.seats[at].won = true;
    return;
  }
  state.setNumber += 1;
  nextGame(state, nextServer);
}

/** `at` takes the game; the set falls at four games, and 3–3 opens the tiebreak, served first by the seat due to serve next. */
function winGame(state: TennisDartsState, at: number): void {
  const seat = state.seats[at];
  seat.games += 1;
  seat.gamesWon += 1;
  if (state.tiebreak || seat.games >= GAMES_TO_WIN_SET) {
    winSet(state, at);
    return;
  }
  nextGame(state, 1 - state.gameServer);
  state.tiebreak = state.seats.every((each) => each.games === TIEBREAK_AT);
}

/** `at` takes the point; the half switches every point, and in a tiebreak so does the server. */
function winPoint(state: TennisDartsState, at: number): void {
  const seat = state.seats[at];
  seat.points += 1;
  seat.pointsWon += 1;
  if (at === state.server) seat.servePointsWon += 1;
  else seat.returnPointsWon += 1;
  state.phase = "SERVE";
  state.serverTotal = null;
  if (wonGame(state, at)) winGame(state, at);
  else {
    state.pointInGame += 1;
    if (state.tiebreak)
      state.server = (state.gameServer + state.pointInGame) % 2;
  }
  state.half = state.pointInGame % 2 === 0 ? "LEFT" : "RIGHT";
}

/** Closes a three-dart visit: the server's total is posted, or the receiver's decides the point (higher wins, a tie goes to the server). */
function closeVisit(state: TennisDartsState, total: number): void {
  if (state.phase === "SERVE") {
    state.serverTotal = total;
    state.phase = "RETURN";
    return;
  }
  const receiver = 1 - state.server;
  winPoint(state, total > (state.serverTotal ?? 0) ? receiver : state.server);
}

/** Clears both visit totals when a new point starts (the server is about to throw its first dart). */
function startPoint(state: TennisDartsState): void {
  if (state.phase === "SERVE" && state.visitDarts === 0)
    for (const seat of state.seats) seat.visitTotal = null;
}

/** One dart by the seat due to throw (`tennis-darts.md` §A point): a server's first-dart double is an Ace and wins the point at once; otherwise the dart adds its half value, and the third dart closes the visit. */
function applyDart(state: TennisDartsState, dart: Dart): void {
  startPoint(state);
  state.visitHalf = state.half;
  const at = throwerOf(state);
  const seat = state.seats[at];
  seat.darts += 1;
  if (state.phase === "SERVE" && state.visitDarts === 0 && isAce(dart)) {
    seat.aces += 1;
    winPoint(state, at);
    return;
  }
  seat.visitTotal = (seat.visitTotal ?? 0) + halfValue(dart, state.half);
  state.visitDarts += 1;
  if (state.visitDarts < DARTS_PER_VISIT) return;
  state.visitDarts = 0;
  closeVisit(state, seat.visitTotal);
}

/** Folds the fact log into Tennis Darts's state: every dart in throw order, the first seat serving the first game. */
export function foldTennisDartsState(
  facts: EngineFacts,
  config: Seated<TennisDartsSnapshot>,
): TennisDartsState {
  const state: TennisDartsState = {
    activeParticipantRef: config.seats[0].participantRef,
    status: "IN_PROGRESS",
    winningSideKey: null,
    server: 0,
    phase: "SERVE",
    half: "LEFT",
    visitHalf: "LEFT",
    serverTotal: null,
    tiebreak: false,
    gameServer: 0,
    pointInGame: 0,
    visitDarts: 0,
    setNumber: 1,
    setsToWin: (config.sets + 1) / 2,
    seats: config.seats.map(freshSeat),
  };
  for (const dart of facts.turns.flatMap((turn) => turn.darts))
    if (state.status === "IN_PROGRESS") applyDart(state, dart);
  state.activeParticipantRef = state.seats[throwerOf(state)].participantRef;
  return state;
}

const inPlay = (state: TennisDartsState): boolean =>
  state.status === "IN_PROGRESS";

/** Whether `observation` is the dart that wins the deciding set. */
function winsMatch(
  state: TennisDartsState,
  observation: DartObservation,
): boolean {
  const next = structuredClone(state);
  applyDart(next, observation);
  return next.status === "COMPLETE";
}

/**
 * Tennis Darts's rules for the dart engine shell over one `SHARED` stage
 * (`tennis-darts.md`): a visit is three darts, or one when the server's first
 * dart is an Ace; the match ends on the dart that wins the deciding set.
 */
const tennisDartsSpec: DartGameSpec<
  Seated<TennisDartsSnapshot>,
  TennisDartsState
> = {
  rulesetVersionKey: "TENNIS_DARTS_V1",
  stageOwnership: "SHARED",
  fold: foldTennisDartsState,
  refusal: (state) => (inPlay(state) ? null : GAME_ENDED),
  intent: () => NO_INTENT,
  isVisitOpen: (turn, state) =>
    inPlay(state) && turn.completedAt === null && state.visitDarts > 0,
  wouldComplete: (state, observation) =>
    inPlay(state) && winsMatch(state, observation),
};

/** Tennis Darts engine (Pattern 18), hand-written on the dart engine shell. */
export class TennisDartsEngine extends dartGameEngineClass(tennisDartsSpec) {}

export const tennisDartsEngineFactory = dartGameEngineFactory(
  tennisDartsSpec,
  TennisDartsEngine,
);

registerEngineFactory(tennisDartsEngineFactory);
