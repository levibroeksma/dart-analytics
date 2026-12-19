import type { Seated, NoughtsAndCrossesSnapshot } from "@lib/types";
import {
  dartGameEngineClass,
  dartGameEngineFactory,
} from "./dart-engine-shell.module";
import { registerEngineFactory } from "./engine.registry";
import { activeSeat } from "./seat-rota.module";
import { NO_INTENT, endedRefusal } from "./turn-log.module";
import type { DartGameSpec } from "./interfaces";
import type {
  DartObservation,
  EngineFacts,
  NoughtsAndCrossesSeatState,
  NoughtsAndCrossesSquare,
  NoughtsAndCrossesState,
} from "./types";

/**
 * The preset grid, row by row (`noughts-and-crosses.md` §Config & presets).
 * Large is the inner single (bull to treble), Small the outer single (treble
 * to double), the owner's ruling of 2026-12-19.
 */
export const NOUGHTS_AND_CROSSES_GRID: readonly NoughtsAndCrossesSquare[] = [
  { number: 9, zone: "TREBLE", label: "T9" },
  { number: 14, zone: "OUTER_SINGLE", label: "Small 14" },
  { number: 2, zone: "DOUBLE", label: "D2" },
  { number: 5, zone: "TREBLE", label: "T5" },
  { number: 25, zone: "INNER_BULL", label: "Bull" },
  { number: 17, zone: "OUTER_SINGLE", label: "Small 17" },
  { number: 6, zone: "INNER_SINGLE", label: "Large 6" },
  { number: 7, zone: "TREBLE", label: "T7" },
  { number: 1, zone: "DOUBLE", label: "D1" },
];

/** The eight lines of three: rows, columns, diagonals (square indexes). */
export const NOUGHTS_AND_CROSSES_LINES: readonly (readonly number[])[] = [
  [0, 1, 2],
  [3, 4, 5],
  [6, 7, 8],
  [0, 3, 6],
  [1, 4, 7],
  [2, 5, 8],
  [0, 4, 8],
  [2, 4, 6],
];

const DARTS_PER_VISIT = 3;

const GAME_ENDED = endedRefusal("game has ended");

type Dart = Pick<DartObservation, "hitTargetNumber" | "hitZoneKey">;

/** The grid square a dart's exact bed claims, or -1 when it lands in none. */
export function squareHit(dart: Dart): number {
  return NOUGHTS_AND_CROSSES_GRID.findIndex(
    (square) =>
      square.number === dart.hitTargetNumber && square.zone === dart.hitZoneKey,
  );
}

/** The line `side` holds all three squares of, or null. */
function lineOf(
  owners: readonly (string | null)[],
  side: string,
): readonly number[] | null {
  return (
    NOUGHTS_AND_CROSSES_LINES.find((line) =>
      line.every((index) => owners[index] === side),
    ) ?? null
  );
}

const freshSeat = (
  seat: Seated<NoughtsAndCrossesSnapshot>["seats"][number],
  index: number,
): NoughtsAndCrossesSeatState => ({
  participantRef: seat.participantRef,
  sideKey: seat.sideKey,
  mark: index === 0 ? "X" : "O",
  won: false,
  claimed: 0,
  darts: 0,
  dartsInVisit: 0,
});

/**
 * One dart by the seat at `at` (`noughts-and-crosses.md` §Claiming, §Ends
 * when): it claims its square when that square is unclaimed; the game ends
 * on a line of three for the thrower, or on the ninth claim with no line, a
 * draw.
 */
function applyDart(
  state: NoughtsAndCrossesState,
  at: number,
  dart: Dart,
): void {
  const seat = state.seats[at];
  seat.darts += 1;
  const square = squareHit(dart);
  if (square < 0 || state.owners[square] !== null) return;
  state.owners[square] = seat.sideKey;
  seat.claimed += 1;
  state.winningLine = lineOf(state.owners, seat.sideKey);
  if (state.winningLine) {
    state.winningSideKey = seat.sideKey;
    seat.won = true;
  }
  if (state.winningLine || state.owners.every((owner) => owner !== null))
    state.status = "COMPLETE";
}

/** Each visit's darts in throw order, stopping once the game is over; then the open visit's dart count. */
function foldTurns(state: NoughtsAndCrossesState, facts: EngineFacts): void {
  for (const turn of facts.turns) {
    const at = state.seats.findIndex(
      (seat) => seat.participantRef === turn.participantRef,
    );
    if (at < 0) continue;
    for (const dart of turn.darts)
      if (state.status === "IN_PROGRESS") applyDart(state, at, dart);
    for (const [index, seat] of state.seats.entries())
      seat.dartsInVisit =
        index === at && turn.darts.length < DARTS_PER_VISIT
          ? turn.darts.length
          : 0;
  }
}

/** Folds the fact log into Noughts and Crosses's state: each square's owner, the claims per seat, and the winning line or draw. */
export function foldNoughtsAndCrossesState(
  facts: EngineFacts,
  config: Seated<NoughtsAndCrossesSnapshot>,
): NoughtsAndCrossesState {
  const state: NoughtsAndCrossesState = {
    activeParticipantRef: activeSeat(facts, config.seats, "SHARED")
      .participantRef,
    status: "IN_PROGRESS",
    winningSideKey: null,
    owners: NOUGHTS_AND_CROSSES_GRID.map(() => null),
    winningLine: null,
    seats: config.seats.map(freshSeat),
  };
  foldTurns(state, facts);
  return state;
}

/**
 * Noughts and Crosses's rules for the dart engine shell over one `SHARED`
 * stage (`noughts-and-crosses.md`): three darts a visit, the game ending on
 * the dart that completes a line or claims the ninth square.
 */
const noughtsAndCrossesSpec: DartGameSpec<
  Seated<NoughtsAndCrossesSnapshot>,
  NoughtsAndCrossesState
> = {
  rulesetVersionKey: "NOUGHTS_AND_CROSSES_V1",
  stageOwnership: "SHARED",
  fold: foldNoughtsAndCrossesState,
  refusal: (state) => (state.status === "IN_PROGRESS" ? null : GAME_ENDED),
  intent: () => NO_INTENT,
  isVisitOpen: (turn, state) =>
    state.status === "IN_PROGRESS" &&
    turn.completedAt === null &&
    turn.darts.length < DARTS_PER_VISIT,
  wouldComplete: (state, observation) => {
    if (state.status !== "IN_PROGRESS") return false;
    const next = structuredClone(state);
    const at = next.seats.findIndex(
      (seat) => seat.participantRef === next.activeParticipantRef,
    );
    applyDart(next, at, observation);
    return next.status === "COMPLETE";
  },
};

/** Noughts and Crosses engine (Pattern 18), hand-written on the dart engine shell. */
export class NoughtsAndCrossesEngine extends dartGameEngineClass(
  noughtsAndCrossesSpec,
) {}

export const noughtsAndCrossesEngineFactory = dartGameEngineFactory(
  noughtsAndCrossesSpec,
  NoughtsAndCrossesEngine,
);

registerEngineFactory(noughtsAndCrossesEngineFactory);
