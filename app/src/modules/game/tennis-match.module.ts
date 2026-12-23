import type {
  RulesetVersionKey,
  Seated,
  TennisDartsSnapshot,
} from "@lib/types";
import { NO_INTENT, endedRefusal } from "./turn-log.module";
import type { DartGameSpec } from "./interfaces";
import type {
  DartObservation,
  EngineFacts,
  TennisDartsSeatState,
  TennisDartsState,
  TennisHalf,
} from "./types";

/**
 * The tennis match both Tennis Darts and Aces play (`tennis-darts.md`,
 * `aces.md` §Game, §Set and tiebreak, §Match): points to a game (Love to
 * Game, two clear), four games to a set with a 3–3 tiebreak (first to 7, two
 * clear, the serve alternating every point), sets to a majority. Each game
 * supplies only how a dart plays inside a point.
 */

/** The two halves' numbers (§The halves); 20, 3 and the bull are in neither. */
export const TENNIS_HALVES: Readonly<Record<TennisHalf, readonly number[]>> = {
  LEFT: [5, 12, 9, 14, 11, 8, 16, 7, 19],
  RIGHT: [1, 18, 4, 13, 6, 10, 15, 2, 17],
};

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

/** A dart's number-ring score (single, double, treble of 1–20); 0 for a bull or a miss. */
export function ringValue(
  dart: Pick<DartObservation, "hitTargetNumber" | "hitZoneKey">,
): number {
  const number = dart.hitTargetNumber ?? 0;
  return number <= 20 ? number * (MULTIPLIER[dart.hitZoneKey] ?? 0) : 0;
}

/** Whether the dart lands in any ring of one of `half`'s numbers. */
export function inHalf(
  dart: Pick<DartObservation, "hitTargetNumber">,
  half: TennisHalf,
): boolean {
  return TENNIS_HALVES[half].includes(dart.hitTargetNumber ?? 0);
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
export function winTennisPoint(state: TennisDartsState, at: number): void {
  const seat = state.seats[at];
  seat.points += 1;
  seat.pointsWon += 1;
  if (at === state.server) seat.servePointsWon += 1;
  else seat.returnPointsWon += 1;
  state.phase = "SERVE";
  state.serverTotal = null;
  state.visitDarts = 0;
  if (wonGame(state, at)) winGame(state, at);
  else {
    state.pointInGame += 1;
    if (state.tiebreak)
      state.server = (state.gameServer + state.pointInGame) % 2;
  }
  state.half = state.pointInGame % 2 === 0 ? "LEFT" : "RIGHT";
}

/**
 * Takes the next dart off the thrower: clears both visit totals when a point
 * (or a rethrown point) starts, stamps the half the dart is thrown at and
 * counts the dart. Returns the thrower's seat index.
 */
function takeTennisDart(state: TennisDartsState): number {
  if (state.phase === "SERVE" && state.visitDarts === 0)
    for (const seat of state.seats) seat.visitTotal = null;
  state.visitHalf = state.half;
  const at = throwerOf(state);
  state.seats[at].darts += 1;
  return at;
}

const DARTS_PER_VISIT = 3;

/** Closes a three-dart visit: the server's total is posted as the target, or the receiver's decides the point (higher wins; a tie goes to the server, or with `rethrowTies` sends the point back to the serve on the same half). */
function closeVisit(
  state: TennisDartsState,
  total: number,
  rethrowTies: boolean,
): void {
  const target = state.serverTotal ?? 0;
  if (state.phase === "SERVE") {
    state.serverTotal = total;
    state.phase = "RETURN";
  } else if (rethrowTies && total === target) {
    state.phase = "SERVE";
    state.serverTotal = null;
  } else
    winTennisPoint(state, total > target ? 1 - state.server : state.server);
}

/**
 * One dart inside a point under a game's rule: the server's opening dart may
 * be an Ace (the point at once); otherwise the dart adds `rule.value` to the
 * thrower's visit, `rule.serveCheck` may end the point on a server's dart
 * (returns true), and the third dart closes the visit.
 */
export function playTennisDart(
  state: TennisDartsState,
  dart: DartObservation,
  rule: {
    isAce: (dart: DartObservation) => boolean;
    value: (dart: DartObservation, half: TennisHalf) => number;
    serveCheck?: (state: TennisDartsState, dart: DartObservation) => boolean;
    rethrowTies?: boolean;
  },
): void {
  const opening = state.phase === "SERVE" && state.visitDarts === 0;
  if (opening) state.serverReachedHalf = false;
  const at = takeTennisDart(state);
  const seat = state.seats[at];
  if (opening && rule.isAce(dart)) {
    seat.aces += 1;
    winTennisPoint(state, at);
    return;
  }
  seat.visitTotal = (seat.visitTotal ?? 0) + rule.value(dart, state.half);
  state.visitDarts += 1;
  if (state.phase === "SERVE" && rule.serveCheck?.(state, dart)) return;
  if (state.visitDarts < DARTS_PER_VISIT) return;
  state.visitDarts = 0;
  closeVisit(state, seat.visitTotal, rule.rethrowTies ?? false);
}

/** Folds the fact log into the match state: every dart in throw order through the game's `applyDart`, the first seat serving the first game. */
export function foldTennisMatch(
  facts: EngineFacts,
  config: Seated<TennisDartsSnapshot>,
  applyDart: (state: TennisDartsState, dart: DartObservation) => void,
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
    serverReachedHalf: false,
    setNumber: 1,
    setsToWin: (config.sets + 1) / 2,
    seats: config.seats.map(freshSeat),
  };
  for (const dart of facts.turns.flatMap((turn) => turn.darts))
    if (state.status === "IN_PROGRESS") applyDart(state, dart);
  state.activeParticipantRef = state.seats[throwerOf(state)].participantRef;
  return state;
}

const GAME_ENDED = endedRefusal("game has ended");

const inPlay = (state: TennisDartsState): boolean =>
  state.status === "IN_PROGRESS";

/**
 * A tennis game's rules for the dart engine shell over one `SHARED` stage: a
 * visit stays open while it holds darts (the game's `applyDart` closes it),
 * and the match ends on the dart that wins the deciding set.
 */
export function tennisMatchSpec({
  rulesetVersionKey,
  fold,
  applyDart,
}: {
  rulesetVersionKey: RulesetVersionKey;
  fold: (
    facts: EngineFacts,
    config: Seated<TennisDartsSnapshot>,
  ) => TennisDartsState;
  applyDart: (state: TennisDartsState, dart: DartObservation) => void;
}): DartGameSpec<Seated<TennisDartsSnapshot>, TennisDartsState> {
  return {
    rulesetVersionKey,
    stageOwnership: "SHARED",
    fold,
    refusal: (state) => (inPlay(state) ? null : GAME_ENDED),
    intent: () => NO_INTENT,
    isVisitOpen: (turn, state) =>
      inPlay(state) && turn.completedAt === null && state.visitDarts > 0,
    wouldComplete: (state, observation) => {
      if (!inPlay(state)) return false;
      const next = structuredClone(state);
      applyDart(next, observation);
      return next.status === "COMPLETE";
    },
  };
}
