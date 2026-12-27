import { BOWLS_DARTS_DEFAULTS } from "@lib/game/rulesets/default-settings";
import type { BowlsDartsEngineConfig, BowlsDartsV2Snapshot } from "@lib/types";
import { SECTOR_ORDER } from "@lib/game/board/board-geometry.module";
import {
  dartGameEngineClass,
  dartGameEngineFactory,
  registerLaterVersions,
} from "./dart-engine-shell.module";
import { dartWalkSpec, walkDarts } from "./dart-walk.module";
import { registerEngineFactory } from "./engine.registry";
import type {
  BowlsDartsSeatState,
  BowlsDartsState,
  DartObservation,
  EngineFacts,
} from "./types";

/** A config's rules: V1 plays the defaults. */
const bowlsDartsRulesOf = (
  config: BowlsDartsEngineConfig,
): BowlsDartsV2Snapshot => ({ ...BOWLS_DARTS_DEFAULTS, ...config });

const DARTS_PER_VISIT = 3;

type Dart = Pick<DartObservation, "hitTargetNumber" | "hitZoneKey">;

/** A dart's segment number 1–20, or null for a bull or a dart off the board (`bowls-darts.md` §Distance and dead darts). */
export function segmentOf(dart: Dart): number | null {
  const number = dart.hitTargetNumber;
  if (number === null || number < 1 || number > 20) return null;
  return dart.hitZoneKey === "MISS" ? null : number;
}

type EndHits = readonly (readonly (number | null)[])[];
type EndPoints = readonly [number, number];

/**
 * Bowls counting (`bowls-darts.md` §Scoring an end): each seat's live darts by
 * distance from the jack, nearest first; tied pairs are disregarded until one
 * seat is closer, which scores a point for each remaining live dart closer
 * than the other's nearest remaining one (every one, when the other has none
 * left).
 */
function closestPoints(jack: number, hits: EndHits): EndPoints {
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
  const pointsOf = (seat: number) => {
    const best = own[1 - seat][0] ?? Infinity;
    return own[seat].filter((each) => each < best).length;
  };
  return [pointsOf(0), pointsOf(1)];
}

/** Whether two numbers lie side by side on the board. */
function areNeighbours(a: number, b: number): boolean {
  const apart = Math.abs(SECTOR_ORDER.indexOf(a) - SECTOR_ORDER.indexOf(b));
  return apart === 1 || apart === SECTOR_ORDER.length - 1;
}

/** Scores each dart on its own (`bowls-darts.md` §Settings): `onJack` for the jack number, `beside` for a number next to it. */
const dartPoints =
  (onJack: number, beside: number) =>
  (jack: number, hits: EndHits): EndPoints => {
    const pointsOf = (seat: number) =>
      hits[seat].reduce<number>((sum, number) => {
        if (number === jack) return sum + onJack;
        return number !== null && areNeighbours(number, jack)
          ? sum + beside
          : sum;
      }, 0);
    return [pointsOf(0), pointsOf(1)];
  };

const END_SCORING: Record<
  BowlsDartsV2Snapshot["scoring"],
  (jack: number, hits: EndHits) => EndPoints
> = {
  CLOSEST: closestPoints,
  EXACT: dartPoints(1, 0),
  THREE_AND_ONE: dartPoints(3, 1),
};

/** Which seat has more of two seats' points and by how many, or null when level. */
export function endLead(
  points: EndPoints,
): { seat: number; points: number } | null {
  const lead = points[0] - points[1];
  return lead === 0 ? null : { seat: lead > 0 ? 0 : 1, points: Math.abs(lead) };
}

/** Each seat's points for the end's darts under the config's scoring. */
export const scoreEnd = (
  jack: number,
  hits: EndHits,
  config: BowlsDartsEngineConfig,
): EndPoints => END_SCORING[bowlsDartsRulesOf(config).scoring](jack, hits);

/** The seat due to throw: the jack thrower for the jack and the last visit, the other seat for the first visit. */
export function bowlsThrowerOf(state: BowlsDartsState): number {
  return state.phase === "FIRST" ? 1 - state.jackSeat : state.jackSeat;
}

const freshSeat = (
  seat: BowlsDartsEngineConfig["seats"][number],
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

/** Ends the game once a seat has the target and the higher total; two seats level at or past it play on. */
function endGameAtTarget(state: BowlsDartsState): void {
  const lead = endLead([state.seats[0].score, state.seats[1].score]);
  if (!lead || state.seats[lead.seat].score < state.target) return;
  const seat = state.seats[lead.seat];
  seat.won = true;
  state.status = "COMPLETE";
  state.winningSideKey = seat.sideKey;
}

/** Books the end's points, ends the game at the target, and otherwise hands the jack to the other seat. */
function closeEnd(state: BowlsDartsState, points: EndPoints): void {
  if (points[0] + points[1] === 0) state.scorelessEnds += 1;
  state.seats.forEach((seat, index) => {
    seat.score += points[index];
    seat.bestEnd = Math.max(seat.bestEnd, points[index]);
  });
  const lead = endLead(points);
  if (lead) state.seats[lead.seat].endsWon += 1;
  endGameAtTarget(state);
  if (state.status === "COMPLETE") return;
  state.end += 1;
  state.jackSeat = 1 - state.jackSeat;
  state.jack = null;
  state.phase = "JACK";
}

/** One dart (`bowls-darts.md` §An end): a jack dart sets the jack from its number, or is thrown again from the bull or off the board; a scoring dart joins its seat's end, and the third closes the visit. */
function applyDart(
  state: BowlsDartsState,
  dart: Dart,
  config: BowlsDartsEngineConfig,
): void {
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
  else
    closeEnd(
      state,
      scoreEnd(
        state.jack ?? 0,
        state.seats.map((seat) => seat.endHits),
        config,
      ),
    );
}

/** Folds the fact log into Bowls Darts's state: every dart in throw order, seat 1 throwing the first jack. */
export function foldBowlsDartsState(
  facts: EngineFacts,
  config: BowlsDartsEngineConfig,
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
  return walkDarts(
    state,
    facts,
    (each, dart) => applyDart(each, dart, config),
    bowlsThrowerOf,
  );
}

/**
 * Bowls Darts's rules for the dart engine shell (`bowls-darts.md`): the
 * shared dart walk over one `SHARED` stage. A jack dart is a one-dart visit
 * of its own, each seat's scoring visit is three darts, and the game ends on
 * the dart that closes the end taking a seat to the target.
 */
const bowlsDartsSpec = dartWalkSpec<BowlsDartsEngineConfig, BowlsDartsState>({
  rulesetVersionKey: "BOWLS_DARTS_V1",
  rulesetVersionKeys: ["BOWLS_DARTS_V2"],
  fold: foldBowlsDartsState,
});

/** Bowls Darts engine (Pattern 18), hand-written on the dart engine shell. */
export class BowlsDartsEngine extends dartGameEngineClass(bowlsDartsSpec) {}

export const bowlsDartsEngineFactory = dartGameEngineFactory(
  bowlsDartsSpec,
  BowlsDartsEngine,
);

registerEngineFactory(bowlsDartsEngineFactory);
registerLaterVersions(bowlsDartsSpec, BowlsDartsEngine);
