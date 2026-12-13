import { seatLabelReadouts } from "@lib/game/play-screen.data";
import { seatRaceBoardPlay, storeFoldedState } from "@lib/game/seat-race-play";
import { dolfParLabel, dolfSeatResult } from "@lib/game/dolf-seats";
import type { DolfSeatState } from "@modules/types";
import type { DolfPlayContext } from "./types";
import {
  DOLF_HOLES,
  DolfEngine,
  dolfDartKind,
  foldDolfState,
} from "@modules/game/dolf.engine.module";

type DolfLabel = "total" | "hole" | "left" | "now";

/** Preview hits: a dart in the hole's number, or an inner bull's bonus. */
const HOLE_HITS = new Set(["EAGLE", "BIRDIE", "PAR", "BONUS"]);

/** `dolfPlay`'s seat readouts; each reads its instance through `this`. */
const dolfPlayReadouts = {
  state: storeFoldedState(foldDolfState),

  /** Play-header subtitle: `20 holes · Lowest wins`; blank before config loads. */
  subtitle(this: DolfPlayContext): string {
    return this.state() ? `${DOLF_HOLES} holes · Lowest wins` : "";
  },

  /** Total against par, the hole (`4/20`), counted darts left on it and the open hole's score so far. */
  ...seatLabelReadouts<DolfPlayContext, DolfSeatState, DolfLabel>({
    total: (seat) => dolfParLabel(seat.total),
    hole: (seat) => `${seat.hole}/${DOLF_HOLES}`,
    left: (seat) => String(seat.dartsLeft),
    now: (seat) => dolfParLabel(seat.holeSoFar),
  }),
};

export function dolfPlay() {
  return seatRaceBoardPlay(
    {
      gameTypeKey: "DOLF",
      rulesetVersionKey: "DOLF_V1",
      isEngine: (engine): engine is DolfEngine => engine instanceof DolfEngine,
      previewHit: (dart, _config, visitIndex) =>
        HOLE_HITS.has(dolfDartKind(dart, visitIndex + 1)),
      seatResult: dolfSeatResult,
      noWinner: "Draw",
    },
    dolfPlayReadouts,
  );
}
