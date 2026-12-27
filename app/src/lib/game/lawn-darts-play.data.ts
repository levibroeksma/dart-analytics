import { seatLabelReadouts } from "@lib/game/play-screen.data";
import {
  seatRaceBoardPlay,
  storeFoldedState,
  storedStandings,
} from "@lib/game/seat-race-play";
import {
  lawnDartsSeatResult,
  lawnDartsStandings,
} from "@lib/game/lawn-darts-seats";
import {
  LawnDartsEngine,
  foldLawnDartsState,
  isRinger,
  lawnDartsRulesOf,
} from "@modules/game/lawn-darts.engine.module";
import type { LawnDartsSeatState } from "@modules/types";
import type { LawnDartsPlayContext } from "./types";

/** `lawnDartsPlay`'s readouts; each reads its instance through `this`. */
const lawnDartsPlayReadouts = {
  /** Play-header subtitle: the round and the exact target, or the final score; blank before the state folds. */
  subtitle(this: LawnDartsPlayContext): string {
    const state = this.state();
    if (state?.status === "COMPLETE")
      return `Final · ${state.seats.map((seat) => seat.score).join("–")}`;
    const config = this.$store.game.configSnapshot;
    if (!state || !config) return "";
    const { playTo } = lawnDartsRulesOf(config);
    return `Round ${state.round} · Exactly ${playTo}`;
  },

  state: storeFoldedState(foldLawnDartsState),

  /** Final standings, the winner first; empty before results. */
  standings: storedStandings(lawnDartsStandings),

  /** Each seat's total, its ringers this round (settled when both have thrown) and its ringers over the game. */
  ...seatLabelReadouts<
    LawnDartsPlayContext,
    LawnDartsSeatState,
    "score" | "round" | "ringers"
  >({
    ringers: (seat) => String(seat.ringers),
    round: (seat) => String(seat.roundRingers),
    score: (seat) => String(seat.score),
  }),
};

/** Lawn Darts play page; the two-dart preview shows a ringer (inner bull) as a hit and every other dart as a miss. */
export function lawnDartsPlay() {
  return seatRaceBoardPlay(
    {
      gameTypeKey: "LAWN_DARTS",
      rulesetVersionKey: "LAWN_DARTS_V1",
      settingsVersionKey: "LAWN_DARTS_V2",
      isEngine: (engine): engine is LawnDartsEngine =>
        engine instanceof LawnDartsEngine,
      seatResult: lawnDartsSeatResult,
      previewHit: isRinger,
      previewDarts: 2,
    },
    lawnDartsPlayReadouts,
  );
}
