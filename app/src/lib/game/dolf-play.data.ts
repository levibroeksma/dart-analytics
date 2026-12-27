import { seatLabelReadouts } from "@lib/game/play-screen.data";
import { seatRaceBoardPlay, storeFoldedState } from "@lib/game/seat-race-play";
import { dolfParLabel, dolfSeatResult } from "@lib/game/dolf-seats";
import type { DolfSnapshot, DolfV2Snapshot, Seated } from "@lib/types";
import type { DolfSeatState } from "@modules/types";
import type { DolfPlayContext } from "./types";
import {
  DolfEngine,
  dolfDartKind,
  dolfRulesOf,
  foldDolfState,
} from "@modules/game/dolf.engine.module";

type DolfLabel = "total" | "hole" | "left" | "now";

/** Preview hits: a dart in the hole's number, or an inner bull's bonus. */
const HOLE_HITS = new Set(["EAGLE", "BIRDIE", "PAR", "BONUS"]);

/** `dolfPlay`'s seat readouts; each reads its instance through `this`. */
const dolfPlayReadouts = {
  state: storeFoldedState(foldDolfState),

  /** Play-header subtitle: `20 holes · Lowest wins`, or `Holes 11–19 · Lowest wins` for a nine; blank before config loads. */
  subtitle(this: DolfPlayContext): string {
    const seat = this.state()?.seats[0];
    if (!seat) return "";
    const holes =
      seat.lastHole === 20
        ? "20 holes"
        : `Holes ${seat.firstHole}–${seat.lastHole}`;
    return `${holes} · Lowest wins`;
  },

  /** Total against par, the hole (`4/20`), counted darts left on it and the open hole's score so far. */
  ...seatLabelReadouts<DolfPlayContext, DolfSeatState, DolfLabel>({
    total: (seat) => dolfParLabel(seat.total),
    hole: (seat) => `${seat.hole}/${seat.lastHole}`,
    left: (seat) => String(seat.dartsLeft),
    now: (seat) => dolfParLabel(seat.holeSoFar),
  }),
};

export function dolfPlay() {
  return seatRaceBoardPlay(
    {
      gameTypeKey: "DOLF",
      rulesetVersionKey: "DOLF_V1",
      settingsVersionKey: "DOLF_V2",
      isEngine: (engine): engine is DolfEngine => engine instanceof DolfEngine,
      previewHit: (
        dart,
        config: Seated<DolfSnapshot | DolfV2Snapshot> | null,
        visitIndex,
      ) => {
        if (config === null) return false;
        const { firstHole, bullBonus } = dolfRulesOf(config);
        return HOLE_HITS.has(
          dolfDartKind(dart, firstHole + visitIndex, bullBonus),
        );
      },
      seatResult: dolfSeatResult,
      noWinner: "Draw",
    },
    dolfPlayReadouts,
  );
}
