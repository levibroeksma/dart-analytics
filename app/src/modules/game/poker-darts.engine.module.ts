import type { PokerDartsSnapshot, Seated } from "@lib/types";
import {
  dartGameEngineClass,
  dartGameEngineFactory,
} from "./dart-engine-shell.module";
import { registerEngineFactory } from "./engine.registry";
import { NUMBER_RING_MARKS } from "./marks-close.module";
import { NO_INTENT, endedRefusal } from "./turn-log.module";
import type { DartGameSpec } from "./interfaces";
import type {
  DartObservation,
  EngineFacts,
  PokerCategory,
  PokerDartsSeatState,
  PokerDartsState,
  PokerGroup,
  PokerHand,
} from "./types";

const DARTS_PER_VISIT = 3;

const GAME_ENDED = endedRefusal("game has ended");

type Dart = Pick<DartObservation, "hitTargetNumber" | "hitZoneKey">;

/** Categories from best to worst (`poker-darts.md` §Hands). */
const POKER_CATEGORIES: readonly PokerCategory[] = [
  "FIVE_PLUS",
  "STRAIGHT_FLUSH",
  "FOUR",
  "FULL_HOUSE",
  "FLUSH",
  "STRAIGHT",
  "THREE",
  "TWO_PAIR",
  "PAIR",
  "HIGH",
  "NONE",
];

/** A live dart's number and cards (single 1, double 2, treble 3), or null for a dead card: either bull or off the board. */
function cardsOf(dart: Dart): { number: number; cards: number } | null {
  const number = dart.hitTargetNumber;
  const cards = NUMBER_RING_MARKS[dart.hitZoneKey];
  if (number === null || !cards || number < 1 || number > 20) return null;
  return { number, cards };
}

/** The hand's groups: each number's cards, larger count first, equal counts by higher number. */
function groupsOf(live: { number: number; cards: number }[]): PokerGroup[] {
  const counts = new Map<number, number>();
  for (const { number, cards } of live)
    counts.set(number, (counts.get(number) ?? 0) + cards);
  return [...counts]
    .map(([number, count]) => ({ number, count }))
    .sort((a, b) => b.count - a.count || b.number - a.number);
}

/** Whether three live darts sit on three consecutive numbers (no wrap from 20 to 1). */
function isStraight(live: { number: number }[]): boolean {
  if (live.length !== DARTS_PER_VISIT) return false;
  const [a, b, c] = live.map((each) => each.number).sort((x, y) => x - y);
  return b === a + 1 && c === b + 1;
}

/** What a hand's category is judged on: its group counts, largest first, and whether its darts make a straight or a flush. */
type HandShape = { counts: number[]; straight: boolean; flush: boolean };

/** Each category's test, best first; the first that holds is the hand's (`poker-darts.md` §Hands). */
const CATEGORY_TESTS: readonly [PokerCategory, (hand: HandShape) => boolean][] =
  [
    ["FIVE_PLUS", ({ counts }) => counts[0] >= 5],
    ["STRAIGHT_FLUSH", ({ straight, flush }) => straight && flush],
    ["FOUR", ({ counts }) => counts[0] === 4],
    ["FULL_HOUSE", ({ counts }) => counts[0] === 3 && (counts[1] ?? 0) >= 2],
    ["FLUSH", ({ flush }) => flush],
    ["STRAIGHT", ({ straight }) => straight],
    ["THREE", ({ counts }) => counts[0] === 3],
    ["TWO_PAIR", ({ counts }) => counts[0] === 2 && counts[1] === 2],
    ["PAIR", ({ counts }) => counts[0] === 2],
  ];

/** The category a hand qualifies for at best; `NONE` without a live dart, `HIGH` when no test holds. */
function categoryOf(
  live: { number: number; cards: number }[],
  groups: PokerGroup[],
): PokerCategory {
  if (live.length === 0) return "NONE";
  const shape: HandShape = {
    counts: groups.map((group) => group.count),
    straight: isStraight(live),
    flush:
      live.length === DARTS_PER_VISIT &&
      live.every((each) => each.cards === live[0].cards),
  };
  return CATEGORY_TESTS.find(([, test]) => test(shape))?.[0] ?? "HIGH";
}

/** Judges a visit's darts as a poker hand: its best category and its groups. */
export function pokerHand(darts: readonly Dart[]): PokerHand {
  const live = darts.map(cardsOf).filter((each) => each !== null);
  const groups = groupsOf(live);
  return { category: categoryOf(live, groups), groups };
}

/** Compares two hands: positive when `a` is better, 0 when tied (`poker-darts.md` §Ties within a category). */
export function comparePokerHands(a: PokerHand, b: PokerHand): number {
  const byCategory =
    POKER_CATEGORIES.indexOf(b.category) - POKER_CATEGORIES.indexOf(a.category);
  if (byCategory !== 0) return byCategory;
  if (a.category === "FIVE_PLUS") {
    const byCount = a.groups[0].count - b.groups[0].count;
    if (byCount !== 0) return byCount;
  }
  for (let i = 0; i < Math.max(a.groups.length, b.groups.length); i++) {
    const left = a.groups[i]?.number ?? 0;
    const right = b.groups[i]?.number ?? 0;
    if (left !== right) return left - right;
  }
  return 0;
}

/** The seats holding the best of `hands`, by participant. */
function bestOf(hands: [string, PokerHand][]): [string, PokerHand][] {
  const best = hands.reduce((top, each) =>
    comparePokerHands(each[1], top[1]) > 0 ? each : top,
  );
  return hands.filter((each) => comparePokerHands(each[1], best[1]) === 0);
}

/** The seats sharing the most points. */
function leaders(state: PokerDartsState): string[] {
  const top = Math.max(...state.seats.map((seat) => seat.points));
  return state.seats
    .filter((seat) => seat.points === top)
    .map((seat) => seat.participantRef);
}

/** Records a round's result: a single best hand takes a point (and may become the seat's best win), a shared one is a draw. Returns the winner, or null. */
function awardRound(state: PokerDartsState): string | null {
  const seatOf = (ref: string) =>
    state.seats.find((seat) => seat.participantRef === ref)!;
  const best = bestOf(
    state.contenders.map(
      (ref) => [ref, seatOf(ref).hand!] as [string, PokerHand],
    ),
  );
  const [winnerRef, hand] = best.length === 1 ? best[0] : [null, null];
  if (winnerRef !== null) {
    const winner = seatOf(winnerRef);
    winner.points += 1;
    if (!winner.bestWin || comparePokerHands(hand!, winner.bestWin) > 0)
      winner.bestWin = hand;
  }
  state.rounds.push({
    round: state.round,
    suddenDeath: state.suddenDeath,
    winnerRef,
    hand,
  });
  return winnerRef;
}

/** The game's winner once decided: a sudden-death round's single best hand, or the single points leader after the last configured round. */
function decidedWinner(
  state: PokerDartsState,
  roundWinner: string | null,
  configuredRounds: number,
): string | null {
  if (state.suddenDeath) return roundWinner;
  const top = leaders(state);
  return state.round >= configuredRounds && top.length === 1 ? top[0] : null;
}

/**
 * Scores a round once every seat in it has thrown (`poker-darts.md` §Scoring
 * a round, §Ends when). Ends the game once a winner is decided; after the
 * last configured round a points tie goes to sudden-death among the leaders,
 * and a shared sudden-death round is replayed by the same seats.
 */
function scoreRound(state: PokerDartsState, configuredRounds: number): void {
  const winner = decidedWinner(state, awardRound(state), configuredRounds);
  if (winner !== null) {
    state.status = "COMPLETE";
    state.winningSideKey =
      state.seats.find((seat) => seat.participantRef === winner)?.sideKey ??
      null;
    return;
  }
  if (state.round >= configuredRounds && !state.suddenDeath) {
    state.suddenDeath = true;
    state.contenders = leaders(state);
  }
  state.round += 1;
}

/** The seat to throw next: the first seat in the round still without a hand. */
function nextThrower(state: PokerDartsState): string {
  return (
    state.contenders.find(
      (ref) =>
        state.seats.find((seat) => seat.participantRef === ref)!.hand === null,
    ) ?? state.contenders[0]
  );
}

/** Closes `ref`'s visit on `darts`: judges its hand and, when it was the round's last visit, scores the round and clears the hands. */
function closeVisit(
  state: PokerDartsState,
  ref: string,
  darts: readonly Dart[],
  configuredRounds: number,
): void {
  const seat = state.seats.find((each) => each.participantRef === ref)!;
  seat.hand = pokerHand(darts);
  seat.visitDarts = [];
  const thrown = state.contenders.every(
    (each) =>
      state.seats.find((other) => other.participantRef === each)!.hand !== null,
  );
  if (!thrown) return;
  scoreRound(state, configuredRounds);
  if (state.status === "IN_PROGRESS")
    for (const each of state.seats) each.hand = null;
}

const freshSeat = (
  seat: Seated<PokerDartsSnapshot>["seats"][number],
): PokerDartsSeatState => ({
  participantRef: seat.participantRef,
  sideKey: seat.sideKey,
  points: 0,
  bestWin: null,
  hand: null,
  visitDarts: [],
  darts: 0,
});

/**
 * Folds the fact log into Poker Darts' state: each closed visit judged as a
 * hand, each round scored once every seat in it has thrown, then the
 * sudden-death rounds among seats tied on points.
 */
export function foldPokerDartsState(
  facts: EngineFacts,
  config: Seated<PokerDartsSnapshot>,
): PokerDartsState {
  const state: PokerDartsState = {
    activeParticipantRef: config.seats[0].participantRef,
    status: "IN_PROGRESS",
    winningSideKey: null,
    round: 1,
    suddenDeath: false,
    contenders: config.seats.map((seat) => seat.participantRef),
    rounds: [],
    seats: config.seats.map(freshSeat),
  };
  for (const turn of facts.turns) {
    if (state.status !== "IN_PROGRESS") break;
    const seat = state.seats.find(
      (each) => each.participantRef === turn.participantRef,
    );
    if (!seat) continue;
    seat.darts += turn.darts.length;
    if (turn.completedAt !== null || turn.darts.length >= DARTS_PER_VISIT)
      closeVisit(state, seat.participantRef, turn.darts, config.rounds);
    else seat.visitDarts = [...turn.darts];
  }
  state.activeParticipantRef = nextThrower(state);
  return state;
}

/**
 * Poker Darts' rules for the dart engine shell over one `SHARED` stage
 * (`poker-darts.md`): every seat in the round throws one visit of three
 * darts in seat order; the game ends on the dart that decides the last
 * round or a sudden-death round.
 */
const pokerDartsSpec: DartGameSpec<
  Seated<PokerDartsSnapshot>,
  PokerDartsState
> = {
  rulesetVersionKey: "POKER_DARTS_V1",
  stageOwnership: "SHARED",
  fold: foldPokerDartsState,
  intent: () => NO_INTENT,
  refusal: (state) => (state.status === "IN_PROGRESS" ? null : GAME_ENDED),
  isVisitOpen: (turn, state) =>
    state.status === "IN_PROGRESS" &&
    turn.completedAt === null &&
    turn.darts.length < DARTS_PER_VISIT,
  wouldComplete: (state, observation, config) => {
    const seat = state.seats.find(
      (each) => each.participantRef === state.activeParticipantRef,
    );
    if (state.status !== "IN_PROGRESS" || !seat) return false;
    const darts = [...seat.visitDarts, observation];
    if (darts.length < DARTS_PER_VISIT) return false;
    const next = structuredClone(state);
    closeVisit(next, seat.participantRef, darts, config.rounds);
    return next.status === "COMPLETE";
  },
};

/** Poker Darts engine (Pattern 18), hand-written on the dart engine shell. */
export class PokerDartsEngine extends dartGameEngineClass(pokerDartsSpec) {}

export const pokerDartsEngineFactory = dartGameEngineFactory(
  pokerDartsSpec,
  PokerDartsEngine,
);

registerEngineFactory(pokerDartsEngineFactory);
