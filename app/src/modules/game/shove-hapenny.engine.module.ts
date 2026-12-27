import { SHOVE_HAPENNY_DEFAULTS } from "@lib/game/rulesets/default-settings";
import type {
  ShoveHapennyEngineConfig,
  ShoveHapennyV2Snapshot,
} from "@lib/types";
import {
  dartGameEngineClass,
  dartGameEngineFactory,
  registerLaterVersions,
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

/** A config's rules: V1 plays the defaults. */
export const shoveHapennyRulesOf = (
  config: ShoveHapennyEngineConfig,
): ShoveHapennyV2Snapshot => ({ ...SHOVE_HAPENNY_DEFAULTS, ...config });

/** Marks that close a bed. */
export const MARKS_TO_CLOSE_BED = 3;

const DARTS_PER_VISIT = 3;

const GAME_ENDED = endedRefusal("game has ended");

type Dart = Pick<DartObservation, "hitTargetNumber" | "hitZoneKey">;

/** The bed (1 to `beds`) and ring marks a dart earns, or null for a dead dart: a higher number, either bull, off the board. */
export function bedHit(
  dart: Dart,
  beds: number,
): { bed: number; marks: number } | null {
  const bed = dart.hitTargetNumber;
  const marks = NUMBER_RING_MARKS[dart.hitZoneKey];
  if (bed === null || !marks || bed < 1 || bed > beds) return null;
  return { bed, marks };
}

/** Beds a seat has closed (three marks). */
export function closedBeds(seat: Pick<ShoveHapennySeatState, "marks">): number {
  return seat.marks.filter((marks) => marks >= MARKS_TO_CLOSE_BED).length;
}

const isClear = (seat: ShoveHapennySeatState): boolean =>
  closedBeds(seat) === seat.marks.length;

/**
 * One dart by `thrower` against `opponent` (`shove-hapenny.md` §Marks,
 * §Gifting): marks fill the thrower's bed up to three, the surplus fills the
 * opponent's same bed up to three (none of it when `surplus` is `LOST`), and
 * what is left past that is lost.
 * Returns the two seats after the dart, thrower first.
 */
export function applyShoveDart(
  thrower: ShoveHapennySeatState,
  opponent: ShoveHapennySeatState,
  dart: Dart,
  surplus: ShoveHapennyV2Snapshot["surplus"],
): [ShoveHapennySeatState, ShoveHapennySeatState] {
  const counted = { ...thrower, darts: thrower.darts + 1 };
  const hit = bedHit(dart, thrower.marks.length);
  if (!hit) return [counted, opponent];
  const index = hit.bed - 1;
  const own = Math.min(hit.marks, MARKS_TO_CLOSE_BED - thrower.marks[index]);
  const extra = hit.marks - own;
  const room =
    surplus === "OPPONENT" ? MARKS_TO_CLOSE_BED - opponent.marks[index] : 0;
  const gift = Math.min(extra, room);
  const bump = (marks: number[], by: number) =>
    marks.map((each, bed) => (bed === index ? each + by : each));
  return [
    {
      ...counted,
      marks: bump(thrower.marks, own),
      gifted: thrower.gifted + gift,
      lost: thrower.lost + extra - gift,
    },
    { ...opponent, marks: bump(opponent.marks, gift) },
  ];
}

/**
 * The winner after a dart, or null (`shove-hapenny.md` §Finishing): the
 * thrower if its last bed closed, even when the same dart closed the
 * opponent's too; else the opponent if a gift closed its last.
 */
function winnerAfter(
  thrower: ShoveHapennySeatState,
  opponent: ShoveHapennySeatState,
): string | null {
  if (isClear(thrower)) return thrower.sideKey;
  return isClear(opponent) ? opponent.sideKey : null;
}

const freshSeat = (
  seat: ShoveHapennyEngineConfig["seats"][number],
  beds: number,
): ShoveHapennySeatState => ({
  participantRef: seat.participantRef,
  sideKey: seat.sideKey,
  marks: Array.from({ length: beds }, () => 0),
  gifted: 0,
  lost: 0,
  darts: 0,
  dartsInVisit: 0,
});

/**
 * Folds the fact log into Shove Ha'penny's state: every dart in throw order,
 * the thrower's marks and gifts to the other seat, until a seat closes all
 * its beds.
 */
export function foldShoveHapennyState(
  facts: EngineFacts,
  config: ShoveHapennyEngineConfig,
): ShoveHapennyState {
  const { beds, surplus } = shoveHapennyRulesOf(config);
  let seats = config.seats.map((seat) => freshSeat(seat, beds));
  let winningSideKey: string | null = null;
  for (const turn of facts.turns) {
    const at = seats.findIndex(
      (seat) => seat.participantRef === turn.participantRef,
    );
    if (at < 0) continue;
    for (const dart of turn.darts) {
      if (winningSideKey !== null) break;
      const other = 1 - at;
      const [thrower, opponent] = applyShoveDart(
        seats[at],
        seats[other],
        dart,
        surplus,
      );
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

/**
 * Shove Ha'penny's rules for the dart engine shell over one `SHARED` stage
 * (`shove-hapenny.md`): three darts a visit, the game ending on the dart
 * that closes a seat's last bed, the thrower's or, by a gift, the opponent's.
 */
const shoveHapennySpec: DartGameSpec<
  ShoveHapennyEngineConfig,
  ShoveHapennyState
> = {
  rulesetVersionKey: "SHOVE_HAPENNY_V1",
  rulesetVersionKeys: ["SHOVE_HAPENNY_V2"],
  stageOwnership: "SHARED",
  fold: foldShoveHapennyState,
  isVisitOpen: (turn, state) =>
    state.status === "IN_PROGRESS" &&
    turn.completedAt === null &&
    turn.darts.length < DARTS_PER_VISIT,
  intent: () => NO_INTENT,
  refusal: (state) => (state.status === "IN_PROGRESS" ? null : GAME_ENDED),
};

/** Shove Ha'penny engine (Pattern 18), hand-written on the dart engine shell. */
export class ShoveHapennyEngine extends dartGameEngineClass(shoveHapennySpec) {}

export const shoveHapennyEngineFactory = dartGameEngineFactory(
  shoveHapennySpec,
  ShoveHapennyEngine,
);

registerEngineFactory(shoveHapennyEngineFactory);
registerLaterVersions(shoveHapennySpec, ShoveHapennyEngine);
