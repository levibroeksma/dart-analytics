import { ENGLISH_CRICKET_DEFAULTS } from "@lib/game/rulesets/default-settings";
import type {
  EnglishCricketEngineConfig,
  EnglishCricketV2Snapshot,
  SeatFact,
} from "@lib/types";
import { registerEngineFactory } from "./engine.registry";
import { endedRefusal } from "./turn-log.module";
import {
  dartGameEngineClass,
  dartGameEngineFactory,
  registerLaterVersions,
} from "./dart-engine-shell.module";
import {
  applyVisitPointsTurn,
  foldVisitPoints,
} from "./visit-points-kernel.module";
import type { DartGameSpec, VisitPointsRules } from "./interfaces";
import type {
  DartFact,
  DartObservation,
  EngineFacts,
  EnglishCricketSeatState,
  EnglishCricketState,
  TurnFact,
  VisitPointsSeat,
} from "./types";

/** A config's rules: V1 plays the defaults. */
const englishCricketRulesOf = (
  config: EnglishCricketEngineConfig,
): EnglishCricketV2Snapshot => ({ ...ENGLISH_CRICKET_DEFAULTS, ...config });

const DARTS_PER_VISIT = 3;

const GAME_ENDED = endedRefusal("game has ended");

/** A batting visit as Visit points rules: three darts, runs = the total above `runThreshold`, floored at 0. */
const battingRules = (runThreshold: number): VisitPointsRules => ({
  dartsPerVisit: DARTS_PER_VISIT,
  points: (total) => Math.max(0, total - runThreshold),
});

/** Wickets one bowler's dart takes: an outer bull 1, an inner bull 2, anything else 0. */
export function dartWickets(dart: Pick<DartObservation, "hitZoneKey">): number {
  if (dart.hitZoneKey === "INNER_BULL") return 2;
  return dart.hitZoneKey === "OUTER_BULL" ? 1 : 0;
}

type Tally = {
  batting: VisitPointsSeat;
  bestVisit: number;
  wickets: number;
  bowlingVisits: number;
};

/** One bowling turn: its wickets, capped at the innings' `limit`; true when it took the last one. */
function bowl(tally: Tally, turn: TurnFact, limit: number): boolean {
  tally.wickets = turn.darts.reduce(
    (wickets, dart) => Math.min(limit, wickets + dartWickets(dart)),
    tally.wickets,
  );
  const closed =
    turn.completedAt !== null ||
    turn.darts.length >= DARTS_PER_VISIT ||
    tally.wickets >= limit;
  if (closed) tally.bowlingVisits += 1;
  return tally.wickets >= limit;
}

/** One batting turn through the Visit points kernel, keeping the best closed visit's runs. */
function bat(tally: Tally, turn: TurnFact, rules: VisitPointsRules): void {
  const before = tally.batting;
  tally.batting = applyVisitPointsTurn(before, turn, rules);
  if (tally.batting.visits > before.visits)
    tally.bestVisit = Math.max(
      tally.bestVisit,
      tally.batting.points - before.points,
    );
}

/** Who throws next: the open turn's thrower, the new batter after an innings closes, else the other seat. */
function nextThrower(
  last: TurnFact | undefined,
  refs: readonly [string, string],
  batterRef: string,
  inningsClosed: boolean,
): string {
  if (!last) return refs[0];
  if (inningsClosed) return batterRef;
  if (last.completedAt === null && last.darts.length < DARTS_PER_VISIT)
    return last.participantRef;
  return last.participantRef === refs[0] ? refs[1] : refs[0];
}

/** Whether the second innings' batter has won it early: ahead on runs, in a game that stops there. */
function chaserAhead(
  tallies: Map<string, Tally>,
  refs: readonly [string, string],
  rules: EnglishCricketV2Snapshot,
): boolean {
  const [first, chaser] = refs.map((ref) => tallies.get(ref)!.batting.points);
  return rules.secondInnings === "STOPS_WHEN_WON" && chaser > first;
}

type Innings = { innings: 1 | 2; complete: boolean; closedLast: boolean };

/** Steps every turn through its seat's role in the innings in play; the last wicket, or a chaser ahead when the game stops there, swaps the innings or ends the game. */
function playInnings(
  turns: readonly TurnFact[],
  refs: readonly [string, string],
  tallies: Map<string, Tally>,
  rules: EnglishCricketV2Snapshot,
): Innings {
  const batting = battingRules(rules.runThreshold);
  const walk: Innings = { innings: 1, complete: false, closedLast: false };
  for (const turn of turns) {
    const tally = tallies.get(turn.participantRef);
    if (!tally) continue;
    walk.closedLast = false;
    if (turn.participantRef === refs[walk.innings - 1]) {
      bat(tally, turn, batting);
      if (walk.innings === 2 && chaserAhead(tallies, refs, rules)) {
        walk.closedLast = true;
        walk.complete = true;
      }
    } else if (bowl(tally, turn, rules.wickets)) {
      walk.closedLast = true;
      if (walk.innings === 2) walk.complete = true;
      walk.innings = 2;
    }
  }
  return walk;
}

/** One seat's state: its tallies, plus the open visit's darts when it holds the open turn. */
function toSeat(
  seat: SeatFact,
  tally: Tally,
  open: readonly DartFact[],
): EnglishCricketSeatState {
  return {
    participantRef: seat.participantRef,
    sideKey: seat.sideKey,
    runs: tally.batting.points,
    battingVisits: tally.batting.visits,
    bestVisit: tally.bestVisit,
    wickets: tally.wickets,
    bowlingVisits: tally.bowlingVisits,
    openTotal: open.reduce((sum, dart) => sum + dart.score, 0),
    dartsInVisit: open.length,
  };
}

/** The side with more runs, or null on equal runs. */
function moreRuns(seats: readonly EnglishCricketSeatState[]): string | null {
  const [first, second] = seats;
  if (first.runs === second.runs) return null;
  return first.runs > second.runs ? first.sideKey : second.sideKey;
}

/**
 * Folds the fact log into English Cricket's state: seat 1 bats the first
 * innings and seat 2 bowls; the last wicket swaps them; the last wicket of the
 * second innings, or a chaser ahead under `STOPS_WHEN_WON`, ends the game. Higher runs win, equal runs draw.
 */
export function foldEnglishCricketState(
  facts: EngineFacts,
  config: EnglishCricketEngineConfig,
): EnglishCricketState {
  const rules = englishCricketRulesOf(config);
  const refs = [
    config.seats[0].participantRef,
    config.seats[1].participantRef,
  ] as const;
  const tallies = new Map<string, Tally>(
    refs.map((ref) => [
      ref,
      {
        batting: foldVisitPoints([], battingRules(rules.runThreshold)),
        bestVisit: 0,
        wickets: 0,
        bowlingVisits: 0,
      },
    ]),
  );
  const { innings, complete, closedLast } = playInnings(
    facts.turns,
    refs,
    tallies,
    rules,
  );
  const last = facts.turns.at(-1);
  const open =
    last &&
    !closedLast &&
    last.completedAt === null &&
    last.darts.length < DARTS_PER_VISIT
      ? last
      : null;
  const seats = config.seats.map((seat) =>
    toSeat(
      seat,
      tallies.get(seat.participantRef)!,
      seat.participantRef === open?.participantRef ? open.darts : [],
    ),
  );
  const batterRef = refs[innings - 1];
  return {
    activeParticipantRef: nextThrower(last, refs, batterRef, closedLast),
    status: complete ? "COMPLETE" : "IN_PROGRESS",
    winningSideKey: complete ? moreRuns(seats) : null,
    innings,
    batterRef,
    inningsClosedLastTurn: closedLast,
    seats,
  };
}

/**
 * English Cricket's rules for the dart engine shell over one `SHARED` stage
 * (`english-cricket.md`): three darts a visit, closed early by an innings'
 * last wicket; the second innings ends the game.
 */
const englishCricketSpec: DartGameSpec<
  EnglishCricketEngineConfig,
  EnglishCricketState
> = {
  rulesetVersionKey: "ENGLISH_CRICKET_V1",
  rulesetVersionKeys: ["ENGLISH_CRICKET_V2"],
  stageOwnership: "SHARED",
  fold: foldEnglishCricketState,
  refusal: (state) => (state.status === "IN_PROGRESS" ? null : GAME_ENDED),
  isVisitOpen: (turn, state) =>
    turn.completedAt === null &&
    turn.darts.length < DARTS_PER_VISIT &&
    state.status === "IN_PROGRESS" &&
    !state.inningsClosedLastTurn,
};

/** English Cricket engine (Pattern 18), built by the dart engine shell; batting runs through the Visit points kernel. */
export class EnglishCricketEngine extends dartGameEngineClass(
  englishCricketSpec,
) {}

export const englishCricketEngineFactory = dartGameEngineFactory(
  englishCricketSpec,
  EnglishCricketEngine,
);

registerEngineFactory(englishCricketEngineFactory);
registerLaterVersions(englishCricketSpec, EnglishCricketEngine);
