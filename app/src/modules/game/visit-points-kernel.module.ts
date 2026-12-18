import { boardScore } from "./board-progression.module";
import { activeSeat } from "./seat-rota.module";
import {
  completedByIndex,
  foldEachSeat,
  lastStandingOutcome,
  nextSeatIn,
} from "./seat-state.module";
import { scoreCompareOutcome } from "./match-outcome.module";
import { endedRefusal } from "./turn-log.module";
import type { SeatFact } from "@lib/types";
import type {
  DartFact,
  DartObservation,
  EngineFacts,
  LastStandingTally,
  LastStandingWalk,
  PlayoffSeats,
  PlayoffStanding,
  SeatState,
  TurnFact,
  VisitPointsSeat,
} from "@modules/types";
import type { DartGameSpec, VisitPointsRules } from "@modules/interfaces";

/** The seat before any turn: no visits, no points, no open visit. */
const INITIAL_VISIT_POINTS_SEAT: VisitPointsSeat = Object.freeze({
  visits: 0,
  points: 0,
  lastVisitTotal: null,
  openTotal: 0,
  dartsInVisit: 0,
  dartsThrown: 0,
  voids: 0,
  busts: 0,
  scoringVisits: 0,
});

/**
 * The Visit points kernel's one reducer (Pattern 18 §Rule-kernel families).
 * A turn's total is its dart sum, or its stored `totalScore` when it has no
 * darts (a keypad visit). A turn closes at `rules.dartsPerVisit` darts or
 * when dartless, and adds `rules.points(total)` — or `rules.visitPoints` of
 * its darts and the seat's zero-based visit index; a shorter turn is the open
 * visit, counted in `openTotal`/`dartsInVisit` but not yet scored. A visit
 * `rules.voids` marks books nothing; one that would pass `rules.goal` is a
 * bust and books nothing.
 */
export function applyVisitPointsTurn(
  seat: VisitPointsSeat,
  turn: TurnFact,
  rules: VisitPointsRules,
): VisitPointsSeat {
  const darts = turn.darts.length;
  const total =
    darts === 0
      ? turn.totalScore
      : turn.darts.reduce((sum, dart) => sum + dart.score, 0);
  const dartsThrown = seat.dartsThrown + darts;
  if (darts > 0 && darts < rules.dartsPerVisit && turn.completedAt === null) {
    return { ...seat, openTotal: total, dartsInVisit: darts, dartsThrown };
  }
  const voided = rules.voids?.(turn.darts) ?? false;
  const earned = voided
    ? 0
    : rules.visitPoints
      ? rules.visitPoints(turn.darts, seat.visits)
      : rules.points(total);
  const busted = rules.goal !== undefined && seat.points + earned > rules.goal;
  const booked = busted ? 0 : earned;
  return {
    visits: seat.visits + 1,
    points: seat.points + booked,
    lastVisitTotal: total,
    openTotal: 0,
    dartsInVisit: 0,
    dartsThrown,
    voids: seat.voids + (voided ? 1 : 0),
    busts: seat.busts + (busted ? 1 : 0),
    scoringVisits: seat.scoringVisits + (booked > 0 ? 1 : 0),
  };
}

/**
 * Steps one turn through a tally's kernel seat in place (Overs, Knockout);
 * true when the turn closed a visit, so the game judges its total.
 */
export function stepClosesVisit(
  tally: { kernel: VisitPointsSeat },
  turn: TurnFact,
  rules: VisitPointsRules,
): boolean {
  const before = tally.kernel.visits;
  tally.kernel = applyVisitPointsTurn(tally.kernel, turn, rules);
  return tally.kernel.visits !== before;
}

/** A visit-total seat state's kernel fields: points as `total`, closed visits and the open board visit (Overs, Knockout). */
export function visitTotalSeatFields(kernel: VisitPointsSeat): Pick<
  VisitPointsSeat,
  "visits" | "openTotal" | "dartsInVisit"
> & {
  total: number;
} {
  return {
    total: kernel.points,
    visits: kernel.visits,
    openTotal: kernel.openTotal,
    dartsInVisit: kernel.dartsInVisit,
  };
}

/**
 * A last-seat-standing seat's shared fields (Knockout, High and Low): the
 * kernel fields, last closed total, highest visit, how the last visit went,
 * whether the seat is out and its place once out (last out is 2nd).
 */
export function placedVisitSeatFields<TTally extends LastStandingTally>(
  seat: Pick<SeatFact, "participantRef" | "sideKey">,
  tally: TTally,
  order: readonly string[],
  outOrder: readonly string[],
) {
  const outIndex = outOrder.indexOf(seat.participantRef);
  return {
    participantRef: seat.participantRef,
    sideKey: seat.sideKey,
    ...visitTotalSeatFields(tally.kernel),
    lastVisitTotal: tally.kernel.lastVisitTotal,
    highest: tally.highest,
    last: tally.last as TTally["last"],
    out: outIndex >= 0,
    outPlace: outIndex >= 0 ? order.length - outIndex : null,
  };
}

/** Passes the turn to the next seat still in after `from`, counting a new round on a wrap. */
export function passToNextSeatIn(
  walk: LastStandingWalk,
  from: string,
  order: readonly string[],
) {
  const next = nextSeatIn(order, from, (ref) => !walk.outOrder.includes(ref));
  walk.active = next.ref;
  if (next.wrapped) walk.round += 1;
}

/**
 * Folds a last-seat-standing game (Knockout, High and Low) on one `SHARED`
 * stage: every turn in write order through its thrower's visit-total tally;
 * `step` judges each closed visit and moves the walk; an open turn keeps its
 * thrower active. Returns the walk (without `active`), the placed seats with
 * the game's `seatExtras`, and the outcome: one seat still in wins.
 */
export function foldLastStanding<
  TTally extends LastStandingTally,
  TWalk extends LastStandingWalk,
  TExtra extends object,
>(
  facts: EngineFacts,
  seats: readonly Pick<SeatFact, "participantRef" | "sideKey">[],
  rules: {
    freshTally(): TTally;
    walk: Omit<TWalk, keyof LastStandingWalk>;
    step(
      walk: TWalk,
      ref: string,
      tally: TTally,
      order: readonly string[],
      tallies: ReadonlyMap<string, TTally>,
    ): void;
    seatExtras(tally: TTally): TExtra;
  },
) {
  const order = seats.map((seat) => seat.participantRef);
  const tallies = new Map(order.map((ref) => [ref, rules.freshTally()]));
  const walk = {
    target: null,
    active: order[0]!,
    round: 1,
    outOrder: [],
    ...rules.walk,
  } as unknown as TWalk;
  for (const turn of facts.turns) {
    const tally = tallies.get(turn.participantRef);
    if (!tally || !stepClosesVisit(tally, turn, VISIT_TOTAL_RULES)) continue;
    rules.step(walk, turn.participantRef, tally, order, tallies);
  }
  const open = facts.turns.at(-1);
  if (open?.completedAt === null) walk.active = open.participantRef;
  const placed = seats.map((seat) => {
    const tally = tallies.get(seat.participantRef)!;
    return {
      ...placedVisitSeatFields(seat, tally, order, walk.outOrder),
      ...rules.seatExtras(tally),
    };
  });
  const { active, ...rest } = walk;
  return { ...lastStandingOutcome(placed, active), ...rest, seats: placed };
}

/** Folds one seat's turns, in write order, from the initial seat. */
export function foldVisitPoints(
  turns: readonly TurnFact[],
  rules: VisitPointsRules,
): VisitPointsSeat {
  return turns.reduce(
    (seat, turn) => applyVisitPointsTurn(seat, turn, rules),
    INITIAL_VISIT_POINTS_SEAT,
  );
}

/**
 * The darts a visit would hold if `observation` closed it: the open turn's
 * darts plus the new one, or `null` when the open turn is not one dart short
 * of `dartsPerVisit`. Only the fields a `VisitPointsRules` reads are set.
 */
export function closingVisitDarts(
  open: TurnFact | null,
  observation: DartObservation,
  dartsPerVisit: number,
): DartFact[] | null {
  if (open?.darts.length !== dartsPerVisit - 1) return null;
  return [
    ...open.darts,
    {
      hitTargetNumber: observation.hitTargetNumber,
      hitZoneKey: observation.hitZoneKey,
      score: boardScore(observation.hitTargetNumber, observation.hitZoneKey),
    } as DartFact,
  ];
}

/** The folded state a visit-race spec reads: an outcome, the active seat and each seat's running total. */
type VisitRaceState = {
  status: string;
  activeParticipantRef: string;
  seats: readonly { participantRef: string; total: number }[];
};

/**
 * `DartGameSpec.isVisitOpen` for a visit-race game: a turn takes darts until
 * it holds `dartsPerVisit`, and only while the game is `IN_PROGRESS`.
 */
export function visitRaceVisitOpen(
  dartsPerVisit: number,
): (turn: TurnFact, state: VisitRaceState) => boolean {
  return (turn, state) =>
    turn.completedAt === null &&
    turn.darts.length < dartsPerVisit &&
    state.status === "IN_PROGRESS";
}

/**
 * `DartGameSpec.wouldComplete` for a visit-race game: only the dart that
 * closes the active seat's open visit can end it, and `finishes` judges the
 * seat's total before the visit against the visit's darts.
 */
export function visitRaceWouldComplete(
  dartsPerVisit: number,
  finishes: (seatTotal: number, visitDarts: readonly DartFact[]) => boolean,
): (
  state: VisitRaceState,
  observation: DartObservation,
  config: unknown,
  open: TurnFact | null,
) => boolean {
  return (state, observation, _config, open) => {
    const darts = closingVisitDarts(open, observation, dartsPerVisit);
    if (state.status !== "IN_PROGRESS" || darts === null) return false;
    const seat = state.seats.find(
      (candidate) => candidate.participantRef === state.activeParticipantRef,
    )!;
    return finishes(seat.total, darts);
  };
}

/**
 * The outcome of a race to exactly `target` on one `SHARED` stage: the first
 * seat whose total equals it wins at once and keeps the turn; until then the
 * rota's seat is up. Fives and Gotcha fold to this shape.
 */
export function exactTargetRaceOutcome<
  TSeat extends { participantRef: string; sideKey: string; total: number },
>(
  seats: TSeat[],
  target: number,
  facts: EngineFacts,
  seatFacts: readonly SeatFact[],
) {
  const winner = seats.find((seat) => seat.total === target);
  return {
    activeParticipantRef:
      winner?.participantRef ??
      activeSeat(facts, seatFacts, "SHARED").participantRef,
    status: winner ? ("COMPLETE" as const) : ("IN_PROGRESS" as const),
    winningSideKey: winner?.sideKey ?? null,
    seats,
  };
}

const KEYPAD_GAME_ENDED = endedRefusal("game has ended");

/** Darts in one visit of a keypad-or-board race. */
const RACE_DARTS_PER_VISIT = 3;

/** Visit points rules of a game that only judges the three-dart visit total (Score Training, Overs, Knockout): a visit scores its total. */
export const VISIT_TOTAL_RULES: VisitPointsRules = {
  dartsPerVisit: RACE_DARTS_PER_VISIT,
  points: (total) => total,
};

const KEYPAD_OPEN_VISIT_REFUSAL =
  "Finish the open visit on the board before entering a keypad total.";

/** Whether a keypad visit total is a whole number from 0 to `maxVisit`. */
export function isKeypadVisitTotal(total: number, maxVisit: number): boolean {
  return Number.isInteger(total) && total >= 0 && total <= maxVisit;
}

/**
 * The keypad half of a seated board-or-keypad game (Gotcha, Overs): a
 * number is one whole visit, refused once the game ends, while a board visit
 * is open, or outside 0 to `maxVisit`.
 */
export function keypadVisitInput<
  TConfig,
  TState extends { status: string; activeParticipantRef: string },
>(maxVisit: number): Pick<DartGameSpec<TConfig, TState, number>, "visitInput"> {
  return {
    visitInput: {
      isVisit: (input): input is number => typeof input === "number",
      refusal: (state, input, _config, open) => {
        if (state.status !== "IN_PROGRESS") return KEYPAD_GAME_ENDED;
        if (open !== null) return KEYPAD_OPEN_VISIT_REFUSAL;
        if (!isKeypadVisitTotal(input, maxVisit))
          return `Enter a score between 0 and ${maxVisit}.`;
        return null;
      },
      total: (_state, input) => input,
    },
  };
}

/**
 * The whole dart-shell spec of a seated three-dart visit game judged on the
 * visit total over one `SHARED` stage (Overs, Knockout): board darts or one
 * keypad total of at most `maxVisit`, refused once the game ends, and
 * `wouldComplete` asking `visitEndsGame` about the visit's total — a keypad
 * number while no board visit is open, or the board dart that closes one.
 */
export function keypadVisitRaceSpec<
  TConfig,
  TState extends VisitRaceState,
>(options: {
  rulesetVersionKey: DartGameSpec<TConfig, TState, number>["rulesetVersionKey"];
  fold: (facts: EngineFacts, config: TConfig) => TState;
  maxVisit: number;
  visitEndsGame: (state: TState, total: number) => boolean;
}): DartGameSpec<TConfig, TState, number> {
  const { maxVisit, visitEndsGame } = options;
  return {
    rulesetVersionKey: options.rulesetVersionKey,
    stageOwnership: "SHARED",
    fold: options.fold,
    refusal: (state) =>
      state.status === "IN_PROGRESS" ? null : KEYPAD_GAME_ENDED,
    isVisitOpen: visitRaceVisitOpen(RACE_DARTS_PER_VISIT),
    wouldComplete: (state, input, _config, open) => {
      if (typeof input === "number") {
        return open === null && isKeypadVisitTotal(input, maxVisit)
          ? visitEndsGame(state, input)
          : false;
      }
      const darts = closingVisitDarts(open, input, RACE_DARTS_PER_VISIT);
      if (darts === null) return false;
      return visitEndsGame(
        state,
        darts.reduce((sum, dart) => sum + dart.score, 0),
      );
    },
    ...keypadVisitInput<TConfig, TState>(maxVisit),
    coordinateCapture: true,
    liveTotal: true,
  };
}

/** A seat of a fixed-rounds game: its closed visits. */
type RoundsSeat = { participantRef: string; sideKey: string; visits: number };

/**
 * A fixed-rounds `PER_SEAT` game's outcome (Ace, Gold Hunt): a seat is done
 * after `rounds` visits; once every seat is, the highest `metric` wins and
 * equal highest is a `TIE`. The active seat is the next one still throwing.
 */
export function roundsOutcome<TSeat extends RoundsSeat>(
  seats: readonly TSeat[],
  facts: EngineFacts,
  seatFacts: readonly SeatFact[],
  rounds: number,
  metric: (seat: TSeat) => number,
) {
  const completed = seats.map((seat) => seat.visits >= rounds);
  const outcome = scoreCompareOutcome(
    seats.map((seat, index) => ({
      sideKey: seat.sideKey,
      completed: completed[index],
      metric: metric(seat),
    })),
    "HIGHEST",
    "IN_PROGRESS",
  );
  const active = activeSeat(
    facts,
    seatFacts,
    "PER_SEAT",
    completedByIndex(seats, completed),
  );
  return {
    activeParticipantRef: active.participantRef,
    status: outcome.status,
    winningSideKey: outcome.winningSideKey,
  };
}

const ROUNDS_GAME_ENDED = endedRefusal("game has ended");

/**
 * The shell hooks of a fixed-rounds game (Ace, Gold Hunt): darts are refused
 * once it ends, a visit is always `dartsPerVisit` darts, and the last dart
 * of the last seat's final round completes it.
 */
export function roundsVisitSpec<
  TConfig extends { rounds: number },
  TState extends {
    status: string;
    activeParticipantRef: string;
    seats: readonly RoundsSeat[];
  },
>(
  dartsPerVisit: number,
): Pick<
  DartGameSpec<TConfig, TState>,
  "refusal" | "isVisitOpen" | "wouldComplete"
> {
  const isLive = (state: TState) => state.status === "IN_PROGRESS";
  return {
    refusal: (state) => (isLive(state) ? null : ROUNDS_GAME_ENDED),
    isVisitOpen: (turn, state) =>
      isLive(state) &&
      turn.completedAt === null &&
      turn.darts.length < dartsPerVisit,
    wouldComplete: (state, _observation, config, open) => {
      if (!isLive(state)) return false;
      if ((open?.darts.length ?? 0) !== dartsPerVisit - 1) return false;
      return state.seats.every(
        (seat) =>
          seat.visits >=
          config.rounds -
            (seat.participantRef === state.activeParticipantRef ? 1 : 0),
      );
    },
  };
}

/** The seats holding the best of `values` (`best` direction) among `pool`. */
function bestSeats(
  pool: readonly number[],
  value: (seat: number) => number,
  best: "LOWEST" | "HIGHEST",
): number[] {
  const values = pool.map(value);
  const top = best === "LOWEST" ? Math.min(...values) : Math.max(...values);
  return pool.filter((_, index) => values[index] === top);
}

/**
 * A fixed-visits game decided by its best total, with ties played off a
 * visit at a time (Golf Darts' hole-1 playoff, Bowling Darts' tie-break
 * frame): once every seat has thrown `regular` visits, the single best total
 * wins; seats level on it throw one more visit each, and the single best
 * value of that round wins, else those still level throw again.
 */
export function playoffStanding(
  seats: PlayoffSeats,
  regular: number,
  best: "LOWEST" | "HIGHEST",
): PlayoffStanding {
  const needs = seats.visits.map(() => regular);
  if (seats.visits.some((visits) => visits < regular))
    return { status: "IN_PROGRESS", winner: null, needs };
  const all = seats.visits.map((_, seat) => seat);
  let tied = bestSeats(all, (seat) => seats.totals[seat], best);
  for (let round = 0; tied.length > 1; round += 1) {
    if (tied.some((seat) => seats.visits[seat] <= regular + round)) {
      const owed = needs.map((count, seat) =>
        tied.includes(seat) ? regular + round + 1 : count,
      );
      return { status: "IN_PROGRESS", winner: null, needs: owed };
    }
    tied = bestSeats(tied, (seat) => seats.playoff(seat, round), best);
  }
  return { status: "COMPLETE", winner: tied[0], needs };
}

/**
 * Folds a `PER_SEAT` fixed-visits game with a tie playoff (Golf Darts,
 * Bowling Darts): each seat's own turns through `foldSeat`, the standing
 * over every seat, the active seat (the next one still owed a visit) and
 * whether a playoff past the `regular` visits has started or is owed.
 */
export function foldPlayoffGame<TSeat extends SeatState & { visits: number }>(
  facts: EngineFacts,
  seatFacts: readonly SeatFact[],
  foldSeat: (
    turns: readonly TurnFact[],
  ) => Omit<TSeat, "participantRef" | "sideKey">,
  standingOf: (seats: readonly TSeat[]) => PlayoffStanding,
  regular: number,
) {
  const seats = foldEachSeat<TSeat>(facts, seatFacts, foldSeat);
  const standing = standingOf(seats);
  const active = activeSeat(
    facts,
    seatFacts,
    "PER_SEAT",
    completedByIndex(
      seats,
      seats.map((seat, index) => seat.visits >= standing.needs[index]),
    ),
  );
  return {
    activeParticipantRef: active.participantRef,
    status: standing.status,
    winningSideKey:
      standing.winner === null ? null : seats[standing.winner].sideKey,
    playoff:
      seats.some((seat) => seat.visits > regular) ||
      standing.needs.some((owed) => owed > regular),
    seats,
  };
}
