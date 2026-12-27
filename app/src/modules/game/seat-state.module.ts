import type { RulesetVersionKey, SeatFact } from "@lib/types";
import { endedRefusal } from "./turn-log.module";
import type { DartGameSpec } from "./interfaces";
import type {
  DartFact,
  DartObservation,
  EngineFacts,
  MultiSeatState,
  SeatFoldStep,
  SeatState,
  TurnFact,
} from "./types";

/**
 * Replays `darts` through `applyDart` one at a time, yielding every
 * intermediate seat state instead of only the final one — the walker the
 * statistics module's derived-aims fold reads its per-dart aim from, since
 * the aim of dart N is a property of the state *before* it, not after.
 * `initial` is never itself returned as a step's `before`/`after`; an empty
 * `darts` yields an empty array.
 */
export function foldSeatSteps<TSeat>(
  darts: readonly DartObservation[],
  initial: TSeat,
  applyDart: (state: TSeat, observation: DartObservation) => TSeat,
): SeatFoldStep<TSeat>[] {
  const steps: SeatFoldStep<TSeat>[] = [];
  let state = initial;
  for (const observation of darts) {
    const before = state;
    state = applyDart(before, observation);
    steps.push({ before, observation, after: state });
  }
  return steps;
}

/** The hit facts of one dart, with the intent and score dropped. */
export function toObservation(dart: DartFact): DartObservation {
  return {
    hitTargetNumber: dart.hitTargetNumber,
    hitZoneKey: dart.hitZoneKey,
    locationX: dart.locationX,
    locationY: dart.locationY,
  };
}

function seatObservations(
  turns: readonly TurnFact[],
  participantRef: string,
): DartObservation[] {
  return turns
    .filter((turn) => turn.participantRef === participantRef)
    .flatMap((turn) => turn.darts.map(toObservation));
}

/**
 * Replays the whole log, per seat, through a ruleset's own dart reducer —
 * the derivation every dart-fed engine's `deriveState()` opens with. Each
 * seat sees only its own turns, so a 1v1 log folds to two independent seat
 * states and a solo log to one, with no branch on seat count anywhere.
 * Built on `foldSeatSteps`: the final state is that walk's last step's
 * `after`, or the seat's initial state when it has thrown nothing.
 *
 * Nothing here is stored: `initialSeatState` rebuilds the starting shape on
 * every read and `applyDart` is pure, so the returned array is fresh each
 * call. A ruleset whose unit of progress is the visit rather than the dart
 * (Score Training, TUOD) folds its turns directly instead.
 */
export function foldSeatStates<TSeat>(
  turns: readonly TurnFact[],
  seats: readonly SeatFact[],
  initialSeatState: (seat: SeatFact) => TSeat,
  applyDart: (state: TSeat, observation: DartObservation) => TSeat,
): TSeat[] {
  return seats.map((seat) => {
    const initial = initialSeatState(seat);
    const steps = foldSeatSteps(
      seatObservations(turns, seat.participantRef),
      initial,
      applyDart,
    );
    return steps.at(-1)?.after ?? initial;
  });
}

/**
 * The derived seat whose throw it is. `activeParticipantRef` is itself
 * derived from the same fold, so the seat it names is always one of
 * `state.seats` — a state that failed that would be a fold bug, not an input
 * a caller can hand in.
 */
export function activeSeatState<TSeat extends SeatState>(
  state: MultiSeatState<TSeat>,
): TSeat {
  return seatStateOf(state, state.activeParticipantRef);
}

/**
 * `isVisitOpen` for a per-seat three-dart race whose seats count their open
 * visit's darts (`dartsInVisit`): open while unstamped, short of
 * `dartsPerVisit`, the active seat's, and that seat's visit still counting
 * darts (Steeplechase, Mulligan).
 */
export function seatVisitOpen(dartsPerVisit: number) {
  return <TSeat extends SeatState & { dartsInVisit: number }>(
    turn: TurnFact,
    state: MultiSeatState<TSeat>,
  ): boolean => {
    if (turn.completedAt !== null || turn.darts.length >= dartsPerVisit)
      return false;
    if (turn.participantRef !== state.activeParticipantRef) return false;
    return activeSeatState(state).dartsInVisit > 0;
  };
}

/**
 * The dart-shell spec of a per-seat race of three-dart visits that stores no
 * intent (Steeplechase, Mulligan, Bingo Darts): `PER_SEAT` stages, every dart
 * refused once the fold leaves `IN_PROGRESS` and `seatVisitOpen` visits. A
 * race's own `wouldComplete` is asked only while the game is in progress;
 * without one the shell plays the dart on a copy.
 */
export function perSeatRaceSpec<
  TConfig,
  TState extends MultiSeatState<SeatState & { dartsInVisit: number }> & {
    status: string;
  },
>(race: {
  rulesetVersionKey: RulesetVersionKey;
  fold: (facts: EngineFacts, config: TConfig) => TState;
  rulesetVersionKeys?: readonly RulesetVersionKey[];
  wouldComplete?: (state: TState, observation: DartObservation) => boolean;
}): DartGameSpec<TConfig, TState> {
  const ended = endedRefusal("game has ended");
  const { wouldComplete } = race;
  return {
    rulesetVersionKey: race.rulesetVersionKey,
    rulesetVersionKeys: race.rulesetVersionKeys,
    stageOwnership: "PER_SEAT",
    fold: race.fold,
    refusal: (state) => (state.status === "IN_PROGRESS" ? null : ended),
    isVisitOpen: seatVisitOpen(3),
    ...(wouldComplete && {
      wouldComplete: (state: TState, input: DartObservation) =>
        state.status === "IN_PROGRESS" && wouldComplete(state, input),
    }),
  };
}

/** The folded seat of `participantRef`, which must be one of `state.seats` (a turn's thrower, the active seat). */
export function seatStateOf<TSeat extends SeatState>(
  state: Pick<MultiSeatState<TSeat>, "seats">,
  participantRef: string,
): TSeat {
  return state.seats.find((seat) => seat.participantRef === participantRef)!;
}

/**
 * Each seat folded from its own turns only, independent of the others, and
 * stamped with its seat facts (Gold Hunt, Indy 500, DOLF and every playoff
 * game).
 */
export function foldEachSeat<TSeat extends SeatState>(
  facts: EngineFacts,
  seatFacts: readonly SeatFact[],
  foldSeat: (
    turns: readonly TurnFact[],
  ) => Omit<TSeat, "participantRef" | "sideKey">,
): TSeat[] {
  return seatFacts.map(
    (seat) =>
      ({
        participantRef: seat.participantRef,
        sideKey: seat.sideKey,
        ...foldSeat(
          facts.turns.filter(
            (turn) => turn.participantRef === seat.participantRef,
          ),
        ),
      }) as TSeat,
  );
}

/**
 * The `refusal` for a seated ruleset whose match can end while another seat
 * still reads `IN_PROGRESS`: `matchEnded` once the match is over, else
 * `seatDone` once the active seat has finished, else `null`.
 */
export function seatedRefusal<
  TState extends MultiSeatState<SeatState & { status: string }> & {
    status: string;
  },
>(matchEnded: string, seatDone: string): (state: TState) => string | null {
  return (state) => {
    if (state.status !== "IN_PROGRESS") return matchEnded;
    return activeSeatState(state).status === "IN_PROGRESS" ? null : seatDone;
  };
}

/**
 * Whether a duration-bounded seat has used up its own budget. A ROUNDS
 * session ends a seat the moment it has thrown its configured number of
 * turns; a MINUTES session ends every seat together when the wall clock
 * expires, but only once the seat has thrown at least one turn, so an
 * expired timer never completes a session nobody played. Score Training
 * counts visits and TUOD counts attempts; the rule is the same either way.
 */
export function durationSeatComplete(
  duration: { durationType: string; durationValue: number },
  unitCount: number,
  timerExpired: boolean,
): boolean {
  if (duration.durationType === "ROUNDS") {
    return unitCount >= duration.durationValue;
  }
  return timerExpired && unitCount >= 1;
}

/**
 * The `activeSeat` completion predicate for a ruleset whose seats carry no
 * `status` of their own: completion was computed alongside `seats`, position
 * by position, so the predicate looks the candidate up by ref and reads the
 * flag at the same index. A candidate that is not in `seats` is not complete
 * — it has thrown nothing at all.
 */
export function completedByIndex<TSeat extends SeatState>(
  seats: readonly TSeat[],
  completedSeats: readonly boolean[],
): (candidate: SeatFact) => boolean {
  return (candidate) => {
    const index = seats.findIndex(
      (seat) => seat.participantRef === candidate.participantRef,
    );
    return index === -1 ? false : completedSeats[index];
  };
}

/**
 * Whether every seat OTHER than `participantRef` has already finished its own
 * session — what separates "this dart completes the active seat" from "this
 * dart completes the whole match" in a `wouldComplete()`. Solo is vacuously
 * true: there is no other seat to wait for. `isComplete` is the caller's own
 * completion rule — a `status` field for the dart-fed engines, a duration
 * budget (`durationSeatComplete`) for TUOD and Score Training, whose seat
 * states carry no `status` at all.
 */
export function otherSeatsComplete<TSeat extends SeatState>(
  seats: readonly TSeat[],
  participantRef: string,
  isComplete: (seat: TSeat) => boolean,
): boolean {
  return seats
    .filter((seat) => seat.participantRef !== participantRef)
    .every(isComplete);
}

/**
 * The next seat still in after `from` in seat order, and whether the walk
 * wrapped to a new round (Knockout, High and Low). With no other seat in,
 * `from` itself.
 */
export function nextSeatIn(
  order: readonly string[],
  from: string,
  isIn: (ref: string) => boolean,
): { ref: string; wrapped: boolean } {
  const start = order.indexOf(from);
  for (let step = 1; step <= order.length; step += 1) {
    const index = (start + step) % order.length;
    if (isIn(order[index]!)) {
      return { ref: order[index]!, wrapped: start + step >= order.length };
    }
  }
  return { ref: from, wrapped: false };
}

/**
 * The outcome of a last-seat-standing game (Knockout, High and Low): one
 * seat still in wins and is the active seat; otherwise `active` throws.
 */
export function lastStandingOutcome(
  seats: readonly (Pick<SeatFact, "participantRef" | "sideKey"> & {
    out: boolean;
  })[],
  active: string,
) {
  const standing = seats.filter((seat) => !seat.out);
  const winner = standing.length === 1 ? standing[0]! : null;
  return {
    activeParticipantRef: winner?.participantRef ?? active,
    status: winner ? ("COMPLETE" as const) : ("IN_PROGRESS" as const),
    winningSideKey: winner?.sideKey ?? null,
  };
}
