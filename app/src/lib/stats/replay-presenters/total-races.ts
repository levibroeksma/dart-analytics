import {
  finalLine,
  seatIn,
  seatPresenter,
  valueCell,
} from "@lib/stats/replay-presenters/shared";
import { bull500Unlocked } from "@modules/game/bull-500.engine.module";
import { gotchaVisitResult } from "@modules/game/gotcha.engine.module";
import { indy500VisitResult } from "@modules/game/indy-500.engine.module";
import type { ReplayPresenter } from "@lib/types";
import type {
  AceSeatState,
  Bull500SeatState,
  FivesSeatState,
  GotchaSeatState,
  Indy500SeatState,
  ScramSeatState,
  SeatState,
  ShootOutSeatState,
  TurnFact,
} from "@modules/types";

/**
 * A running-total race read off the play page: the visit's figure (its dart
 * sum unless `visit` says otherwise), what `result` says it did, and the
 * running total; the session line is each seat's total.
 */
function totalRacePresenter<TSeat extends SeatState & { total: number }>(
  result: (turn: TurnFact, prior: TSeat, seat: TSeat) => string,
  visit: (turn: TurnFact, prior: TSeat, seat: TSeat) => number = (turn) =>
    turn.totalScore,
): ReplayPresenter {
  return seatPresenter<TSeat>(
    (prior, seat, turn) => [
      ["Visit", visit(turn, prior, seat)],
      ["Result", result(turn, prior, seat)],
      ["Total", seat.total],
    ],
    "Total",
    (seat) => seat.total,
  );
}

/**
 * Fives: `Void` for an off-board dart, `Bust` for an overshoot, else the
 * fives points the visit booked (`0` when its total does not divide by 5).
 */
export const FIVES = totalRacePresenter<FivesSeatState>(
  (_turn, prior, seat) => {
    if (seat.voids > prior.voids) return "Void";
    if (seat.busts > prior.busts) return "Bust";
    const booked = seat.total - prior.total;
    return booked > 0 ? `+${booked}` : "0";
  },
);

/**
 * Ace, read off the play page: the visit's board total, the Ace points it
 * booked on the round's target and the running total; the session line is
 * each seat's total.
 */
export const ACE: ReplayPresenter = {
  turn({ turn, before, after }) {
    const prior = seatIn<AceSeatState>(before, turn.participantRef);
    const seat = seatIn<AceSeatState>(after, turn.participantRef);
    const booked = seat.total - prior.total;
    return [
      valueCell("Visit", turn.totalScore),
      valueCell("Result", booked > 0 ? `+${booked}` : "0"),
      valueCell("Total", seat.total),
    ];
  },
  session: (steps) =>
    finalLine<AceSeatState>(steps, "Total", (seat) => seat.total),
};

/**
 * Shoot Out: the numbers the visit closed, the points it booked (hits times
 * the open count) and the running total; the session line is each total.
 */
export const SHOOT_OUT = seatPresenter<ShootOutSeatState>(
  (prior, seat) => [
    ["Closed", seat.closed.slice(prior.closed.length).join(" ") || "—"],
    ["Points", seat.total - prior.total],
    ["Total", seat.total],
  ],
  "Total",
  (seat) => seat.total,
);

/**
 * Scram: the role the thrower held for the visit, the points it scored (a
 * Stopper's visit scores none) and the running total; the session line is
 * each Scorer total.
 */
export const SCRAM = seatPresenter<ScramSeatState>(
  (prior, seat) => [
    ["Role", prior.role === "STOPPER" ? "Stopper" : "Scorer"],
    ["Points", seat.total - prior.total],
    ["Total", seat.total],
  ],
  "Total",
  (seat) => seat.total,
);

/**
 * Gotcha: `Bust` for an overshoot, `Kill` when the visit reset an opponent
 * (`Kill ×2` for two), else the points it booked; the total is the thrower's.
 */
export const GOTCHA = totalRacePresenter<GotchaSeatState>(
  (_turn, prior, seat) => gotchaVisitResult(prior, seat),
);

/**
 * Indy 500: `Bust`, `Pit` for a cleared pit stop (`Pit +40` with points
 * after it), else the points it booked; the visit's figure is those points,
 * never the dart sum.
 */
export const INDY_500 = totalRacePresenter<Indy500SeatState>(
  (_turn, prior, seat) => indy500VisitResult(prior, seat),
  (_turn, prior, seat) => seat.total - prior.total,
);

/**
 * Bull 500: the visit's figure is the points it booked, never the dart sum
 * (a bull stores 25 or 50). `Locked` when no bull was hit, `Bull` when one was
 * hit but no scoring dart followed, else `Scored`.
 */
export const BULL_500 = totalRacePresenter<Bull500SeatState>(
  (turn, _prior, seat) => {
    if (seat.latestPoints > 0) return "Scored";
    return bull500Unlocked(turn.darts) ? "Bull" : "Locked";
  },
  (_turn, _prior, seat) => seat.latestPoints,
);
