import type { BlackjackDartsSnapshot, Seated } from "@lib/types";
import {
  dartGameEngineClass,
  dartGameEngineFactory,
} from "./dart-engine-shell.module";
import { registerEngineFactory } from "./engine.registry";
import { boardScore } from "./board-progression.module";
import { scoreCompareOutcome } from "./match-outcome.module";
import { NO_INTENT, endedRefusal } from "./turn-log.module";
import type { DartGameSpec, DartGameVisitActions } from "./interfaces";
import type {
  BlackjackDartsAction,
  BlackjackDartsSeatState,
  BlackjackDartsState,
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

function seatState(
  seat: Seated<BlackjackDartsSnapshot>["seats"][number],
  turn: TurnFact | undefined,
): BlackjackDartsSeatState {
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

/**
 * Folds the fact log into Blackjack Darts' state: each seat's one visit (its
 * first turn), the seat still to finish its visit, and once every seat has,
 * the single best-ranked seat, or a tie when the best rank and total are shared.
 */
export function foldBlackjackDartsState(
  facts: EngineFacts,
  config: Seated<BlackjackDartsSnapshot>,
): BlackjackDartsState {
  const seats = config.seats.map((seat) =>
    seatState(
      seat,
      facts.turns.find((turn) => turn.participantRef === seat.participantRef),
    ),
  );
  const outcome = scoreCompareOutcome(
    seats.map((seat) => ({
      sideKey: seat.sideKey,
      completed: seat.done,
      metric: blackjackRankValue(seat.rank ?? "BUST", seat.total),
    })),
    "HIGHEST",
    "IN_PROGRESS",
  );
  const active = seats.find((seat) => !seat.done) ?? seats.at(-1)!;
  return {
    activeParticipantRef: active.participantRef,
    status: outcome.status,
    winningSideKey: outcome.winningSideKey,
    seats,
  };
}

const isLive = (state: BlackjackDartsState): boolean =>
  state.status === "IN_PROGRESS";

const isAction = (
  input: DartObservation | BlackjackDartsAction,
): input is BlackjackDartsAction => "kind" in input;

/** Whether `input` ends the active seat's visit: a stick after a dart, or a dart that makes three or busts. */
function closesVisit(
  input: DartObservation | BlackjackDartsAction,
  open: TurnFact | null,
): boolean {
  const darts: readonly ScoredDart[] = open?.darts ?? [];
  if (isAction(input)) return darts.length > 0;
  return endsByDarts([...darts, input]);
}

const visitActions: DartGameVisitActions<
  Seated<BlackjackDartsSnapshot>,
  BlackjackDartsState,
  BlackjackDartsAction
> = {
  isAction,
  refusal(state, _action, _config, open) {
    if (!isLive(state)) return GAME_ENDED;
    return (open?.darts.length ?? 0) > 0 ? null : STICK_REFUSED;
  },
  effect: () => "CLOSE_VISIT",
  closedByAction: (turn) => !endsByDarts(turn.darts),
};

/**
 * Blackjack Darts' rules for the dart engine shell over one `SHARED` stage
 * (`blackjack-darts.md`): each seat throws one visit in seat order, of one to
 * three darts, ended by a stick (`STICK`), the third dart or a bust.
 */
const blackjackDartsSpec: DartGameSpec<
  Seated<BlackjackDartsSnapshot>,
  BlackjackDartsState,
  BlackjackDartsAction
> = {
  rulesetVersionKey: "BLACKJACK_DARTS_V1",
  stageOwnership: "SHARED",
  fold: foldBlackjackDartsState,
  refusal: (state) => (isLive(state) ? null : GAME_ENDED),
  intent: () => NO_INTENT,
  isVisitOpen: (turn, state) =>
    isLive(state) &&
    turn.completedAt === null &&
    turn.participantRef === state.activeParticipantRef &&
    !endsByDarts(turn.darts),
  wouldComplete: (state, input, _config, open) =>
    isLive(state) &&
    state.seats.filter((seat) => !seat.done).length === 1 &&
    closesVisit(input, open),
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
