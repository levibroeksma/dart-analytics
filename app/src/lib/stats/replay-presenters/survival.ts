import { highAndLowResultLabel } from "@lib/game/high-and-low-seats";
import { knockoutResultLabel } from "@lib/game/knockout-seats";
import { oversResultLabel } from "@lib/game/overs-seats";
import {
  finalLine,
  seatIn,
  seatPresenter,
  valueCell,
} from "@lib/stats/replay-presenters/shared";
import type { ReplayPresenter } from "@lib/types";
import type {
  CastleSeatState,
  HighAndLowSeatState,
  KillerSeatState,
  KnockoutSeatState,
  OversSeatState,
  SeatState,
  WarfareSeatState,
} from "@modules/types";

/**
 * Killer, read off the play page: the thrower's lives after the visit and the
 * lives it took; the session line is each seat's lives left.
 */
export const KILLER = seatPresenter<KillerSeatState>(
  (prior, seat) => {
    return [
      ["Lives", seat.lives],
      ["Taken", seat.livesTaken - prior.livesTaken],
    ];
  },
  "Lives",
  (seat) => seat.lives,
);

/**
 * Castle, read off the play page: the thrower's bricks after the visit, the
 * bricks it built and the bricks it removed from the other castle; the
 * session line is each seat's bricks.
 */
export const CASTLE = seatPresenter<CastleSeatState>(
  (prior, seat) => {
    return [
      ["Bricks", seat.bricks],
      ["Built", seat.built - prior.built],
      ["Removed", seat.removed - prior.removed],
    ];
  },
  "Bricks",
  (seat) => seat.bricks,
);

/**
 * Warfare, read off the play page: the enemy soldiers the visit took, own
 * soldiers it lost to friendly fire, and the thrower's soldiers left; the
 * session line is each seat's soldiers left.
 */
export const WARFARE = seatPresenter<WarfareSeatState>(
  (prior, seat) => [
    ["Taken", seat.taken - prior.taken],
    ["Own lost", seat.friendlyFire - prior.friendlyFire],
    ["Soldiers", seat.alive.length],
  ],
  "Soldiers",
  (seat) => seat.alive.length,
);

/**
 * Overs, read off the play page: the target the visit faced, how it went
 * (`Set`, `Beat`, `Fail`) and the lives left after it; the session line is
 * each seat's lives.
 */
export const OVERS = seatPresenter<OversSeatState>(
  (prior, seat) => [
    ["Target", prior.target ?? "—"],
    ["Result", oversResultLabel(seat.last)],
    ["Lives", seat.lives],
  ],
  "Lives",
  (seat) => seat.lives,
);

/**
 * A last-seat-standing game against one shared target, read off the play
 * page: the target the visit faced (`—` for the opening visit), how it went
 * and the seat's tally after it; the session line is each seat's tally.
 */
function sharedTargetPresenter<
  TSeat extends SeatState & { last: string | null },
>(
  resultLabel: (last: TSeat["last"]) => string,
  tallyLabel: string,
  tally: (seat: TSeat) => number,
): ReplayPresenter {
  return {
    turn({ turn, before, after }) {
      const seat = seatIn<TSeat>(after, turn.participantRef);
      const target =
        (before as { target: number | null } | null)?.target ?? null;
      return [
        valueCell("Target", target ?? "—"),
        valueCell("Result", resultLabel(seat.last)),
        valueCell(tallyLabel, tally(seat)),
      ];
    },
    session: (steps) => finalLine<TSeat>(steps, tallyLabel, tally),
  };
}

/** Knockout: `Set`, `Survived` or `Strike`, then the strikes after it. */
export const KNOCKOUT = sharedTargetPresenter<KnockoutSeatState>(
  knockoutResultLabel,
  "Strikes",
  (seat) => seat.strikes,
);

/** High and Low: `Set`, `Beat` or `Miss`, then the lives left after it. */
export const HIGH_AND_LOW = sharedTargetPresenter<HighAndLowSeatState>(
  highAndLowResultLabel,
  "Lives",
  (seat) => seat.lives,
);
