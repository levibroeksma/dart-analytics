import type { Seated, ShoveHapennySnapshot } from "@lib/types";
import {
  dartGameEngineClass,
  dartGameEngineFactory,
} from "./dart-engine-shell.module";
import { registerEngineFactory } from "./engine.registry";
import { NUMBER_RING_MARKS } from "./marks-close.module";
import { activeSeat } from "./seat-rota.module";
import { NO_INTENT, endedRefusal } from "./turn-log.module";
import type { DartGameSpec } from "./interfaces";
import type {
  DartObservation,
  EngineFacts,
  ShoveHapennySeatState,
  ShoveHapennyState,
} from "./types";

/** Beds 1 to `SHOVE_HAPENNY_BEDS` are in play (`shove-hapenny.md` §Config & presets). */
export const SHOVE_HAPENNY_BEDS = 9;

/** Marks that close a bed. */
export const MARKS_TO_CLOSE_BED = 3;

const DARTS_PER_VISIT = 3;

const GAME_ENDED = endedRefusal("game has ended");

type Dart = Pick<DartObservation, "hitTargetNumber" | "hitZoneKey">;

/** The bed (1–9) and ring marks a dart earns, or null for a dead dart: 10 to 20, either bull, off the board. */
export function bedHit(dart: Dart): { bed: number; marks: number } | null {
  const bed = dart.hitTargetNumber;
  const marks = NUMBER_RING_MARKS[dart.hitZoneKey];
  if (bed === null || !marks || bed < 1 || bed > SHOVE_HAPENNY_BEDS)
    return null;
  return { bed, marks };
}

/** Beds a seat has closed (three marks). */
export function closedBeds(seat: Pick<ShoveHapennySeatState, "marks">): number {
  return seat.marks.filter((marks) => marks >= MARKS_TO_CLOSE_BED).length;
}

const isClear = (seat: ShoveHapennySeatState): boolean =>
  closedBeds(seat) === SHOVE_HAPENNY_BEDS;

/**
 * One dart by `thrower` against `opponent` (`shove-hapenny.md` §Marks,
 * §Gifting): marks fill the thrower's bed up to three, the surplus fills the
 * opponent's same bed up to three, and what is left past that is lost.
 * Returns the two seats after the dart, thrower first.
 */
export function applyShoveDart(
  thrower: ShoveHapennySeatState,
  opponent: ShoveHapennySeatState,
  dart: Dart,
): [ShoveHapennySeatState, ShoveHapennySeatState] {
  const counted = { ...thrower, darts: thrower.darts + 1 };
  const hit = bedHit(dart);
  if (!hit) return [counted, opponent];
  const index = hit.bed - 1;
  const own = Math.min(hit.marks, MARKS_TO_CLOSE_BED - thrower.marks[index]);
  const surplus = hit.marks - own;
  const gift = Math.min(surplus, MARKS_TO_CLOSE_BED - opponent.marks[index]);
  const bump = (marks: number[], by: number) =>
    marks.map((each, bed) => (bed === index ? each + by : each));
  return [
    {
      ...counted,
      marks: bump(thrower.marks, own),
      gifted: thrower.gifted + gift,
      lost: thrower.lost + surplus - gift,
    },
    { ...opponent, marks: bump(opponent.marks, gift) },
  ];
}

/**
 * The winner after a dart, or null (`shove-hapenny.md` §Finishing): the
 * thrower if its ninth bed closed, even when the same dart closed the
 * opponent's too; else the opponent if a gift closed its ninth.
 */
function winnerAfter(
  thrower: ShoveHapennySeatState,
  opponent: ShoveHapennySeatState,
): string | null {
  if (isClear(thrower)) return thrower.sideKey;
  return isClear(opponent) ? opponent.sideKey : null;
}

const freshSeat = (
  seat: Seated<ShoveHapennySnapshot>["seats"][number],
): ShoveHapennySeatState => ({
  participantRef: seat.participantRef,
  sideKey: seat.sideKey,
  marks: Array.from({ length: SHOVE_HAPENNY_BEDS }, () => 0),
  gifted: 0,
  lost: 0,
  darts: 0,
  dartsInVisit: 0,
});

/**
 * Folds the fact log into Shove Ha'penny's state: every dart in throw order,
 * the thrower's marks and gifts to the other seat, until a seat closes all
 * nine beds.
 */
export function foldShoveHapennyState(
  facts: EngineFacts,
  config: Seated<ShoveHapennySnapshot>,
): ShoveHapennyState {
  let seats = config.seats.map(freshSeat);
  let winningSideKey: string | null = null;
  for (const turn of facts.turns) {
    const at = seats.findIndex(
      (seat) => seat.participantRef === turn.participantRef,
    );
    if (at < 0) continue;
    for (const dart of turn.darts) {
      if (winningSideKey !== null) break;
      const other = 1 - at;
      const [thrower, opponent] = applyShoveDart(seats[at], seats[other], dart);
      seats = at === 0 ? [thrower, opponent] : [opponent, thrower];
      winningSideKey = winnerAfter(thrower, opponent);
    }
    seats = seats.map((seat, index) => ({
      ...seat,
      dartsInVisit:
        index === at && turn.darts.length < DARTS_PER_VISIT
          ? turn.darts.length
          : 0,
    }));
  }
  return {
    activeParticipantRef: activeSeat(facts, config.seats, "SHARED")
      .participantRef,
    status: winningSideKey === null ? "IN_PROGRESS" : "COMPLETE",
    winningSideKey,
    seats,
  };
}

const activeIndex = (state: ShoveHapennyState): number =>
  state.seats.findIndex(
    (seat) => seat.participantRef === state.activeParticipantRef,
  );

/**
 * Shove Ha'penny's rules for the dart engine shell over one `SHARED` stage
 * (`shove-hapenny.md`): three darts a visit, the game ending on the dart
 * that closes a seat's ninth bed, the thrower's or, by a gift, the opponent's.
 */
const shoveHapennySpec: DartGameSpec<
  Seated<ShoveHapennySnapshot>,
  ShoveHapennyState
> = {
  rulesetVersionKey: "SHOVE_HAPENNY_V1",
  stageOwnership: "SHARED",
  fold: foldShoveHapennyState,
  isVisitOpen: (turn, state) =>
    state.status === "IN_PROGRESS" &&
    turn.completedAt === null &&
    turn.darts.length < DARTS_PER_VISIT,
  intent: () => NO_INTENT,
  refusal: (state) => (state.status === "IN_PROGRESS" ? null : GAME_ENDED),
  wouldComplete: (state, observation) => {
    if (state.status !== "IN_PROGRESS") return false;
    const at = activeIndex(state);
    const [thrower, opponent] = applyShoveDart(
      state.seats[at],
      state.seats[1 - at],
      observation,
    );
    return winnerAfter(thrower, opponent) !== null;
  },
};

/** Shove Ha'penny engine (Pattern 18), hand-written on the dart engine shell. */
export class ShoveHapennyEngine extends dartGameEngineClass(shoveHapennySpec) {}

export const shoveHapennyEngineFactory = dartGameEngineFactory(
  shoveHapennySpec,
  ShoveHapennyEngine,
);

registerEngineFactory(shoveHapennyEngineFactory);
