import { openVisitLabel, seatLabelReadouts } from "@lib/game/play-screen.data";
import { storeFoldedState } from "@lib/game/seat-race-play";
import { keypadSeatRacePlay } from "@lib/game/keypad-seat-play";
import { oversResultLabel, oversSeatResult } from "@lib/game/overs-seats";
import type { OversSeatState } from "@modules/types";
import type { OversPlayContext } from "./types";
import {
  OversEngine,
  oversRulesOf,
  foldOversState,
} from "@modules/game/overs.engine.module";

type OversLabel = "lives" | "target" | "last" | "visit";

/** `oversPlay`'s seat readouts; each reads its instance through `this`. */
const oversPlayReadouts = {
  state: storeFoldedState(foldOversState),

  /** Play-header subtitle: `Round 3 · Beat your last visit`, or `Under` it; blank before config loads. */
  subtitle(this: OversPlayContext): string {
    const config = this.$store.game.configSnapshot;
    const state = this.state();
    if (!config || !state) return "";
    const aim = oversRulesOf(config).direction === "OVER" ? "Beat" : "Under";
    return `Round ${state.round} · ${aim} your last visit`;
  },

  /** Lives (`2/3`, `Out`), the seat's target (`—` before its opening visit), how its last visit went and the open board visit's sum. */
  ...seatLabelReadouts<OversPlayContext, OversSeatState, OversLabel>({
    lives: (seat, { $store: { game } }) =>
      seat.out
        ? "Out"
        : `${seat.lives}/${oversRulesOf(game.configSnapshot!).lives}`,
    target: (seat) => (seat.target === null ? "—" : String(seat.target)),
    last: (seat) => oversResultLabel(seat.last),
    visit: openVisitLabel,
  }),
};

export function oversPlay() {
  return keypadSeatRacePlay(
    {
      gameTypeKey: "OVERS",
      rulesetVersionKey: "OVERS_V1",
      settingsVersionKey: "OVERS_V2",
      engineClass: OversEngine,
      seatResult: oversSeatResult,
    },
    oversPlayReadouts,
  );
}
