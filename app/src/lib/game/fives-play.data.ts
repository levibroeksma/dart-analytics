import { openVisitLabel, seatLabelReadouts } from "@lib/game/play-screen.data";
import { seatRaceBoardPlay, storeFoldedState } from "@lib/game/seat-race-play";
import {
  fivesLastVisit,
  fivesLastVisitLabel,
  fivesSeatResult,
} from "@lib/game/fives-seats";
import type { FivesSnapshot, FivesV2Snapshot } from "@lib/types";
import type { FivesSeatState } from "@modules/types";
import type { FivesPlayContext, FivesSeatResult } from "./types";
import {
  FivesEngine,
  fivesRulesOf,
  foldFivesState,
} from "@modules/game/fives.engine.module";

/** `fivesPlay`'s readouts; each reads its instance through `this`. */
const fivesPlayReadouts = {
  state: storeFoldedState(foldFivesState),

  /** Play-header subtitle: the target every seat races to. */
  subtitle(this: FivesPlayContext): string {
    const config = this.$store.game.configSnapshot;
    if (!config) return "";
    const { target, finish } = fivesRulesOf(config);
    return finish === "EXACT"
      ? `First to exactly ${target}`
      : `First to ${target}`;
  },

  /** A seat's fives total, its open visit's dart sum, and how its last closed visit scored: `+9`, `0`, `Void` or `Bust`. */
  ...seatLabelReadouts<
    FivesPlayContext,
    FivesSeatState,
    "total" | "visit" | "last"
  >({
    total: (seat) => String(seat.total),
    visit: openVisitLabel,
    last: (seat, { $store: { game } }) =>
      fivesLastVisitLabel(
        fivesLastVisit(game.turns, game.configSnapshot!, seat.participantRef),
      ),
  }),

  isBullVisit: () => false,
};

export function fivesPlay() {
  return seatRaceBoardPlay<
    FivesEngine,
    FivesSeatState,
    FivesSeatResult,
    typeof fivesPlayReadouts,
    FivesSnapshot | FivesV2Snapshot
  >(
    {
      gameTypeKey: "FIVES",
      rulesetVersionKey: "FIVES_V1",
      settingsVersionKey: "FIVES_V2",
      isEngine: (engine): engine is FivesEngine =>
        engine instanceof FivesEngine,
      seatResult: fivesSeatResult,
      previewHit: (dart) => dart.score > 0,
    },
    fivesPlayReadouts,
  );
}
