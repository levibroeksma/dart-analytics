import type {
  ReplayCell,
  ReplayMark,
  ReplayPresenter,
  ReplaySessionLine,
  ReplayStep,
} from "@lib/types";
import type {
  DartObservation,
  MultiSeatState,
  SeatState,
  TurnFact,
} from "@modules/types";

export const EMPTY_LINE: ReplaySessionLine = { entries: [], curves: [] };

export function seatsOf<TSeat extends SeatState>(
  state: unknown,
): readonly TSeat[] {
  return (state as MultiSeatState<TSeat>).seats;
}

/**
 * The seat `participantId` holds in a replayed state.
 * @throws when it holds none -- `foldReplay` only yields steps whose every
 *   turn's participant is seated.
 */
export function seatIn<TSeat extends SeatState>(
  state: unknown,
  participantId: string,
): TSeat {
  const seat = seatsOf<TSeat>(state).find(
    (candidate) => candidate.participantRef === participantId,
  );
  if (!seat) throw new Error(`No seat for participant ${participantId}.`);
  return seat;
}

export function valueCell(label: string, value: string | number): ReplayCell {
  return { kind: "value", label, value: String(value) };
}

export function hitsCell(hits: readonly boolean[]): ReplayCell {
  return {
    kind: "marks",
    label: "Hits",
    marks: hits.map((hit): ReplayMark => (hit ? "hit" : "miss")),
  };
}

/** A seat's final progress: the target it stopped at, or its finished status. */
export function progressLabel(status: string, target: string): string {
  return status === "IN_PROGRESS"
    ? target
    : status.charAt(0) + status.slice(1).toLowerCase();
}

export function observationsOf(turn: TurnFact): DartObservation[] {
  return turn.darts.map((dart) => ({
    hitTargetNumber: dart.hitTargetNumber,
    hitZoneKey: dart.hitZoneKey,
    locationX: dart.locationX,
    locationY: dart.locationY,
  }));
}

/** One entry per seat, read off the state after the session's last loaded turn. */
export function finalLine<TSeat extends SeatState>(
  steps: readonly ReplayStep[],
  label: string,
  read: (seat: TSeat) => string | number,
): ReplaySessionLine {
  const last = steps.at(-1);
  if (!last) return EMPTY_LINE;
  return {
    entries: seatsOf<TSeat>(last.after).map((seat) => ({
      participantId: seat.participantRef,
      label,
      value: String(read(seat)),
    })),
    curves: [],
  };
}

/**
 * A seated game's presenter read off the play page: `cells` from the
 * thrower's seat before and after the visit, as label/value pairs; the session
 * line is each seat's `label` read by `read`.
 */
export function seatPresenter<TSeat extends SeatState>(
  cells: (
    prior: TSeat,
    seat: TSeat,
    turn: TurnFact,
  ) => [string, string | number][],
  label: string,
  read: (seat: TSeat) => string | number,
): ReplayPresenter {
  return {
    turn({ turn, before, after }) {
      const prior = seatIn<TSeat>(before, turn.participantRef);
      const seat = seatIn<TSeat>(after, turn.participantRef);
      return cells(prior, seat, turn).map(([name, value]) =>
        valueCell(name, value),
      );
    },
    session: (steps) => finalLine<TSeat>(steps, label, read),
  };
}
