import {
  foldIndy500State,
  indy500VisitResult,
} from "@modules/game/indy-500.engine.module";
import type { Indy500SeatResult, Indy500Snapshot, Seated } from "@lib/types";
import type { Indy500SeatState, TurnFact } from "@modules/types";

/** Projects one folded Indy 500 seat to its stored result row. */
export function indy500SeatResult(seat: Indy500SeatState): Indy500SeatResult {
  return {
    participantRef: seat.participantRef,
    sideKey: seat.sideKey,
    total: seat.total,
    visits: seat.visits,
    pitStops: seat.pitStops,
    busts: seat.busts,
  };
}

/**
 * The last-visit tile text for a seat's last closed visit (a turn stamped
 * complete, which a bust or the winning dart does early): `Bust`, `Pit`,
 * `Pit +40`, `+60` or `0`; `—` before a first visit.
 */
export function indy500LastVisitLabel(
  turns: readonly TurnFact[],
  config: Seated<Indy500Snapshot>,
  participantRef: string,
): string {
  const own = turns.filter((turn) => turn.participantRef === participantRef);
  const closed = own.filter((turn) => turn.completedAt !== null);
  if (closed.length === 0) return "—";
  const seatAfter = (visits: readonly TurnFact[]) =>
    foldIndy500State({ stages: [], turns: [...visits] }, config).seats.find(
      (seat) => seat.participantRef === participantRef,
    )!;
  return indy500VisitResult(seatAfter(closed.slice(0, -1)), seatAfter(closed));
}
