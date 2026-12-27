import { BLACKJACK_DARTS_DEFAULTS } from "@lib/game/rulesets/default-settings";
import type { BlackjackDartsEngineConfig, SeatFact } from "@lib/types";
import {
  dartGameEngineClass,
  dartGameEngineFactory,
  registerLaterVersions,
} from "./dart-engine-shell.module";
import { registerEngineFactory } from "./engine.registry";
import { boardScore } from "./board-progression.module";
import {
  scoreCompareOutcome,
  scoreCompareWinner,
} from "./match-outcome.module";
import { startingSeatFor } from "./seat-rota.module";
import { NO_INTENT, endVisitActions, endedRefusal } from "./turn-log.module";
import type { DartGameSpec } from "./interfaces";
import type {
  BlackjackDartsAction,
  BlackjackDartsSeatState,
  BlackjackDartsState,
  BlackjackHand,
  BlackjackRank,
  DartObservation,
  EngineFacts,
  TurnFact,
} from "./types";

/** The total a Blackjack Darts visit aims for without going over (`blackjack-darts.md` §Config & presets). */
export const BLACKJACK_TARGET = 21;

const DARTS_PER_VISIT = 3;

const GAME_ENDED = endedRefusal("game has ended");

const STICK_REFUSED = "Throw a dart before sticking";

type ScoredDart = Pick<DartObservation, "hitTargetNumber" | "hitZoneKey">;

/** The board score of a visit's darts so far (S11 = 11, T7 = 21, outer bull 25, miss 0). */
export function blackjackTotal(darts: readonly ScoredDart[]): number {
  return darts.reduce(
    (sum, dart) => sum + boardScore(dart.hitTargetNumber, dart.hitZoneKey),
    0,
  );
}

/**
 * How a finished visit ranks (`blackjack-darts.md` §Bust, §Blackjack): over
 * 21 is a bust; exactly 21 within the first two darts a Blackjack, after the
 * third a plain 21; anything else its total.
 */
export function blackjackRank(darts: readonly ScoredDart[]): BlackjackRank {
  const total = blackjackTotal(darts);
  if (total > BLACKJACK_TARGET) return "BUST";
  if (total < BLACKJACK_TARGET) return "TOTAL";
  return darts.length <= 2 ? "BLACKJACK" : "TWENTY_ONE";
}

/** A finished visit's place on one scale, higher better: Blackjack above a plain 21 above totals 20 to 0 above a bust. */
export function blackjackRankValue(rank: BlackjackRank, total: number): number {
  if (rank === "BLACKJACK") return BLACKJACK_TARGET + 2;
  if (rank === "TWENTY_ONE") return BLACKJACK_TARGET + 1;
  return rank === "BUST" ? -1 : total;
}

/** Whether a visit of `darts` is over without a stick: three darts thrown, or the total already past 21. */
const endsByDarts = (darts: readonly ScoredDart[]): boolean =>
  darts.length >= DARTS_PER_VISIT || blackjackTotal(darts) > BLACKJACK_TARGET;

/** One seat's visit of one round; the round's outcome and earlier hands are the fold's to add. */
type RoundHand = Omit<BlackjackDartsSeatState, "roundsWon" | "lastHand">;

function roundHand(seat: SeatFact, turn: TurnFact | undefined): RoundHand {
  const darts = turn?.darts ?? [];
  const done =
    turn !== undefined && (turn.completedAt !== null || endsByDarts(darts));
  return {
    participantRef: seat.participantRef,
    sideKey: seat.sideKey,
    total: blackjackTotal(darts),
    darts: darts.length,
    done,
    rank: done ? blackjackRank(darts) : null,
  };
}

/** The side whose finished visit alone ranks best, or null when equal best hands draw the round. */
function roundWinner(hands: readonly RoundHand[]): string | null {
  return scoreCompareWinner(
    hands.map((hand) => ({
      sideKey: hand.sideKey,
      completed: hand.done,
      metric: blackjackRankValue(hand.rank ?? "BUST", hand.total),
    })),
    "HIGHEST",
  );
}

/** Every round played so far, the one on the board last: the next opens once each seat has finished its visit. */
function playedRounds(
  turns: readonly TurnFact[],
  seats: readonly SeatFact[],
  rounds: number,
): RoundHand[][] {
  const played: RoundHand[][] = [];
  do {
    const start = played.length * seats.length;
    const thrown = turns.slice(start, start + seats.length);
    played.push(
      seats.map((seat) =>
        roundHand(
          seat,
          thrown.find((turn) => turn.participantRef === seat.participantRef),
        ),
      ),
    );
  } while (played.length < rounds && played.at(-1)!.every((hand) => hand.done));
  return played;
}

/** A seat's latest finished visit over the rounds played, null before its first. */
function lastHandOf(
  played: readonly RoundHand[][],
  index: number,
): BlackjackHand | null {
  const last = played.findLast((hands) => hands[index].rank !== null)?.[index];
  return last?.rank ? { total: last.total, rank: last.rank } : null;
}

/**
 * Folds the fact log into Blackjack Darts' state. A round is one visit per
 * seat, the next seat in order throwing first each round; the seat with the
 * single best hand wins it and equal best hands draw it. After the last round
 * the seat with the most rounds won wins, and a shared most is a tie.
 */
export function foldBlackjackDartsState(
  facts: EngineFacts,
  config: BlackjackDartsEngineConfig,
): BlackjackDartsState {
  const { rounds } = { ...BLACKJACK_DARTS_DEFAULTS, ...config };
  const played = playedRounds(facts.turns, config.seats, rounds);
  const winners = played.map(roundWinner);
  const wonBy = (sideKey: string) =>
    winners.filter((winner) => winner === sideKey).length;
  const seats = played.at(-1)!.map((hand, index) => ({
    ...hand,
    lastHand: lastHandOf(played, index),
    roundsWon: rounds > 1 ? wonBy(hand.sideKey) : null,
  }));
  const outcome = scoreCompareOutcome(
    seats.map((seat) => ({
      sideKey: seat.sideKey,
      completed: seat.done,
      metric: wonBy(seat.sideKey),
    })),
    "HIGHEST",
    "IN_PROGRESS",
  );
  const first = startingSeatFor(played.length - 1, seats.length);
  const order = [...seats.slice(first), ...seats.slice(0, first)];
  const active = order.find((seat) => !seat.done) ?? order.at(-1)!;
  return {
    activeParticipantRef: active.participantRef,
    status: outcome.status,
    winningSideKey: outcome.winningSideKey,
    round: played.length,
    rounds,
    seats,
  };
}

const isLive = (state: BlackjackDartsState): boolean =>
  state.status === "IN_PROGRESS";

const visitActions = endVisitActions<
  BlackjackDartsEngineConfig,
  BlackjackDartsState,
  BlackjackDartsAction
>(STICK_REFUSED, (turn) => !endsByDarts(turn.darts));

/**
 * Blackjack Darts' rules for the dart engine shell over one `SHARED` stage
 * (`blackjack-darts.md`): each seat throws one visit a round, of one to
 * three darts, ended by a stick (`STICK`), the third dart or a bust.
 */
const blackjackDartsSpec: DartGameSpec<
  BlackjackDartsEngineConfig,
  BlackjackDartsState,
  BlackjackDartsAction
> = {
  rulesetVersionKey: "BLACKJACK_DARTS_V1",
  rulesetVersionKeys: ["BLACKJACK_DARTS_V2"],
  stageOwnership: "SHARED",
  fold: foldBlackjackDartsState,
  refusal: (state) => (isLive(state) ? null : GAME_ENDED),
  intent: () => NO_INTENT,
  isVisitOpen: (turn, state) =>
    isLive(state) &&
    turn.completedAt === null &&
    turn.participantRef === state.activeParticipantRef &&
    !endsByDarts(turn.darts),
  visitActions,
};

/** Blackjack Darts engine (Pattern 18), hand-written on the dart engine shell. */
export class BlackjackDartsEngine extends dartGameEngineClass(
  blackjackDartsSpec,
) {}

export const blackjackDartsEngineFactory = dartGameEngineFactory(
  blackjackDartsSpec,
  BlackjackDartsEngine,
);

registerEngineFactory(blackjackDartsEngineFactory);
registerLaterVersions(blackjackDartsSpec, BlackjackDartsEngine);
