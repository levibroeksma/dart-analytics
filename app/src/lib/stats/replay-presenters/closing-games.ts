import { bedMarks } from "@lib/game/shove-hapenny-seats";
import { seatPresenter } from "@lib/stats/replay-presenters/shared";
import {
  NEIGHBOURS_TARGETS,
  targetsMarked,
} from "@modules/game/neighbours.engine.module";
import { closedBeds } from "@modules/game/shove-hapenny.engine.module";
import type {
  NeighboursSeatState,
  ShoveHapennySeatState,
} from "@modules/types";

/**
 * Shove Ha'penny: the marks the visit put on the thrower's beds, the marks it
 * gifted, and the beds closed after it, of nine; the session line is each
 * seat's beds closed.
 */
export const SHOVE_HAPENNY = seatPresenter<ShoveHapennySeatState>(
  (prior, seat) => [
    ["Marks", bedMarks(seat) - bedMarks(prior)],
    ["Gifted", seat.gifted - prior.gifted],
    ["Closed", `${closedBeds(seat)}/9`],
  ],
  "Closed",
  (seat) => closedBeds(seat),
);

/**
 * Neighbours: the targets each visit marked and the thrower's card after it;
 * the session line is each seat's targets marked of 23.
 */
export const NEIGHBOURS = seatPresenter<NeighboursSeatState>(
  (prior, seat) => [
    ["Marked", targetsMarked(seat) - targetsMarked(prior)],
    ["Card", `${targetsMarked(seat)}/${NEIGHBOURS_TARGETS}`],
  ],
  "Targets",
  targetsMarked,
);
